<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-input v-model="query.keyword" placeholder="搜索药名" clearable style="width: 200px" @keyup.enter="load" @clear="load" />
        <el-select v-model="query.severity" placeholder="级别" clearable style="width: 130px" @change="load">
          <el-option label="拦截" value="BLOCK" />
          <el-option label="警示" value="WARN" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <el-button type="primary" @click="openCreate">新增规则</el-button>
    </div>

    <el-alert type="info" :closable="false" class="tip"
      title="硬规则引擎数据源：命中 BLOCK 的配伍在提交处方时确定性拦截，不依赖大模型；规则变更自动写入审计日志。" />

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="herbAName" label="药 A" width="120" />
      <el-table-column prop="herbBName" label="药 B" width="120" />
      <el-table-column prop="relation" label="关系" width="110" />
      <el-table-column label="级别" width="90" align="center">
        <template #default="{ row }">
          <StatusTag :status="row.severity" kind="review" />
        </template>
      </el-table-column>
      <el-table-column prop="sourceRef" label="依据出处" min-width="180" show-overflow-tooltip />
      <el-table-column label="启用" width="90" align="center">
        <template #default="{ row }">
          <el-switch :model-value="row.enabled === 1" @change="(v: boolean) => onToggle(row, v)" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="90" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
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

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑规则' : '新增规则'" width="480px">
      <el-form label-width="90px">
        <el-form-item label="药 A" required>
          <el-select v-model="form.herbAId" filterable remote :remote-method="searchHerbs" :loading="herbLoading" placeholder="搜索中药" style="width: 100%">
            <el-option v-for="o in herbOptions" :key="o.value" :value="o.value" :label="o.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="药 B" required>
          <el-select v-model="form.herbBId" filterable remote :remote-method="searchHerbs" :loading="herbLoading" placeholder="搜索中药" style="width: 100%">
            <el-option v-for="o in herbOptions" :key="o.value" :value="o.value" :label="o.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="关系" required>
          <el-select v-model="form.relation" style="width: 100%">
            <el-option label="十八反" value="十八反" />
            <el-option label="十九畏" value="十九畏" />
            <el-option label="相恶" value="相恶" />
            <el-option label="相杀" value="相杀" />
          </el-select>
        </el-form-item>
        <el-form-item label="级别" required>
          <el-radio-group v-model="form.severity">
            <el-radio value="BLOCK">拦截</el-radio>
            <el-radio value="WARN">警示</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="依据出处">
          <el-input v-model="form.sourceRef" placeholder="如：《儒门事亲》十八反歌" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { listHerbs } from '@/api/herb'
import { createRule, listRules, updateRule } from '@/api/rule'
import type { HerbPairRule, ReviewLevel } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const loading = ref(false)
const saving = ref(false)
const list = ref<HerbPairRule[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '', severity: '' })

const dialogVisible = ref(false)
const herbLoading = ref(false)
const herbOptions = ref<{ value: number; label: string }[]>([])
const form = reactive<{ id?: number; herbAId?: number; herbBId?: number; relation: string; severity: ReviewLevel; sourceRef: string; enabled: number }>({
  id: undefined, herbAId: undefined, herbBId: undefined, relation: '', severity: 'BLOCK', sourceRef: '', enabled: 1,
})

async function load() {
  loading.value = true
  try {
    const page = await listRules({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      severity: (query.severity || undefined) as ReviewLevel | undefined,
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

async function searchHerbs(kw: string) {
  if (!kw) return
  herbLoading.value = true
  try {
    const page = await listHerbs({ page: 1, pageSize: 30, keyword: kw })
    herbOptions.value = page.list.map((h) => ({ value: h.id, label: h.name }))
  } finally {
    herbLoading.value = false
  }
}

function openCreate() {
  Object.assign(form, { id: undefined, herbAId: undefined, herbBId: undefined, relation: '', severity: 'BLOCK', sourceRef: '', enabled: 1 })
  dialogVisible.value = true
}

function openEdit(row: HerbPairRule) {
  Object.assign(form, {
    id: row.id, herbAId: row.herbAId, herbBId: row.herbBId,
    relation: row.relation, severity: row.severity, sourceRef: row.sourceRef, enabled: row.enabled,
  })
  dialogVisible.value = true
}

async function onSave() {
  if (!form.herbAId || !form.herbBId) {
    ElMessage.warning('请选择两种中药')
    return
  }
  if (form.herbAId === form.herbBId) {
    ElMessage.warning('两种中药不能相同')
    return
  }
  if (!form.relation) {
    ElMessage.warning('请选择关系')
    return
  }
  saving.value = true
  try {
    if (form.id) {
      await updateRule(form.id, {
        herbAId: form.herbAId, herbBId: form.herbBId,
        relation: form.relation, severity: form.severity, sourceRef: form.sourceRef,
      })
    } else {
      await createRule({
        herbAId: form.herbAId, herbBId: form.herbBId,
        relation: form.relation, severity: form.severity, sourceRef: form.sourceRef,
      })
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    saving.value = false
  }
}

async function onToggle(row: HerbPairRule, v: boolean) {
  await updateRule(row.id, { enabled: v ? 1 : 0 })
  row.enabled = v ? 1 : 0
  ElMessage.success(v ? '规则已启用' : '规则已停用')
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
.tip {
  margin-bottom: 12px;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
