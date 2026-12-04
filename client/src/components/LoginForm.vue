<script setup>
import { reactive } from 'vue';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const form = reactive({ email: 'admin@sudu.local', password: '' });

async function submit() {
  await auth.login(form.email, form.password);
}
</script>

<template>
  <form class="login" @submit.prevent="submit">
    <div v-if="auth.error" class="error">{{ auth.error }}</div>
    <input v-model="form.email" type="email" placeholder="Email" />
    <input v-model="form.password" type="password" placeholder="Password" />
    <button class="btn" type="submit">Log in</button>
    <p class="hint">Demo account: admin@sudu.local / admin123</p>
  </form>
</template>

<style scoped>
.login { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.hint { width: 100%; margin: 4px 0 0; font-size: 12px; color: #616e7c; }
.error { width: 100%; }
</style>
