import { defineStore } from 'pinia';
import { api } from '../api';

export const useOrdersStore = defineStore('orders', {
  state: () => ({
    orders: [],
    total: 0,
    stats: null,
    page: 1,
    limit: 10,
    loading: false,
    error: null,
    filters: { search: '', status: '', sort: '' },
  }),
  getters: {
    totalPages: (state) => Math.max(1, Math.ceil(state.total / state.limit)),
  },
  actions: {
    async fetchOrders() {
      this.loading = true;
      this.error = null;
      try {
        const res = await api.getOrders({
          search: this.filters.search,
          status: this.filters.status,
          sort: this.filters.sort,
          page: this.page,
          limit: this.limit,
        });
        this.orders = res.data;
        this.total = res.total;
      } catch (e) {
        this.error = e.message;
      } finally {
        this.loading = false;
      }
    },
    async fetchStats() {
      try {
        this.stats = await api.getStats();
      } catch (e) {
        // the cards are a summary on top of the list — if this fails,
        // leave the old numbers rather than erroring the whole page
      }
    },
    setFilters(filters) {
      this.filters = { ...this.filters, ...filters };
      this.page = 1;
      return this.fetchOrders();
    },
    setPage(page) {
      this.page = page;
      return this.fetchOrders();
    },
    async createOrder(payload) {
      await api.createOrder(payload);
      this.page = 1;
      await this.fetchStats();
      return this.fetchOrders();
    },
    async changeStatus(id, status) {
      const updated = await api.updateStatus(id, status);
      const idx = this.orders.findIndex(o => o.id === id);
      if (idx !== -1) this.orders[idx] = updated;
      await this.fetchStats();
    },
    async deleteOrder(id) {
      await api.deleteOrder(id);
      await this.fetchStats();
      return this.fetchOrders();
    },
  },
});
