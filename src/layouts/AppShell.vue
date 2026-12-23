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
  <header class="site-header sticky top-0 z-20">
    <nav class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <div class="flex items-center gap-3">
        <AdminClock v-if="auth.profile?.role === 'administrator'" />
        <RouterLink
          class="group flex items-center gap-2.5 text-xl font-black tracking-tight text-[var(--ink)]"
          to="/"
        >
          <span
            class="grid h-9 w-9 place-items-center rounded-xl bg-[var(--teal)] text-lg text-white shadow-lg shadow-teal-900/15 transition group-hover:-rotate-6"
            >∑</span
          >
          <span class="display-type">Mate<span class="text-[var(--coral)]">.</span></span>
        </RouterLink>
      </div>
      <div class="flex items-center gap-3 text-sm font-bold sm:gap-5">
        <RouterLink class="site-nav-link" to="/courses">Cursos</RouterLink>
        <RouterLink v-if="auth.isStudent" class="site-nav-link" to="/my-work"
          >Mi trabajo</RouterLink
        >
        <RouterLink v-if="auth.canManage" class="site-nav-link" to="/teacher">Gestión</RouterLink>
        <RouterLink v-if="auth.isAuthenticated" class="site-nav-link" to="/settings"
          >Ajustes</RouterLink
        >
        <RouterLink v-if="!auth.isAuthenticated" class="button !px-4 !py-2" to="/login"
          >Entrar</RouterLink
        >
        <button v-else class="button-secondary" @click="signOut">Salir</button>
      </div>
    </nav>
  </header>
  <main><slot /></main>
</template>
