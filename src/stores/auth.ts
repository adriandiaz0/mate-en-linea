import { defineStore } from 'pinia'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { authService } from '@/services/auth.service'
import type { Profile } from '@/types/domain'

export const useAuthStore = defineStore('auth', {
  state: () => ({ user: null as User | null, profile: null as Profile | null, ready: false }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    isStudent: (state) => state.profile?.role === 'student',
    canManage: (state) =>
      state.profile?.role === 'teacher' || state.profile?.role === 'administrator',
  },
  actions: {
    async initialize() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      this.user = user
      this.profile = user ? await authService.getProfile(user.id) : null
      this.ready = true
      supabase.auth.onAuthStateChange(async (_event, session) => {
        this.user = session?.user ?? null
        this.profile = this.user ? await authService.getProfile(this.user.id) : null
      })
    },
    async updateProfile(input: { firstName: string; lastName?: string; phone?: string }) {
      if (!this.user) throw new Error('Sesión no disponible.')
      this.profile = await authService.updateProfile(this.user.id, input)
    },
    async signOut() {
      await authService.signOut()
      this.user = null
      this.profile = null
    },
  },
})
