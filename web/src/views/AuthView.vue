<script setup>
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth.js'
import { authMessage } from '../auth-errors.js'

const props = defineProps({ register: Boolean })
const auth = useAuthStore()
const email = ref('')
const password = ref('')
const confirmation = ref('')
const confirmInput = ref(null)
const mismatch = ref(false)
const title = computed(() => props.register ? 'Register' : 'Login')

function clearErrors() {
  mismatch.value = false
  auth.clearError()
}

watch(() => props.register, () => {
  password.value = ''
  confirmation.value = ''
  clearErrors()
})

async function submit(event) {
  if (auth.pending || !event.currentTarget.reportValidity()) return
  clearErrors()
  if (props.register && password.value !== confirmation.value) {
    mismatch.value = true
    confirmInput.value.focus()
    return
  }
  const success = props.register
    ? await auth.register(email.value.trim(), password.value)
    : await auth.login(email.value.trim(), password.value)
  if (success) {
    password.value = ''
    confirmation.value = ''
  }
}
</script>

<template>
  <section aria-labelledby="auth-title">
    <h1 id="auth-title">{{ title }}</h1>
    <form @submit.prevent="submit" @input="clearErrors" :aria-busy="auth.pending">
      <label for="auth-email">Email</label>
      <input id="auth-email" v-model="email" type="email" autocomplete="username"
        name="email" required :disabled="auth.pending">

      <label for="auth-password">Password</label>
      <input id="auth-password" v-model="password" type="password" name="password"
        :autocomplete="register ? 'new-password' : 'current-password'"
        :minlength="register ? 6 : undefined" required :disabled="auth.pending">

      <template v-if="register">
        <small>Use at least six characters.</small>
        <label for="auth-confirm">Confirm password</label>
        <input id="auth-confirm" ref="confirmInput" v-model="confirmation" type="password"
          name="confirmation" autocomplete="new-password" required :disabled="auth.pending"
          :aria-invalid="mismatch" :aria-describedby="mismatch ? 'auth-error' : undefined">
      </template>

      <button type="submit" :disabled="auth.pending">{{ title }}</button>
    </form>
    <p v-if="auth.pending" role="status">{{ register ? 'Creating account…' : 'Signing in…' }}</p>
    <p v-if="mismatch || auth.error" id="auth-error" role="alert">
      {{ mismatch ? 'Passwords do not match.' : authMessage(auth.error) }}
    </p>
    <p v-if="!auth.pending">
      {{ register ? 'Already have an account?' : 'New to GigTrack?' }}
      <RouterLink :to="{ path: register ? '/login' : '/register', query: { redirect: $route.query.redirect } }">
        {{ register ? 'Login' : 'Register' }}
      </RouterLink>
    </p>
  </section>
</template>

<style scoped>
section {
  max-width: 24rem;
  margin: 2rem auto;
}

form {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.5rem;
}

input, button {
  color: inherit;
  background: transparent;
  border: 1px solid currentColor;
  border-radius: 0.25rem;
  padding: 0.75rem;
  font: inherit;
}

label, button {
  margin-top: 0.5rem;
  font-weight: bold;
}

button:enabled {
  cursor: pointer;
}

a {
  color: inherit;
}

:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}
</style>
