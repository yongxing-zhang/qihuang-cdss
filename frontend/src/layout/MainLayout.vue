<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="logo">
        <span class="logo-text">岐黄智诊</span>
        <span class="logo-sub">中医 CDSS</span>
      </div>
      <el-menu :default-active="route.path" router class="menu">
        <el-menu-item v-for="m in menus" :key="m.path" :index="m.path">
          <el-icon><component :is="m.icon" /></el-icon>
          <span>{{ m.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-title">中医临床辅助决策系统</div>
        <div class="header-right">
          <el-tag v-if="auth.user" :type="roleTagType" size="small" class="role-tag">
            {{ roleLabel }}
          </el-tag>
          <el-dropdown @command="onCommand">
            <span class="user-name">
              {{ auth.user?.realName ?? auth.user?.username }}
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { RoleLabels, type Role } from '@/types'

interface MenuItem {
  path: string
  title: string
  icon: string
  roles: Role[]
}

const ALL: Role[] = ['DOCTOR', 'PHARMACIST', 'ADMIN']

const MENUS: MenuItem[] = [
  { path: '/dashboard', title: '首页概览', icon: 'Odometer', roles: ALL },
  { path: '/patients', title: '患者管理', icon: 'User', roles: ['DOCTOR', 'PHARMACIST'] },
  { path: '/visits', title: '接诊管理', icon: 'Notebook', roles: ['DOCTOR'] },
  { path: '/prescriptions', title: '处方管理', icon: 'Document', roles: ALL },
  { path: '/prescriptions/review', title: '药师审核台', icon: 'Checked', roles: ['PHARMACIST', 'ADMIN'] },
  { path: '/herbs', title: '中药库', icon: 'Grid', roles: ALL },
  { path: '/formulas', title: '方剂库', icon: 'Collection', roles: ALL },
  { path: '/cases', title: '医案库', icon: 'Reading', roles: ['DOCTOR', 'ADMIN'] },
  { path: '/follow-ups', title: '随访管理', icon: 'AlarmClock', roles: ['DOCTOR'] },
  { path: '/knowledge', title: '知识库管理', icon: 'FolderOpened', roles: ['ADMIN'] },
  { path: '/rules', title: '审方规则', icon: 'Lock', roles: ['ADMIN'] },
  { path: '/eval', title: '评测中心', icon: 'DataAnalysis', roles: ['ADMIN'] },
  { path: '/audit-logs', title: '审计日志', icon: 'List', roles: ['ADMIN'] },
  { path: '/users', title: '用户管理', icon: 'UserFilled', roles: ['ADMIN'] },
]

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const menus = computed(() => MENUS.filter((m) => m.roles.includes(auth.role as Role)))

const roleLabel = computed(() => (auth.user ? RoleLabels[auth.user.role] : ''))

const roleTagType = computed(() => {
  if (auth.user?.role === 'ADMIN') return 'danger'
  if (auth.user?.role === 'PHARMACIST') return 'warning'
  return 'success'
})

async function onCommand(cmd: string) {
  if (cmd === 'logout') {
    await ElMessageBox.confirm('确定退出登录吗？', '提示', { type: 'warning' })
      .then(async () => {
        await auth.logout()
        router.push('/login')
      })
      .catch(() => undefined)
  }
}
</script>

<style scoped>
.layout {
  height: 100vh;
}
.aside {
  background: #1f2d3d;
  display: flex;
  flex-direction: column;
}
.logo {
  height: 60px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.logo-text {
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 4px;
}
.logo-sub {
  font-size: 11px;
  opacity: 0.6;
  letter-spacing: 2px;
}
.menu {
  border-right: none;
  background: transparent;
  flex: 1;
}
.menu :deep(.el-menu-item) {
  color: #c0c4cc;
}
.menu :deep(.el-menu-item.is-active) {
  background: #2d4a6b;
  color: #fff;
}
.menu :deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.06);
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e4e7ed;
  background: #fff;
}
.header-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.user-name {
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
  color: #303133;
  font-size: 14px;
}
.main {
  background: #f0f2f5;
  overflow-y: auto;
}
</style>
