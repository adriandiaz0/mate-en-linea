<script setup lang="ts">
import { onMounted, ref } from 'vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { getCourseHeader } from '@/config/course-headers'
import { useContentStore } from '@/stores/content'
import type { Course, Exercise, Topic } from '@/types/domain'

const props = defineProps<{ slug: string }>()
const course = ref<Course | null>(null)
const topics = ref<Topic[]>([])
const exercises = ref<Record<string, Exercise[]>>({})
const loading = ref(true)
const error = ref('')
const content = useContentStore()
const banner = getCourseHeader(props.slug)
onMounted(async () => {
  try {
    course.value = await content.getCourse(props.slug)
    if (!course.value) return
    topics.value = await content.getTopics(course.value.id)
    const entries = await Promise.all(
      topics.value.map(async (topic) => [topic.id, await content.getExercises(topic.id)] as const),
    )
    exercises.value = Object.fromEntries(entries)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo cargar el curso.'
  } finally {
    loading.value = false
  }
})
</script>
<template>
  <section class="page">
    <StatusMessage :loading="loading" :error="error" /><template v-if="course"
      ><div
        class="hero-grid overflow-hidden rounded-[2rem] bg-[#16213e] text-white shadow-xl shadow-slate-900/10"
      >
        <img
          class="h-48 w-full object-cover opacity-70 mix-blend-luminosity sm:h-60"
          :src="banner.src"
          :alt="banner.alt"
        />
        <div class="relative -mt-24 px-6 pb-6 sm:-mt-28 sm:px-8">
          <p class="font-bold uppercase tracking-[0.16em] text-[#f2b84b]">Curso</p>
          <h1 class="display-type mt-1 text-4xl font-bold">{{ course.name }}</h1>
          <p v-if="course.description" class="mt-2 text-slate-200">{{ course.description }}</p>
        </div>
      </div>
      <RouterLink class="button-secondary mt-5" to="/courses">← Regresar a cursos</RouterLink>
      <div v-for="topic in topics" :key="topic.id" class="mt-8">
        <h2 class="display-type text-2xl font-bold">{{ topic.name }}</h2>
        <div class="mt-3 grid gap-3">
          <RouterLink
            v-for="exercise in exercises[topic.id]"
            :key="exercise.id"
            class="panel p-4 transition hover:-translate-y-0.5 hover:border-[var(--teal)]"
            :to="`/exercises/${exercise.id}`"
            ><span class="font-medium">{{ exercise.title }}</span
            ><span class="float-right text-sm text-slate-500"
              >Nivel {{ exercise.difficulty }}/5</span
            ></RouterLink
          >
        </div>
      </div></template
    >
  </section>
</template>
