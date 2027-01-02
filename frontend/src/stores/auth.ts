import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authApi from '@/api/auth'
import { clearAuth, getAccessToken, getStoredUser, setStoredUser, setTokens } from '@/utils/auth'
import type { UserInfo } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(getAccessToken())
  const user = ref<UserInfo | null>(getStoredUser<UserInfo>())
  const initialized = ref(false)

  const role = computed(() => user.value?.role ?? null)

  async function login(username: string, password: string) {
    const res = await authApi.login({ username, password })
    token.value = res.accessToken
    setTokens(res.accessToken, res.refreshToken)
    user.value = res.user
    setStoredUser(res.user)
    initialized.value = true
    return res.user
  }

  async function fetchMe() {
    const me = await authApi.getMe()
    token.value = getAccessToken()
    user.value = me
    setStoredUser(me)
    initialized.value = true
    return me
  }

  async function ensureInitialized() {
    if (initialized.value) return
    if (!token.value) {
      initialized.value = true
      return
    }
    await fetchMe()
  }

  function clearSession() {
    token.value = null
    user.value = null
    initialized.value = false
    clearAuth()
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      /* 后端不可用时也要清理本地 */
    }
    clearSession()
  }

  return { token, user, role, initialized, login, fetchMe, ensureInitialized, clearSession, logout }
})
