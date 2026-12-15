<script setup lang="ts">
import { onMounted, ref } from 'vue'
import LazyLatexBlock from '@/components/LazyLatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { selectCourseBanner } from '@/config/course-banners'
import { useContentStore } from '@/stores/content'
import type { CourseCatalogItem } from '@/types/domain'

const items = ref<CourseCatalogItem[]>([])
const loading = ref(true)
const error = ref('')
const banner = selectCourseBanner()
const content = useContentStore()

onMounted(async () => {
  try {
    items.value = await content.getCatalog()
  } catch (caughtError) {
    error.value =
      caughtError instanceof Error ? caughtError.message : 'No fue posible cargar los cursos.'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="page">
    <div class="overflow-hidden rounded-3xl bg-slate-950 text-white">
      <img
        class="h-48 w-full object-cover opacity-85 sm:h-60"
        :src="banner.src"
        :alt="banner.alt"
      />
      <div class="-mt-24 relative px-6 pb-6 sm:-mt-28 sm:px-8">
        <p class="font-medium text-blue-200">Catálogo</p>
        <h1 class="mt-1 text-3xl font-bold">Cursos</h1>
        <p class="mt-2 max-w-2xl text-slate-200">
          Descubre ejercicios introductorios de cada curso y continúa explorando sus temas.
        </p>
      </div>
    </div>
    <StatusMessage
      class="mt-6"
      :loading="loading"
      :error="error"
      :empty="!loading && !error && !items.length ? 'Aún no hay cursos publicados.' : undefined"
    />
    <div class="mt-8 grid gap-6 lg:grid-cols-2">
      <article v-for="item in items" :key="item.course.id" class="panel">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-2xl font-semibold">{{ item.course.name }}</h2>
            <p v-if="item.course.description" class="mt-2 text-sm text-slate-600">
              {{ item.course.description }}
            </p>
          </div>
          <RouterLink
            class="text-sm font-medium text-blue-700 hover:underline"
            :to="`/courses/${item.course.slug}`"
            >Ver curso</RouterLink
          >
        </div>
        <div v-if="item.exercises.length" class="mt-5 space-y-4">
          <h3 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Ejercicios para empezar
          </h3>
          <RouterLink
            v-for="exercise in item.exercises"
            :key="exercise.id"
            class="block rounded-xl border border-slate-200 p-4 transition hover:border-blue-400 hover:bg-blue-50/30"
            :to="`/exercises/${exercise.id}`"
            ><p class="text-sm font-medium text-blue-700">
              {{ exercise.topicName }} · Nivel {{ exercise.difficulty }}
            </p>
            <h4 class="mt-1 font-semibold">{{ exercise.title }}</h4>
            <LazyLatexBlock class="mt-3 text-sm" :source="exercise.statement_latex"
          /></RouterLink>
        </div>
        <div v-else class="mt-5 rounded-xl bg-slate-50 p-4">
          <p class="font-medium text-slate-800">Aún no hay ejercicios de nivel inicial.</p>
          <p class="mt-1 text-sm text-slate-600">
            {{
              item.topics.length
                ? 'Mientras tanto, estos son los temas disponibles:'
                : 'Este curso todavía no tiene temas disponibles.'
            }}
          </p>
          <ul v-if="item.topics.length" class="mt-3 flex flex-wrap gap-2">
            <li
              v-for="topic in item.topics"
              :key="topic.id"
              class="rounded-full bg-white px-3 py-1 text-sm text-slate-700 ring-1 ring-slate-200"
            >
              {{ topic.name }}
            </li>
          </ul>
        </div>
      </article>
    </div>
  </section>
</template>
