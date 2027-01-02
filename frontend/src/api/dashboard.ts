import { get } from '@/utils/request'
import type { DashboardSummary } from '@/types'

export function getDashboardSummary() {
  return get<DashboardSummary>('/dashboard/summary', undefined, { silent: true })
}
