<script setup lang="ts">
import katex from 'katex'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ source: string; display?: boolean }>(), { display: true })
const rendered = computed(() => {
  try {
    return {
      html: katex.renderToString(props.source.replace(/^\$\$?|\$\$?$/g, ''), {
        displayMode: props.display,
        throwOnError: false,
      }),
      failed: false,
    }
  } catch {
    return { html: '', failed: true }
  }
})
</script>

<template>
  <!-- KaTeX renders with trust disabled and escapes untrusted LaTeX input. -->
  <div v-if="rendered.failed" class="overflow-x-auto whitespace-pre-wrap">{{ props.source }}</div>
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div v-else class="overflow-x-auto" v-html="rendered.html" />
</template>
