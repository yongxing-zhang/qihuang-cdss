import { get, post, put } from '@/utils/request'
import type { Page, Role, UserInfo } from '@/types'

export interface UserQuery {
  page?: number
  pageSize?: number
  keyword?: string
  role?: Role | ''
}

export interface UserForm {
  username: string
  password?: string
  realName: string
  role: Role
  phone: string
  status?: number
}

export function listUsers(params: UserQuery) {
  return get<Page<UserInfo>>('/users', params)
}

export function createUser(data: UserForm) {
  return post<UserInfo>('/users', data)
}

export function updateUser(id: number, data: Partial<UserForm>) {
  return put<UserInfo>(`/users/${id}`, data)
}

export function resetPassword(id: number, data: { newPassword: string }) {
  return put<void>(`/users/${id}/reset-password`, data)
}
