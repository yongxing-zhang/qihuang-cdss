import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import * as authApi from '@/api/auth'
import { clearAuth, getAccessToken, getStoredUser, setStoredUser, setTokens } from '@/utils/auth'
import type { UserInfo } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(getAccessToken())
  const user = ref<UserInfo | null>(getStoredUser<UserInfo>())

  const role = computed(() => user.value?.role ?? null)

  async function login(username: string, password: string) {
    const res = await authApi.login({ username, password })
    token.value = res.accessToken
    setTokens(res.accessToken, res.refreshToken)
    user.value = res.user
    setStoredUser(res.user)
    return res.user
  }

  async function fetchMe() {
    const me = await authApi.getMe()
    user.value = me
    setStoredUser(me)
    return me
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {
      /* 后端不可用时也要清理本地 */
    }
    token.value = null
    user.value = null
    clearAuth()
  }

  return { token, user, role, login, fetchMe, logout }
})
