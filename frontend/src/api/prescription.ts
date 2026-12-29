import { get, post, put } from '@/utils/request'
import type { Page, Prescription, PrescriptionItem, PrescriptionStatus, ReviewRecord, SubmitReviewResult } from '@/types'

export interface PrescriptionQuery {
  page?: number
  pageSize?: number
  status?: PrescriptionStatus | ''
  patientId?: number
  doctorId?: number
  dateRange?: string[] | [string, string]
}

export interface PrescriptionForm {
  visitId: number
  syndromeCode: string
  syndromeName: string
  items: PrescriptionItem[]
  summary: string
}

export function createPrescription(data: PrescriptionForm) {
  return post<Prescription>('/prescriptions', data)
}

export function listPrescriptions(params: PrescriptionQuery) {
  return get<Page<Prescription>>('/prescriptions', params)
}

export function getPrescription(id: number) {
  return get<Prescription>(`/prescriptions/${id}`)
}

export function updatePrescription(id: number, data: { items: PrescriptionItem[]; summary: string }) {
  return put<Prescription>(`/prescriptions/${id}`, data)
}

export function submitPrescription(id: number) {
  return post<SubmitReviewResult>(`/prescriptions/${id}/submit`)
}

export function reviewPrescription(id: number, data: { action: 'APPROVED' | 'REJECTED'; reason?: string }) {
  return post<Prescription>(`/prescriptions/${id}/review`, data)
}

export function dispensePrescription(id: number) {
  return post<Prescription>(`/prescriptions/${id}/dispense`)
}

export function listReviews(id: number) {
  return get<ReviewRecord[]>(`/prescriptions/${id}/reviews`)
}
