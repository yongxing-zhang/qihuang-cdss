import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { clearAuth, getAccessToken, getRefreshToken, setTokens } from './auth'
import type { TokenResult } from '@/types'

declare module 'axios' {
  export interface AxiosRequestConfig {
    silent?: boolean
    _retried?: boolean
  }
}

/**
 * 统一响应约定（见《03-接口文档》1.2）：
 * { code, message, data, traceId, timestamp }，code === 0 成功。
 */
export class ApiError extends Error {
  code: number
  data: unknown

  constructor(code: number, message: string, data?: unknown) {
    super(message)
    this.code = code
    this.data = data
  }
}

interface ApiEnvelope<T = unknown> {
  code: number
  message?: string
  data?: T
}

function isApiEnvelope(value: unknown): value is ApiEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { code?: unknown }).code === 'number'
  )
}

function getErrorEnvelope(error: unknown): ApiEnvelope | null {
  if (!axios.isAxiosError(error)) return null
  const data: unknown = error.response?.data
  return isApiEnvelope(data) ? data : null
}

const baseURL = import.meta.env.VITE_API_BASE || '/api/v1'

const service = axios.create({ baseURL, timeout: 20000 })

// refresh 使用裸实例，避免进入拦截器递归
const raw = axios.create({ baseURL, timeout: 10000 })

function genRequestId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

service.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['X-Request-Id'] = genRequestId()
  return config
})

let refreshing: Promise<string> | null = null
let redirectingToLogin = false

function isAuthEntryUrl(url?: string): boolean {
  if (!url) return false
  return url.includes('/auth/login') || url.includes('/auth/refresh')
}

function handleSessionExpired() {
  clearAuth()
  if (typeof window === 'undefined' || window.location.pathname === '/login') return
  if (redirectingToLogin) return

  redirectingToLogin = true
  ElMessage.error('登录已过期，请重新登录')
  const redirect = `${window.location.pathname}${window.location.search}`
  window.location.href = `/login?redirect=${encodeURIComponent(redirect)}`
}

async function requestNewTokens(): Promise<string> {
  const refreshToken = getRefreshToken()
  if (!refreshToken) {
    throw new ApiError(40100, '登录已过期，请重新登录')
  }

  try {
    const res = await raw.post<ApiEnvelope<TokenResult>>('/auth/refresh', { refreshToken })
    const body = res.data
    if (!isApiEnvelope(body) || body.code !== 0 || !body.data?.accessToken) {
      throw new ApiError(body?.code ?? 40100, body?.message ?? '刷新令牌无效或已过期')
    }
    setTokens(body.data.accessToken, body.data.refreshToken)
    return body.data.accessToken
  } catch (error) {
    if (error instanceof ApiError) throw error
    const envelope = getErrorEnvelope(error)
    throw new ApiError(envelope?.code ?? 40100, envelope?.message ?? '登录已过期，请重新登录')
  }
}

function refreshAccessToken(): Promise<string> {
  if (!refreshing) {
    refreshing = requestNewTokens().finally(() => {
      refreshing = null
    })
  }
  return refreshing
}

async function refreshAndRetry(config: InternalAxiosRequestConfig): Promise<unknown> {
  config._retried = true

  let token: string
  try {
    token = await refreshAccessToken()
  } catch (error) {
    handleSessionExpired()
    return Promise.reject(error)
  }

  config.headers.Authorization = `Bearer ${token}`
  return service(config)
}

function handleApiError(
  config: InternalAxiosRequestConfig | undefined,
  envelope: ApiEnvelope,
): Promise<any> {
  const { code, message, data } = envelope
  const text = message || '请求失败'

  if (code === 40100) {
    if (config && !isAuthEntryUrl(config.url)) {
      if (!config._retried) {
        return refreshAndRetry(config)
      }
      handleSessionExpired()
      return Promise.reject(new ApiError(code, message || '未登录或登录已过期', data))
    }

    if (!config?.silent) ElMessage.error(message || '账号或密码错误')
    return Promise.reject(new ApiError(code, message || '未登录或登录已过期', data))
  }

  // 业务性拦截（审方 BLOCK）：不弹全局错误，交由调用方展示
  if (code === 60001) {
    return Promise.reject(new ApiError(code, message || '审方未通过', data))
  }

  if (!config?.silent) ElMessage.error(text)
  return Promise.reject(new ApiError(code, text, data))
}

service.interceptors.response.use(
  (res): any => {
    const body: unknown = res.data
    if (!isApiEnvelope(body)) return body
    if (body.code === 0) return body.data
    return handleApiError(res.config, body)
  },
  (error) => {
    if (error instanceof ApiError) return Promise.reject(error)
    if (axios.isCancel(error)) return Promise.reject(error)

    if (axios.isAxiosError(error)) {
      const config = error.config as InternalAxiosRequestConfig | undefined
      const envelope = getErrorEnvelope(error)
      if (envelope) return handleApiError(config, envelope)

      if (error.response?.status === 401 && config && !isAuthEntryUrl(config.url)) {
        handleSessionExpired()
        return Promise.reject(new ApiError(40100, '未登录或登录已过期'))
      }

      if (!config?.silent) ElMessage.error('网络异常，请稍后重试')
      return Promise.reject(error)
    }

    ElMessage.error('网络异常，请稍后重试')
    return Promise.reject(error)
  },
)

export function get<T>(url: string, params?: object, config?: AxiosRequestConfig): Promise<T> {
  return service.get(url, { ...config, params }) as unknown as Promise<T>
}

export function post<T>(url: string, data?: object): Promise<T> {
  return service.post(url, data) as unknown as Promise<T>
}

export function put<T>(url: string, data?: object): Promise<T> {
  return service.put(url, data) as unknown as Promise<T>
}

export function del<T>(url: string): Promise<T> {
  return service.delete(url) as unknown as Promise<T>
}

/** 文件上传（multipart），返回 { fileId, url } */
export function uploadFile<T>(url: string, formData: FormData): Promise<T> {
  return service.post(url, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 120000,
  }) as unknown as Promise<T>
}
