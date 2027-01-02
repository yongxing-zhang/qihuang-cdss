import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import type { Role } from '@/types'

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    public?: boolean
    hidden?: boolean
    roles?: Role[]
  }
}

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/',
    component: () => import('@/layout/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/DashboardView.vue'),
        meta: { title: '首页概览', roles: ['DOCTOR', 'PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'patients',
        name: 'patients',
        component: () => import('@/views/patient/PatientListView.vue'),
        meta: { title: '患者管理', roles: ['DOCTOR', 'PHARMACIST'] },
      },
      {
        path: 'visits',
        name: 'visits',
        component: () => import('@/views/visit/VisitListView.vue'),
        meta: { title: '接诊管理', roles: ['DOCTOR'] },
      },
      {
        path: 'visits/:id',
        name: 'visit-workstation',
        component: () => import('@/views/visit/VisitWorkstationView.vue'),
        meta: { title: '接诊工作站', hidden: true, roles: ['DOCTOR'] },
      },
      {
        path: 'prescriptions',
        name: 'prescriptions',
        component: () => import('@/views/prescription/PrescriptionListView.vue'),
        meta: { title: '处方管理', roles: ['DOCTOR', 'PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'prescriptions/review',
        name: 'review-desk',
        component: () => import('@/views/prescription/ReviewDeskView.vue'),
        meta: { title: '药师审核台', roles: ['PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'prescriptions/:id',
        name: 'prescription-detail',
        component: () => import('@/views/prescription/PrescriptionDetailView.vue'),
        meta: { title: '处方详情', hidden: true, roles: ['DOCTOR', 'PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'herbs',
        name: 'herbs',
        component: () => import('@/views/herb/HerbListView.vue'),
        meta: { title: '中药库', roles: ['DOCTOR', 'PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'formulas',
        name: 'formulas',
        component: () => import('@/views/herb/FormulaListView.vue'),
        meta: { title: '方剂库', roles: ['DOCTOR', 'PHARMACIST', 'ADMIN'] },
      },
      {
        path: 'cases',
        name: 'cases',
        component: () => import('@/views/case/CaseListView.vue'),
        meta: { title: '医案库', roles: ['DOCTOR', 'ADMIN'] },
      },
      {
        path: 'cases/:id',
        name: 'case-detail',
        component: () => import('@/views/case/CaseDetailView.vue'),
        meta: { title: '医案详情', hidden: true, roles: ['DOCTOR', 'ADMIN'] },
      },
      {
        path: 'follow-ups',
        name: 'follow-ups',
        component: () => import('@/views/followup/FollowUpListView.vue'),
        meta: { title: '随访管理', roles: ['DOCTOR'] },
      },
      {
        path: 'knowledge',
        name: 'knowledge',
        component: () => import('@/views/knowledge/KnowledgeListView.vue'),
        meta: { title: '知识库管理', roles: ['ADMIN'] },
      },
      {
        path: 'rules',
        name: 'rules',
        component: () => import('@/views/rule/RuleListView.vue'),
        meta: { title: '审方规则', roles: ['ADMIN'] },
      },
      {
        path: 'eval',
        name: 'eval',
        component: () => import('@/views/eval/EvalView.vue'),
        meta: { title: '评测中心', roles: ['ADMIN'] },
      },
      {
        path: 'audit-logs',
        name: 'audit-logs',
        component: () => import('@/views/audit/AuditLogView.vue'),
        meta: { title: '审计日志', roles: ['ADMIN'] },
      },
      {
        path: 'users',
        name: 'users',
        component: () => import('@/views/user/UserListView.vue'),
        meta: { title: '用户管理', roles: ['ADMIN'] },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在', public: true },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  document.title = `${to.meta.title ?? ''} · 岐黄智诊`

  if (to.meta.public) return true

  const auth = useAuthStore()
  if (!auth.token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // 页面刷新后用 /auth/me 校验并恢复登录态；accessToken 过期时由请求拦截器自动 refresh 重试
  try {
    await auth.ensureInitialized()
  } catch {
    auth.clearSession()
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (to.meta.roles && !to.meta.roles.includes(auth.role as Role)) {
    return { path: '/dashboard' }
  }
  return true
})

export default router
