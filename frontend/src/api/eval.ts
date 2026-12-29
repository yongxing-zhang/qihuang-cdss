import { get, post } from '@/utils/request'
import type { EvalDataset, EvalReport, EvalRun, Page } from '@/types'

export function listDatasets() {
  return get<EvalDataset[]>('/eval/datasets')
}

export function createDataset(data: { name: string; description: string }) {
  return post<EvalDataset>('/eval/datasets', data)
}

export function importDatasetCases(
  datasetId: number,
  cases: { symptom: string; expectedSyndromeCode: string }[],
) {
  return post<void>(`/eval/datasets/${datasetId}/cases`, cases)
}

export function triggerEvalRun(data: { datasetId: number; model: string; promptVersion: string }) {
  return post<EvalRun>('/eval/runs', data)
}

export function listRuns(params: { page?: number; pageSize?: number }) {
  return get<Page<EvalRun>>('/eval/runs', params)
}

export function getEvalRun(id: number) {
  return get<EvalReport>(`/eval/runs/${id}`)
}
