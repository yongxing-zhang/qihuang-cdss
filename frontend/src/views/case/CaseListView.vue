<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model="query.keyword" placeholder="搜索医案标题/症状（ES 全文检索）" clearable style="width: 320px" @keyup.enter="load" @clear="load">
          <template #append>
            <el-button @click="load">搜索</el-button>
          </template>
        </el-input>
        <el-button @click="similarVisible = true">相似医案检索（AI）</el-button>
      </div>
      <el-button type="primary" @click="openCreate">录入医案</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border @row-click="(row: CaseRecord) => $router.push(`/cases/${row.id}`)" row-class-name="clickable">
      <el-table-column prop="title" label="标题" min-width="200" show-overflow-tooltip />
      <el-table-column prop="source" label="来源" width="160" show-overflow-tooltip />
      <el-table-column prop="syndrome" label="证型" width="130" show-overflow-tooltip />
      <el-table-column prop="formula" label="用方" width="150" show-overflow-tooltip />
      <el-table-column label="向量状态" width="110" align="center">
        <template #default="{ row }">
          <StatusTag :status="row.vectorStatus" kind="vector" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="130" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click.stop="$router.push(`/cases/${row.id}`)">详情</el-button>
          <el-button v-if="row.vectorStatus !== 'VECTORIZED'" link type="primary" @click.stop="onVectorize(row)">向量化</el-button>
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

    <!-- 录入医案 -->
    <el-dialog v-model="createVisible" title="录入医案" width="600px">
      <el-form label-width="80px">
        <el-form-item label="标题" required>
          <el-input v-model="form.title" placeholder="如：不寐医案一则" />
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="form.source" placeholder="如：本机构 / 《临证指南医案》" />
        </el-form-item>
        <el-form-item label="症状">
          <el-input v-model="form.symptoms" placeholder="如：失眠、心悸、易怒" />
        </el-form-item>
        <el-form-item label="证型">
          <el-input v-model="form.syndrome" placeholder="如：肝气郁结" />
        </el-form-item>
        <el-form-item label="用方">
          <el-input v-model="form.formula" placeholder="如：逍遥散加减" />
        </el-form-item>
        <el-form-item label="医案全文" required>
          <el-input v-model="form.contentMd" type="textarea" :rows="8" placeholder="Markdown 全文（入库前请脱敏：去除姓名/电话）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onCreate">保存</el-button>
      </template>
    </el-dialog>

    <!-- 相似医案检索 -->
    <el-dialog v-model="similarVisible" title="相似医案检索（向量召回）" width="560px">
      <div class="similar-search">
        <el-input v-model="similarQuery" placeholder="描述症状，如：失眠 心悸 易怒" @keyup.enter="onSimilar" />
        <el-button type="primary" :loading="similarLoading" @click="onSimilar">检索</el-button>
      </div>
      <el-empty v-if="!hits.length" description="输入症状后检索相似医案" :image-size="60" />
      <div v-for="h in hits" :key="h.caseId" class="hit-item" @click="goCase(h.caseId)">
        <div class="hit-head">
          <span class="hit-title">{{ h.title }}</span>
          <el-tag size="small" type="info">{{ h.source }}</el-tag>
          <el-tag size="small" type="success">相似度 {{ (h.score * 100).toFixed(0) }}%</el-tag>
        </div>
        <div class="hit-snippet">{{ h.snippet }}</div>
      </div>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createCase, listCases, searchSimilarCases, vectorizeCase } from '@/api/case'
import type { CaseHit, CaseRecord } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const router = useRouter()
const loading = ref(false)
const list = ref<CaseRecord[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '' })

const createVisible = ref(false)
const saving = ref(false)
const form = reactive({ title: '', source: '', symptoms: '', syndrome: '', formula: '', contentMd: '' })

const similarVisible = ref(false)
const similarLoading = ref(false)
const similarQuery = ref('')
const hits = ref<CaseHit[]>([])

async function load() {
  loading.value = true
  try {
    const page = await listCases({ page: query.page, pageSize: query.pageSize, keyword: query.keyword || undefined })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  Object.assign(form, { title: '', source: '', symptoms: '', syndrome: '', formula: '', contentMd: '' })
  createVisible.value = true
}

async function onCreate() {
  if (!form.title.trim() || !form.contentMd.trim()) {
    ElMessage.warning('请填写标题与医案全文')
    return
  }
  saving.value = true
  try {
    await createCase({ ...form })
    ElMessage.success('已保存，记得触发向量化')
    createVisible.value = false
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function onVectorize(row: CaseRecord) {
  await vectorizeCase(row.id)
  ElMessage.success('已投递向量化任务')
  load()
}

async function onSimilar() {
  if (!similarQuery.value.trim()) {
    ElMessage.warning('请输入症状描述')
    return
  }
  similarLoading.value = true
  try {
    const res = await searchSimilarCases({ query: similarQuery.value, topK: 5 })
    hits.value = res.hits
  } finally {
    similarLoading.value = false
  }
}

function goCase(id: number) {
  similarVisible.value = false
  router.push(`/cases/${id}`)
}

onMounted(load)
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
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
.similar-search {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
}
.hit-item {
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 10px;
  cursor: pointer;
  transition: box-shadow 0.2s;
}
.hit-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}
.hit-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.hit-title {
  font-weight: 600;
}
.hit-snippet {
  color: #909399;
  font-size: 13px;
}
</style>
