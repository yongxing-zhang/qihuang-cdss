import { get, post } from '@/utils/request'
import type { LoginResult, TokenResult, UserInfo } from '@/types'

export function login(data: { username: string; password: string }) {
  return post<LoginResult>('/auth/login', data)
}

export function refresh(data: { refreshToken: string }) {
  return post<TokenResult>('/auth/refresh', data)
}

export function logout() {
  return post<void>('/auth/logout')
}

export function getMe() {
  return get<UserInfo>('/auth/me')
}
