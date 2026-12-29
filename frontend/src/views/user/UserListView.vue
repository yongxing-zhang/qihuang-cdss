<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model="query.keyword" placeholder="用户名/姓名" clearable style="width: 200px" @keyup.enter="load" @clear="load" />
        <el-select v-model="query.role" placeholder="角色" clearable style="width: 130px" @change="load">
          <el-option v-for="(label, key) in RoleLabels" :key="key" :label="label" :value="key" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <el-button type="primary" @click="openCreate">新建用户</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="username" label="用户名" width="140" />
      <el-table-column prop="realName" label="姓名" width="120" />
      <el-table-column label="角色" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.role === 'ADMIN' ? 'danger' : row.role === 'PHARMACIST' ? 'warning' : 'success'" size="small">
            {{ RoleLabels[row.role as Role] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" width="140" />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">{{ row.status === 1 ? '启用' : '停用' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="170" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="warning" @click="openReset(row)">重置密码</el-button>
          <el-button link :type="row.status === 1 ? 'danger' : 'success'" @click="onToggleStatus(row)">
            {{ row.status === 1 ? '停用' : '启用' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      class="pager"
      layout="total, prev, pager, next"
      :total="total"
      :page-size="query.pageSize"
      :current-page="query.page"
      @current-change="(p: number) => { query.page = p; load() }"
    />

    <!-- 新建/编辑 -->
    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑用户' : '新建用户'" width="440px">
      <el-form label-width="80px">
        <el-form-item label="用户名" required>
          <el-input v-model="form.username" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item v-if="!form.id" label="初始密码" required>
          <el-input v-model="form.password" show-password placeholder="建议含大小写/数字/符号" />
        </el-form-item>
        <el-form-item label="姓名" required>
          <el-input v-model="form.realName" />
        </el-form-item>
        <el-form-item label="角色" required>
          <el-select v-model="form.role" style="width: 100%">
            <el-option v-for="(label, key) in RoleLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" maxlength="11" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码 -->
    <el-dialog v-model="resetVisible" title="重置密码" width="400px">
      <el-form label-width="80px">
        <el-form-item label="新密码" required>
          <el-input v-model="newPassword" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resetVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onReset">确认重置</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createUser, listUsers, resetPassword, updateUser } from '@/api/user'
import { RoleLabels, type Role, type UserInfo } from '@/types'

const loading = ref(false)
const saving = ref(false)
const list = ref<UserInfo[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '', role: '' })

const dialogVisible = ref(false)
const form = reactive<{ id?: number; username: string; password: string; realName: string; role: Role; phone: string; status: number }>({
  id: undefined, username: '', password: '', realName: '', role: 'DOCTOR', phone: '', status: 1,
})

const resetVisible = ref(false)
const resetTarget = ref<UserInfo | null>(null)
const newPassword = ref('')

async function load() {
  loading.value = true
  try {
    const page = await listUsers({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      role: (query.role || undefined) as Role | undefined,
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  Object.assign(form, { id: undefined, username: '', password: '', realName: '', role: 'DOCTOR', phone: '', status: 1 })
  dialogVisible.value = true
}

function openEdit(row: UserInfo) {
  Object.assign(form, { id: row.id, username: row.username, password: '', realName: row.realName, role: row.role, phone: row.phone, status: row.status })
  dialogVisible.value = true
}

async function onSave() {
  if (!form.username.trim() || !form.realName.trim()) {
    ElMessage.warning('请填写用户名与姓名')
    return
  }
  if (!form.id && !form.password) {
    ElMessage.warning('请填写初始密码')
    return
  }
  saving.value = true
  try {
    if (form.id) {
      await updateUser(form.id, { realName: form.realName, role: form.role, phone: form.phone })
    } else {
      await createUser({ username: form.username, password: form.password, realName: form.realName, role: form.role, phone: form.phone })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

function openReset(row: UserInfo) {
  resetTarget.value = row
  newPassword.value = ''
  resetVisible.value = true
}

async function onReset() {
  if (!resetTarget.value || !newPassword.value) {
    ElMessage.warning('请输入新密码')
    return
  }
  saving.value = true
  try {
    await resetPassword(resetTarget.value.id, { newPassword: newPassword.value })
    ElMessage.success('密码已重置')
    resetVisible.value = false
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function onToggleStatus(row: UserInfo) {
  const next = row.status === 1 ? 0 : 1
  await updateUser(row.id, { status: next })
  row.status = next
  ElMessage.success(next === 1 ? '已启用' : '已停用')
}

onMounted(load)
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 14px;
}
.filters {
  display: flex;
  gap: 10px;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
