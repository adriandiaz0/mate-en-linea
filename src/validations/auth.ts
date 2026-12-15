import { z } from 'zod'

export const signInSchema = z.object({ email: z.email(), password: z.string().min(8) })
export const signUpSchema = signInSchema.extend({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().max(80).optional(),
})

export const profileSettingsSchema = z.object({
  firstName: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres.').max(80),
  lastName: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
})
