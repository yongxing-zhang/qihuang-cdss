import { del, get, post, uploadFile } from '@/utils/request'
import type { DocType, KnowledgeDoc, Page, VectorStatus } from '@/types'

export interface KnowledgeQuery {
  page?: number
  pageSize?: number
  docType?: DocType | ''
  vectorStatus?: VectorStatus | ''
}

export function uploadDoc(file: File) {
  const fd = new FormData()
  fd.append('file', file)
  return uploadFile<{ fileId: string; url: string }>('/files/upload', fd)
}

export function createKnowledgeDoc(data: { title: string; docType: DocType; fileId: string; source: string }) {
  return post<KnowledgeDoc>('/knowledge/documents', data)
}

export function listKnowledgeDocs(params: KnowledgeQuery) {
  return get<Page<KnowledgeDoc>>('/knowledge/documents', params)
}

export function vectorizeDoc(id: number) {
  return post<void>(`/knowledge/documents/${id}/vectorize`)
}

export function getVectorizeStatus(id: number) {
  return get<{ vectorStatus: VectorStatus; progress?: number; error?: string }>(
    `/knowledge/documents/${id}/vectorize-status`,
  )
}

export function deleteKnowledgeDoc(id: number) {
  return del<void>(`/knowledge/documents/${id}`)
}
