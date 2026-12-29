<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-select v-model="query.status" placeholder="状态" clearable style="width: 140px" @change="load">
          <el-option label="进行中" value="IN_PROGRESS" />
          <el-option label="已结束" value="COMPLETED" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px"
          @change="onDateChange"
        />
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <el-button type="primary" @click="startVisible = true">新建接诊</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border @row-click="(row: Visit) => $router.push(`/visits/${row.id}`)" row-class-name="clickable">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="patientName" label="患者" width="110" />
      <el-table-column prop="chiefComplaint" label="主诉" min-width="220" show-overflow-tooltip />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <el-tag :type="row.status === 'IN_PROGRESS' ? 'success' : 'info'" size="small">
            {{ row.status === 'IN_PROGRESS' ? '进行中' : '已结束' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="startedAt" label="开始时间" width="170" />
      <el-table-column label="操作" width="180" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click.stop="$router.push(`/visits/${row.id}`)">进入工作站</el-button>
          <el-button v-if="row.status === 'IN_PROGRESS'" link type="warning" @click.stop="onComplete(row)">结束</el-button>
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

    <!-- 新建接诊 -->
    <el-dialog v-model="startVisible" title="新建接诊" width="420px">
      <el-form label-width="70px">
        <el-form-item label="患者" required>
          <el-select
            v-model="newVisit.patientId"
            filterable
            remote
            :remote-method="searchPatients"
            :loading="patientLoading"
            placeholder="搜索患者姓名/手机号"
            style="width: 100%"
          >
            <el-option v-for="p in patientOptions" :key="p.value" :value="p.value" :label="p.label" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="startVisible = false">取消</el-button>
        <el-button type="primary" :loading="creating" @click="onCreateVisit">开始接诊</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { listPatients } from '@/api/patient'
import { completeVisit, createVisit, listVisits } from '@/api/visit'
import type { Visit } from '@/types'

const router = useRouter()
const loading = ref(false)
const list = ref<Visit[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, status: '' })
const dateRange = ref<[string, string] | null>(null)

const startVisible = ref(false)
const creating = ref(false)
const patientLoading = ref(false)
const patientOptions = ref<{ value: number; label: string }[]>([])
const newVisit = reactive({ patientId: undefined as number | undefined })

async function load() {
  loading.value = true
  try {
    const page = await listVisits({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status || undefined,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1],
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function onDateChange() {
  load()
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

async function onCreateVisit() {
  if (!newVisit.patientId) {
    ElMessage.warning('请选择患者')
    return
  }
  creating.value = true
  try {
    const v = await createVisit({ patientId: newVisit.patientId })
    ElMessage.success('接诊已开启')
    startVisible.value = false
    router.push(`/visits/${v.id}`)
  } catch {
    /* 拦截器已提示 */
  } finally {
    creating.value = false
  }
}

async function onComplete(row: Visit) {
  await ElMessageBox.confirm(`确认结束与「${row.patientName}」的本次接诊？`, '提示', { type: 'warning' })
  await completeVisit(row.id)
  ElMessage.success('接诊已结束')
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
:deep(.clickable) {
  cursor: pointer;
}
</style>
