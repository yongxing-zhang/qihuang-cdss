import { get } from '@/utils/request'
import type { AuditLog, Page } from '@/types'

export interface AuditQuery {
  page?: number
  pageSize?: number
  userId?: number
  module?: string
  action?: string
  startDate?: string
  endDate?: string
}

export function listAuditLogs(params: AuditQuery) {
  return get<Page<AuditLog>>('/audit-logs', params)
}
