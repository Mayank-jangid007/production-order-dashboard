import { defineStore } from 'pinia';
import { api } from '../api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('token') || null,
    error: null,
  }),
  getters: {
    isLoggedIn: (state) => !!state.token,
  },
  actions: {
    async login(email, password) {
      this.error = null;
      try {
        const { token } = await api.login(email, password);
        this.token = token;
        localStorage.setItem('token', token);
        return true;
      } catch (e) {
        this.error = e.message;
        return false;
      }
    },
    logout() {
      this.token = null;
      localStorage.removeItem('token');
    },
  },
});
