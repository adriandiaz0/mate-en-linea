import { supabase } from '@/lib/supabase'
import type {
  AssignedTaskExercise,
  Exercise,
  AssignableStudent,
  ReviewSubmission,
  StudentTaskAssignment,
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
interface AssignedExerciseRow {
  task_id: string
  position: number
  exercise: OneOrMany<Exercise>
}
interface SubmissionStatusRow {
  assignment_id: string
  status: TaskSubmission['status']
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
  async listMyAssignments(userId: string): Promise<StudentTaskAssignment[]> {
    const { data: assignments, error: assignmentsError } = await supabase
      .from('task_assignments')
      .select('*')
      .eq('student_id', userId)
      .order('due_at')
    check(assignmentsError)
    if (!assignments?.length) return []

    const taskIds = [...new Set(assignments.map((assignment) => assignment.task_id))]
    const assignmentIds = assignments.map((assignment) => assignment.id)
    const [
      { data: tasks, error: tasksError },
      { data: taskExercises, error: exercisesError },
      { data: submissions, error: submissionsError },
    ] = await Promise.all([
      supabase.from('tasks').select('id,title,description,due_at').in('id', taskIds),
      supabase
        .from('task_exercises')
        .select(
          'task_id,position,exercise:exercises(id,topic_id,title,statement_latex,explanation_latex,difficulty,answer_latex,published)',
        )
        .in('task_id', taskIds)
        .order('position'),
      supabase
        .from('task_submissions')
        .select('assignment_id,status')
        .in('assignment_id', assignmentIds),
    ])
    check(tasksError)
    check(exercisesError)
    check(submissionsError)

    const taskById = new Map((tasks ?? []).map((task) => [task.id, task]))
    const submissionStatusByAssignment = new Map(
      ((submissions ?? []) as SubmissionStatusRow[]).map((submission) => [
        submission.assignment_id,
        submission.status,
      ]),
    )
    const exercisesByTask = new Map<string, AssignedTaskExercise[]>()
    for (const row of (taskExercises ?? []) as AssignedExerciseRow[]) {
      const exercise = firstRelation(row.exercise)
      if (!exercise) continue
      const current = exercisesByTask.get(row.task_id) ?? []
      current.push({ ...exercise, position: row.position })
      exercisesByTask.set(row.task_id, current)
    }

    return assignments.flatMap((assignment) => {
      const task = taskById.get(assignment.task_id)
      return task
        ? [
            {
              ...assignment,
              task,
              exercises: exercisesByTask.get(assignment.task_id) ?? [],
              submissionStatus: submissionStatusByAssignment.get(assignment.id) ?? null,
            },
          ]
        : []
    })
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
    const { data, error } = await supabase
      .from('task_submissions')
      .update({ status: 'under_review', requested_review_at: new Date().toISOString() })
      .eq('id', id)
      .select('id,status')
      .single()
    check(error)
    if (!data) throw new Error('No se pudo confirmar la solicitud de corrección.')
    return data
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
      .select('id,task_id,student_id')
      .in('id', assignmentIds)
    check(assignmentsError)
    const taskIds = [...new Set((assignments ?? []).map((assignment) => assignment.task_id))]
    const [{ data: tasks, error: tasksError }, { data: students, error: studentsError }] =
      await Promise.all([
        supabase.from('tasks').select('id,title').in('id', taskIds),
        supabase.rpc('get_assignable_students'),
      ])
    check(tasksError)
    check(studentsError)
    const taskByAssignment = new Map(
      (assignments ?? []).map((assignment) => [assignment.id, assignment.task_id]),
    )
    const studentByAssignment = new Map(
      (assignments ?? []).map((assignment) => [assignment.id, assignment.student_id]),
    )
    const titleByTask = new Map((tasks ?? []).map((task) => [task.id, task.title]))
    const studentNameById = new Map(
      ((students ?? []) as AssignableStudent[]).map((student) => [
        student.id,
        [student.first_name, student.last_name].filter(Boolean).join(' '),
      ]),
    )
    return submissions.map((submission) => ({
      ...submission,
      taskTitle:
        titleByTask.get(taskByAssignment.get(submission.assignment_id) ?? '') ?? 'Tarea sin título',
      studentName:
        studentNameById.get(studentByAssignment.get(submission.assignment_id) ?? '') ??
        'Estudiante asignado',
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
