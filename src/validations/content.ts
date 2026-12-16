import { z } from 'zod'

export const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'El nombre del curso debe tener al menos 3 caracteres.')
    .max(120, 'El nombre del curso no puede exceder 120 caracteres.'),
  description: z
    .string()
    .trim()
    .max(1000, 'La descripción no puede exceder 1 000 caracteres.')
    .optional(),
})
export const topicSchema = z.object({
  courseId: z.uuid('Selecciona un curso válido.'),
  name: z
    .string()
    .trim()
    .min(3, 'El nombre del tema debe tener al menos 3 caracteres.')
    .max(120, 'El nombre del tema no puede exceder 120 caracteres.'),
  description: z
    .string()
    .trim()
    .max(1000, 'La descripción no puede exceder 1 000 caracteres.')
    .optional(),
})
export const exerciseSchema = z.object({
  topicId: z.uuid('Selecciona un tema válido.'),
  title: z
    .string()
    .trim()
    .min(3, 'El título debe tener al menos 3 caracteres.')
    .max(160, 'El título no puede exceder 160 caracteres.'),
  statementLatex: z.string().trim().min(1, 'Escribe el enunciado en LaTeX.'),
  explanationLatex: z.string().trim().min(1, 'Escribe la explicación en LaTeX.'),
  difficulty: z.coerce
    .number({ error: 'La dificultad debe ser un número entre 1 y 5.' })
    .int('La dificultad debe ser un número entero.')
    .min(1, 'La dificultad mínima es 1.')
    .max(5, 'La dificultad máxima es 5.'),
  answerLatex: z.string().trim().max(10000, 'La respuesta es demasiado larga.').optional(),
  published: z.boolean().default(false),
})
export const submissionSchema = z.object({
  contentLatex: z
    .string()
    .trim()
    .max(10000, 'La solución no puede exceder 10 000 caracteres.')
    .optional(),
  studentNotes: z
    .string()
    .trim()
    .max(2000, 'La nota no puede exceder 2 000 caracteres.')
    .optional(),
})
export const revisionSchema = z.object({
  correctionLatex: z
    .string()
    .trim()
    .min(1, 'Escribe algo en la corrección antes de publicarla.')
    .max(10000, 'La corrección no puede exceder 10 000 caracteres.'),
  teacherFeedback: z
    .string()
    .trim()
    .max(2000, 'Los comentarios no pueden exceder 2 000 caracteres.')
    .optional(),
  score: z.coerce
    .number({ error: 'La puntuación debe ser un número entre 0 y 100.' })
    .min(0, 'La puntuación debe ser igual o mayor que 0.')
    .max(100, 'La puntuación debe ser igual o menor que 100.')
    .optional(),
})
export const promoteTeacherSchema = z.object({
  email: z.email('Ingresa un correo electrónico válido.'),
})
export const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'El título debe tener al menos 3 caracteres.')
    .max(160, 'El título no puede exceder 160 caracteres.'),
  description: z
    .string()
    .trim()
    .max(2000, 'La descripción no puede exceder 2 000 caracteres.')
    .optional(),
  dueAt: z.string().datetime({ error: 'La fecha límite no es válida.' }).optional(),
  exerciseIds: z.array(z.uuid()).min(1, 'Selecciona al menos un ejercicio.'),
})
export const publishTaskSchema = z.object({
  taskId: z.uuid('Selecciona una tarea válida.'),
  studentIds: z.array(z.uuid()).min(1, 'Selecciona al menos un estudiante.'),
  dueAt: z.string().datetime({ error: 'La fecha límite no es válida.' }).nullable(),
})
