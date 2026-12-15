<script setup lang="ts">
import { onMounted, ref } from 'vue'
import LatexBlock from '@/components/LatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { coursesService } from '@/services/courses.service'
import type { Exercise, ExerciseStep } from '@/types/domain'

const props = defineProps<{ id: string }>()
const exercise = ref<Exercise | null>(null)
const steps = ref<ExerciseStep[]>([])
const loading = ref(true)
const error = ref('')
const revealAnswer = ref(false)
onMounted(async () => {
  try {
    exercise.value = await coursesService.getExercise(props.id)
    if (exercise.value) steps.value = await coursesService.getSteps(exercise.value.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo cargar el ejercicio.'
  } finally {
    loading.value = false
  }
})
</script>
<template>
  <section class="page">
    <StatusMessage :loading="loading" :error="error" />
    <article v-if="exercise" class="mx-auto max-w-3xl">
      <p class="text-sm font-medium text-blue-600">Ejercicio · Nivel {{ exercise.difficulty }}/5</p>
      <h1 class="mt-2 text-3xl font-bold">{{ exercise.title }}</h1>
      <section class="panel mt-6">
        <h2 class="font-semibold">Enunciado</h2>
        <LatexBlock class="mt-4" :source="exercise.statement_latex" />
      </section>
      <section class="mt-8">
        <h2 class="text-xl font-bold">Explicación</h2>
        <LatexBlock class="mt-3" :source="exercise.explanation_latex" />
        <ol class="mt-5 space-y-4">
          <li v-for="step in steps" :key="step.id" class="panel flex gap-4">
            <span class="font-bold text-blue-600">{{ step.position }}</span
            ><LatexBlock :source="step.content_latex" />
          </li>
        </ol>
      </section>
      <button
        v-if="exercise.answer_latex"
        class="button-secondary mt-6"
        @click="revealAnswer = !revealAnswer"
      >
        {{ revealAnswer ? 'Ocultar respuesta' : 'Ver respuesta' }}</button
      ><LatexBlock
        v-if="revealAnswer && exercise.answer_latex"
        class="panel mt-3"
        :source="exercise.answer_latex"
      />
    </article>
  </section>
</template>
