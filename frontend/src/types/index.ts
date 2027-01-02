// ============ 枚举与字典 ============
export type Role = 'DOCTOR' | 'PHARMACIST' | 'ADMIN'
export type VisitStatus = 'IN_PROGRESS' | 'COMPLETED'
export type SyndromeStatus = 'SUGGESTED' | 'CONFIRMED_BY_DOCTOR' | 'OVERRIDDEN'
export type PrescriptionStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'DISPENSED'
export type ReviewChannel = 'JAVA_RULE' | 'LLM' | 'HUMAN'
export type ReviewLevel = 'BLOCK' | 'WARN' | 'PASS'
export type DocType = 'CLASSIC' | 'FORMULA' | 'HERB' | 'CASE'
export type VectorStatus = 'PENDING' | 'VECTORIZING' | 'VECTORIZED' | 'FAILED'
export type ToxicityLevel = 'NONE' | 'MILD' | 'TOXIC' | 'SEVERE'

export const RoleLabels: Record<Role, string> = { DOCTOR: '医生', PHARMACIST: '药师', ADMIN: '管理员' }

export const PrescriptionStatusLabels: Record<PrescriptionStatus, string> = {
  DRAFT: '草稿', SUBMITTED: '待审核', APPROVED: '已通过', REJECTED: '已驳回', DISPENSED: '已发药',
}
export const PrescriptionStatusTagTypes: Record<PrescriptionStatus, 'info' | 'warning' | 'success' | 'danger' | 'primary'> = {
  DRAFT: 'info', SUBMITTED: 'warning', APPROVED: 'success', REJECTED: 'danger', DISPENSED: 'primary',
}

export const ReviewChannelLabels: Record<ReviewChannel, string> = {
  JAVA_RULE: '硬规则', LLM: 'AI 软审方', HUMAN: '人工审核',
}
export const ReviewLevelLabels: Record<ReviewLevel, string> = { BLOCK: '拦截', WARN: '警示', PASS: '通过' }
export const ReviewLevelTagTypes: Record<ReviewLevel, 'danger' | 'warning' | 'success'> = {
  BLOCK: 'danger', WARN: 'warning', PASS: 'success',
}

export const VectorStatusLabels: Record<VectorStatus, string> = {
  PENDING: '待向量化', VECTORIZING: '向量化中', VECTORIZED: '已入库', FAILED: '失败',
}
export const VectorStatusTagTypes: Record<VectorStatus, 'info' | 'warning' | 'success' | 'danger'> = {
  PENDING: 'info', VECTORIZING: 'warning', VECTORIZED: 'success', FAILED: 'danger',
}

export const ToxicityLabels: Record<ToxicityLevel, string> = {
  NONE: '无毒', MILD: '小毒', TOXIC: '有毒', SEVERE: '大毒',
}
export const ToxicityTagTypes: Record<ToxicityLevel, 'info' | 'warning' | 'danger'> = {
  NONE: 'info', MILD: 'warning', TOXIC: 'danger', SEVERE: 'danger',
}

export const DocTypeLabels: Record<DocType, string> = {
  CLASSIC: '典籍', FORMULA: '方剂', HERB: '中药', CASE: '医案',
}

export const SyndromeStatusLabels: Record<SyndromeStatus, string> = {
  SUGGESTED: 'AI 建议', CONFIRMED_BY_DOCTOR: '医生已确认', OVERRIDDEN: '医生改判',
}

export const FollowUpStatusLabels: Record<string, string> = {
  PENDING: '待随访', DONE: '已完成', EXPIRED: '已逾期',
}

// ============ 通用 ============
export interface Page<T> {
  total: number
  list: T[]
}

// ============ 认证/用户 ============
export interface UserInfo {
  id: number
  username: string
  realName: string
  role: Role
  phone: string
  status: number
  createdAt?: string
}

export interface TokenResult {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export interface LoginResult extends TokenResult {
  user: UserInfo
}

// ============ 患者 ============
export interface Patient {
  id: number
  name: string
  gender: number // 0 女 1 男
  birthDate: string
  phone: string
  allergyHistory: string
  remark: string
  createdAt: string
}

export interface PatientForm {
  name: string
  gender: number
  birthDate: string
  idCard?: string
  phone: string
  allergyHistory: string
  remark: string
}

// ============ 接诊 ============
export interface Visit {
  id: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  chiefComplaint: string
  presentIllness: string
  tongue: string
  pulse: string
  historySummary: string
  status: VisitStatus
  startedAt: string
  endedAt: string | null
}

export interface FourDiagForm {
  chiefComplaint: string
  presentIllness: string
  tongue: string
  pulse: string
  historySummary: string
}

// ============ 辨证 ============
export interface SourceRef {
  refId: string
  sourceTitle: string
  chapter: string
  snippet: string
  docType: string
}

export interface EvidenceItem {
  symptom: string
  basis: string
}

// SSE result 事件体（落库前）
export interface StreamSyndromeBody {
  syndromeCode: string
  syndromeName: string
  evidence: EvidenceItem[]
  confidence: number
  refs: SourceRef[]
}

export interface SyndromeResult {
  id: number
  visitId: number
  syndromeCode: string
  syndromeName: string
  evidence: EvidenceItem[]
  refs: SourceRef[]
  confidence: number
  status: SyndromeStatus
  cacheHit: boolean
  model: string
  promptVersion: string
  ragConfig: string
  latencyMs: number
  tokenUsed: number
  createdAt: string
}

// ============ 方剂推荐 ============
export interface FormulaCompositionItem {
  herbId: number
  herbName: string
  dosageGram: number
}

export interface MainFormula {
  formulaId: number
  name: string
  sourceClassic: string
  composition: FormulaCompositionItem[]
  functions: string
  decoction: string
  contraindications: string
}

export interface FormulaRecommend {
  recommendId: string
  syndromeCode: string
  syndromeName: string
  mainFormula: MainFormula
  modifications: { herbName: string; dosageGram: number; reason: string }[]
  notes: string[]
}

// ============ 处方 ============
export interface PrescriptionItem {
  herbId: number
  herbName: string
  dosageGram: number
  unit: string
  usage: string
}

export interface Prescription {
  id: number
  prescriptionNo: string
  visitId: number
  patientId: number
  patientName: string
  doctorId: number
  doctorName: string
  syndromeCode: string
  syndromeName: string
  items: PrescriptionItem[]
  summary: string
  status: PrescriptionStatus
  submittedAt: string | null
  reviewedAt: string | null
  dispensedAt: string | null
  createdAt: string
}

export interface ReviewRecord {
  id: number
  prescriptionId: number
  reviewerId: number
  reviewerName: string
  channel: ReviewChannel
  ruleCode: string
  level: ReviewLevel
  message: string
  evidence: string
  createdAt: string
}

export interface SubmitReviewResult {
  status: PrescriptionStatus
  reviews: ReviewRecord[]
}

// ============ 中药/方剂/规则 ============
export interface Herb {
  id: number
  name: string
  pinyin: string
  propertyTaste: string
  toxicityLevel: ToxicityLevel
  maxDosageGram: number
  contraindications: string
  functions: string
  pregnantForbidden?: number
}

export interface Formula {
  id: number
  name: string
  sourceClassic: string
  composition: { herbName: string; dosageGram: number }[]
  functions: string
  indications: string
  contraindications: string
  decoction: string
}

export interface HerbPairRule {
  id: number
  herbAId: number
  herbBId: number
  herbAName: string
  herbBName: string
  relation: string
  severity: ReviewLevel
  sourceRef: string
  enabled: number
  createdAt: string
}

// ============ 知识库/医案 ============
export interface KnowledgeDoc {
  id: number
  title: string
  docType: DocType
  fileId: string
  source: string
  vectorStatus: VectorStatus
  progress?: number
  error?: string
  createdAt: string
}

export interface CaseRecord {
  id: number
  title: string
  source: string
  symptoms: string
  syndrome: string
  formula: string
  contentMd: string
  vectorStatus: VectorStatus
  createdAt: string
}

export interface CaseHit {
  caseId: number
  title: string
  source: string
  score: number
  snippet: string
}

// ============ 审计/随访 ============
export interface AuditLog {
  id: number
  username: string
  module: string
  action: string
  detailJson: string
  ip: string
  durationMs: number
  createdAt: string
}

export interface FollowUp {
  id: number
  visitId: number | null
  patientId: number
  patientName?: string
  planDate: string
  content: string
  status: string
}

// ============ 首页 ============
export interface DashboardSummary {
  todayVisits: number
  pendingReviews: number
  todayPrescriptions: number
  patientTotal: number
  weekTrend: { date: string; visits: number }[]
  syndromeStats: { name: string; count: number }[]
}

// ============ 评测 ============
export interface EvalDataset {
  id: number
  name: string
  description: string
  createdAt: string
}

export interface EvalRun {
  id: number
  datasetId: number
  datasetName: string
  model: string
  promptVersion: string
  status: string
  accuracy?: number
  createdAt: string
}

export interface EvalReport {
  accuracy: number
  durationSec: number
  costYuan: number
  perLabel: { syndromeCode: string; total: number; correct: number }[]
  failures: { symptom: string; expected: string; actual: string }[]
}

// ============ SSE 事件 ============
export interface SseUsage {
  promptTokens?: number
  completionTokens?: number
  latencyMs?: number
  cacheHit?: boolean
}

export interface SseMeta {
  requestId: string
  workflow: 'syndrome' | 'formula'
  model: string
  promptVersion: string
}

export interface SseStage {
  stage: 'guard' | 'rewrite' | 'retrieve' | 'generate' | 'validate'
  status: 'start' | 'end'
  detail?: string
}
