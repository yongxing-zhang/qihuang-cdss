<template>
  <div class="login-bg">
    <el-card class="login-card">
      <div class="login-title">岐黄智诊</div>
      <div class="login-sub">中医临床辅助决策系统</div>
      <el-form ref="formRef" :model="form" :rules="rules" size="large" @keyup.enter="onSubmit">
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="用户名" :prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password">
          <el-input v-model="form.password" type="password" placeholder="密码" show-password :prefix-icon="Lock" />
        </el-form-item>
        <el-form-item class="remember-item">
          <el-checkbox v-model="remember">记住账号</el-checkbox>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="loading" @click="onSubmit">登 录</el-button>
        </el-form-item>
      </el-form>
      <div class="login-tip">AI 辅助建议仅供执业医师参考，以医生诊断为准</div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const REMEMBER_KEY = 'qihuang_remember_username'
const rememberedUsername = localStorage.getItem(REMEMBER_KEY) ?? ''

const formRef = ref<FormInstance>()
const loading = ref(false)
const remember = ref(Boolean(rememberedUsername))
const form = reactive({ username: rememberedUsername, password: '' })

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function onSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const username = form.username.trim()
    const user = await auth.login(username, form.password)
    if (remember.value) {
      localStorage.setItem(REMEMBER_KEY, username)
    } else {
      localStorage.removeItem(REMEMBER_KEY)
    }
    ElMessage.success(`欢迎，${user.realName}（${user.role}）`)

    const redirectQuery = route.query.redirect
    const redirect =
      typeof redirectQuery === 'string' &&
      redirectQuery.startsWith('/') &&
      !redirectQuery.startsWith('//')
        ? redirectQuery
        : '/dashboard'
    await router.push(redirect)
  } catch {
    /* 错误提示由请求拦截器统一弹出 */
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-bg {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #2b5876 0%, #4e4376 100%);
}
.login-card {
  width: 400px;
  padding: 10px 16px 20px;
  border-radius: 8px;
}
.login-title {
  font-size: 24px;
  font-weight: 700;
  text-align: center;
  letter-spacing: 8px;
  margin-bottom: 4px;
}
.login-sub {
  font-size: 13px;
  color: #909399;
  text-align: center;
  letter-spacing: 2px;
  margin-bottom: 24px;
}
.login-btn {
  width: 100%;
}
.remember-item {
  margin-top: -8px;
  margin-bottom: 8px;
}
.login-tip {
  font-size: 12px;
  color: #c0c4cc;
  text-align: center;
  margin-top: 8px;
}
</style>
