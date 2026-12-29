import { get, post, put } from '@/utils/request'
import type { Page, Patient, PatientForm, Visit } from '@/types'

export interface PatientQuery {
  page?: number
  pageSize?: number
  keyword?: string
}

export function listPatients(params: PatientQuery) {
  return get<Page<Patient>>('/patients', params)
}

export function createPatient(data: PatientForm) {
  return post<Patient>('/patients', data)
}

export function getPatient(id: number) {
  return get<Patient>(`/patients/${id}`)
}

export function updatePatient(id: number, data: PatientForm) {
  return put<Patient>(`/patients/${id}`, data)
}

export function listPatientVisits(id: number, params: { page?: number; pageSize?: number }) {
  return get<Page<Visit>>(`/patients/${id}/visits`, params)
}
