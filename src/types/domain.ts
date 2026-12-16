export type Role = 'student' | 'teacher' | 'administrator'

export interface Profile {
  id: string
  first_name: string
  last_name: string | null
  phone: string | null
  role: Role
}
export interface Course {
  id: string
  name: string
  slug: string
  description: string | null
  published: boolean
}
export interface Topic {
  id: string
  course_id: string
  name: string
  slug: string
  description: string | null
}
export interface Exercise {
  id: string
  topic_id: string
  title: string
  statement_latex: string
  explanation_latex: string
  difficulty: number
  answer_latex: string | null
  published: boolean
}
export interface CourseExercisePreview extends Exercise {
  topicName: string
}
export interface CourseCatalogItem {
  course: Course
  topics: Topic[]
  exercises: CourseExercisePreview[]
}
export interface TaskExerciseOption extends Exercise {
  courseId: string
  courseName: string
  topicName: string
}
export interface ExerciseStep {
  id: string
  exercise_id: string
  position: number
  content_latex: string
}
export interface Task {
  id: string
  title: string
  description: string | null
  due_at: string | null
  published: boolean
  created_by: string | null
}
export interface TeacherTaskSummary {
  id: string
  title: string
  description: string | null
  due_at: string | null
  published: boolean
  created_at: string
}
export interface AssignableStudent {
  id: string
  first_name: string
  last_name: string | null
}
export interface AdminTaskSummary {
  id: string
  title: string
  description: string | null
  due_at: string | null
  published: boolean
  created_at: string
}
export interface TaskAssignment {
  id: string
  task_id: string
  student_id: string
  assigned_at: string
  due_at: string | null
  notes: string | null
}
export interface AssignedTaskExercise extends Exercise {
  position: number
}
export interface StudentTaskAssignment extends TaskAssignment {
  task: Pick<Task, 'id' | 'title' | 'description' | 'due_at'>
  exercises: AssignedTaskExercise[]
  submissionStatus: TaskSubmission['status'] | null
}
export interface TaskSubmission {
  id: string
  assignment_id: string
  status: 'draft' | 'under_review' | 'reviewed'
  content_latex: string | null
  student_notes: string | null
}
export interface TaskRevision {
  id: string
  submission_id: string
  teacher_id: string
  correction_latex: string
  teacher_feedback: string | null
  score: number | null
  created_at: string
}
export interface ReviewSubmission extends TaskSubmission {
  taskTitle: string
  studentName: string
}
export interface AdministrationMetrics {
  registeredStudents: number
  registeredTeachers: number
  publishedCourses: number
  topics: number
  publishedExercises: number
  assignedTasks: number
  savedSubmissions: number
  pendingReviews: number
  publishedRevisions: number
}
