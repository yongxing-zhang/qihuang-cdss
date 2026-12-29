import { get } from '@/utils/request'
import type { Formula, Herb, Page, ToxicityLevel } from '@/types'

export interface HerbQuery {
  page?: number
  pageSize?: number
  keyword?: string
  toxicityLevel?: ToxicityLevel | ''
}

export interface FormulaQuery {
  page?: number
  pageSize?: number
  keyword?: string
  syndromeCode?: string
}

export function listHerbs(params: HerbQuery) {
  return get<Page<Herb>>('/herbs', params)
}

export function getHerb(id: number) {
  return get<Herb>(`/herbs/${id}`)
}

export function listFormulas(params: FormulaQuery) {
  return get<Page<Formula>>('/formulas', params)
}

export function getFormula(id: number) {
  return get<Formula>(`/formulas/${id}`)
}
