<template>
  <el-card shadow="never">
    <template #header>
      <div class="desk-head">
        <span>待审核处方队列</span>
        <el-button size="small" @click="load">刷新</el-button>
      </div>
    </template>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="prescriptionNo" label="处方号" width="170" />
      <el-table-column prop="patientName" label="患者" width="100" />
      <el-table-column prop="doctorName" label="开方医生" width="110" />
      <el-table-column prop="syndromeName" label="证型" width="110" />
      <el-table-column prop="summary" label="治法" min-width="150" show-overflow-tooltip />
      <el-table-column label="药味数" width="90" align="center">
        <template #default="{ row }">{{ row.items?.length ?? 0 }}</template>
      </el-table-column>
      <el-table-column prop="submittedAt" label="提交时间" width="170" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="$router.push(`/prescriptions/${row.id}`)">查看详情</el-button>
          <el-button link type="success" @click="openReview(row, 'APPROVED')">通过</el-button>
          <el-button link type="danger" @click="openReview(row, 'REJECTED')">驳回</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-empty v-if="!loading && !list.length" description="暂无待审核处方" />

    <el-pagination
      v-if="total > query.pageSize"
      class="pager"
      layout="total, prev, pager, next"
      :total="total"
      :page-size="query.pageSize"
      :current-page="query.page"
      @current-change="(p: number) => { query.page = p; load() }"
    />

    <el-dialog v-model="dialogVisible" :title="action === 'APPROVED' ? '审核通过' : '驳回处方'" width="460px">
      <div v-if="target" class="dialog-rx">
        处方号：{{ target.prescriptionNo }} · 患者：{{ target.patientName }}
      </div>
      <el-form label-width="70px">
        <el-form-item label="理由" :required="action === 'REJECTED'">
          <el-input v-model="reason" type="textarea" :rows="3" placeholder="驳回时必填理由" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button :type="action === 'APPROVED' ? 'success' : 'danger'" :loading="submitting" @click="onSubmit">
          确认{{ action === 'APPROVED' ? '通过' : '驳回' }}
        </el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listPrescriptions, reviewPrescription } from '@/api/prescription'
import type { Prescription } from '@/types'

const loading = ref(false)
const submitting = ref(false)
const list = ref<Prescription[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10 })

const dialogVisible = ref(false)
const action = ref<'APPROVED' | 'REJECTED'>('APPROVED')
const reason = ref('')
const target = ref<Prescription | null>(null)

async function load() {
  loading.value = true
  try {
    const page = await listPrescriptions({ page: query.page, pageSize: query.pageSize, status: 'SUBMITTED' })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function openReview(row: Prescription, a: 'APPROVED' | 'REJECTED') {
  target.value = row
  action.value = a
  reason.value = ''
  dialogVisible.value = true
}

async function onSubmit() {
  if (!target.value) return
  if (action.value === 'REJECTED' && !reason.value.trim()) {
    ElMessage.warning('驳回时必须填写理由')
    return
  }
  submitting.value = true
  try {
    await reviewPrescription(target.value.id, { action: action.value, reason: reason.value })
    ElMessage.success(action.value === 'APPROVED' ? '已审核通过' : '已驳回')
    dialogVisible.value = false
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    submitting.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.desk-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
.dialog-rx {
  margin-bottom: 12px;
  color: #606266;
}
</style>
