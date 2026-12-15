<script setup lang="ts">
import katex from 'katex'
import { computed } from 'vue'

const props = withDefaults(defineProps<{ source: string; display?: boolean }>(), { display: true })
const html = computed(() => {
  try {
    return katex.renderToString(props.source.replace(/^\$\$?|\$\$?$/g, ''), {
      displayMode: props.display,
      throwOnError: false,
    })
  } catch {
    return props.source
  }
})
</script>

<template>
  <!-- KaTeX renders with trust disabled and escapes untrusted LaTeX input. -->
  <!-- eslint-disable-next-line vue/no-v-html -->
  <div class="overflow-x-auto" v-html="html" />
</template>
