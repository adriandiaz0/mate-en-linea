<script setup lang="ts">
import { onMounted, ref } from 'vue'
import LatexBlock from '@/components/LatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { tasksService } from '@/services/tasks.service'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/error-message'
import { submissionSchema } from '@/validations/content'
import type { StudentTaskAssignment, TaskRevision, TaskSubmission } from '@/types/domain'

const auth = useAuthStore()
const assignments = ref<StudentTaskAssignment[]>([])
const selected = ref<StudentTaskAssignment | null>(null)
const submission = ref<TaskSubmission | null>(null)
const revisions = ref<TaskRevision[]>([])
const contentLatex = ref('')
const studentNotes = ref('')
const loading = ref(true)
const error = ref('')
const saving = ref(false)
const completionMessage = ref('')

const submissionStatusLabel = (status: StudentTaskAssignment['submissionStatus']) => {
  if (status === 'under_review') return 'Entregada · Pendiente de revisión'
  if (status === 'reviewed') return 'Revisada'
  if (status === 'draft') return 'Borrador guardado'
  return 'Pendiente de entrega'
}

const submissionStatusClass = (status: StudentTaskAssignment['submissionStatus']) => {
  if (status === 'under_review') return 'bg-amber-100 text-amber-800'
  if (status === 'reviewed') return 'bg-green-100 text-green-800'
  if (status === 'draft') return 'bg-slate-100 text-slate-700'
  return 'bg-blue-50 text-blue-700'
}

onMounted(async () => {
  try {
    if (auth.user) assignments.value = await tasksService.listMyAssignments(auth.user.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No fue posible cargar tu trabajo.'
  } finally {
    loading.value = false
  }
})
async function open(assignment: StudentTaskAssignment) {
  selected.value = assignment
  submission.value = await tasksService.getSubmission(assignment.id)
  assignment.submissionStatus = submission.value?.status ?? null
  contentLatex.value = submission.value?.content_latex ?? ''
  studentNotes.value = submission.value?.student_notes ?? ''
  revisions.value = submission.value ? await tasksService.listRevisions(submission.value.id) : []
}
async function save(review = false) {
  if (!selected.value) return
  const currentAssignment = selected.value
  try {
    saving.value = true
    error.value = ''
    const input = submissionSchema.parse({
      contentLatex: contentLatex.value || undefined,
      studentNotes: studentNotes.value || undefined,
    })
    const savedSubmission = await tasksService.saveSubmission(
      currentAssignment.id,
      input.contentLatex,
      input.studentNotes,
    )
    submission.value = savedSubmission
    currentAssignment.submissionStatus = savedSubmission.status
    if (review) {
      const reviewedSubmission = await tasksService.requestReview(savedSubmission.id)
      currentAssignment.submissionStatus = reviewedSubmission.status
      completionMessage.value = `La tarea “${currentAssignment.task.title}” fue entregada y está pendiente de revisión.`
      selected.value = null
      submission.value = null
      revisions.value = []
      contentLatex.value = ''
      studentNotes.value = ''
    }
  } catch (e) {
    error.value = getErrorMessage(e, 'No se pudo guardar.')
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <section class="page">
    <h1 class="text-3xl font-bold">Mi trabajo</h1>
    <p
      v-if="completionMessage"
      class="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
      role="status"
    >
      {{ completionMessage }}
    </p>
    <StatusMessage
      :loading="loading"
      :error="error"
      :empty="!loading && !error && !assignments.length ? 'No tienes tareas asignadas.' : undefined"
    />
    <div class="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside class="space-y-2">
        <button
          v-for="assignment in assignments"
          :key="assignment.id"
          class="w-full rounded-lg border p-3 text-left hover:border-blue-400"
          @click="open(assignment)"
        >
          <span class="block font-semibold text-slate-900">{{ assignment.task.title }}</span>
          <span class="mt-1 block text-xs text-slate-500">{{
            assignment.due_at
              ? `Vence: ${new Date(assignment.due_at).toLocaleDateString()}`
              : 'Sin fecha límite'
          }}</span>
          <span
            class="mt-2 inline-flex rounded-full px-2 py-1 text-xs font-medium"
            :class="submissionStatusClass(assignment.submissionStatus)"
          >
            {{ submissionStatusLabel(assignment.submissionStatus) }}
          </span>
        </button>
      </aside>
      <div v-if="selected" class="panel">
        <section>
          <div>
            <h2 class="text-xl font-semibold">{{ selected.task.title }}</h2>
            <p v-if="selected.task.description" class="mt-1 text-sm text-slate-600">
              {{ selected.task.description }}
            </p>
          </div>
          <h3 class="mt-6 text-lg font-semibold">Ejercicios de la tarea</h3>
          <p v-if="!selected.exercises.length" class="mt-2 text-sm text-slate-500">
            Esta tarea todavía no tiene ejercicios disponibles.
          </p>
          <div v-else class="mt-3 space-y-3">
            <details
              v-for="(exercise, index) in selected.exercises"
              :key="exercise.id"
              class="rounded-xl border border-slate-200 bg-slate-50"
              :open="index === 0"
            >
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 p-4">
                <span>
                  <span class="block font-semibold text-slate-900">
                    {{ exercise.position }}. {{ exercise.title }}
                  </span>
                  <span class="mt-1 block text-sm text-slate-500">
                    Nivel {{ exercise.difficulty }}/5
                  </span>
                </span>
                <span class="text-sm font-medium text-blue-700">Mostrar / ocultar</span>
              </summary>
              <div class="border-t border-slate-200 bg-white p-4">
                <h4 class="font-semibold text-slate-900">Enunciado</h4>
                <LatexBlock class="mt-3" :source="exercise.statement_latex" />
                <div class="mt-5">
                  <h4 class="font-semibold text-slate-900">Explicación</h4>
                  <LatexBlock class="mt-3" :source="exercise.explanation_latex" />
                </div>
              </div>
            </details>
          </div>
        </section>
        <div class="my-8 border-t border-slate-200"></div>
        <h2 class="text-xl font-semibold">Resolución</h2>
        <label class="label mt-4"
          >Tu solución en LaTeX<textarea v-model="contentLatex" class="field min-h-40" /></label
        ><LatexBlock
          v-if="contentLatex"
          class="mt-3 rounded-lg bg-slate-50 p-4"
          :source="contentLatex"
        /><label class="label mt-4"
          >Nota para el profesor<textarea v-model="studentNotes" class="field" />
        </label>
        <div class="mt-4 flex gap-3">
          <button class="button-secondary" :disabled="saving" @click="save()">Guardar</button
          ><button
            v-if="
              selected.submissionStatus !== 'under_review' &&
              selected.submissionStatus !== 'reviewed'
            "
            class="button"
            :disabled="saving"
            @click="save(true)"
          >
            Solicitar corrección
          </button>
          <span
            v-else
            class="inline-flex items-center rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800"
          >
            {{ submissionStatusLabel(selected.submissionStatus) }}
          </span>
        </div>
        <div v-if="revisions.length" class="mt-8">
          <h3 class="font-semibold">Correcciones</h3>
          <article
            v-for="revision in revisions"
            :key="revision.id"
            class="mt-3 rounded-lg bg-violet-50 p-4"
          >
            <LatexBlock :source="revision.correction_latex" />
            <p v-if="revision.teacher_feedback" class="mt-2 text-sm">
              {{ revision.teacher_feedback }}
            </p>
            <p v-if="revision.score !== null" class="mt-2 text-sm font-medium">
              Puntuación: {{ revision.score }}
            </p>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>
