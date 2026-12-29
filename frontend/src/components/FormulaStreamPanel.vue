<template>
  <div class="formula-panel">
    <el-empty v-if="!syndrome" description="请先在「AI 辨证」页确认证型后再进行方剂推荐" :image-size="80" />
    <template v-else>
      <div class="panel-actions">
        <el-tag type="success" size="small">{{ syndrome.name }}（{{ syndrome.code }}）</el-tag>
        <el-button type="primary" :loading="streaming" @click="start">
          {{ streaming ? '推荐中…' : result ? '重新推荐' : '开始方剂推荐' }}
        </el-button>
        <el-button v-if="streaming" @click="stop">停止</el-button>
      </div>

      <el-steps :active="activeIndex" align-center class="stage-steps">
        <el-step
          v-for="s in stageList"
          :key="s.key"
          :title="s.label"
          :status="stageState[s.key]"
        />
      </el-steps>

      <el-alert v-if="errorMsg" :title="errorMsg" type="error" show-icon class="stage-alert" :closable="false" />

      <div v-if="tokens" class="token-area">{{ tokens }}</div>

      <el-card v-if="result" class="result-card" shadow="never">
        <template #header>
          <div class="result-head">
            <span class="result-name">主方：{{ result.mainFormula.name }}</span>
            <el-tag type="info" size="small">{{ result.mainFormula.sourceClassic }}</el-tag>
          </div>
        </template>

        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="功效">{{ result.mainFormula.functions }}</el-descriptions-item>
          <el-descriptions-item label="煎服法">{{ result.mainFormula.decoction }}</el-descriptions-item>
          <el-descriptions-item label="禁忌">{{ result.mainFormula.contraindications || '—' }}</el-descriptions-item>
        </el-descriptions>

        <div class="section-title">组成</div>
        <el-table :data="result.mainFormula.composition" size="small" border>
          <el-table-column prop="herbName" label="中药" />
          <el-table-column prop="dosageGram" label="剂量(g)" width="100" />
        </el-table>

        <div v-if="result.modifications?.length" class="section-title">加减建议</div>
        <el-table v-if="result.modifications?.length" :data="result.modifications" size="small" border>
          <el-table-column prop="herbName" label="中药" width="140" />
          <el-table-column prop="dosageGram" label="剂量(g)" width="100" />
          <el-table-column prop="reason" label="理由" />
        </el-table>

        <div v-if="result.notes?.length" class="notes">
          <el-alert
            v-for="(n, i) in result.notes"
            :key="i"
            :title="n"
            type="info"
            :closable="false"
            class="note-item"
          />
        </div>

        <div class="result-actions">
          <el-button type="primary" :loading="adopting" @click="onAdopt">采纳并生成处方草稿</el-button>
        </div>
      </el-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { adoptFormula } from '@/api/formula'
import { openSse } from '@/utils/sse'
import type { FormulaRecommend, Prescription } from '@/types'

const props = defineProps<{ visitId: number; syndrome: { code: string; name: string } | null }>()
const emit = defineEmits<{ (e: 'adopted', prescription: Prescription): void }>()

const stageList = [
  { key: 'retrieve', label: '方剂检索' },
  { key: 'generate', label: '智能选方' },
  { key: 'validate', label: '组成校验' },
] as const

type StageKey = (typeof stageList)[number]['key']
type StageStatus = 'wait' | 'process' | 'finish' | 'error'

const streaming = ref(false)
const adopting = ref(false)
const tokens = ref('')
const result = ref<FormulaRecommend | null>(null)
const errorMsg = ref('')
const stageState = reactive<Record<StageKey, StageStatus>>({
  retrieve: 'wait', generate: 'wait', validate: 'wait',
})

let abortCtrl: AbortController | null = null

const activeIndex = computed(() => stageList.filter((s) => stageState[s.key] === 'finish').length)

function resetStages() {
  ;(Object.keys(stageState) as StageKey[]).forEach((k) => (stageState[k] = 'wait'))
}

function stop() {
  abortCtrl?.abort()
  abortCtrl = null
  streaming.value = false
}

function start() {
  if (!props.syndrome) return
  stop()
  resetStages()
  streaming.value = true
  tokens.value = ''
  result.value = null
  errorMsg.value = ''
  abortCtrl = new AbortController()

  const base = import.meta.env.VITE_API_BASE || '/api/v1'
  const url = `${base}/visits/${props.visitId}/formula/stream`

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
        case 'token':
          tokens.value += data?.text ?? ''
          break
        case 'result':
          result.value = data as FormulaRecommend
          break
        case 'done':
          streaming.value = false
          stop()
          break
        case 'error':
          streaming.value = false
          errorMsg.value = data?.message || '方剂推荐失败，请重试'
          stop()
          break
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
  }).catch(() => undefined)
}

async function onAdopt() {
  if (!result.value?.recommendId) return
  adopting.value = true
  try {
    const p = await adoptFormula(props.visitId, { recommendId: result.value.recommendId, edits: [] })
    ElMessage.success(`已生成处方草稿 ${p.prescriptionNo}`)
    emit('adopted', p)
  } catch {
    /* 拦截器已提示 */
  } finally {
    adopting.value = false
  }
}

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
.token-area {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px;
  color: #303133;
  line-height: 1.8;
  white-space: pre-wrap;
  max-height: 200px;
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
}
.section-title {
  font-weight: 600;
  color: #303133;
  margin: 14px 0 8px;
}
.notes {
  margin-top: 12px;
}
.note-item {
  margin-bottom: 6px;
}
.result-actions {
  margin-top: 14px;
}
</style>
