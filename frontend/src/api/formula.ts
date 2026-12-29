import { post } from '@/utils/request'
import type { Prescription } from '@/types'

export interface AdoptEdits {
  herbName: string
  dosageGram: number
}

export function adoptFormula(
  visitId: number,
  data: { recommendId: string; edits?: AdoptEdits[] },
) {
  return post<Prescription>(`/visits/${visitId}/formula/adopt`, data)
}
