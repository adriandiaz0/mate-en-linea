<script setup lang="ts">
import { defineAsyncComponent, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(defineProps<{ source: string; display?: boolean }>(), { display: true })
const target = ref<HTMLElement | null>(null)
const isVisible = ref(false)
const LatexBlock = defineAsyncComponent(() => import('@/components/LatexBlock.vue'))
let observer: IntersectionObserver | undefined

onMounted(() => {
  if (!('IntersectionObserver' in window) || !target.value) {
    isVisible.value = true
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      isVisible.value = true
      observer?.disconnect()
    },
    { rootMargin: '180px 0px' },
  )
  observer.observe(target.value)
})

onUnmounted(() => observer?.disconnect())
</script>

<template>
  <div ref="target">
    <LatexBlock v-if="isVisible" :source="props.source" :display="props.display" />
    <div v-else class="h-8 animate-pulse rounded bg-slate-100" />
  </div>
</template>
