import { get, post } from '@/utils/request'
import type { SyndromeResult } from '@/types'

export function getSyndrome(visitId: number) {
  return get<SyndromeResult>(`/visits/${visitId}/syndrome`)
}

export function confirmSyndrome(visitId: number, data: { syndromeId: number }) {
  return post<SyndromeResult>(`/visits/${visitId}/syndrome/confirm`, data)
}

export function overrideSyndrome(
  visitId: number,
  data: { syndromeId: number; correctedCode: string; correctedName: string; reason: string },
) {
  return post<SyndromeResult>(`/visits/${visitId}/syndrome/override`, data)
}
