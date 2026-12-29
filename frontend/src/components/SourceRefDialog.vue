<template>
  <el-dialog :model-value="modelValue" title="典籍原文引用" width="640px" @update:model-value="emit('update:modelValue', $event)">
    <div v-for="(ref, i) in refs" :key="ref.refId + i" class="ref-item">
      <div class="ref-head">
        <el-tag size="small" type="info">{{ ref.docType === 'CLASSIC' ? '典籍' : ref.docType }}</el-tag>
        <span class="ref-title">{{ ref.sourceTitle }}</span>
        <span v-if="ref.chapter" class="ref-chapter">{{ ref.chapter }}</span>
      </div>
      <div class="ref-snippet">{{ ref.snippet }}</div>
    </div>
  </el-dialog>
</template>

<script setup lang="ts">
import type { SourceRef } from '@/types'

defineProps<{ modelValue: boolean; refs: SourceRef[] }>()
const emit = defineEmits<{ (e: 'update:modelValue', v: boolean): void }>()
</script>

<style scoped>
.ref-item {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 12px;
  margin-bottom: 10px;
  background: #fafafa;
}
.ref-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}
.ref-title {
  font-weight: 600;
  color: #303133;
}
.ref-chapter {
  color: #909399;
  font-size: 13px;
}
.ref-snippet {
  color: #606266;
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
}
</style>
