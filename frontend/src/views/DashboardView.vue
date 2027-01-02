<template>
  <div>
    <el-row :gutter="16">
      <el-col v-for="c in cards" :key="c.label" :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-inner">
            <div class="stat-icon" :style="{ background: c.color }">
              <el-icon :size="24" color="#fff"><component :is="c.icon" /></el-icon>
            </div>
            <div>
              <div class="stat-value">{{ c.value }}</div>
              <div class="stat-label">{{ c.label }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="charts-row">
      <el-col :span="14">
        <el-card shadow="never">
          <template #header>近 7 日接诊趋势</template>
          <div ref="chartRef" class="chart"></div>
        </el-card>
      </el-col>
      <el-col :span="10">
        <el-card shadow="never">
          <template #header>证型分布（近 30 日）</template>
          <el-table :data="summary?.syndromeStats ?? []" size="small">
            <el-table-column prop="name" label="证型" />
            <el-table-column prop="count" label="次数" width="90" align="right">
              <template #default="{ row }">
                <el-tag size="small">{{ row.count }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-if="!summary?.syndromeStats?.length" description="暂无数据" :image-size="60" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import * as echarts from 'echarts'
import { getDashboardSummary } from '@/api/dashboard'
import type { DashboardSummary } from '@/types'

const summary = ref<DashboardSummary | null>(null)
const chartRef = ref<HTMLDivElement>()
let chart: echarts.ECharts | null = null

const cards = computed(() => [
  { label: '今日接诊', value: summary.value?.todayVisits ?? 0, icon: 'Notebook', color: '#409eff' },
  { label: '待审处方', value: summary.value?.pendingReviews ?? 0, icon: 'Checked', color: '#e6a23c' },
  { label: '今日处方', value: summary.value?.todayPrescriptions ?? 0, icon: 'Document', color: '#67c23a' },
  { label: '患者总数', value: summary.value?.patientTotal ?? 0, icon: 'User', color: '#909399' },
])

function renderChart() {
  const trend = summary.value?.weekTrend ?? []
  if (!chartRef.value) return
  chart = chart || echarts.init(chartRef.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 30, bottom: 30 },
    xAxis: { type: 'category', data: trend.map((t) => t.date) },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      {
        name: '接诊数',
        type: 'line',
        smooth: true,
        data: trend.map((t) => t.visits),
        areaStyle: { opacity: 0.15 },
        itemStyle: { color: '#409eff' },
      },
    ],
  })
}

function onResize() {
  chart?.resize()
}

onMounted(async () => {
  try {
    summary.value = await getDashboardSummary()
  } catch {
    // 首页统计接口属于后续里程碑能力，当前未实现时保持空态
    summary.value = null
  }
  await nextTick()
  renderChart()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.stat-card {
  margin-bottom: 16px;
}
.stat-inner {
  display: flex;
  align-items: center;
  gap: 14px;
}
.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
}
.stat-label {
  font-size: 13px;
  color: #909399;
}
.charts-row {
  margin-top: 4px;
}
.chart {
  height: 300px;
}
</style>
