<script setup lang="ts">
defineProps<{ error?: string; loading?: boolean; empty?: string }>()
</script>
<template>
  <p v-if="loading" class="text-slate-500">Cargando…</p>
  <p v-else-if="error" role="alert" class="rounded-lg bg-red-50 p-4 text-red-700">{{ error }}</p>
  <p v-else-if="empty" class="rounded-lg bg-slate-100 p-4 text-slate-600">{{ empty }}</p>
</template>
