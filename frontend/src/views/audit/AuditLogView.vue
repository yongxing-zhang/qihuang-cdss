<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model.number="query.userId" placeholder="用户 ID" clearable style="width: 130px" @keyup.enter="load" @clear="load" />
        <el-select v-model="query.module" placeholder="模块" clearable style="width: 150px" @change="load">
          <el-option v-for="m in MODULES" :key="m" :label="m" :value="m" />
        </el-select>
        <el-input v-model="query.action" placeholder="动作（如 SUBMIT）" clearable style="width: 180px" @keyup.enter="load" @clear="load" />
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px"
          @change="load"
        />
        <el-button type="primary" @click="load">查询</el-button>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="username" label="操作人" width="110" />
      <el-table-column prop="module" label="模块" width="130" />
      <el-table-column prop="action" label="动作" width="120" />
      <el-table-column prop="detailJson" label="明细" min-width="220" show-overflow-tooltip />
      <el-table-column prop="ip" label="IP" width="140" />
      <el-table-column prop="durationMs" label="耗时(ms)" width="100" align="right" />
      <el-table-column prop="createdAt" label="时间" width="170" />
    </el-table>

    <el-pagination
      class="pager"
      layout="total, prev, pager, next"
      :total="total"
      :page-size="query.pageSize"
      :current-page="query.page"
      @current-change="(p: number) => { query.page = p; load() }"
    />
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { listAuditLogs } from '@/api/audit'
import type { AuditLog } from '@/types'

const MODULES = ['AUTH', 'PATIENT', 'VISIT', 'SYNDROME', 'PRESCRIPTION', 'KNOWLEDGE', 'CASE', 'RULE', 'USER', 'FOLLOWUP', 'EVAL']

const loading = ref(false)
const list = ref<AuditLog[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, userId: undefined as number | undefined, module: '', action: '' })
const dateRange = ref<[string, string] | null>(null)

async function load() {
  loading.value = true
  try {
    const page = await listAuditLogs({
      page: query.page,
      pageSize: query.pageSize,
      userId: query.userId || undefined,
      module: query.module || undefined,
      action: query.action || undefined,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1],
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.toolbar {
  margin-bottom: 14px;
}
.filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
