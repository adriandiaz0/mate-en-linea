<script setup lang="ts">
import { onMounted, ref } from 'vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { selectWelcomeImages } from '@/config/welcome-images'
import { useContentStore } from '@/stores/content'
import type { Course } from '@/types/domain'

const content = useContentStore()
const courses = ref<Course[]>([])
const loading = ref(true)
const error = ref('')
const galleryImages = selectWelcomeImages()
onMounted(async () => {
  try {
    courses.value = await content.getCourses()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No fue posible cargar los cursos.'
  } finally {
    loading.value = false
  }
})
</script>
<template>
  <section class="overflow-hidden bg-slate-950 text-white">
    <div class="page grid items-center gap-10 py-14 lg:grid-cols-[1fr_1.1fr] lg:py-20">
      <div>
        <p
          class="inline-flex rounded-full border border-blue-300/30 bg-blue-400/10 px-3 py-1 text-sm font-medium text-blue-200"
        >
          Aprende con práctica guiada
        </p>
        <h1 class="mt-5 text-5xl font-bold tracking-tight sm:text-6xl">
          Entiende la matemática.<br /><span class="text-blue-300">Construye tus ideas.</span>
        </h1>
        <p class="mt-6 max-w-xl text-lg leading-8 text-slate-300">
          Explora cursos, resuelve ejercicios explicados paso a paso y descubre que cada problema
          tiene una historia clara.
        </p>
        <p class="mt-6 max-w-xl text-lg leading-8 text-slate-300">
          Al registrarte podrás acceder a ejercicios más difíciles y seguir avanzando en cada área.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a class="button bg-blue-400 text-slate-950 hover:bg-blue-300" href="#courses"
            >Explorar cursos</a
          ><RouterLink
            class="button-secondary border-slate-600 bg-transparent text-white hover:bg-slate-800"
            to="/exercises/4be20836-6f07-4dd4-abd8-4662091b9143"
            >Probar un ejercicio</RouterLink
          ><RouterLink
            class="button-secondary border-blue-300 bg-blue-100 text-blue-950 hover:bg-white"
            to="/login?mode=sign-up"
            >Regístrate</RouterLink
          >
        </div>
        <dl class="mt-10 flex gap-8 text-sm">
          <div>
            <dt class="text-slate-400">Explicaciones</dt>
            <dd class="mt-1 text-xl font-semibold">Paso a paso</dd>
          </div>
          <div>
            <dt class="text-slate-400">Notación</dt>
            <dd class="mt-1 text-xl font-semibold">LaTeX</dd>
          </div>
        </dl>
      </div>
      <div class="grid grid-cols-2 gap-3 sm:gap-5">
        <img
          :src="galleryImages[0].src"
          :alt="galleryImages[0].alt"
          class="col-span-2 h-56 w-full rounded-3xl object-cover shadow-2xl sm:h-72"
        /><img
          :src="galleryImages[1].src"
          :alt="galleryImages[1].alt"
          class="h-40 w-full rounded-2xl object-cover opacity-90 sm:h-48"
        /><img
          :src="galleryImages[2].src"
          :alt="galleryImages[2].alt"
          class="h-40 w-full rounded-2xl object-cover opacity-90 sm:h-48"
        />
      </div>
    </div>
  </section>
  <section id="courses" class="page py-14">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="font-medium text-blue-700">Tu próximo desafío</p>
        <h2 class="mt-1 text-3xl font-bold">Explora por área</h2>
      </div>
      <p class="max-w-md text-slate-600">
        Elige un curso y avanza a tu ritmo, con conceptos conectados y ejercicios claros.
      </p>
    </div>
    <StatusMessage
      class="mt-6"
      :loading="loading"
      :error="error"
      :empty="!loading && !error && !courses.length ? 'Aún no hay cursos publicados.' : undefined"
    />
    <div class="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="course in courses"
        :key="course.id"
        class="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-400 hover:shadow-lg"
        :to="`/courses/${course.slug}`"
        ><div class="flex items-center justify-between">
          <span class="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700"
            >Curso</span
          ><span class="text-lg text-blue-600 transition group-hover:translate-x-1">→</span>
        </div>
        <h3 class="mt-5 text-xl font-semibold">{{ course.name }}</h3>
        <p class="mt-2 text-sm leading-6 text-slate-600">
          {{ course.description || 'Explora los temas y ejercicios.' }}
        </p></RouterLink
      >
    </div>
  </section>
</template>
