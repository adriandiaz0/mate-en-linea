<script setup lang="ts">
import { ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/utils/error-message'
import { profileSettingsSchema } from '@/validations/auth'

const auth = useAuthStore()
const firstName = ref(auth.profile?.first_name ?? '')
const lastName = ref(auth.profile?.last_name ?? '')
const phone = ref(auth.profile?.phone ?? '')
const timeZone = ref(Intl.DateTimeFormat().resolvedOptions().timeZone)
const saving = ref(false)
const error = ref('')
const message = ref('')
const fallbackTimeZones = [
  'America/Costa_Rica',
  'America/Mexico_City',
  'America/Bogota',
  'America/Lima',
  'America/Santiago',
  'America/Argentina/Buenos_Aires',
  'America/New_York',
  'Europe/Madrid',
  'UTC',
]
const timeZones =
  typeof Intl.supportedValuesOf === 'function'
    ? Intl.supportedValuesOf('timeZone')
    : fallbackTimeZones

watch(
  () => auth.profile,
  (profile) => {
    firstName.value = profile?.first_name ?? ''
    lastName.value = profile?.last_name ?? ''
    phone.value = profile?.phone ?? ''
  },
)

const saveProfile = async () => {
  try {
    saving.value = true
    error.value = ''
    message.value = ''
    const input = profileSettingsSchema.parse({
      firstName: firstName.value,
      lastName: lastName.value || undefined,
      phone: phone.value || undefined,
    })
    await auth.updateProfile(input)
    message.value = 'Tus datos personales fueron actualizados.'
  } catch (caughtError) {
    error.value = getErrorMessage(caughtError, 'No fue posible actualizar tus datos.')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="page max-w-3xl">
    <h1 class="text-3xl font-bold">Configuración</h1>
    <p class="mt-2 text-slate-600">Administra la información de tu cuenta y tus preferencias.</p>

    <form class="panel mt-8 space-y-4" @submit.prevent="saveProfile">
      <div>
        <h2 class="text-xl font-semibold">Datos personales</h2>
        <p class="mt-1 text-sm text-slate-600">
          El correo no se puede modificar desde esta sección.
        </p>
      </div>
      <label class="label"
        >Correo<input
          class="field bg-slate-50 text-slate-500"
          :value="auth.user?.email ?? ''"
          type="email"
          disabled
      /></label>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="label"
          >Nombre<input v-model="firstName" class="field" autocomplete="given-name" /></label
        ><label class="label"
          >Apellido<input v-model="lastName" class="field" autocomplete="family-name"
        /></label>
      </div>
      <label class="label"
        >Teléfono<input v-model="phone" class="field" type="tel" autocomplete="tel"
      /></label>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
      <p v-if="message" class="text-sm text-green-700">{{ message }}</p>
      <button class="button" :disabled="saving">
        {{ saving ? 'Guardando…' : 'Guardar datos' }}
      </button>
    </form>

    <section class="panel mt-6">
      <h2 class="text-xl font-semibold">Zona horaria</h2>
      <p class="mt-1 text-sm text-slate-600">
        Esta preferencia aún no modifica las fechas ni los horarios de la plataforma.
      </p>
      <label class="label mt-4"
        >Zona horaria<select v-model="timeZone" class="field">
          <option v-for="zone in timeZones" :key="zone" :value="zone">{{ zone }}</option>
        </select></label
      >
    </section>
  </section>
</template>
