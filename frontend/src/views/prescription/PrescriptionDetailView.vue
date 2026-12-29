<template>
  <div v-loading="loading">
    <el-page-header content="处方详情" @back="$router.back()" class="page-header" />

    <el-card v-if="rx" shadow="never" class="detail-card">
      <div class="head-line">
        <div>
          <span class="rx-no">{{ rx.prescriptionNo }}</span>
          <StatusTag :status="rx.status" kind="prescription" />
        </div>
        <div v-if="canReview || canDispense" class="head-actions">
          <el-button v-if="canDispense" type="primary" @click="onDispense">发药</el-button>
          <el-button v-if="canReview" type="success" @click="reviewAction = 'APPROVED'; reviewVisible = true">审核通过</el-button>
          <el-button v-if="canReview" type="danger" @click="reviewAction = 'REJECTED'; reviewVisible = true">驳回</el-button>
        </div>
      </div>

      <el-descriptions :column="3" border size="small" class="desc">
        <el-descriptions-item label="患者">{{ rx.patientName }}</el-descriptions-item>
        <el-descriptions-item label="开方医生">{{ rx.doctorName }}</el-descriptions-item>
        <el-descriptions-item label="证型">{{ rx.syndromeName }}（{{ rx.syndromeCode }}）</el-descriptions-item>
        <el-descriptions-item label="治法摘要" :span="3">{{ rx.summary }}</el-descriptions-item>
      </el-descriptions>

      <div class="section-title">处方明细</div>
      <el-table :data="rx.items" size="small" border>
        <el-table-column prop="herbName" label="中药" />
        <el-table-column prop="dosageGram" label="剂量" width="100">
          <template #default="{ row }">{{ row.dosageGram }}{{ row.unit }}</template>
        </el-table-column>
        <el-table-column prop="usage" label="用法" />
      </el-table>

      <div class="section-title">流转时间线</div>
      <el-timeline>
        <el-timeline-item :timestamp="rx.createdAt" type="primary">创建草稿</el-timeline-item>
        <el-timeline-item v-if="rx.submittedAt" :timestamp="rx.submittedAt" type="warning">提交审方（双通道）</el-timeline-item>
        <el-timeline-item v-if="rx.reviewedAt" :timestamp="rx.reviewedAt" :type="rx.status === 'APPROVED' || rx.status === 'DISPENSED' ? 'success' : 'danger'">
          {{ rx.status === 'REJECTED' ? '审方驳回' : '药师审核通过' }}
        </el-timeline-item>
        <el-timeline-item v-if="rx.dispensedAt" :timestamp="rx.dispensedAt" type="success">已发药</el-timeline-item>
      </el-timeline>

      <div class="section-title">审方记录</div>
      <el-table :data="reviews" size="small" border>
        <el-table-column label="通道" width="110">
          <template #default="{ row }">{{ ReviewChannelLabels[row.channel as ReviewChannel] ?? row.channel }}</template>
        </el-table-column>
        <el-table-column label="级别" width="90" align="center">
          <template #default="{ row }">
            <StatusTag :status="row.level" kind="review" />
          </template>
        </el-table-column>
        <el-table-column prop="ruleCode" label="规则编号" width="150" />
        <el-table-column prop="message" label="说明" />
        <el-table-column prop="evidence" label="依据" width="160" />
        <el-table-column prop="reviewerName" label="审核人" width="100" />
        <el-table-column prop="createdAt" label="时间" width="170" />
      </el-table>
    </el-card>

    <!-- 审核对话框 -->
    <el-dialog v-model="reviewVisible" :title="reviewAction === 'APPROVED' ? '审核通过' : '驳回处方'" width="460px">
      <el-form label-width="70px">
        <el-form-item label="理由" :required="reviewAction === 'REJECTED'">
          <el-input v-model="reviewReason" type="textarea" :rows="3" placeholder="驳回时必填理由，通过可留空" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="reviewVisible = false">取消</el-button>
        <el-button :type="reviewAction === 'APPROVED' ? 'success' : 'danger'" :loading="reviewing" @click="onReview">
          确认{{ reviewAction === 'APPROVED' ? '通过' : '驳回' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { dispensePrescription, getPrescription, listReviews, reviewPrescription } from '@/api/prescription'
import { useAuthStore } from '@/stores/auth'
import { ReviewChannelLabels, type Prescription, type ReviewChannel, type ReviewRecord } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const route = useRoute()
const auth = useAuthStore()
const id = Number(route.params.id)

const loading = ref(false)
const reviewing = ref(false)
const rx = ref<Prescription | null>(null)
const reviews = ref<ReviewRecord[]>([])

const reviewVisible = ref(false)
const reviewAction = ref<'APPROVED' | 'REJECTED'>('APPROVED')
const reviewReason = ref('')

const isPharmacist = computed(() => auth.role === 'PHARMACIST' || auth.role === 'ADMIN')
const canReview = computed(() => isPharmacist.value && rx.value?.status === 'SUBMITTED')
const canDispense = computed(() => isPharmacist.value && rx.value?.status === 'APPROVED')

async function load() {
  loading.value = true
  try {
    rx.value = await getPrescription(id)
    reviews.value = await listReviews(id)
  } finally {
    loading.value = false
  }
}

async function onReview() {
  if (reviewAction.value === 'REJECTED' && !reviewReason.value.trim()) {
    ElMessage.warning('驳回时必须填写理由')
    return
  }
  reviewing.value = true
  try {
    rx.value = await reviewPrescription(id, { action: reviewAction.value, reason: reviewReason.value })
    ElMessage.success(reviewAction.value === 'APPROVED' ? '已审核通过' : '已驳回')
    reviewVisible.value = false
    reviewReason.value = ''
    reviews.value = await listReviews(id)
  } catch {
    /* 拦截器已提示 */
  } finally {
    reviewing.value = false
  }
}

async function onDispense() {
  await ElMessageBox.confirm('确认该处方已发药？', '提示', { type: 'warning' })
  rx.value = await dispensePrescription(id)
  ElMessage.success('已标记发药')
  reviews.value = await listReviews(id)
}

onMounted(load)
</script>

<style scoped>
.page-header {
  margin-bottom: 14px;
}
.detail-card {
  padding: 6px;
}
.head-line {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}
.rx-no {
  font-size: 17px;
  font-weight: 700;
  margin-right: 10px;
}
.head-actions {
  display: flex;
  gap: 10px;
}
.desc {
  margin-bottom: 8px;
}
.section-title {
  font-weight: 600;
  color: #303133;
  margin: 16px 0 8px;
}
</style>
