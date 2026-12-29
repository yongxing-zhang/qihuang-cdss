<template>
  <div class="syndrome-panel">
    <div class="panel-actions">
      <el-button
        type="primary"
        :loading="streaming"
        :disabled="visitCompleted"
        @click="start"
      >
        {{ streaming ? '辨证中…' : result ? '重新辨证' : '开始 AI 辨证' }}
      </el-button>
      <el-button v-if="streaming" @click="stop">停止</el-button>
      <el-tag v-if="result?.cacheHit" type="success" size="small">语义缓存命中</el-tag>
    </div>

    <!-- 阶段进度 -->
    <el-steps :active="activeIndex" align-center class="stage-steps">
      <el-step
        v-for="s in stageList"
        :key="s.key"
        :title="s.label"
        :status="stageState[s.key]"
      />
    </el-steps>

    <el-alert v-if="errorMsg" :title="errorMsg" type="error" show-icon class="stage-alert" :closable="false" />

    <!-- 检索命中的典籍 -->
    <el-collapse v-if="sources.length" class="source-collapse">
      <el-collapse-item :title="`检索命中典籍 ${sources.length} 条`">
        <div v-for="(ref, i) in sources" :key="ref.refId + i" class="source-line" @click="openRefs">
          <span class="source-title">{{ ref.sourceTitle }} · {{ ref.chapter }}</span>
          <span class="source-snippet">{{ ref.snippet.slice(0, 60) }}…</span>
        </div>
        <el-button link type="primary" @click="openRefs">查看全部原文</el-button>
      </el-collapse-item>
    </el-collapse>

    <!-- 流式文本 -->
    <div v-if="tokens" class="token-area">{{ tokens }}</div>

    <!-- 结构化结果 -->
    <el-card v-if="result" class="result-card" shadow="never">
      <template #header>
        <div class="result-head">
          <span class="result-name">{{ result.syndromeName }}</span>
          <el-tag type="info" size="small">{{ result.syndromeCode }}</el-tag>
          <StatusTag v-if="result.status !== 'SUGGESTED'" :status="syndromeStatusName" kind="followup" />
        </div>
      </template>

      <div class="confidence">
        置信度：
        <el-progress :percentage="Math.round((result.confidence ?? 0) * 100)" :stroke-width="10" style="width: 260px" />
      </div>

      <div class="evidence">
        <div v-for="(e, i) in result.evidence" :key="i" class="evidence-item">
          <b>{{ e.symptom }}</b>：{{ e.basis }}
        </div>
      </div>

      <el-button v-if="result.refs?.length" link type="primary" @click="openRefs">
        查看典籍引用（{{ result.refs.length }} 条）
      </el-button>

      <el-descriptions :column="2" size="small" border class="meta-desc">
        <el-descriptions-item label="模型">{{ result.model }}</el-descriptions-item>
        <el-descriptions-item label="提示词版本">{{ result.promptVersion }}</el-descriptions-item>
        <el-descriptions-item label="检索配置">{{ result.ragConfig }}</el-descriptions-item>
        <el-descriptions-item label="耗时 / Token">{{ result.latencyMs }}ms / {{ result.tokenUsed }}</el-descriptions-item>
      </el-descriptions>

      <div v-if="result.status === 'SUGGESTED'" class="result-actions">
        <el-button type="primary" :loading="confirmLoading" @click="onConfirm">确认证型</el-button>
        <el-button :loading="confirmLoading" @click="overrideVisible = true">改判证型</el-button>
      </div>
      <div v-else class="result-actions">
        <el-text type="info">该辨证结果已由医生处置（{{ result.status }}），如需更换请重新辨证。</el-text>
      </div>
    </el-card>

    <!-- 改判对话框 -->
    <el-dialog v-model="overrideVisible" title="改判证型" width="480px">
      <el-form label-width="90px">
        <el-form-item label="证型编码" required>
          <el-input v-model="overrideForm.correctedCode" placeholder="如 XXS_002" />
        </el-form-item>
        <el-form-item label="证型名称" required>
          <el-input v-model="overrideForm.correctedName" placeholder="如 心血虚" />
        </el-form-item>
        <el-form-item label="改判理由" required>
          <el-input v-model="overrideForm.reason" type="textarea" :rows="3" placeholder="请说明改判依据" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="overrideVisible = false">取消</el-button>
        <el-button type="primary" :loading="confirmLoading" @click="onOverride">提交改判</el-button>
      </template>
    </el-dialog>

    <SourceRefDialog v-model="refDialogVisible" :refs="result?.refs ?? sources" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { confirmSyndrome, getSyndrome, overrideSyndrome } from '@/api/syndrome'
import { openSse } from '@/utils/sse'
import { SyndromeStatusLabels, type SourceRef, type StreamSyndromeBody, type SyndromeResult } from '@/types'
import SourceRefDialog from './SourceRefDialog.vue'
import StatusTag from './StatusTag.vue'

const props = defineProps<{ visitId: number; visitCompleted?: boolean }>()
const emit = defineEmits<{
  (e: 'syndrome-confirmed', payload: { code: string; name: string }): void
  (e: 'syndrome-updated', payload: SyndromeResult | null): void
}>()

const stageList = [
  { key: 'guard', label: '急重症护栏' },
  { key: 'rewrite', label: '查询改写' },
  { key: 'retrieve', label: '典籍检索' },
  { key: 'generate', label: '智能辨证' },
  { key: 'validate', label: '结构校验' },
] as const

type StageKey = (typeof stageList)[number]['key']
type StageStatus = 'wait' | 'process' | 'finish' | 'error'

const streaming = ref(false)
const loading = ref(false)
const confirmLoading = ref(false)
const tokens = ref('')
const result = ref<SyndromeResult | null>(null)
const sources = ref<SourceRef[]>([])
const errorMsg = ref('')
const stageState = reactive<Record<StageKey, StageStatus>>({
  guard: 'wait', rewrite: 'wait', retrieve: 'wait', generate: 'wait', validate: 'wait',
})
const refDialogVisible = ref(false)
const overrideVisible = ref(false)
const overrideForm = reactive({ correctedCode: '', correctedName: '', reason: '' })

let abortCtrl: AbortController | null = null

const activeIndex = computed(() => {
  const finished = stageList.filter((s) => stageState[s.key] === 'finish').length
  return finished
})

const syndromeStatusName = computed(() =>
  result.value ? SyndromeStatusLabels[result.value.status] : '',
)

function resetStages() {
  ;(Object.keys(stageState) as StageKey[]).forEach((k) => (stageState[k] = 'wait'))
}

async function loadExisting() {
  loading.value = true
  try {
    result.value = await getSyndrome(props.visitId)
    emit('syndrome-updated', result.value)
  } catch {
    result.value = null
  } finally {
    loading.value = false
  }
}

function stop() {
  abortCtrl?.abort()
  abortCtrl = null
  streaming.value = false
}

function start() {
  stop()
  resetStages()
  streaming.value = true
  tokens.value = ''
  result.value = null
  sources.value = []
  errorMsg.value = ''
  abortCtrl = new AbortController()

  const base = import.meta.env.VITE_API_BASE || '/api/v1'
  const url = `${base}/visits/${props.visitId}/syndrome/stream`

  openSse(url, {
    signal: abortCtrl.signal,
    onEvent(ev, data) {
      switch (ev) {
        case 'stage': {
          const s = data?.stage as StageKey
          if (s && stageState[s] !== undefined) {
            stageState[s] = data?.status === 'start' ? 'process' : 'finish'
          }
          break
        }
        case 'sources':
          sources.value = (data?.refs ?? []) as SourceRef[]
          break
        case 'token':
          tokens.value += data?.text ?? ''
          break
        case 'result': {
          const body = data as StreamSyndromeBody
          // 落库后重新拉取完整结果（含 id/status/model 等元数据）
          result.value = {
            id: 0,
            visitId: props.visitId,
            syndromeCode: body.syndromeCode,
            syndromeName: body.syndromeName,
            evidence: body.evidence ?? [],
            refs: body.refs ?? [],
            confidence: body.confidence ?? 0,
            status: 'SUGGESTED',
            cacheHit: false,
            model: '',
            promptVersion: '',
            ragConfig: '',
            latencyMs: 0,
            tokenUsed: 0,
            createdAt: '',
          }
          break
        }
        case 'done': {
          streaming.value = false
          stop()
          loadExisting()
          break
        }
        case 'error': {
          streaming.value = false
          const code = data?.code
          if (code === 50010) errorMsg.value = 'AI 服务暂不可用，可手动完成辨证'
          else if (code === 50011) errorMsg.value = 'AI 调用超时，请稍后重试'
          else errorMsg.value = data?.message || '辨证失败，请重试'
          stop()
          break
        }
        default:
          break
      }
    },
    onDone() {
      streaming.value = false
    },
    onError() {
      if (streaming.value) {
        streaming.value = false
        errorMsg.value = '连接中断，请重试'
      }
    },
  }).catch(() => {
    /* abort 触发的异常忽略 */
  })
}

function openRefs() {
  refDialogVisible.value = true
}

async function onConfirm() {
  if (!result.value?.id) return
  confirmLoading.value = true
  try {
    const r = await confirmSyndrome(props.visitId, { syndromeId: result.value.id })
    result.value = r
    ElMessage.success('证型已确认')
    emit('syndrome-confirmed', { code: r.syndromeCode, name: r.syndromeName })
    emit('syndrome-updated', r)
  } catch {
    /* 拦截器已提示 */
  } finally {
    confirmLoading.value = false
  }
}

async function onOverride() {
  if (!result.value?.id) return
  if (!overrideForm.correctedCode || !overrideForm.correctedName || !overrideForm.reason) {
    ElMessage.warning('请完整填写改判信息')
    return
  }
  confirmLoading.value = true
  try {
    const r = await overrideSyndrome(props.visitId, {
      syndromeId: result.value.id,
      correctedCode: overrideForm.correctedCode,
      correctedName: overrideForm.correctedName,
      reason: overrideForm.reason,
    })
    result.value = r
    overrideVisible.value = false
    ElMessage.success('改判已记录')
    emit('syndrome-confirmed', { code: r.syndromeCode, name: r.syndromeName })
    emit('syndrome-updated', r)
  } catch {
    /* 拦截器已提示 */
  } finally {
    confirmLoading.value = false
  }
}

onMounted(loadExisting)
onUnmounted(stop)
</script>

<style scoped>
.panel-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}
.stage-steps {
  margin: 16px 0;
}
.stage-alert {
  margin-bottom: 12px;
}
.source-collapse {
  margin-bottom: 12px;
}
.source-line {
  padding: 4px 0;
  cursor: pointer;
  display: flex;
  gap: 12px;
}
.source-title {
  color: #409eff;
  white-space: nowrap;
}
.source-snippet {
  color: #909399;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.token-area {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px;
  color: #303133;
  line-height: 1.8;
  white-space: pre-wrap;
  max-height: 240px;
  overflow-y: auto;
  margin-bottom: 12px;
}
.result-card {
  margin-top: 12px;
}
.result-head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.result-name {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
}
.confidence {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.evidence {
  margin-bottom: 8px;
}
.evidence-item {
  line-height: 1.8;
  color: #606266;
  font-size: 14px;
}
.meta-desc {
  margin-top: 12px;
}
.result-actions {
  margin-top: 14px;
}
</style>
