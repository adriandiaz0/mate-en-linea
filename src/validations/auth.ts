import { z } from 'zod'

export const signInSchema = z.object({
  email: z.email('Ingresa un correo electrónico válido.'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
})
export const signUpSchema = signInSchema.extend({
  firstName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(80, 'El nombre no puede exceder 80 caracteres.'),
  lastName: z.string().trim().max(80, 'El apellido no puede exceder 80 caracteres.').optional(),
})

export const profileSettingsSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, 'El nombre debe tener al menos 2 caracteres.')
    .max(80, 'El nombre no puede exceder 80 caracteres.'),
  lastName: z.string().trim().max(80, 'El apellido no puede exceder 80 caracteres.').optional(),
  phone: z.string().trim().max(30, 'El teléfono no puede exceder 30 caracteres.').optional(),
})
