<template>
  <el-card shadow="never">
    <div class="toolbar">
      <el-input v-model="query.keyword" placeholder="搜索姓名/手机号" clearable style="width: 240px" @keyup.enter="load" @clear="load">
        <template #append>
          <el-button @click="load">搜索</el-button>
        </template>
      </el-input>
      <el-button type="primary" @click="openCreate">新建患者</el-button>
    </div>

    <el-table v-loading="loading" :data="list" border>
      <el-table-column prop="name" label="姓名" width="110" />
      <el-table-column label="性别" width="70" align="center">
        <template #default="{ row }">{{ row.gender === 1 ? '男' : '女' }}</template>
      </el-table-column>
      <el-table-column prop="birthDate" label="出生日期" width="120" />
      <el-table-column prop="phone" label="手机号" width="140" />
      <el-table-column prop="allergyHistory" label="过敏史" min-width="160" show-overflow-tooltip />
      <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
      <el-table-column prop="createdAt" label="建档时间" width="170" />
      <el-table-column label="操作" width="170" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
          <el-button link type="primary" @click="openVisits(row)">接诊记录</el-button>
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

    <!-- 建档/编辑 -->
    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑患者' : '新建患者'" width="520px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="性别" prop="gender">
          <el-radio-group v-model="form.gender">
            <el-radio :value="1">男</el-radio>
            <el-radio :value="0">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="出生日期" prop="birthDate">
          <el-date-picker v-model="form.birthDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item v-if="!form.id" label="身份证号" prop="idCard">
          <el-input v-model="form.idCard" maxlength="18" placeholder="加密存储，展示自动脱敏" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" maxlength="11" />
        </el-form-item>
        <el-form-item label="过敏史" prop="allergyHistory">
          <el-input v-model="form.allergyHistory" placeholder="无则填「无」，这是审方关键上下文" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>

    <!-- 接诊记录 -->
    <el-drawer v-model="visitsVisible" title="接诊记录" size="560px">
      <el-table :data="visitList" size="small" border>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="chiefComplaint" label="主诉" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">{{ row.status === 'COMPLETED' ? '已结束' : '进行中' }}</template>
        </el-table-column>
        <el-table-column prop="startedAt" label="开始时间" width="170" />
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="primary" @click="$router.push(`/visits/${row.id}`)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-drawer>
  </el-card>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { createPatient, listPatientVisits, listPatients, updatePatient } from '@/api/patient'
import type { Patient, PatientForm, Visit } from '@/types'

const loading = ref(false)
const saving = ref(false)
const list = ref<Patient[]>([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 10, keyword: '' })

const dialogVisible = ref(false)
const formRef = ref<FormInstance>()
const form = reactive<PatientForm & { id?: number }>({
  id: undefined, name: '', gender: 1, birthDate: '', idCard: '', phone: '', allergyHistory: '无', remark: '',
})

const rules: FormRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  birthDate: [{ required: true, message: '请选择出生日期', trigger: 'change' }],
  phone: [{ pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' }],
}

const visitsVisible = ref(false)
const visitList = ref<Visit[]>([])

async function load() {
  loading.value = true
  try {
    const page = await listPatients(query)
    list.value = page.list
    total.value = page.total
  } finally {
    loading.value = false
  }
}

function resetForm() {
  Object.assign(form, {
    id: undefined, name: '', gender: 1, birthDate: '', idCard: '', phone: '', allergyHistory: '无', remark: '',
  })
}

function openCreate() {
  resetForm()
  dialogVisible.value = true
}

function openEdit(row: Patient) {
  resetForm()
  Object.assign(form, { id: row.id, name: row.name, gender: row.gender, birthDate: row.birthDate, phone: row.phone, allergyHistory: row.allergyHistory, remark: row.remark })
  dialogVisible.value = true
}

async function onSave() {
  await formRef.value?.validate()
  saving.value = true
  try {
    if (form.id) {
      await updatePatient(form.id, { ...form })
    } else {
      await createPatient({ ...form })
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

async function openVisits(row: Patient) {
  visitsVisible.value = true
  const page = await listPatientVisits(row.id, { page: 1, pageSize: 50 })
  visitList.value = page.list
}

onMounted(load)
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 14px;
}
.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
