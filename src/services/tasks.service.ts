import { supabase } from '@/lib/supabase'
import type {
  Exercise,
  AssignableStudent,
  ReviewSubmission,
  TaskAssignment,
  TaskExerciseOption,
  TaskRevision,
  TaskSubmission,
  TeacherTaskSummary,
} from '@/types/domain'

const check = (error: Error | null) => {
  if (error) throw error
}

type OneOrMany<T> = T | T[] | null

interface TaskCourseRow {
  id: string
  name: string
}
interface TaskTopicRow {
  name: string
  course_id: string
  course: OneOrMany<TaskCourseRow>
}
interface TaskExerciseRow extends Exercise {
  topic: OneOrMany<TaskTopicRow>
}

const firstRelation = <T>(value: OneOrMany<T>): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : value

export const tasksService = {
  async createTask(
    input: { title: string; description?: string; dueAt?: string },
    teacherId: string,
  ) {
    const { data, error } = await supabase
      .from('tasks')
      .insert({
        title: input.title,
        description: input.description || null,
        due_at: input.dueAt || null,
        created_by: teacherId,
        published: false,
      })
      .select()
      .single()
    check(error)
    return data
  },
  async createTaskWithExercises(
    input: { title: string; description?: string; dueAt?: string; exerciseIds: string[] },
    teacherId: string,
  ) {
    const task = await this.createTask(input, teacherId)
    if (!task) throw new Error('Supabase no devolvió la tarea creada.')
    const { error } = await supabase.from('task_exercises').insert(
      input.exerciseIds.map((exerciseId, index) => ({
        task_id: task.id,
        exercise_id: exerciseId,
        position: index + 1,
      })),
    )
    if (error) {
      await supabase.from('tasks').delete().eq('id', task.id)
      throw error
    }
    return task
  },
  async listCreatedTasks(teacherId: string): Promise<TeacherTaskSummary[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('id,title,description,due_at,published,created_at')
      .eq('created_by', teacherId)
      .order('created_at', { ascending: false })
    check(error)
    return data ?? []
  },
  async listAssignableStudents(): Promise<AssignableStudent[]> {
    const { data, error } = await supabase.rpc('get_assignable_students')
    check(error)
    return data ?? []
  },
  async publishTask(taskId: string, studentIds: string[], dueAt: string | null) {
    const { error } = await supabase.rpc('publish_task', {
      p_task_id: taskId,
      p_student_ids: studentIds,
      p_due_at: dueAt,
    })
    check(error)
  },
  async listAvailableExercises(): Promise<TaskExerciseOption[]> {
    const { data, error } = await supabase
      .from('exercises')
      .select(
        'id,topic_id,title,statement_latex,explanation_latex,difficulty,answer_latex,published,topic:topics!exercises_topic_id_fkey(name,course_id,course:courses!topics_course_id_fkey(id,name))',
      )
      .eq('published', true)
      .order('title')
    check(error)
    return ((data ?? []) as TaskExerciseRow[]).flatMap((exercise) => {
      const topic = firstRelation(exercise.topic)
      const course = firstRelation(topic?.course ?? null)
      return topic && course
        ? [{ ...exercise, courseId: course.id, courseName: course.name, topicName: topic.name }]
        : []
    })
  },
  async assignTask(taskId: string, studentId: string, teacherId: string, dueAt?: string) {
    const { data, error } = await supabase
      .from('task_assignments')
      .insert({
        task_id: taskId,
        student_id: studentId,
        assigned_by: teacherId,
        due_at: dueAt || null,
      })
      .select()
      .single()
    check(error)
    return data
  },
  async listMyAssignments(userId: string): Promise<TaskAssignment[]> {
    const { data, error } = await supabase
      .from('task_assignments')
      .select('*')
      .eq('student_id', userId)
      .order('due_at')
    check(error)
    return data ?? []
  },
  async getSubmission(assignmentId: string): Promise<TaskSubmission | null> {
    const { data, error } = await supabase
      .from('task_submissions')
      .select('*')
      .eq('assignment_id', assignmentId)
      .maybeSingle()
    check(error)
    return data
  },
  async saveSubmission(assignmentId: string, contentLatex?: string, studentNotes?: string) {
    const { data, error } = await supabase
      .from('task_submissions')
      .upsert(
        {
          assignment_id: assignmentId,
          content_latex: contentLatex || null,
          student_notes: studentNotes || null,
        },
        { onConflict: 'assignment_id' },
      )
      .select()
      .single()
    check(error)
    return data
  },
  async requestReview(id: string) {
    const { error } = await supabase
      .from('task_submissions')
      .update({ status: 'under_review', requested_review_at: new Date().toISOString() })
      .eq('id', id)
    check(error)
  },
  async listRevisions(submissionId: string): Promise<TaskRevision[]> {
    const { data, error } = await supabase
      .from('task_revisions')
      .select('*')
      .eq('submission_id', submissionId)
      .order('created_at', { ascending: false })
    check(error)
    return data ?? []
  },
  async listReviewSubmissions(): Promise<ReviewSubmission[]> {
    const { data: submissions, error: submissionsError } = await supabase
      .from('task_submissions')
      .select('*')
      .in('status', ['draft', 'under_review', 'reviewed'])
      .order('updated_at', { ascending: false })
    check(submissionsError)
    if (!submissions?.length) return []
    const assignmentIds = submissions.map((submission) => submission.assignment_id)
    const { data: assignments, error: assignmentsError } = await supabase
      .from('task_assignments')
      .select('id,task_id')
      .in('id', assignmentIds)
    check(assignmentsError)
    const taskIds = [...new Set((assignments ?? []).map((assignment) => assignment.task_id))]
    const { data: tasks, error: tasksError } = await supabase
      .from('tasks')
      .select('id,title')
      .in('id', taskIds)
    check(tasksError)
    const taskByAssignment = new Map(
      (assignments ?? []).map((assignment) => [assignment.id, assignment.task_id]),
    )
    const titleByTask = new Map((tasks ?? []).map((task) => [task.id, task.title]))
    return submissions.map((submission) => ({
      ...submission,
      taskTitle:
        titleByTask.get(taskByAssignment.get(submission.assignment_id) ?? '') ?? 'Tarea sin título',
    }))
  },
  async addRevision(input: {
    submissionId: string
    teacherId: string
    correctionLatex: string
    teacherFeedback?: string
    score?: number
  }) {
    const { data, error } = await supabase
      .from('task_revisions')
      .insert({
        submission_id: input.submissionId,
        teacher_id: input.teacherId,
        correction_latex: input.correctionLatex,
        teacher_feedback: input.teacherFeedback || null,
        score: input.score ?? null,
      })
      .select()
      .single()
    check(error)
    const { error: statusError } = await supabase
      .from('task_submissions')
      .update({ status: 'reviewed' })
      .eq('id', input.submissionId)
      .neq('status', 'reviewed')
    check(statusError)
    return data
  },
}
