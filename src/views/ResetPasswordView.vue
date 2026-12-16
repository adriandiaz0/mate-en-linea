<script setup lang="ts">
import { ref } from 'vue'
import { z } from 'zod'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'vue-router'
import { getErrorMessage } from '@/utils/error-message'

const router = useRouter()
const password = ref('')
const confirmation = ref('')
const error = ref('')
const message = ref('')
const busy = ref(false)
const passwordSchema = z
  .object({
    password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres.'),
    confirmation: z.string(),
  })
  .refine((value) => value.password === value.confirmation, {
    path: ['confirmation'],
    message: 'Las contraseñas no coinciden.',
  })
async function submit() {
  try {
    busy.value = true
    error.value = ''
    const value = passwordSchema.parse({
      password: password.value,
      confirmation: confirmation.value,
    })
    const { error: updateError } = await supabase.auth.updateUser({ password: value.password })
    if (updateError) throw updateError
    message.value = 'Tu contraseña fue actualizada. Ya puedes iniciar sesión.'
    await router.push('/login')
  } catch (e) {
    error.value = getErrorMessage(e, 'El enlace de recuperación no es válido o ya venció.')
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="page max-w-md">
    <div class="panel">
      <h1 class="text-2xl font-bold">Nueva contraseña</h1>
      <p class="mt-2 text-sm text-slate-600">Elige una contraseña segura para tu cuenta.</p>
      <form class="mt-6 space-y-4" @submit.prevent="submit">
        <label class="label"
          >Nueva contraseña<input
            v-model="password"
            class="field"
            type="password"
            autocomplete="new-password" /></label
        ><label class="label"
          >Confirmar contraseña<input
            v-model="confirmation"
            class="field"
            type="password"
            autocomplete="new-password"
        /></label>
        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <p v-if="message" class="text-sm text-green-700">{{ message }}</p>
        <button class="button w-full" :disabled="busy">
          {{ busy ? 'Actualizando…' : 'Actualizar contraseña' }}
        </button>
      </form>
    </div>
  </section>
</template>
