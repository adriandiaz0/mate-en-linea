<script setup lang="ts">
import { onMounted, ref } from 'vue'
import LatexBlock from '@/components/LatexBlock.vue'
import StatusMessage from '@/components/StatusMessage.vue'
import { tasksService } from '@/services/tasks.service'
import { useAuthStore } from '@/stores/auth'
import { submissionSchema } from '@/validations/content'
import type { TaskAssignment, TaskRevision, TaskSubmission } from '@/types/domain'

const auth = useAuthStore()
const assignments = ref<TaskAssignment[]>([])
const selected = ref<TaskAssignment | null>(null)
const submission = ref<TaskSubmission | null>(null)
const revisions = ref<TaskRevision[]>([])
const contentLatex = ref('')
const studentNotes = ref('')
const loading = ref(true)
const error = ref('')
const saving = ref(false)
onMounted(async () => {
  try {
    if (auth.user) assignments.value = await tasksService.listMyAssignments(auth.user.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No fue posible cargar tu trabajo.'
  } finally {
    loading.value = false
  }
})
async function open(assignment: TaskAssignment) {
  selected.value = assignment
  submission.value = await tasksService.getSubmission(assignment.id)
  contentLatex.value = submission.value?.content_latex ?? ''
  studentNotes.value = submission.value?.student_notes ?? ''
  revisions.value = submission.value ? await tasksService.listRevisions(submission.value.id) : []
}
async function save(review = false) {
  if (!selected.value) return
  try {
    saving.value = true
    const input = submissionSchema.parse({
      contentLatex: contentLatex.value || undefined,
      studentNotes: studentNotes.value || undefined,
    })
    submission.value = await tasksService.saveSubmission(
      selected.value.id,
      input.contentLatex,
      input.studentNotes,
    )
    if (review && submission.value) await tasksService.requestReview(submission.value.id)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'No se pudo guardar.'
  } finally {
    saving.value = false
  }
}
</script>
<template>
  <section class="page">
    <h1 class="text-3xl font-bold">Mi trabajo</h1>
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
          Tarea {{ assignment.task_id.slice(0, 8)
          }}<span class="block text-xs text-slate-500">{{
            assignment.due_at
              ? `Vence: ${new Date(assignment.due_at).toLocaleDateString()}`
              : 'Sin fecha límite'
          }}</span>
        </button>
      </aside>
      <div v-if="selected" class="panel">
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
          ><button class="button" :disabled="saving" @click="save(true)">
            Solicitar corrección
          </button>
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
