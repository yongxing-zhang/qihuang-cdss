import { get, post, put } from '@/utils/request'
import type { FourDiagForm, Page, Visit } from '@/types'

export interface VisitQuery {
  page?: number
  pageSize?: number
  patientId?: number
  doctorId?: number
  status?: string
  startDate?: string
  endDate?: string
}

export function createVisit(data: { patientId: number }) {
  return post<Visit>('/visits', data)
}

export function listVisits(params: VisitQuery) {
  return get<Page<Visit>>('/visits', params)
}

export function getVisit(id: number) {
  return get<Visit>(`/visits/${id}`)
}

export function updateVisit(id: number, data: FourDiagForm) {
  return put<Visit>(`/visits/${id}`, data)
}

export function completeVisit(id: number) {
  return post<Visit>(`/visits/${id}/complete`)
}
