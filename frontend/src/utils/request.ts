import axios, { type AxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import { getAccessToken, getRefreshToken, setTokens, clearAuth } from './auth'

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

function refreshAndRetry(config: AxiosRequestConfig): Promise<unknown> {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = getRefreshToken()
      if (!refreshToken) throw new Error('no refresh token')
      const res = await raw.post('/auth/refresh', { refreshToken })
      const data = res.data?.data
      setTokens(data.accessToken, data.refreshToken)
      return data.accessToken as string
    })().finally(() => {
      refreshing = null
    })
  }
  return refreshing.then((token) => {
    config.headers = config.headers || {}
    ;(config.headers as Record<string, string>).Authorization = `Bearer ${token}`
    return service(config)
  })
}

service.interceptors.response.use(
  (res) => {
    const body = res.data
    if (!body || typeof body.code === 'undefined') return body
    if (body.code === 0) return body.data

    // token 过期 → 单飞刷新并重放一次
    if (body.code === 40100 && !(res.config as any)._retried) {
      ;(res.config as any)._retried = true
      return refreshAndRetry(res.config)
    }

    // 业务性拦截（审方 BLOCK）：不弹全局错误，交由调用方展示
    if (body.code === 60001) {
      return Promise.reject(new ApiError(body.code, body.message || '审方未通过', body.data))
    }

    ElMessage.error(body.message || '请求失败')
    return Promise.reject(new ApiError(body.code ?? -1, body.message ?? '请求失败', body.data))
  },
  (err) => {
    if (err?.response?.status === 401) {
      clearAuth()
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login'
      }
    } else {
      ElMessage.error('网络异常，请稍后重试')
    }
    return Promise.reject(err)
  },
)

export function get<T>(url: string, params?: object): Promise<T> {
  return service.get(url, { params }) as unknown as Promise<T>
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
