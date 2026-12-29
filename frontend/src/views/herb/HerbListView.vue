<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model="query.keyword" placeholder="搜索药名/拼音" clearable style="width: 220px" @keyup.enter="load" @clear="load" />
        <el-select v-model="query.toxicityLevel" placeholder="毒性" clearable style="width: 140px" @change="load">
          <el-option v-for="(label, key) in ToxicityLabels" :key="key" :label="label" :value="key" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
      </div>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="name" label="药名" width="120" />
      <el-table-column prop="pinyin" label="拼音" width="120" />
      <el-table-column prop="propertyTaste" label="性味归经" min-width="160" show-overflow-tooltip />
      <el-table-column label="毒性" width="90" align="center">
        <template #default="{ row }">
          <el-tag :type="ToxicityTagTypes[row.toxicityLevel as ToxicityLevel]" size="small">
            {{ ToxicityLabels[row.toxicityLevel as ToxicityLevel] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="maxDosageGram" label="最大剂量(g)" width="110" align="right" />
      <el-table-column prop="contraindications" label="禁忌" min-width="160" show-overflow-tooltip />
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

    <el-drawer v-model="drawerVisible" title="中药详情" size="420px">
      <el-descriptions v-if="current" :column="1" border size="small">
        <el-descriptions-item label="药名">{{ current.name }}</el-descriptions-item>
        <el-descriptions-item label="性味归经">{{ current.propertyTaste }}</el-descriptions-item>
        <el-descriptions-item label="毒性">{{ ToxicityLabels[current.toxicityLevel] }}</el-descriptions-item>
        <el-descriptions-item label="最大剂量">{{ current.maxDosageGram }}g</el-descriptions-item>
        <el-descriptions-item label="功效">{{ current.functions }}</el-descriptions-item>
        <el-descriptions-item label="禁忌">{{ current.contraindications }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { listHerbs } from '@/api/herb'
import { ToxicityLabels, ToxicityTagTypes, type Herb, type ToxicityLevel } from '@/types'

const loading = ref(false)
const list = ref<Herb[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '', toxicityLevel: '' })

const drawerVisible = ref(false)
const current = ref<Herb | null>(null)

async function load() {
  loading.value = true
  try {
    const page = await listHerbs({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      toxicityLevel: (query.toxicityLevel || undefined) as ToxicityLevel | undefined,
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function openDetail(row: Herb) {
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
</style>
