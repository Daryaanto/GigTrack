<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowRight, Eye, EyeOff } from 'lucide-vue-next'
import BrandMark from '../components/BrandMark.vue'
import EntityImage from '../components/EntityImage.vue'
import { useAuthStore } from '../stores/auth.js'
import { authMessage } from '../auth-errors.js'

const props = defineProps({ register: Boolean })
const auth = useAuthStore()
const email = ref('')
const password = ref('')
const confirmation = ref('')
const confirmInput = ref(null)
const mismatch = ref(false)
const showPassword = ref(false)
const showConfirmation = ref(false)
const pendingLabel = computed(() => props.register ? 'Creating account…' : 'Signing in…')

function resetPasswords() {
  password.value = ''
  confirmation.value = ''
  showPassword.value = false
  showConfirmation.value = false
}

function clearErrors() {
  mismatch.value = false
  auth.clearError()
}

watch(() => props.register, () => {
  resetPasswords()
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
  if (success) resetPasswords()
}
</script>

<template>
  <section class="auth-layout" aria-labelledby="auth-title">
    <div class="poster" aria-hidden="true">
      <EntityImage entity="event" id="b" variant="auth" />
      <BrandMark />
      <strong>Find your<br>next show.</strong>
    </div>
    <div class="panel stack">
      <div>
        <h1 id="auth-title">{{ register ? 'Register' : 'Welcome back' }}</h1>
        <p class="muted">{{ register ? 'Create your account to explore the catalog.' : 'Sign in to explore artists, events and tickets.' }}</p>
      </div>
      <form class="stack" @submit.prevent="submit" @input="clearErrors" :aria-busy="auth.pending">
        <div>
          <label for="auth-email">Email</label>
          <input id="auth-email" v-model="email" type="email" autocomplete="username"
            name="email" required :disabled="auth.pending">
        </div>
        <div>
          <label for="auth-password">Password</label>
          <div class="secret">
            <input id="auth-password" v-model="password" :type="showPassword ? 'text' : 'password'" name="password"
              :autocomplete="register ? 'new-password' : 'current-password'"
              :aria-describedby="register ? 'password-hint' : undefined"
              :minlength="register ? 6 : undefined" required :disabled="auth.pending">
            <button type="button" aria-controls="auth-password" :disabled="auth.pending"
              :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
              <component :is="showPassword ? EyeOff : Eye" :size="20" aria-hidden="true" />
            </button>
          </div>
          <small v-if="register" class="muted" id="password-hint">Use at least six characters.</small>
        </div>
        <div v-if="register">
          <label for="auth-confirm">Confirm password</label>
          <div class="secret">
            <input id="auth-confirm" ref="confirmInput" v-model="confirmation" :type="showConfirmation ? 'text' : 'password'"
              name="confirmation" autocomplete="new-password" required :disabled="auth.pending"
              :aria-invalid="mismatch" :aria-describedby="mismatch ? 'auth-error' : undefined">
            <button type="button" aria-controls="auth-confirm" :disabled="auth.pending"
              :aria-label="showConfirmation ? 'Hide confirmation password' : 'Show confirmation password'"
              @click="showConfirmation = !showConfirmation">
              <component :is="showConfirmation ? EyeOff : Eye" :size="20" aria-hidden="true" />
            </button>
          </div>
        </div>
        <button class="button primary" type="submit" :disabled="auth.pending">
          {{ auth.pending ? pendingLabel : register ? 'Create account' : 'Sign in' }}
          <ArrowRight v-if="!auth.pending" :size="18" aria-hidden="true" />
        </button>
      </form>
      <p v-if="auth.pending" class="sr-only" role="status">{{ pendingLabel }}</p>
      <p v-if="mismatch || auth.error" id="auth-error" role="alert">
        {{ mismatch ? 'Passwords do not match.' : authMessage(auth.error) }}
      </p>
      <p v-if="!auth.pending" class="muted">
        {{ register ? 'Already have an account?' : 'New to GigTrack?' }}
        <RouterLink :to="{ path: register ? '/login' : '/register', query: { redirect: $route.query.redirect } }">
          {{ register ? 'Sign in' : 'Register' }}
        </RouterLink>
      </p>
    </div>
  </section>
</template>

<style scoped>
.auth-layout {
  display: grid;
  grid-template-columns: 45% 1fr;
  max-width: 64rem;
  margin: var(--space-6) auto;
  background: var(--surface);
  border-radius: var(--card-radius);
  box-shadow: var(--shadow);
}
.poster {
  --text: #f8fafc;
  --accent: #a5b4fc;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: var(--space-8);
  color: var(--text);
  border-radius: var(--card-radius) 0 0 var(--card-radius);
}
.poster .artwork, .poster::after {
  position: absolute;
  inset: 0;
  height: 100%;
  z-index: -2;
}
.poster::after {
  content: "";
  z-index: -1;
  background: linear-gradient(rgb(8 14 28 / 83%), transparent 32% 56%, #080e1c 93%);
}
.poster strong { font: 700 clamp(2.5rem, 4vw, 3.5rem)/1.02 var(--font-display); letter-spacing: -.04em; }
.panel { align-self: center; padding: clamp(var(--space-6), 5vw, var(--space-12)); }
h1 { margin: 0 0 var(--space-2); }
p { margin: 0; font-size: var(--small); }
label { display: block; margin-bottom: var(--space-2); font-size: var(--small); }
input { width: 100%; }
.secret { position: relative; }
.secret input { padding-right: 3.25rem; }
.secret button {
  position: absolute;
  inset: 0 0 0 auto;
  width: 2.75rem;
  display: grid;
  place-items: center;
  background: transparent;
  color: var(--muted);
  border: 0;
  border-radius: var(--radius);
  cursor: pointer;
}
.secret button:hover { color: var(--text); }
[role="alert"] { color: var(--error); }
a { font-weight: 600; }
@media (max-width: 48rem) {
  .auth-layout { grid-template-columns: 1fr; max-width: 32rem; margin-block: 0; }
  .poster { padding: var(--space-4); border-radius: var(--card-radius) var(--card-radius) 0 0; }
  .poster::after { background: linear-gradient(90deg, #080e1c, transparent); }
  .poster strong { display: none; }
  .panel { padding: var(--space-5); }
  .stack { gap: var(--space-4); }
}
</style>
