import { get, post, put } from '@/utils/request'
import type { HerbPairRule, Page, ReviewLevel } from '@/types'

export interface RuleQuery {
  page?: number
  pageSize?: number
  keyword?: string
  severity?: ReviewLevel | ''
}

export interface RuleForm {
  herbAId: number
  herbBId: number
  relation: string
  severity: ReviewLevel
  sourceRef: string
  enabled?: number
}

export function listRules(params: RuleQuery) {
  return get<Page<HerbPairRule>>('/rules/herb-pairs', params)
}

export function createRule(data: RuleForm) {
  return post<HerbPairRule>('/rules/herb-pairs', data)
}

export function updateRule(id: number, data: Partial<RuleForm>) {
  return put<HerbPairRule>(`/rules/herb-pairs/${id}`, data)
}
