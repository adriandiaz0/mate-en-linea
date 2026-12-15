<script setup lang="ts">
import * as SunCalc from 'suncalc'
import { computed, onMounted, onUnmounted, ref } from 'vue'

const sanJoseLatitude = 9.9281
const sanJoseLongitude = -84.0907
const timeZone = 'America/Costa_Rica'
const currentTime = ref(new Date())
let timer: ReturnType<typeof globalThis.setInterval> | undefined

const clock = computed(() =>
  new Intl.DateTimeFormat('es-CR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(currentTime.value),
)

const sunset = computed(() => {
  const times = SunCalc.getTimes(currentTime.value, sanJoseLatitude, sanJoseLongitude)
  if (!times.sunset) return '—'
  return new Intl.DateTimeFormat('es-CR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(times.sunset)
})

onMounted(() => {
  timer = globalThis.setInterval(() => {
    currentTime.value = new Date()
  }, 1000)
})
onUnmounted(() => {
  if (timer) globalThis.clearInterval(timer)
})
</script>

<template>
  <div class="hidden rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 sm:block">
    <p class="font-mono text-sm font-semibold tabular-nums text-slate-800">{{ clock }}</p>
    <p class="text-[11px] text-slate-500">Anochecer · {{ sunset }}</p>
  </div>
</template>
