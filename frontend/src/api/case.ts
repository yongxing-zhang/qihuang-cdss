import { get, post } from '@/utils/request'
import type { CaseHit, CaseRecord, Page } from '@/types'

export interface CaseQuery {
  page?: number
  pageSize?: number
  keyword?: string
}

export interface CaseForm {
  title: string
  source: string
  symptoms: string
  syndrome: string
  formula: string
  contentMd: string
}

export function listCases(params: CaseQuery) {
  return get<Page<CaseRecord>>('/cases', params)
}

export function getCase(id: number) {
  return get<CaseRecord>(`/cases/${id}`)
}

export function createCase(data: CaseForm) {
  return post<CaseRecord>('/cases', data)
}

export function vectorizeCase(id: number) {
  return post<void>(`/cases/${id}/vectorize`)
}

export function searchSimilarCases(data: { query: string; topK: number }) {
  return post<{ hits: CaseHit[] }>('/cases/similar', data)
}
