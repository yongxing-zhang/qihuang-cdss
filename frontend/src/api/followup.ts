import { get, post, put } from '@/utils/request'
import type { FollowUp, Page } from '@/types'

export interface FollowUpQuery {
  page?: number
  pageSize?: number
  status?: string
  date?: string
}

export interface FollowUpForm {
  visitId?: number | null
  patientId: number
  planDate: string
  content: string
}

export function createFollowUp(data: FollowUpForm) {
  return post<FollowUp>('/follow-ups', data)
}

export function listFollowUps(params: FollowUpQuery) {
  return get<Page<FollowUp>>('/follow-ups', params)
}

export function doneFollowUp(id: number) {
  return put<FollowUp>(`/follow-ups/${id}/done`)
}
