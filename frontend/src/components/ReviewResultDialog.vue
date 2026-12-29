<template>
  <el-dialog
    :model-value="modelValue"
    title="审方结果"
    width="680px"
    :close-on-click-modal="false"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-result
      v-if="result"
      :icon="blocked ? 'error' : 'success'"
      :title="blocked ? '审方未通过' : '已提交，等待药师审核'"
      :sub-title="subTitle"
    >
      <template #extra>
        <el-table :data="result.reviews" size="small" border>
          <el-table-column label="通道" width="110">
            <template #default="{ row }">{{ ReviewChannelLabels[row.channel as ReviewChannel] ?? row.channel }}</template>
          </el-table-column>
          <el-table-column label="规则编号" prop="ruleCode" width="140" />
          <el-table-column label="级别" width="90">
            <template #default="{ row }">
              <StatusTag :status="row.level" kind="review" />
            </template>
          </el-table-column>
          <el-table-column prop="message" label="说明" />
          <el-table-column prop="evidence" label="依据" width="150" />
        </el-table>
      </template>
    </el-result>
    <template #footer>
      <el-button type="primary" @click="emit('update:modelValue', false)">知道了</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ReviewChannelLabels, type ReviewChannel, type SubmitReviewResult } from '@/types'
import StatusTag from './StatusTag.vue'

const props = defineProps<{ modelValue: boolean; result: SubmitReviewResult | null }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()

const blocked = computed(() => props.result?.status === 'REJECTED')

const subTitle = computed(() => {
  const r = props.result
  if (!r) return ''
  const blocks = r.reviews.filter((x) => x.level === 'BLOCK').length
  const warns = r.reviews.filter((x) => x.level === 'WARN').length
  if (blocked) return `${blocks} 条规则拦截，请修改处方后重新提交`
  if (warns) return `存在 ${warns} 条警示建议，已进入药师审核队列`
  return '硬规则与 AI 软审方均通过，已进入药师审核队列'
})
</script>
