<template>
  <el-tag :type="tagType" size="small">{{ label }}</el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  FollowUpStatusLabels,
  PrescriptionStatusLabels,
  PrescriptionStatusTagTypes,
  ReviewLevelLabels,
  ReviewLevelTagTypes,
  VectorStatusLabels,
  VectorStatusTagTypes,
} from '@/types'

const props = defineProps<{
  status: string
  kind?: 'prescription' | 'vector' | 'review' | 'followup'
}>()

const label = computed(() => {
  const s = props.status
  switch (props.kind ?? 'prescription') {
    case 'vector':
      return VectorStatusLabels[s as keyof typeof VectorStatusLabels] ?? s
    case 'review':
      return ReviewLevelLabels[s as keyof typeof ReviewLevelLabels] ?? s
    case 'followup':
      return FollowUpStatusLabels[s] ?? s
    default:
      return PrescriptionStatusLabels[s as keyof typeof PrescriptionStatusLabels] ?? s
  }
})

const tagType = computed<any>(() => {
  const s = props.status
  switch (props.kind ?? 'prescription') {
    case 'vector':
      return VectorStatusTagTypes[s as keyof typeof VectorStatusTagTypes] ?? 'info'
    case 'review':
      return ReviewLevelTagTypes[s as keyof typeof ReviewLevelTagTypes] ?? 'info'
    case 'followup':
      return s === 'DONE' ? 'success' : s === 'EXPIRED' ? 'danger' : 'warning'
    default:
      return PrescriptionStatusTagTypes[s as keyof typeof PrescriptionStatusTagTypes] ?? 'info'
  }
})
</script>
