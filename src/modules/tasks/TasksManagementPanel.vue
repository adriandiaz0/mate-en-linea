<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import LatexBlock from '@/components/LatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { tasksService } from '@/services/tasks.service'
import { adminService } from '@/services/admin.service'
import { useAuthStore } from '@/stores/auth'
import { useTaskContentStore } from '@/stores/task-content'
import { getErrorMessage } from '@/utils/error-message'
import type {
  AdminTaskSummary,
  AssignableStudent,
  ReviewSubmission,
  TaskExerciseOption,
  TeacherTaskSummary,
} from '@/types/domain'
import { publishTaskSchema, revisionSchema, taskSchema } from '@/validations/content'

const auth = useAuthStore()
const taskContent = useTaskContentStore()
const exercises = ref<TaskExerciseOption[]>([])
const selectedExerciseIds = ref<string[]>([])
const title = ref('')
const description = ref('')
const dueAt = ref('')
const loadingExercises = ref(true)
const creatingTask = ref(false)
const taskMessage = ref('')
const taskError = ref('')
const reviewItems = ref<ReviewSubmission[]>([])
const reviewLoading = ref(true)
const reviewError = ref('')
const selectedReview = ref<ReviewSubmission | null>(null)
const correctionLatex = ref('')
const teacherFeedback = ref('')
const score = ref<number | undefined>()
const publishingCorrection = ref(false)
const correctionMessage = ref('')
const correctionError = ref('')
const createdTasks = ref<TeacherTaskSummary[]>([])
const createdTasksLoading = ref(true)
const createdTasksError = ref('')
const publicationTask = ref<TeacherTaskSummary | null>(null)
const assignableStudents = ref<AssignableStudent[]>([])
const selectedStudentIds = ref<string[]>([])
const publicationDueAt = ref('')
const studentsLoading = ref(false)
const publicationLoading = ref(false)
const publicationError = ref('')
const adminTasks = ref<AdminTaskSummary[]>([])
const adminTasksLoading = ref(true)
const adminTasksError = ref('')
const isAdministrator = computed(() => auth.profile?.role === 'administrator')

const exercisesByCourse = computed(() => {
  const groups = new Map<string, { name: string; exercises: TaskExerciseOption[] }>()
  for (const exercise of exercises.value) {
    const group = groups.get(exercise.courseId) ?? { name: exercise.courseName, exercises: [] }
    group.exercises.push(exercise)
    groups.set(exercise.courseId, group)
  }
  return [...groups.entries()]
    .map(([id, group]) => ({ id, ...group }))
    .sort((first, second) => first.name.localeCompare(second.name, 'es'))
})

const loadExercises = async () => {
  try {
    exercises.value = await taskContent.getAvailableExercises()
  } catch (error) {
    taskError.value =
      error instanceof Error ? error.message : 'No fue posible cargar los ejercicios.'
  } finally {
    loadingExercises.value = false
  }
}

const loadReviews = async () => {
  try {
    reviewLoading.value = true
    reviewError.value = ''
    reviewItems.value = await tasksService.listReviewSubmissions()
  } catch (error) {
    reviewError.value =
      error instanceof Error ? error.message : 'No fue posible cargar los trabajos.'
  } finally {
    reviewLoading.value = false
  }
}

const loadAdminTasks = async () => {
  try {
    adminTasksLoading.value = true
    adminTasksError.value = ''
    adminTasks.value = await adminService.listTasks()
  } catch (error) {
    adminTasksError.value =
      error instanceof Error ? error.message : 'No fue posible cargar las tareas.'
  } finally {
    adminTasksLoading.value = false
  }
}

const loadCreatedTasks = async () => {
  if (!auth.user) return
  try {
    createdTasksLoading.value = true
    createdTasksError.value = ''
    createdTasks.value = await tasksService.listCreatedTasks(auth.user.id)
  } catch (error) {
    createdTasksError.value =
      error instanceof Error ? error.message : 'No fue posible cargar tus tareas.'
  } finally {
    createdTasksLoading.value = false
  }
}

const openPublication = async (task: TeacherTaskSummary) => {
  publicationTask.value = task
  selectedStudentIds.value = []
  publicationDueAt.value = task.due_at ? new Date(task.due_at).toISOString().slice(0, 16) : ''
  publicationError.value = ''
  try {
    studentsLoading.value = true
    assignableStudents.value = await tasksService.listAssignableStudents()
  } catch (error) {
    publicationError.value =
      error instanceof Error ? error.message : 'No fue posible cargar los estudiantes.'
  } finally {
    studentsLoading.value = false
  }
}

const closePublication = () => {
  if (publicationLoading.value) return
  publicationTask.value = null
  publicationError.value = ''
}

const publishTask = async () => {
  try {
    if (!publicationTask.value) throw new Error('Selecciona una tarea para publicar.')
    publicationLoading.value = true
    publicationError.value = ''
    const input = publishTaskSchema.parse({
      taskId: publicationTask.value.id,
      studentIds: selectedStudentIds.value,
      dueAt: publicationDueAt.value ? new Date(publicationDueAt.value).toISOString() : null,
    })
    await tasksService.publishTask(input.taskId, input.studentIds, input.dueAt)
    publicationTask.value = null
    await loadCreatedTasks()
  } catch (error) {
    publicationError.value = getErrorMessage(error, 'No fue posible publicar la tarea.')
  } finally {
    publicationLoading.value = false
  }
}

onMounted(() => {
  if (isAdministrator.value) void loadAdminTasks()
  else {
    void loadExercises()
    void loadReviews()
    void loadCreatedTasks()
  }
})

const createTask = async () => {
  try {
    if (!auth.user) throw new Error('Sesión no disponible.')
    creatingTask.value = true
    taskError.value = ''
    taskMessage.value = ''
    const input = taskSchema.parse({
      title: title.value,
      description: description.value || undefined,
      dueAt: dueAt.value ? new Date(dueAt.value).toISOString() : undefined,
      exerciseIds: selectedExerciseIds.value,
    })
    const task = await tasksService.createTaskWithExercises(input, auth.user.id)
    taskMessage.value = `La tarea “${task.title}” fue creada como borrador con ${input.exerciseIds.length} ejercicio(s). Publícala desde “Mis tareas creadas” cuando esté lista.`
    title.value = ''
    description.value = ''
    dueAt.value = ''
    selectedExerciseIds.value = []
    await loadCreatedTasks()
  } catch (error) {
    taskError.value = getErrorMessage(error, 'No fue posible crear la tarea.')
  } finally {
    creatingTask.value = false
  }
}

const selectReview = (review: ReviewSubmission) => {
  selectedReview.value = review
  correctionLatex.value = ''
  teacherFeedback.value = ''
  score.value = undefined
  correctionMessage.value = ''
  correctionError.value = ''
}

const publishCorrection = async () => {
  try {
    if (!auth.user || !selectedReview.value) throw new Error('Selecciona un trabajo para corregir.')
    publishingCorrection.value = true
    correctionError.value = ''
    correctionMessage.value = ''
    const input = revisionSchema.parse({
      correctionLatex: correctionLatex.value,
      teacherFeedback: teacherFeedback.value || undefined,
      score: score.value,
    })
    await tasksService.addRevision({
      submissionId: selectedReview.value.id,
      teacherId: auth.user.id,
      ...input,
    })
    correctionMessage.value = 'La corrección fue publicada para el estudiante.'
    selectedReview.value = null
    correctionLatex.value = ''
    teacherFeedback.value = ''
    score.value = undefined
    await loadReviews()
  } catch (error) {
    correctionError.value = getErrorMessage(error, 'No fue posible publicar la corrección.')
  } finally {
    publishingCorrection.value = false
  }
}
</script>

<template>
  <section v-if="isAdministrator" class="panel mt-6">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="text-xl font-semibold">Tareas de la plataforma</h2>
        <p class="mt-1 text-sm text-slate-600">
          Vista de auditoría: no incluye estudiantes, entregas ni acciones de modificación.
        </p>
      </div>
      <button class="button-secondary" :disabled="adminTasksLoading" @click="loadAdminTasks">
        Actualizar
      </button>
    </div>
    <StatusMessage
      class="mt-4"
      :loading="adminTasksLoading"
      :error="adminTasksError"
      :empty="
        !adminTasksLoading && !adminTasksError && !adminTasks.length
          ? 'No hay tareas creadas todavía.'
          : undefined
      "
    />
    <ul
      v-if="adminTasks.length"
      class="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200"
    >
      <li v-for="task in adminTasks" :key="task.id" class="p-4">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 class="font-semibold text-slate-900">{{ task.title }}</h3>
            <p v-if="task.description" class="mt-1 text-sm text-slate-600">
              {{ task.description }}
            </p>
          </div>
          <span
            class="rounded-full px-2 py-1 text-xs font-medium"
            :class="task.published ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'"
            >{{ task.published ? 'Publicada' : 'Borrador' }}</span
          >
        </div>
        <p class="mt-2 text-xs text-slate-500">
          Fecha límite:
          {{ task.due_at ? new Date(task.due_at).toLocaleString('es') : 'Sin fecha límite' }}
        </p>
      </li>
    </ul>
  </section>
  <div v-else class="mt-6 space-y-8">
    <div class="grid gap-8 xl:grid-cols-[1.05fr_0.95fr]">
      <form class="panel space-y-4" @submit.prevent="createTask">
        <div>
          <h2 class="text-xl font-semibold">Crear tarea</h2>
          <p class="mt-1 text-sm text-slate-600">
            Selecciona uno o más ejercicios publicados. La asignación a estudiantes se realizará
            después.
          </p>
        </div>
        <label class="label"
          >Título<input v-model="title" class="field" placeholder="Práctica de límites"
        /></label>
        <label class="label"
          >Descripción<textarea
            v-model="description"
            class="field min-h-24"
            placeholder="Indicaciones para resolver la tarea"
          />
        </label>
        <label class="label"
          >Fecha límite (opcional)<input v-model="dueAt" class="field" type="datetime-local"
        /></label>
        <div>
          <p class="label">Ejercicios</p>
          <StatusMessage class="mt-2" :loading="loadingExercises" :error="taskError" />
          <div
            v-if="!loadingExercises && exercisesByCourse.length"
            class="mt-2 max-h-72 space-y-4 overflow-y-auto rounded-lg border border-slate-200 p-3"
          >
            <section v-for="course in exercisesByCourse" :key="course.id">
              <h3 class="border-b border-slate-200 pb-1 text-sm font-semibold text-slate-800">
                {{ course.name }}
              </h3>
              <div class="mt-1 space-y-1">
                <label
                  v-for="exercise in course.exercises"
                  :key="exercise.id"
                  class="flex cursor-pointer gap-3 rounded-md p-2 hover:bg-slate-50"
                  ><input
                    v-model="selectedExerciseIds"
                    type="checkbox"
                    :value="exercise.id"
                    class="mt-1"
                  /><span
                    ><span class="block font-medium">{{ exercise.title }}</span
                    ><span class="text-sm text-slate-500"
                      >{{ exercise.topicName }} · Nivel {{ exercise.difficulty }}/5</span
                    ></span
                  ></label
                >
              </div>
            </section>
          </div>
        </div>
        <p v-if="taskMessage" class="text-sm text-green-700">{{ taskMessage }}</p>
        <button class="button" :disabled="creatingTask || !selectedExerciseIds.length">
          {{ creatingTask ? 'Creando…' : 'Crear tarea' }}
        </button>
      </form>

      <section class="panel">
        <div class="flex items-start justify-between gap-4">
          <div>
            <h2 class="text-xl font-semibold">Revisar trabajos</h2>
            <p class="mt-1 text-sm text-slate-600">
              Trabajos guardados, enviados para corrección y trabajos ya revisados.
            </p>
          </div>
          <button class="button-secondary" :disabled="reviewLoading" @click="loadReviews">
            Actualizar
          </button>
        </div>
        <StatusMessage
          class="mt-4"
          :loading="reviewLoading"
          :error="reviewError"
          :empty="
            !reviewLoading && !reviewError && !reviewItems.length
              ? 'No hay trabajos para revisar todavía.'
              : undefined
          "
        />
        <p v-if="correctionMessage" class="mt-4 text-sm text-green-700">
          {{ correctionMessage }}
        </p>
        <div v-if="reviewItems.length" class="mt-4 grid gap-5 lg:grid-cols-[200px_1fr]">
          <div class="space-y-2">
            <button
              v-for="review in reviewItems"
              :key="review.id"
              class="w-full rounded-lg border p-3 text-left"
              :class="
                selectedReview?.id === review.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-slate-200 hover:border-blue-300'
              "
              @click="selectReview(review)"
            >
              <span class="block font-medium">{{ review.taskTitle }}</span>
              <span class="mt-1 block text-sm text-slate-600">{{ review.studentName }}</span>
              <span class="mt-1 block text-xs text-slate-500">{{
                review.status === 'draft'
                  ? 'Guardado'
                  : review.status === 'under_review'
                    ? 'Pendiente'
                    : 'Revisado'
              }}</span>
            </button>
          </div>
          <div v-if="selectedReview" class="rounded-xl bg-slate-50 p-4">
            <h3 class="font-semibold">Solución del estudiante</h3>
            <p class="mt-1 text-sm text-slate-600">
              Entregado por: {{ selectedReview.studentName }}
            </p>
            <LatexBlock
              v-if="selectedReview.content_latex"
              class="mt-3 rounded-lg bg-white p-3"
              :source="selectedReview.content_latex"
            />
            <p v-else class="mt-3 text-sm text-slate-500">No se escribió una solución en LaTeX.</p>
            <p v-if="selectedReview.student_notes" class="mt-3 text-sm text-slate-700">
              {{ selectedReview.student_notes }}
            </p>
            <form class="mt-5 space-y-3" @submit.prevent="publishCorrection">
              <label class="label"
                >Corrección en LaTeX<textarea
                  v-model="correctionLatex"
                  class="field min-h-24"
                /></label
              ><LatexBlock
                v-if="correctionLatex"
                class="rounded-lg bg-white p-3"
                :source="correctionLatex"
              /><label class="label"
                >Comentarios<input v-model="teacherFeedback" class="field" /></label
              ><label class="label"
                >Puntuación (0–100, opcional)<input
                  v-model.number="score"
                  class="field"
                  type="number"
                  min="0"
                  max="100"
              /></label>
              <p v-if="correctionError" class="text-sm text-red-600">{{ correctionError }}</p>
              <button class="button" :disabled="publishingCorrection">
                {{ publishingCorrection ? 'Publicando…' : 'Publicar corrección' }}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
    <section class="panel">
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-xl font-semibold">Mis tareas creadas</h2>
          <p class="mt-1 text-sm text-slate-600">
            Solo se muestran las tareas creadas por tu cuenta.
          </p>
        </div>
        <button class="button-secondary" :disabled="createdTasksLoading" @click="loadCreatedTasks">
          Actualizar
        </button>
      </div>
      <StatusMessage
        class="mt-4"
        :loading="createdTasksLoading"
        :error="createdTasksError"
        :empty="
          !createdTasksLoading && !createdTasksError && !createdTasks.length
            ? 'Todavía no has creado tareas.'
            : undefined
        "
      />
      <ul
        v-if="createdTasks.length"
        class="mt-4 divide-y divide-slate-200 rounded-lg border border-slate-200"
      >
        <li v-for="task in createdTasks" :key="task.id" class="p-4">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="font-semibold text-slate-900">{{ task.title }}</h3>
              <p v-if="task.description" class="mt-1 text-sm text-slate-600">
                {{ task.description }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <span
                class="rounded-full px-2 py-1 text-xs font-medium"
                :class="
                  task.published ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-600'
                "
                >{{ task.published ? 'Publicada' : 'Borrador' }}</span
              >
              <button
                v-if="!task.published"
                class="button-secondary"
                @click="openPublication(task)"
              >
                Publicar
              </button>
            </div>
          </div>
          <p class="mt-2 text-xs text-slate-500">
            Fecha límite:
            {{ task.due_at ? new Date(task.due_at).toLocaleString('es') : 'Sin fecha límite' }}
          </p>
        </li>
      </ul>
    </section>
  </div>
  <div
    v-if="publicationTask"
    class="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4"
    role="dialog"
    aria-modal="true"
    @click.self="closePublication"
  >
    <form
      class="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
      @submit.prevent="publishTask"
    >
      <div class="flex items-start justify-between gap-4">
        <div>
          <h2 class="text-2xl font-bold">Publicar tarea</h2>
          <p class="mt-1 text-slate-600">{{ publicationTask.title }}</p>
        </div>
        <button
          class="button-secondary"
          type="button"
          :disabled="publicationLoading"
          @click="closePublication"
        >
          Cerrar
        </button>
      </div>
      <label class="label mt-5"
        >Fecha límite (opcional)<input
          v-model="publicationDueAt"
          class="field"
          type="datetime-local"
      /></label>
      <div class="mt-5">
        <p class="label">Estudiantes asignados</p>
        <StatusMessage
          class="mt-2"
          :loading="studentsLoading"
          :error="publicationError"
          :empty="
            !studentsLoading && !publicationError && !assignableStudents.length
              ? 'No hay estudiantes disponibles para asignar.'
              : undefined
          "
        />
        <div
          v-if="assignableStudents.length"
          class="mt-2 max-h-64 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3"
        >
          <label
            v-for="student in assignableStudents"
            :key="student.id"
            class="flex cursor-pointer items-center gap-3 rounded-md p-2 hover:bg-slate-50"
          >
            <input v-model="selectedStudentIds" type="checkbox" :value="student.id" />
            <span
              >{{ student.first_name
              }}<template v-if="student.last_name"> {{ student.last_name }}</template></span
            >
          </label>
        </div>
      </div>
      <p v-if="publicationError" class="mt-4 text-sm text-red-600">{{ publicationError }}</p>
      <div class="mt-6 flex justify-end gap-3">
        <button
          class="button-secondary"
          type="button"
          :disabled="publicationLoading"
          @click="closePublication"
        >
          Cancelar
        </button>
        <button class="button" :disabled="publicationLoading || !selectedStudentIds.length">
          {{ publicationLoading ? 'Publicando…' : 'Publicar tarea' }}
        </button>
      </div>
    </form>
  </div>
</template>
