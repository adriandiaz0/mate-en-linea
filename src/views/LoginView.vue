<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { authService } from '@/services/auth.service'
import { getErrorMessage } from '@/utils/error-message'
import { signInSchema, signUpSchema } from '@/validations/auth'

const router = useRouter()
const route = useRoute()
const mode = ref<'signIn' | 'signUp' | 'reset'>(
  route.query.mode === 'sign-up' ? 'signUp' : 'signIn',
)
const email = ref('')
const password = ref('')
const firstName = ref('')
const lastName = ref('')
const error = ref('')
const busy = ref(false)
const message = ref('')
async function submit() {
  error.value = ''
  message.value = ''
  try {
    busy.value = true
    if (mode.value === 'signIn') {
      const input = signInSchema.parse({ email: email.value, password: password.value })
      await authService.signIn(input.email, input.password)
      await router.push(typeof route.query.redirect === 'string' ? route.query.redirect : '/')
    } else if (mode.value === 'signUp') {
      const input = signUpSchema.parse({
        email: email.value,
        password: password.value,
        firstName: firstName.value,
        lastName: lastName.value || undefined,
      })
      await authService.signUp(input.email, input.password, input.firstName, input.lastName)
      message.value = 'Revisa tu correo para confirmar la cuenta.'
    } else {
      const input = signInSchema.pick({ email: true }).parse({ email: email.value })
      await authService.requestPasswordReset(input.email)
      message.value = 'Si existe una cuenta con ese correo, recibirás un enlace de recuperación.'
    }
  } catch (e) {
    error.value = getErrorMessage(e, 'No fue posible completar la operación.')
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <section class="page flex min-h-[calc(100vh-76px)] max-w-md items-center py-12">
    <div class="panel relative w-full overflow-hidden">
      <div class="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[var(--sun)]/25"></div>
      <p class="relative text-xs font-bold uppercase tracking-[0.16em] text-[var(--teal)]">
        Mate · tu espacio de práctica
      </p>
      <h1 class="display-type relative mt-2 text-4xl font-bold">
        {{
          mode === 'signIn'
            ? 'Iniciar sesión'
            : mode === 'signUp'
              ? 'Crear cuenta'
              : 'Recuperar contraseña'
        }}
      </h1>
      <form class="relative mt-6 space-y-4" @submit.prevent="submit">
        <template v-if="mode === 'signUp'"
          ><label class="label"
            >Nombre<input v-model="firstName" class="field" autocomplete="given-name" /></label
          ><label class="label"
            >Apellido<input
              v-model="lastName"
              class="field"
              autocomplete="family-name" /></label></template
        ><label class="label"
          >Correo<input v-model="email" class="field" type="email" autocomplete="email" /></label
        ><label v-if="mode !== 'reset'" class="label"
          >Contraseña<input
            v-model="password"
            class="field"
            type="password"
            autocomplete="current-password"
        /></label>
        <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
        <p v-if="message" class="text-sm text-green-700">{{ message }}</p>
        <button class="button w-full" :disabled="busy">
          {{
            busy
              ? 'Procesando…'
              : mode === 'signIn'
                ? 'Entrar'
                : mode === 'signUp'
                  ? 'Registrarme'
                  : 'Enviar enlace'
          }}
        </button>
      </form>
      <div
        class="relative mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold text-[var(--teal)]"
      >
        <button v-if="mode !== 'signIn'" @click="mode = 'signIn'">Entrar</button
        ><button v-if="mode !== 'signUp'" @click="mode = 'signUp'">Registrarme</button
        ><button v-if="mode !== 'reset'" @click="mode = 'reset'">Olvidé mi contraseña</button>
      </div>
    </div>
  </section>
</template>
