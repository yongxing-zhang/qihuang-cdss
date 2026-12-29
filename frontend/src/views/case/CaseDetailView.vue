<template>
  <div v-loading="loading">
    <el-page-header content="医案详情" @back="$router.back()" class="page-header" />

    <el-card v-if="record" shadow="never">
      <div class="head-line">
        <span class="title">{{ record.title }}</span>
        <StatusTag :status="record.vectorStatus" kind="vector" />
      </div>
      <el-descriptions :column="3" border size="small" class="desc">
        <el-descriptions-item label="来源">{{ record.source || '—' }}</el-descriptions-item>
        <el-descriptions-item label="证型">{{ record.syndrome || '—' }}</el-descriptions-item>
        <el-descriptions-item label="用方">{{ record.formula || '—' }}</el-descriptions-item>
        <el-descriptions-item label="症状摘要" :span="3">{{ record.symptoms }}</el-descriptions-item>
      </el-descriptions>

      <div class="section-title">医案全文</div>
      <div class="content-md">{{ record.contentMd }}</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { getCase } from '@/api/case'
import type { CaseRecord } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const route = useRoute()
const id = Number(route.params.id)
const loading = ref(false)
const record = ref<CaseRecord | null>(null)

onMounted(async () => {
  loading.value = true
  try {
    record.value = await getCase(id)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.page-header {
  margin-bottom: 14px;
}
.head-line {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.title {
  font-size: 17px;
  font-weight: 700;
}
.desc {
  margin-bottom: 8px;
}
.section-title {
  font-weight: 600;
  color: #303133;
  margin: 16px 0 8px;
}
.content-md {
  white-space: pre-wrap;
  line-height: 1.9;
  color: #303133;
  background: #fafafa;
  border-radius: 6px;
  padding: 16px;
}
</style>
