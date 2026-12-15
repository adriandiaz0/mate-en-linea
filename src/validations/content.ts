import { z } from 'zod'

export const courseSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional(),
})
export const topicSchema = z.object({
  courseId: z.uuid(),
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(1000).optional(),
})
export const exerciseSchema = z.object({
  topicId: z.uuid(),
  title: z.string().trim().min(3).max(160),
  statementLatex: z.string().trim().min(1),
  explanationLatex: z.string().trim().min(1),
  difficulty: z.coerce.number().int().min(1).max(5),
  answerLatex: z.string().trim().optional(),
  published: z.boolean().default(false),
})
export const submissionSchema = z.object({
  contentLatex: z.string().trim().max(10000).optional(),
  studentNotes: z.string().trim().max(2000).optional(),
})
export const revisionSchema = z.object({
  correctionLatex: z.string().trim().min(1).max(10000),
  teacherFeedback: z.string().trim().max(2000).optional(),
  score: z.coerce.number().min(0).max(100).optional(),
})
export const promoteTeacherSchema = z.object({ email: z.email() })
export const taskSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).optional(),
  dueAt: z.string().datetime().optional(),
  exerciseIds: z.array(z.uuid()).min(1, 'Selecciona al menos un ejercicio.'),
})
export const publishTaskSchema = z.object({
  taskId: z.uuid(),
  studentIds: z.array(z.uuid()).min(1, 'Selecciona al menos un estudiante.'),
  dueAt: z.string().datetime().nullable(),
})
