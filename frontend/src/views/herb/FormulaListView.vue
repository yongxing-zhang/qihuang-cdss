<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model="query.keyword" placeholder="搜索方名" clearable style="width: 220px" @keyup.enter="load" @clear="load" />
        <el-input v-model="query.syndromeCode" placeholder="证型编码（如 GXB_004）" clearable style="width: 220px" @keyup.enter="load" @clear="load" />
        <el-button type="primary" @click="load">查询</el-button>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="name" label="方名" width="140" />
      <el-table-column prop="sourceClassic" label="出处" min-width="180" show-overflow-tooltip />
      <el-table-column label="组成" min-width="220">
        <template #default="{ row }">
          {{ (row.composition ?? []).map((c: any) => c.herbName).join('、') }}
        </template>
      </el-table-column>
      <el-table-column prop="functions" label="功效" min-width="150" show-overflow-tooltip />
      <el-table-column label="操作" width="100" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDetail(row)">详情</el-button>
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

    <el-drawer v-model="drawerVisible" title="方剂详情" size="460px">
      <template v-if="current">
        <el-descriptions :column="1" border size="small">
          <el-descriptions-item label="方名">{{ current.name }}</el-descriptions-item>
          <el-descriptions-item label="出处">{{ current.sourceClassic }}</el-descriptions-item>
          <el-descriptions-item label="功效">{{ current.functions }}</el-descriptions-item>
          <el-descriptions-item label="主治">{{ current.indications }}</el-descriptions-item>
          <el-descriptions-item label="煎服法">{{ current.decoction }}</el-descriptions-item>
          <el-descriptions-item label="禁忌">{{ current.contraindications }}</el-descriptions-item>
        </el-descriptions>
        <div class="comp-title">组成</div>
        <el-table :data="current.composition ?? []" size="small" border>
          <el-table-column prop="herbName" label="中药" />
          <el-table-column prop="dosageGram" label="剂量(g)" width="100" align="right" />
        </el-table>
      </template>
    </el-drawer>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { listFormulas } from '@/api/herb'
import type { Formula } from '@/types'

const loading = ref(false)
const list = ref<Formula[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '', syndromeCode: '' })

const drawerVisible = ref(false)
const current = ref<Formula | null>(null)

async function load() {
  loading.value = true
  try {
    const page = await listFormulas({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      syndromeCode: query.syndromeCode || undefined,
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function openDetail(row: Formula) {
  current.value = row
  drawerVisible.value = true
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
.comp-title {
  font-weight: 600;
  margin: 14px 0 8px;
}
</style>
