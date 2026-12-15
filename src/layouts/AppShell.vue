<script setup lang="ts">
import { useRouter } from 'vue-router'
import AdminClock from '@/components/AdminClock.vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
async function signOut() {
  await auth.signOut()
  await router.push('/')
}
</script>

<template>
  <header class="border-b border-slate-200 bg-white">
    <nav class="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
      <div class="flex items-center gap-3">
        <AdminClock v-if="auth.profile?.role === 'administrator'" /><RouterLink
          class="text-xl font-bold text-blue-700"
          to="/"
          >Mate</RouterLink
        >
      </div>
      <div class="flex items-center gap-4 text-sm font-medium">
        <RouterLink to="/courses">Cursos</RouterLink>
        <RouterLink v-if="auth.isStudent" to="/my-work">Mi trabajo</RouterLink>
        <RouterLink v-if="auth.canManage" to="/teacher">Gestión</RouterLink>
        <RouterLink v-if="auth.isAuthenticated" to="/settings">Configuración</RouterLink>
        <RouterLink v-if="!auth.isAuthenticated" class="button" to="/login">Entrar</RouterLink>
        <button v-else class="button-secondary" @click="signOut">Salir</button>
      </div>
    </nav>
  </header>
  <main><slot /></main>
</template>
