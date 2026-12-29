<template>
  <div v-loading="pageLoading">
    <!-- 患者信息条 -->
    <el-card shadow="never" class="head-card">
      <div class="head-inner">
        <div>
          <span class="patient-name">{{ patient?.name ?? visit?.patientName }}</span>
          <el-tag v-if="patient" size="small" class="head-tag">
            {{ patient.gender === 1 ? '男' : '女' }} · {{ patient.birthDate }}
          </el-tag>
          <el-tag v-if="patient?.allergyHistory && patient.allergyHistory !== '无'" type="danger" size="small" class="head-tag">
            过敏史：{{ patient.allergyHistory }}
          </el-tag>
          <el-tag :type="visit?.status === 'IN_PROGRESS' ? 'success' : 'info'" size="small" class="head-tag">
            {{ visit?.status === 'IN_PROGRESS' ? '接诊进行中' : '接诊已结束' }}
          </el-tag>
        </div>
        <div>
          <el-button @click="$router.push('/visits')">返回列表</el-button>
          <el-button v-if="visit?.status === 'IN_PROGRESS'" type="warning" :loading="completing" @click="onComplete">
            结束接诊
          </el-button>
        </div>
      </div>
    </el-card>

    <el-card shadow="never">
      <el-tabs v-model="activeTab">
        <!-- 四诊信息 -->
        <el-tab-pane label="四诊信息" name="diag">
          <el-form ref="diagFormRef" :model="diagForm" label-width="90px" style="max-width: 760px">
            <el-form-item label="主诉" prop="chiefComplaint">
              <el-input v-model="diagForm.chiefComplaint" type="textarea" :rows="2" placeholder="如：失眠 3 个月，入睡困难，多梦易醒" />
            </el-form-item>
            <el-form-item label="现病史" prop="presentIllness">
              <el-input v-model="diagForm.presentIllness" type="textarea" :rows="4" placeholder="发病过程、诱因、伴随症状、治疗经过…" />
            </el-form-item>
            <el-form-item label="舌象" prop="tongue">
              <el-input v-model="diagForm.tongue" placeholder="如：舌淡红，苔薄白" />
            </el-form-item>
            <el-form-item label="脉象" prop="pulse">
              <el-input v-model="diagForm.pulse" placeholder="如：脉弦细" />
            </el-form-item>
            <el-form-item label="既往史" prop="historySummary">
              <el-input v-model="diagForm.historySummary" type="textarea" :rows="2" placeholder="既往疾病史、手术史、长期用药等" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="savingDiag" :disabled="visit?.status !== 'IN_PROGRESS'" @click="onSaveDiag">
                保存四诊信息
              </el-button>
              <el-text type="info" size="small" style="margin-left: 12px">保存后可发起 AI 辨证</el-text>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- AI 辨证 -->
        <el-tab-pane label="AI 辨证" name="syndrome">
          <SyndromeStreamPanel
            :visit-id="visitId"
            :visit-completed="visit?.status !== 'IN_PROGRESS'"
            @syndrome-confirmed="onSyndromeConfirmed"
          />
        </el-tab-pane>

        <!-- 方剂推荐 -->
        <el-tab-pane label="方剂推荐" name="formula">
          <FormulaStreamPanel :visit-id="visitId" :syndrome="confirmedSyndrome" @adopted="onAdopted" />
        </el-tab-pane>

        <!-- 处方 -->
        <el-tab-pane label="处方" name="prescription">
          <PrescriptionEditor
            :visit-id="visitId"
            :syndrome="confirmedSyndrome"
            :initial="draft"
            @updated="(p: Prescription) => (draft = p)"
          />
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus'
import { getPatient } from '@/api/patient'
import { completeVisit, getVisit, updateVisit } from '@/api/visit'
import type { FourDiagForm, Patient, Prescription, Visit } from '@/types'
import SyndromeStreamPanel from '@/components/SyndromeStreamPanel.vue'
import FormulaStreamPanel from '@/components/FormulaStreamPanel.vue'
import PrescriptionEditor from '@/components/PrescriptionEditor.vue'

const route = useRoute()
const router = useRouter()
const visitId = Number(route.params.id)

const pageLoading = ref(false)
const savingDiag = ref(false)
const completing = ref(false)
const visit = ref<Visit | null>(null)
const patient = ref<Patient | null>(null)

const activeTab = ref('diag')
const diagFormRef = ref<FormInstance>()
const diagForm = reactive<FourDiagForm>({
  chiefComplaint: '',
  presentIllness: '',
  tongue: '',
  pulse: '',
  historySummary: '',
})

const confirmedSyndrome = ref<{ code: string; name: string } | null>(null)
const draft = ref<Prescription | null>(null)

const visitCompleted = computed(() => visit.value?.status !== 'IN_PROGRESS')

async function load() {
  pageLoading.value = true
  try {
    visit.value = await getVisit(visitId)
    Object.assign(diagForm, {
      chiefComplaint: visit.value.chiefComplaint ?? '',
      presentIllness: visit.value.presentIllness ?? '',
      tongue: visit.value.tongue ?? '',
      pulse: visit.value.pulse ?? '',
      historySummary: visit.value.historySummary ?? '',
    })
    try {
      patient.value = await getPatient(visit.value.patientId)
    } catch {
      patient.value = null
    }
  } finally {
    pageLoading.value = false
  }
}

async function onSaveDiag() {
  savingDiag.value = true
  try {
    visit.value = await updateVisit(visitId, { ...diagForm })
    ElMessage.success('四诊信息已保存')
  } catch {
    /* 拦截器已提示 */
  } finally {
    savingDiag.value = false
  }
}

function onSyndromeConfirmed(s: { code: string; name: string }) {
  confirmedSyndrome.value = s
  ElMessage.info('证型已确认，可前往「方剂推荐」')
}

function onAdopted(p: Prescription) {
  draft.value = p
  activeTab.value = 'prescription'
}

async function onComplete() {
  await ElMessageBox.confirm('确认结束本次接诊？结束后不可再修改四诊信息与发起辨证。', '提示', { type: 'warning' })
  completing.value = true
  try {
    visit.value = await completeVisit(visitId)
    ElMessage.success('接诊已结束')
  } catch {
    /* 拦截器已提示 */
  } finally {
    completing.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.head-card {
  margin-bottom: 14px;
}
.head-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.patient-name {
  font-size: 17px;
  font-weight: 700;
  margin-right: 10px;
}
.head-tag {
  margin-right: 8px;
}
</style>
