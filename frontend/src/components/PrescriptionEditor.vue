<template>
  <div class="rx-editor">
    <el-alert v-if="readonly" :closable="false" type="warning"
      :title="`当前处方状态为「${initial ? PrescriptionStatusLabels[initial.status] : ''}」，不可编辑`" class="tip" />
    <el-alert v-else-if="initial?.status === 'REJECTED'" :closable="false" type="error"
      title="处方已被审方拦截驳回，请修改配伍/剂量后重新提交" class="tip" />

    <div class="rx-head">
      <span v-if="syndrome" class="rx-syndrome">
        证型：<el-tag type="success" size="small">{{ syndrome.name }}（{{ syndrome.code }}）</el-tag>
      </span>
      <el-input v-model="summary" placeholder="治法摘要，如：疏肝解郁，安神定志" class="summary-input" />
    </div>

    <el-table :data="rows" size="small" border>
      <el-table-column label="中药" min-width="220">
        <template #default="{ row }">
          <el-select
            v-model="row.herbId"
            filterable
            remote
            clearable
            :remote-method="searchHerbs"
            :loading="herbLoading"
            placeholder="搜索中药"
            :disabled="readonly"
            style="width: 100%"
            @change="(v: number) => onHerbChange(row, v)"
          >
            <el-option v-for="o in herbOptions" :key="o.value" :value="o.value" :label="o.label">
              <span>{{ o.name }}</span>
              <el-tag v-if="o.toxicityLevel !== 'NONE'" :type="ToxicityTagTypes[o.toxicityLevel]" size="small" class="opt-tag">
                {{ ToxicityLabels[o.toxicityLevel] }}
              </el-tag>
            </el-option>
          </el-select>
          <div v-if="row.maxDosageGram && row.dosageGram > row.maxDosageGram" class="dose-warn">
            超过最大剂量 {{ row.maxDosageGram }}g
          </div>
        </template>
      </el-table-column>
      <el-table-column label="剂量" width="150">
        <template #default="{ row }">
          <el-input-number v-model="row.dosageGram" :min="0" :precision="1" :disabled="readonly" size="small" />
        </template>
      </el-table-column>
      <el-table-column label="单位" width="100">
        <template #default="{ row }">
          <el-select v-model="row.unit" :disabled="readonly" size="small">
            <el-option label="g" value="g" />
            <el-option label="枚" value="枚" />
            <el-option label="片" value="片" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="用法" min-width="140">
        <template #default="{ row }">
          <el-input v-model="row.usage" placeholder="如 水煎服" :disabled="readonly" size="small" />
        </template>
      </el-table-column>
      <el-table-column v-if="!readonly" label="操作" width="80" align="center">
        <template #default="{ $index }">
          <el-button link type="danger" @click="removeRow($index)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="rx-actions">
      <el-button v-if="!readonly" @click="addRow">+ 添加中药</el-button>
      <div class="rx-right">
        <el-button v-if="!readonly" type="primary" plain :loading="saving" @click="save">保存草稿</el-button>
        <el-button
          v-if="initial?.status === 'DRAFT' || initial?.status === 'REJECTED' || (!initial && rows.length)"
          type="danger"
          :loading="submitting"
          :disabled="!rows.length"
          @click="submit"
        >
          提交审方
        </el-button>
      </div>
    </div>

    <ReviewResultDialog v-model="reviewVisible" :result="reviewResult" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listHerbs } from '@/api/herb'
import {
  createPrescription,
  submitPrescription,
  updatePrescription,
} from '@/api/prescription'
import { ApiError } from '@/utils/request'
import {
  PrescriptionStatusLabels,
  ToxicityLabels,
  ToxicityTagTypes,
  type Prescription,
  type PrescriptionItem,
  type SubmitReviewResult,
  type ToxicityLevel,
} from '@/types'
import ReviewResultDialog from './ReviewResultDialog.vue'

interface EditRow {
  herbId?: number
  herbName: string
  dosageGram: number | null
  unit: string
  usage: string
  maxDosageGram?: number
  toxicityLevel?: ToxicityLevel
}

interface HerbOption {
  value: number
  name: string
  toxicityLevel: ToxicityLevel
  maxDosageGram: number
  label: string
}

const props = defineProps<{
  visitId: number
  syndrome: { code: string; name: string } | null
  initial: Prescription | null
}>()
const emit = defineEmits<{ (e: 'updated', p: Prescription): void }>()

const rows = reactive<EditRow[]>([])
const summary = ref('')
const herbOptions = ref<HerbOption[]>([])
const herbLoading = ref(false)
const saving = ref(false)
const submitting = ref(false)
const reviewVisible = ref(false)
const reviewResult = ref<SubmitReviewResult | null>(null)

// 仅 DRAFT / REJECTED 可编辑（REJECTED 由审方拦截产生，需修改后重新提交）
const readonly = computed(() =>
  !!props.initial && props.initial.status !== 'DRAFT' && props.initial.status !== 'REJECTED',
)

function syncFromInitial() {
  rows.splice(0, rows.length)
  summary.value = props.initial?.summary ?? (props.syndrome ? `${props.syndrome.name}调理` : '')
  if (props.initial?.items?.length) {
    props.initial.items.forEach((it) =>
      rows.push({ herbId: it.herbId, herbName: it.herbName, dosageGram: it.dosageGram, unit: it.unit, usage: it.usage }),
    )
  }
}

async function searchHerbs(keyword: string) {
  if (!keyword) return
  herbLoading.value = true
  try {
    const page = await listHerbs({ page: 1, pageSize: 50, keyword })
    herbOptions.value = page.list.map((h) => ({
      value: h.id,
      name: h.name,
      toxicityLevel: h.toxicityLevel,
      maxDosageGram: h.maxDosageGram,
      label: `${h.name}（最大 ${h.maxDosageGram}g）`,
    }))
  } finally {
    herbLoading.value = false
  }
}

function onHerbChange(row: EditRow, v: number) {
  const opt = herbOptions.value.find((o) => o.value === v)
  if (!opt) return
  row.herbName = opt.name
  row.maxDosageGram = opt.maxDosageGram
  row.toxicityLevel = opt.toxicityLevel
  if (!row.unit) row.unit = 'g'
  if (!row.usage) row.usage = '水煎服'
}

function addRow() {
  rows.push({ herbName: '', dosageGram: null, unit: 'g', usage: '水煎服' })
}

function removeRow(i: number) {
  rows.splice(i, 1)
}

function buildItems(): PrescriptionItem[] | null {
  const items: PrescriptionItem[] = []
  for (const r of rows) {
    if (!r.herbId || !r.herbName) {
      ElMessage.warning('请完善每味中药的选择')
      return null
    }
    if (r.dosageGram == null || r.dosageGram <= 0) {
      ElMessage.warning(`请填写「${r.herbName}」的有效剂量`)
      return null
    }
    items.push({
      herbId: r.herbId,
      herbName: r.herbName,
      dosageGram: r.dosageGram,
      unit: r.unit || 'g',
      usage: r.usage || '水煎服',
    })
  }
  return items
}

async function save(): Promise<Prescription | null> {
  const items = buildItems()
  if (!items) return null
  saving.value = true
  try {
    let p: Prescription
    if (props.initial?.id) {
      p = await updatePrescription(props.initial.id, { items, summary: summary.value })
    } else {
      if (!props.syndrome) {
        ElMessage.warning('缺少证型信息，请先完成辨证')
        return null
      }
      p = await createPrescription({
        visitId: props.visitId,
        syndromeCode: props.syndrome.code,
        syndromeName: props.syndrome.name,
        items,
        summary: summary.value,
      })
    }
    ElMessage.success(`处方已保存（${p.prescriptionNo}）`)
    emit('updated', p)
    syncFromInitial()
    return p
  } catch {
    return null
  } finally {
    saving.value = false
  }
}

async function submit() {
  submitting.value = true
  try {
    let current = props.initial
    if (!current?.id) {
      current = await save()
      if (!current) return
    }
    const result = await submitPrescription(current.id)
    reviewResult.value = result
    reviewVisible.value = true
    emit('updated', { ...current, status: result.status })
  } catch (e) {
    if (e instanceof ApiError && e.code === 60001) {
      const data = e.data as SubmitReviewResult
      reviewResult.value = { status: data?.status ?? 'REJECTED', reviews: data?.reviews ?? [] }
      reviewVisible.value = true
      if (props.initial) emit('updated', { ...props.initial, status: 'REJECTED' })
    }
  } finally {
    submitting.value = false
  }
}

onMounted(syncFromInitial)
</script>

<style scoped>
.tip {
  margin-bottom: 12px;
}
.rx-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.summary-input {
  flex: 1;
}
.opt-tag {
  margin-left: 8px;
}
.dose-warn {
  color: #f56c6c;
  font-size: 12px;
  line-height: 1.4;
}
.rx-actions {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.rx-right {
  display: flex;
  gap: 10px;
}
</style>
