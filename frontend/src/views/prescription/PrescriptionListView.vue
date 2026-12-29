<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-select v-model="query.status" placeholder="处方状态" clearable style="width: 150px" @change="load">
          <el-option v-for="(label, key) in PrescriptionStatusLabels" :key="key" :label="label" :value="key" />
        </el-select>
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

    <el-table v-loading="loading" :data="list" border @row-click="(row: Prescription) => $router.push(`/prescriptions/${row.id}`)" row-class-name="clickable">
      <el-table-column prop="prescriptionNo" label="处方号" width="170" />
      <el-table-column prop="patientName" label="患者" width="100" />
      <el-table-column prop="syndromeName" label="证型" width="110" />
      <el-table-column prop="summary" label="治法" min-width="160" show-overflow-tooltip />
      <el-table-column label="状态" width="100" align="center">
        <template #default="{ row }">
          <StatusTag :status="row.status" kind="prescription" />
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="170" />
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click.stop="$router.push(`/prescriptions/${row.id}`)">详情</el-button>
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
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { listPrescriptions } from '@/api/prescription'
import { PrescriptionStatusLabels, type Prescription } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const loading = ref(false)
const list = ref<Prescription[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, status: '' })
const dateRange = ref<[string, string] | null>(null)

async function load() {
  loading.value = true
  try {
    const page = await listPrescriptions({
      page: query.page,
      pageSize: query.pageSize,
      status: (query.status || undefined) as any,
      dateRange: dateRange.value ?? undefined,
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
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
:deep(.clickable) {
  cursor: pointer;
}
</style>
