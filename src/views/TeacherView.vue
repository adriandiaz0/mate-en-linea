<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import LatexBlock from '@/components/LatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import TasksManagementPanel from '@/modules/tasks/TasksManagementPanel.vue'
import { adminService } from '@/services/admin.service'
import { coursesService } from '@/services/courses.service'
import { useAuthStore } from '@/stores/auth'
import { useTaskContentStore } from '@/stores/task-content'
import { getErrorMessage } from '@/utils/error-message'
import {
  courseSchema,
  exerciseSchema,
  promoteTeacherSchema,
  topicSchema,
} from '@/validations/content'
import type { AdministrationMetrics, Course, Topic } from '@/types/domain'

const auth = useAuthStore()
const activeSection = ref<'teaching' | 'administration'>('teaching')
const activeTeachingTab = ref<'content' | 'exercises' | 'tasks'>('content')
const message = ref('')
const error = ref('')
const busy = ref(false)
const courses = ref<Course[]>([])
const topics = ref<Topic[]>([])
const metrics = ref<AdministrationMetrics | null>(null)
const metricsLoading = ref(false)
const metricsError = ref('')
const teacherEmail = ref('')
const promoting = ref(false)
const promotionMessage = ref('')
const promotionError = ref('')
const taskContent = useTaskContentStore()
const courseName = ref('')
const courseDescription = ref('')
const selectedCourseId = ref('')
const topicName = ref('')
const selectedTopicId = ref('')
const exerciseTitle = ref('')
const statementLatex = ref('')
const explanationLatex = ref('')
const difficulty = ref(1)
const answerLatex = ref('')
const selectedTopic = computed(() =>
  topics.value.find((topic) => topic.id === selectedTopicId.value),
)
const clearExerciseForm = () => {
  exerciseTitle.value = ''
  statementLatex.value = ''
  explanationLatex.value = ''
  difficulty.value = 1
  answerLatex.value = ''
  error.value = ''
}
async function loadCourses() {
  try {
    courses.value = await coursesService.listCourses()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudieron cargar los cursos.'
  }
}
async function loadTopics(courseId: string) {
  topics.value = courseId ? await coursesService.listTopics(courseId) : []
  selectedTopicId.value = ''
}
onMounted(loadCourses)
watch(selectedCourseId, loadTopics)
async function loadMetrics() {
  if (auth.profile?.role !== 'administrator') return
  try {
    metricsLoading.value = true
    metricsError.value = ''
    metrics.value = await adminService.getMetrics()
  } catch (e) {
    metricsError.value =
      e instanceof Error ? e.message : 'No fue posible cargar las métricas administrativas.'
  } finally {
    metricsLoading.value = false
  }
}
async function promoteTeacher() {
  try {
    promoting.value = true
    promotionMessage.value = ''
    promotionError.value = ''
    const input = promoteTeacherSchema.parse({ email: teacherEmail.value })
    await adminService.promoteToTeacher(input.email)
    teacherEmail.value = ''
    promotionMessage.value = 'La cuenta fue convertida a docente.'
    await loadMetrics()
  } catch (e) {
    promotionError.value = getErrorMessage(e, 'No fue posible convertir la cuenta.')
  } finally {
    promoting.value = false
  }
}
watch(activeSection, (section) => {
  if (section === 'administration') void loadMetrics()
})
async function createCourse() {
  try {
    busy.value = true
    const input = courseSchema.parse({
      name: courseName.value,
      description: courseDescription.value || undefined,
    })
    if (!auth.user) throw new Error('Sesión no disponible.')
    const course = await coursesService.createCourse(input, auth.user.id)
    if (!course) throw new Error('Supabase no devolvió el curso creado.')
    await loadCourses()
    selectedCourseId.value = course.id
    courseName.value = ''
    courseDescription.value = ''
    message.value = `Curso “${course.name}” creado.`
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo crear el curso.')
  } finally {
    busy.value = false
  }
}
async function createTopic() {
  try {
    const input = topicSchema.parse({ courseId: selectedCourseId.value, name: topicName.value })
    const topic = await coursesService.createTopic(input)
    if (!topic) throw new Error('Supabase no devolvió el tema creado.')
    await loadTopics(selectedCourseId.value)
    selectedTopicId.value = topic.id
    topicName.value = ''
    message.value = `Tema “${topic.name}” creado.`
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo crear el tema.')
  }
}
async function createExercise() {
  try {
    const input = exerciseSchema.parse({
      topicId: selectedTopicId.value,
      title: exerciseTitle.value,
      statementLatex: statementLatex.value,
      explanationLatex: explanationLatex.value,
      difficulty: difficulty.value,
      answerLatex: answerLatex.value || undefined,
      published: true,
    })
    const exercise = await coursesService.createExercise(input)
    if (!exercise) throw new Error('Supabase no devolvió el ejercicio creado.')
    taskContent.invalidateAvailableExercises()
    clearExerciseForm()
    message.value = `Ejercicio “${exercise.title}” creado y publicado.`
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo crear el ejercicio.')
  }
}
</script>
<template>
  <section class="page">
    <h1 class="display-type text-4xl font-bold">Gestión</h1>
    <div
      v-if="auth.profile?.role === 'administrator'"
      class="mt-7 inline-flex rounded-2xl border border-[var(--line)] bg-white/60 p-1.5 shadow-sm"
      role="tablist"
      aria-label="Áreas de gestión"
    >
      <button
        class="rounded-xl px-4 py-2.5 text-sm font-bold transition sm:px-5"
        :class="
          activeSection === 'teaching'
            ? 'bg-[var(--teal)] text-white shadow-md shadow-teal-900/15'
            : 'text-[var(--muted-ink)] hover:text-[var(--teal-dark)]'
        "
        role="tab"
        :aria-selected="activeSection === 'teaching'"
        @click="activeSection = 'teaching'"
      >
        Gestión docente
      </button>
      <button
        class="rounded-xl px-4 py-2.5 text-sm font-bold transition sm:px-5"
        :class="
          activeSection === 'administration'
            ? 'bg-[var(--teal)] text-white shadow-md shadow-teal-900/15'
            : 'text-[var(--muted-ink)] hover:text-[var(--teal-dark)]'
        "
        role="tab"
        :aria-selected="activeSection === 'administration'"
        @click="activeSection = 'administration'"
      >
        Gestión administrativa
      </button>
    </div>
    <div v-if="activeSection === 'teaching'" class="mt-7">
      <div>
        <h2 class="display-type text-3xl font-bold">Gestión docente</h2>
        <p class="mt-2 text-[var(--muted-ink)]">
          Crea, organiza y acompaña el aprendizaje desde un solo lugar.
        </p>
      </div>
      <div
        class="mt-5 flex flex-wrap gap-2 border-b border-[var(--line)] pb-3"
        role="tablist"
        aria-label="Herramientas docentes"
      >
        <button
          class="rounded-full px-4 py-2 text-sm font-bold transition"
          :class="
            activeTeachingTab === 'content'
              ? 'bg-[var(--ink)] text-white shadow-md shadow-slate-900/15'
              : 'text-[var(--muted-ink)] hover:bg-white hover:text-[var(--teal-dark)]'
          "
          role="tab"
          :aria-selected="activeTeachingTab === 'content'"
          @click="activeTeachingTab = 'content'"
        >
          Cursos y temas
        </button>
        <button
          class="rounded-full px-4 py-2 text-sm font-bold transition"
          :class="
            activeTeachingTab === 'exercises'
              ? 'bg-[var(--ink)] text-white shadow-md shadow-slate-900/15'
              : 'text-[var(--muted-ink)] hover:bg-white hover:text-[var(--teal-dark)]'
          "
          role="tab"
          :aria-selected="activeTeachingTab === 'exercises'"
          @click="activeTeachingTab = 'exercises'"
        >
          Ejercicios
        </button>
        <button
          class="rounded-full px-4 py-2 text-sm font-bold transition"
          :class="
            activeTeachingTab === 'tasks'
              ? 'bg-[var(--ink)] text-white shadow-md shadow-slate-900/15'
              : 'text-[var(--muted-ink)] hover:bg-white hover:text-[var(--teal-dark)]'
          "
          role="tab"
          :aria-selected="activeTeachingTab === 'tasks'"
          @click="activeTeachingTab = 'tasks'"
        >
          Tareas
        </button>
      </div>
      <p class="mt-3 text-sm text-[var(--muted-ink)]">
        {{
          activeTeachingTab === 'content'
            ? 'Diseña la estructura de aprendizaje: cursos y temas.'
            : activeTeachingTab === 'exercises'
              ? 'Crea ejercicios y comprueba cómo los verá el estudiante.'
              : 'Prepara, publica y revisa las tareas del grupo.'
        }}
      </p>
    </div>
    <p v-if="error" class="mt-4 text-red-600">{{ error }}</p>
    <p v-if="message" class="mt-4 text-green-700">{{ message }}</p>
    <div
      v-if="activeSection === 'teaching' && activeTeachingTab === 'content'"
      class="mt-6 grid gap-6 lg:grid-cols-2"
    >
      <form class="panel space-y-3" @submit.prevent="createCourse">
        <h2 class="font-semibold">Crear curso</h2>
        <label class="label"
          >Nombre<input v-model="courseName" class="field" placeholder="Álgebra" /></label
        ><label class="label"
          >Descripción<textarea v-model="courseDescription" class="field" /></label
        ><button class="button" :disabled="busy">Crear curso</button>
      </form>
      <div class="panel space-y-4">
        <form class="space-y-3" @submit.prevent="createTopic">
          <h2 class="font-semibold">Crear tema</h2>
          <label class="label"
            >Curso<select v-model="selectedCourseId" class="field">
              <option value="">Selecciona un curso</option>
              <option v-for="course in courses" :key="course.id" :value="course.id">
                {{ course.name }}
              </option>
            </select></label
          ><label class="label"
            >Nombre<input v-model="topicName" class="field" placeholder="Ecuaciones" /></label
          ><button class="button" :disabled="!selectedCourseId">Crear tema</button>
        </form>
        <div class="border-t border-slate-200 pt-4">
          <h3 class="text-sm font-semibold text-slate-800">Temas disponibles</h3>
          <p v-if="!selectedCourseId" class="mt-2 text-sm text-slate-500">
            Selecciona un curso para ver sus temas.
          </p>
          <p v-else-if="!topics.length" class="mt-2 text-sm text-slate-500">
            Este curso todavía no tiene temas.
          </p>
          <ul v-else class="mt-2 space-y-1 text-sm text-slate-700">
            <li v-for="topic in topics" :key="topic.id" class="rounded-md bg-slate-50 px-3 py-2">
              {{ topic.name }}
            </li>
          </ul>
        </div>
      </div>
    </div>
    <div
      v-else-if="activeSection === 'teaching' && activeTeachingTab === 'exercises'"
      class="mt-6 grid gap-6 xl:grid-cols-2"
    >
      <form class="panel space-y-4" @submit.prevent="createExercise">
        <h2 class="text-xl font-semibold">Crear ejercicio</h2>
        <label class="label"
          >Curso<select v-model="selectedCourseId" class="field">
            <option value="">Selecciona un curso</option>
            <option v-for="course in courses" :key="course.id" :value="course.id">
              {{ course.name }}
            </option>
          </select></label
        ><label class="label"
          >Tema<select v-model="selectedTopicId" class="field" :disabled="!selectedCourseId">
            <option value="">Selecciona un tema</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">
              {{ topic.name }}
            </option>
          </select></label
        ><label class="label">Título<input v-model="exerciseTitle" class="field" /></label
        ><label class="label"
          >Enunciado LaTeX<textarea v-model="statementLatex" class="field min-h-28" /></label
        ><label class="label"
          >Explicación LaTeX<textarea v-model="explanationLatex" class="field min-h-36" /></label
        ><label class="label"
          >Dificultad<input
            v-model.number="difficulty"
            class="field"
            type="number"
            min="1"
            max="5" /></label
        ><label class="label"
          >Respuesta LaTeX (opcional)<textarea v-model="answerLatex" class="field" />
        </label>
        <div class="flex flex-wrap gap-3">
          <button class="button" :disabled="!selectedTopicId">Crear y publicar ejercicio</button>
          <button class="button-secondary" type="button" @click="clearExerciseForm">Limpiar</button>
        </div>
      </form>

      <aside class="panel h-fit xl:sticky xl:top-6" aria-label="Previsualización del ejercicio">
        <p class="text-sm font-medium text-blue-700">Previsualización</p>
        <p class="mt-1 text-sm text-slate-600">Así se mostrará el ejercicio antes de publicarlo.</p>
        <div class="mt-5 rounded-xl bg-slate-50 p-5">
          <p class="text-sm text-slate-500">
            {{ selectedTopic?.name ?? 'Tema sin seleccionar' }} · Nivel {{ difficulty }}/5
          </p>
          <h2 class="mt-2 text-2xl font-bold text-slate-900">
            {{ exerciseTitle || 'Título del ejercicio' }}
          </h2>
          <section class="mt-5 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
            <h3 class="font-semibold text-slate-900">Enunciado</h3>
            <LatexBlock
              v-if="statementLatex"
              class="mt-4 text-slate-900"
              :source="statementLatex"
            />
            <p v-else class="mt-3 text-sm text-slate-500">
              Escribe el enunciado en LaTeX para previsualizarlo aquí.
            </p>
          </section>
          <section class="mt-6">
            <h3 class="text-lg font-semibold text-slate-900">Explicación</h3>
            <LatexBlock
              v-if="explanationLatex"
              class="mt-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
              :source="explanationLatex"
            />
            <p v-else class="mt-3 text-sm text-slate-500">
              La explicación aparecerá aquí al escribirla.
            </p>
          </section>
          <section v-if="answerLatex" class="mt-6">
            <h3 class="text-lg font-semibold text-slate-900">Respuesta</h3>
            <LatexBlock
              class="mt-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"
              :source="answerLatex"
            />
          </section>
        </div>
      </aside>
    </div>
    <TasksManagementPanel
      v-else-if="activeSection === 'teaching' && activeTeachingTab === 'tasks'"
    />
    <div v-else-if="activeSection === 'administration'" class="mt-6">
      <div class="flex items-end justify-between gap-4">
        <div>
          <h2 class="display-type text-3xl font-bold">Gestión administrativa</h2>
          <p class="mt-2 text-[var(--muted-ink)]">
            Resumen agregado de la plataforma. No se muestran datos personales.
          </p>
        </div>
        <button class="button-secondary" :disabled="metricsLoading" @click="loadMetrics">
          Actualizar
        </button>
      </div>
      <StatusMessage class="mt-5" :loading="metricsLoading" :error="metricsError" />
      <div v-if="metrics" class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="item in [
            { label: 'Estudiantes registrados', value: metrics.registeredStudents },
            { label: 'Docentes registrados', value: metrics.registeredTeachers },
            { label: 'Cursos publicados', value: metrics.publishedCourses },
            { label: 'Temas creados', value: metrics.topics },
            { label: 'Ejercicios publicados', value: metrics.publishedExercises },
            { label: 'Tareas asignadas', value: metrics.assignedTasks },
            { label: 'Trabajos guardados', value: metrics.savedSubmissions },
            { label: 'Correcciones pendientes', value: metrics.pendingReviews },
            { label: 'Correcciones publicadas', value: metrics.publishedRevisions },
          ]"
          :key="item.label"
          class="panel p-5"
        >
          <p class="text-sm font-medium text-slate-600">{{ item.label }}</p>
          <p class="mt-2 text-4xl font-bold text-[var(--teal-dark)]">{{ item.value }}</p>
        </article>
      </div>
      <div>
        <p class="mt-2 text-[var(--muted-ink)]">Conversión de cuenta a tipo docente.</p>
      </div>
      <div class="panel mt-6 max-w-2xl">
        <h3 class="text-lg font-semibold">Convertir cuenta a docente</h3>
        <p class="mt-1 text-slate-600">
          La cuenta debe existir y tener actualmente el rol de estudiante.
        </p>
        <form class="mt-4 flex flex-col gap-3 sm:flex-row" @submit.prevent="promoteTeacher">
          <label class="sr-only" for="teacher-email">Correo de la cuenta</label>
          <input
            id="teacher-email"
            v-model="teacherEmail"
            class="field mt-0"
            type="email"
            placeholder="correo@ejemplo.com"
          />
          <button class="button shrink-0" :disabled="promoting">
            {{ promoting ? 'Convirtiendo…' : 'Convertir a docente' }}
          </button>
        </form>
        <p v-if="promotionError" class="mt-3 text-sm text-red-600">{{ promotionError }}</p>
        <p v-if="promotionMessage" class="mt-3 text-sm text-green-700">{{ promotionMessage }}</p>
      </div>
    </div>
  </section>
</template>
