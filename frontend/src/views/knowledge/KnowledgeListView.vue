<template>
  <el-card shadow="never">
    <div class="toolbar">
      <div class="filters">
        <el-select v-model="query.docType" placeholder="文档类型" clearable style="width: 140px" @change="load">
          <el-option v-for="(label, key) in DocTypeLabels" :key="key" :label="label" :value="key" />
        </el-select>
        <el-select v-model="query.vectorStatus" placeholder="向量化状态" clearable style="width: 160px" @change="load">
          <el-option v-for="(label, key) in VectorStatusLabels" :key="key" :label="label" :value="key" />
        </el-select>
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <el-button type="primary" @click="uploadVisible = true">上传文档</el-button>
    </div>

    <el-alert type="info" :closable="false" class="tip"
      title="上传后需手动触发向量化：Java 投递 MQ → Python 消费（MinerU 解析 → 父子块切分 → 写入 Milvus/PostgreSQL）。" />

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
      <el-table-column label="类型" width="90" align="center">
        <template #default="{ row }">{{ DocTypeLabels[row.docType as DocType] ?? row.docType }}</template>
      </el-table-column>
      <el-table-column prop="source" label="来源" min-width="140" show-overflow-tooltip />
      <el-table-column label="向量化状态" width="120" align="center">
        <template #default="{ row }">
          <StatusTag :status="row.vectorStatus" kind="vector" />
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="登记时间" width="170" />
      <el-table-column label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <el-button v-if="row.vectorStatus === 'PENDING' || row.vectorStatus === 'FAILED'" link type="primary" @click="onVectorize(row)">
            向量化
          </el-button>
          <el-button v-else link type="primary" @click="onVectorize(row)">重新向量化</el-button>
          <el-button link type="danger" @click="onDelete(row)">删除</el-button>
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

    <!-- 上传对话框 -->
    <el-dialog v-model="uploadVisible" title="上传知识文档" width="480px">
      <el-form label-width="80px">
        <el-form-item label="标题" required>
          <el-input v-model="uploadForm.title" placeholder="如：伤寒论（宋本）" />
        </el-form-item>
        <el-form-item label="类型" required>
          <el-select v-model="uploadForm.docType" style="width: 100%">
            <el-option v-for="(label, key) in DocTypeLabels" :key="key" :label="label" :value="key" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="uploadForm.source" placeholder="如：人工整理 / 出版社" />
        </el-form-item>
        <el-form-item label="文件" required>
          <el-upload
            drag
            :auto-upload="false"
            :limit="1"
            :on-change="onFileChange"
            :on-remove="() => (uploadForm.file = null)"
            accept=".pdf,.md,.txt"
          >
            <el-icon size="30"><UploadFilled /></el-icon>
            <div>拖拽或点击选择 PDF / Markdown / TXT（≤50MB）</div>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="uploadVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="onUpload">上传并登记</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { createKnowledgeDoc, deleteKnowledgeDoc, listKnowledgeDocs, uploadDoc, vectorizeDoc } from '@/api/knowledge'
import { DocTypeLabels, VectorStatusLabels, type DocType, type KnowledgeDoc, type VectorStatus } from '@/types'
import StatusTag from '@/components/StatusTag.vue'

const loading = ref(false)
const list = ref<KnowledgeDoc[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, docType: '', vectorStatus: '' })

const uploadVisible = ref(false)
const uploading = ref(false)
const uploadForm = reactive<{ title: string; docType: DocType; source: string; file: File | null }>({
  title: '', docType: 'CLASSIC', source: '', file: null,
})

async function load() {
  loading.value = true
  try {
    const page = await listKnowledgeDocs({
      page: query.page,
      pageSize: query.pageSize,
      docType: (query.docType || undefined) as DocType | undefined,
      vectorStatus: (query.vectorStatus || undefined) as VectorStatus | undefined,
    })
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function onFileChange(file: any) {
  uploadForm.file = file.raw as File
}

async function onUpload() {
  if (!uploadForm.title.trim()) {
    ElMessage.warning('请填写标题')
    return
  }
  if (!uploadForm.file) {
    ElMessage.warning('请选择文件')
    return
  }
  uploading.value = true
  try {
    const up = await uploadDoc(uploadForm.file)
    await createKnowledgeDoc({
      title: uploadForm.title,
      docType: uploadForm.docType,
      fileId: up.fileId,
      source: uploadForm.source || '人工整理',
    })
    ElMessage.success('上传成功，请触发向量化入库')
    uploadVisible.value = false
    Object.assign(uploadForm, { title: '', docType: 'CLASSIC', source: '', file: null })
    load()
  } catch {
    /* 拦截器已提示 */
  } finally {
    uploading.value = false
  }
}

async function onVectorize(row: KnowledgeDoc) {
  await vectorizeDoc(row.id)
  ElMessage.success('已投递向量化任务（MQ 异步执行）')
  load()
}

async function onDelete(row: KnowledgeDoc) {
  await ElMessageBox.confirm(`删除「${row.title}」将同时清理其向量数据，确认？`, '警告', { type: 'warning' })
  await deleteKnowledgeDoc(row.id)
  ElMessage.success('已删除')
  load()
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
