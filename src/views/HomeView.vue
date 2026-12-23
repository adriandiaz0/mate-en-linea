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
  <section class="hero-grid relative overflow-hidden bg-[#16213e] text-white">
    <div
      class="pointer-events-none absolute -left-20 top-16 h-56 w-56 rounded-full bg-[var(--teal)]/35 blur-3xl"
    ></div>
    <div
      class="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-[var(--coral)]/20 blur-3xl"
    ></div>
    <div class="page relative grid items-center gap-10 py-14 lg:grid-cols-[0.95fr_1.05fr] lg:py-20">
      <div class="reveal-up">
        <p
          class="inline-flex rounded-full border border-amber-200/30 bg-amber-200/10 px-3 py-1 text-sm font-bold text-amber-100"
        >
          ✦ Tu curiosidad tiene un lugar aquí
        </p>
        <h1 class="display-type mt-5 max-w-2xl text-5xl font-bold leading-[0.93] sm:text-7xl">
          Aprende a pensar<br /><span class="text-[#f2b84b]">en grande.</span>
        </h1>
        <p class="mt-6 max-w-xl text-lg leading-8 text-slate-200">
          La matemática deja de ser una pared: explora ideas, prueba caminos y construye seguridad
          con ejercicios explicados paso a paso.
        </p>
        <p class="mt-4 max-w-xl text-base leading-7 text-slate-300">
          Al registrarte desbloqueas desafíos más profundos y un espacio para seguir avanzando a tu
          ritmo.
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a class="button !bg-[var(--coral)] !text-white hover:!bg-[#d9563c]" href="#courses"
            >Empezar a explorar <span class="ml-2">→</span></a
          ><RouterLink
            class="button-secondary !border-white/30 !bg-white/5 !text-white hover:!bg-white/15"
            to="/exercises/4be20836-6f07-4dd4-abd8-4662091b9143"
            >Probar un ejercicio</RouterLink
          >
        </div>
        <dl class="mt-10 flex gap-8 text-sm">
          <div>
            <dt class="text-slate-400">Explicaciones</dt>
            <dd class="mt-1 text-xl font-bold text-[#f2b84b]">Paso a paso</dd>
          </div>
          <div>
            <dt class="text-slate-400">Notación</dt>
            <dd class="mt-1 text-xl font-bold text-[#f2b84b]">LaTeX</dd>
          </div>
          <div class="hidden sm:block">
            <dt class="text-slate-400">Ritmo</dt>
            <dd class="mt-1 text-xl font-bold text-[#f2b84b]">El tuyo</dd>
          </div>
        </dl>
      </div>
      <div class="reveal-up-delay relative grid grid-cols-2 gap-3 sm:gap-5">
        <div
          class="float-slow absolute -right-2 -top-6 z-10 grid h-16 w-16 place-items-center rounded-2xl bg-[var(--sun)] text-2xl font-black text-[var(--ink)] shadow-xl"
        >
          π
        </div>
        <img
          :src="galleryImages[0].src"
          :alt="galleryImages[0].alt"
          class="col-span-2 h-56 w-full rounded-[2rem] object-cover shadow-2xl ring-1 ring-white/15 sm:h-72"
        /><img
          :src="galleryImages[1].src"
          :alt="galleryImages[1].alt"
          class="h-40 w-full rounded-[1.5rem] object-cover opacity-90 shadow-xl sm:h-48"
        /><img
          :src="galleryImages[2].src"
          :alt="galleryImages[2].alt"
          class="float-delayed h-40 w-full rounded-[1.5rem] object-cover opacity-90 shadow-xl sm:h-48"
        />
        <div
          class="absolute -bottom-4 left-5 rounded-2xl border border-white/20 bg-[#16213e]/85 px-4 py-3 text-sm font-bold text-white shadow-xl backdrop-blur sm:left-10"
        >
          <span class="mr-2 text-[var(--sun)]">✦</span> una idea a la vez
        </div>
      </div>
    </div>
  </section>
  <section id="courses" class="page py-16">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="font-bold uppercase tracking-[0.16em] text-[var(--teal)]">Tu próximo desafío</p>
        <h2 class="display-type mt-2 text-4xl font-bold">Explora por área</h2>
      </div>
      <p class="max-w-md leading-7 text-[var(--muted-ink)]">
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
        class="group relative overflow-hidden rounded-[1.5rem] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[0_10px_24px_rgba(22,33,62,0.05)] transition duration-300 hover:-translate-y-1 hover:border-[var(--teal)] hover:shadow-[0_18px_35px_rgba(22,33,62,0.12)]"
        :to="`/courses/${course.slug}`"
        ><div
          class="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[var(--sun)]/15 transition duration-500 group-hover:scale-150"
        ></div>
        <div class="relative flex items-center justify-between">
          <span
            class="rounded-full bg-[var(--teal)]/10 px-3 py-1 text-xs font-bold text-[var(--teal-dark)]"
            >Curso</span
          ><span class="text-lg text-[var(--coral)] transition group-hover:translate-x-1">→</span>
        </div>
        <h3 class="display-type relative mt-5 text-2xl font-bold">{{ course.name }}</h3>
        <p class="relative mt-2 text-sm leading-6 text-[var(--muted-ink)]">
          {{ course.description || 'Explora los temas y ejercicios.' }}
        </p></RouterLink
      >
    </div>
  </section>
</template>
