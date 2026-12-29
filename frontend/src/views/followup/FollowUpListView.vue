<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 140px" @change="load">
          <el-option label="待随访" value="PENDING" />
          <el-option label="已完成" value="DONE" />
          <el-option label="已逾期" value="EXPIRED" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <el-button type="primary" @click="openCreate">新建随访</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="patientName" label="患者" width="110" />
      <el-table-column prop="planDate" label="计划日期" width="120" />
      <el-table-column prop="content" label="随访内容" min-width="240" show-overflow-tooltip />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <StatusTag :status="row.status" kind="followup" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="110" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.status === 'PENDING' || row.status === 'EXPIRED'" link type="primary" @click="onDone(row)">完成随访</el-button>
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

    <el-dialog v-model="createVisible" title="新建随访计划" width="460px">
      <el-form label-width="80px">
        <el-form-item label="患者" required>
          <el-select
            v-model="form.patientId"
            filterable
            remote
            :remote-method="searchPatients"
            :loading="patientLoading"
            placeholder="搜索患者"
            style="width: 100%"
          >
            <el-option v-for="p in patientOptions" :key="p.value" :value="p.value" :label="p.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="计划日期" required>
          <el-date-picker v-model="form.planDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="内容" required>
          <el-input v-model="form.content" type="textarea" :rows="3" placeholder="随访要点，如：复诊观察睡眠改善情况" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onCreate">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listPatients } from '@/api/patient'
import { createFollowUp, doneFollowUp, listFollowUps } from '@/api/followup'
import type { FollowUp } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const loading = ref(false)
const list = ref<FollowUp[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, status: '' })

const createVisible = ref(false)
const saving = ref(false)
const patientLoading = ref(false)
const patientOptions = ref<{ value: number; label: string }[]>([])
const form = reactive<{ patientId?: number; planDate: string; content: string }>({
  patientId: undefined, planDate: '', content: '',
})

async function load() {
  loading.value = true
  try {
    const page = await listFollowUps({ page: query.page, pageSize: query.pageSize, status: query.status || undefined })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

async function searchPatients(kw: string) {
  if (!kw) return
  patientLoading.value = true
  try {
    const page = await listPatients({ page: 1, pageSize: 20, keyword: kw })
    patientOptions.value = page.list.map((p) => ({ value: p.id, label: `${p.name}（${p.phone}）` }))
  } finally {
    patientLoading.value = false
  }
}

function openCreate() {
  Object.assign(form, { patientId: undefined, planDate: '', content: '' })
  createVisible.value = true
}

async function onCreate() {
  if (!form.patientId || !form.planDate || !form.content.trim()) {
    ElMessage.warning('请完整填写随访计划')
    return
  }
  saving.value = true
  try {
    await createFollowUp({ patientId: form.patientId, planDate: form.planDate, content: form.content })
    ElMessage.success('随访计划已创建（XXL-Job 每日扫描提醒）')
    createVisible.value = false
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function onDone(row: FollowUp) {
  await doneFollowUp(row.id)
  ElMessage.success('随访已完成')
  load()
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
