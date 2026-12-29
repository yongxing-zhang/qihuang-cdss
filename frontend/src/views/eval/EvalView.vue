<template>
  <div>
    <el-card shadow="never" class="block">
      <template #header>
        <div class="card-head">
          <span>评测集</span>
          <el-button size="small" type="primary" @click="datasetVisible = true">新建评测集</el-button>
        </div>
      </template>
      <el-table v-loading="dsLoading" :data="datasets" size="small" border>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="name" label="名称" min-width="160" />
        <el-table-column prop="description" label="描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="创建时间" width="170" />
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openImport(row)">导入用例</el-button>
            <el-button link type="primary" @click="openRun(row)">运行回归</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card shadow="never">
      <template #header>
        <div class="card-head">
          <span>回归记录</span>
          <el-button size="small" @click="loadRuns">刷新</el-button>
        </div>
      </template>
      <el-table v-loading="runLoading" :data="runs" size="small" border>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="datasetId" label="评测集" width="90" />
        <el-table-column prop="model" label="模型" width="150" />
        <el-table-column prop="promptVersion" label="提示词版本" width="130" />
        <el-table-column prop="status" label="状态" width="110" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'DONE' ? 'success' : 'warning'" size="small">
              {{ row.status === 'DONE' ? '完成' : '运行中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="准确率" width="100" align="center">
          <template #default="{ row }">{{ row.accuracy != null ? (row.accuracy * 100).toFixed(1) + '%' : '—' }}</template>
        </el-table-column>
        <el-table-column prop="createdAt" label="触发时间" width="170" />
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'DONE'" link type="primary" @click="openReport(row)">查看报告</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="pager"
        layout="total, prev, pager, next"
        :total="runTotal"
        :page-size="runQuery.pageSize"
        :current-page="runQuery.page"
        @current-change="(p: number) => { runQuery.page = p; loadRuns() }"
      />
    </el-card>

    <!-- 新建评测集 -->
    <el-dialog v-model="datasetVisible" title="新建评测集" width="420px">
      <el-form label-width="70px">
        <el-form-item label="名称" required>
          <el-input v-model="dsForm.name" placeholder="如：辨证回归集 v1" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="dsForm.description" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="datasetVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onCreateDataset">保存</el-button>
      </template>
    </el-dialog>

    <!-- 导入用例 -->
    <el-dialog v-model="importVisible" title="导入评测用例（JSON）" width="640px">
      <el-alert type="warning" :closable="false" class="import-tip" :title="importTipText" />
      <el-input v-model="importJson" type="textarea" :rows="10" placeholder='[{"symptom": "…", "expectedSyndromeCode": "…"}]' />
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onImport">导入</el-button>
      </template>
    </el-dialog>

    <!-- 运行回归 -->
    <el-dialog v-model="runVisible" title="触发回归" width="440px">
      <el-form label-width="90px">
        <el-form-item label="模型" required>
          <el-input v-model="runForm.model" placeholder="如 deepseek-v3" />
        </el-form-item>
        <el-form-item label="提示词版本" required>
          <el-input v-model="runForm.promptVersion" placeholder="如 syndrome-v3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="runVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onRun">开始回归</el-button>
      </template>
    </el-dialog>

    <!-- 报告 -->
    <el-dialog v-model="reportVisible" title="回归报告" width="720px">
      <template v-if="report">
        <el-descriptions :column="3" border size="small" class="report-desc">
          <el-descriptions-item label="整体准确率">
            <b style="color: #409eff">{{ (report.accuracy * 100).toFixed(1) }}%</b>
          </el-descriptions-item>
          <el-descriptions-item label="耗时">{{ report.durationSec }}s</el-descriptions-item>
          <el-descriptions-item label="成本">¥{{ report.costYuan.toFixed(2) }}</el-descriptions-item>
        </el-descriptions>
        <div class="report-title">各证型命中明细</div>
        <el-table :data="report.perLabel" size="small" border>
          <el-table-column prop="syndromeCode" label="证型编码" />
          <el-table-column prop="total" label="用例数" width="90" align="center" />
          <el-table-column prop="correct" label="命中" width="90" align="center" />
          <el-table-column label="命中率" width="100" align="center">
            <template #default="{ row }">{{ row.total ? ((row.correct / row.total) * 100).toFixed(1) + '%' : '—' }}</template>
          </el-table-column>
        </el-table>
        <div v-if="report.failures?.length" class="report-title">失败用例</div>
        <el-table v-if="report.failures?.length" :data="report.failures" size="small" border>
          <el-table-column prop="symptom" label="症状" min-width="200" show-overflow-tooltip />
          <el-table-column prop="expected" label="标准证型" width="120" />
          <el-table-column prop="actual" label="模型输出" width="120" />
        </el-table>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createDataset, getEvalRun, importDatasetCases, listDatasets, listRuns, triggerEvalRun } from '@/api/eval'
import type { EvalDataset, EvalReport, EvalRun } from '@/types'

const dsLoading = ref(false)
const runLoading = ref(false)
const saving = ref(false)
const datasets = ref<EvalDataset[]>([])
const runs = ref<EvalRun[]>([])
const runTotal = ref(0)
const runQuery = reactive({ page: 1, pageSize: 10 })

const datasetVisible = ref(false)
const dsForm = reactive({ name: '', description: '' })

const importVisible = ref(false)
const importTarget = ref<EvalDataset | null>(null)
const importJson = ref('')

const runVisible = ref(false)
const runTarget = ref<EvalDataset | null>(null)
const runForm = reactive({ model: 'deepseek-v3', promptVersion: '' })

const reportVisible = ref(false)
const report = ref<EvalReport | null>(null)

const importTipText = '用例格式：[{ "symptom": "症状描述", "expectedSyndromeCode": "标准证型编码" }]；测试集严禁来自已入库的 RAG 语料（防泄漏）。'

async function loadDatasets() {
  dsLoading.value = true
  try {
    datasets.value = await listDatasets()
  } finally {
    dsLoading.value = false
  }
}

async function loadRuns() {
  runLoading.value = true
  try {
    const page = await listRuns({ page: runQuery.page, pageSize: runQuery.pageSize })
    runs.value = page.list
    runTotal.value = page.total
  } finally {
    runLoading.value = false
  }
}

async function onCreateDataset() {
  if (!dsForm.name.trim()) {
    ElMessage.warning('请填写名称')
    return
  }
  saving.value = true
  try {
    await createDataset({ name: dsForm.name, description: dsForm.description })
    ElMessage.success('评测集已创建')
    datasetVisible.value = false
    Object.assign(dsForm, { name: '', description: '' })
    loadDatasets()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

function openImport(row: EvalDataset) {
  importTarget.value = row
  importJson.value = ''
  importVisible.value = true
}

async function onImport() {
  if (!importTarget.value) return
  let cases: { symptom: string; expectedSyndromeCode: string }[]
  try {
    cases = JSON.parse(importJson.value)
    if (!Array.isArray(cases)) throw new Error('not array')
  } catch {
    ElMessage.error('JSON 格式不正确，应为数组')
    return
  }
  saving.value = true
  try {
    await importDatasetCases(importTarget.value.id, cases)
    ElMessage.success(`已导入 ${cases.length} 条用例`)
    importVisible.value = false
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

function openRun(row: EvalDataset) {
  runTarget.value = row
  runForm.promptVersion = ''
  runVisible.value = true
}

async function onRun() {
  if (!runTarget.value || !runForm.model.trim() || !runForm.promptVersion.trim()) {
    ElMessage.warning('请填写模型与提示词版本')
    return
  }
  saving.value = true
  try {
    await triggerEvalRun({ datasetId: runTarget.value.id, model: runForm.model, promptVersion: runForm.promptVersion })
    ElMessage.success('回归已触发（异步执行）')
    runVisible.value = false
    loadRuns()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function openReport(row: EvalRun) {
  report.value = await getEvalRun(row.id)
  reportVisible.value = true
}

onMounted(() => {
  loadDatasets()
  loadRuns()
})
</script>

<style scoped>
.block {
  margin-bottom: 14px;
}
.card-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
.import-tip {
  margin-bottom: 10px;
}
.report-desc {
  margin-bottom: 12px;
}
.report-title {
  font-weight: 600;
  margin: 14px 0 8px;
}
</style>
