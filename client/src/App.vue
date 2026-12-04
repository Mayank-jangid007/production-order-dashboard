<script setup>
import { onMounted } from 'vue';
import { useOrdersStore } from './stores/orders';
import { useAuthStore } from './stores/auth';
import FilterBar from './components/FilterBar.vue';
import OrderForm from './components/OrderForm.vue';
import OrderTable from './components/OrderTable.vue';
import LoginForm from './components/LoginForm.vue';

const store = useOrdersStore();
const auth = useAuthStore();

onMounted(() => {
  store.fetchOrders();
  store.fetchStats();
});
</script>

<template>
  <div class="page">
    <header>
      <div>
        <h1>Production Orders</h1>
        <p class="sub">SuDu ERP — operations dashboard</p>
      </div>
      <button v-if="auth.isLoggedIn" class="btn ghost" @click="auth.logout()">Log out</button>
    </header>

    <section v-if="store.stats" class="stats">
      <div class="stat-card">
        <span class="stat-num">{{ store.stats.total }}</span>
        <span class="stat-label">Total orders</span>
      </div>
      <div class="stat-card">
        <span class="stat-num">{{ store.stats.byStatus['Pending'] }}</span>
        <span class="stat-label">Pending</span>
      </div>
      <div class="stat-card">
        <span class="stat-num">{{ store.stats.byStatus['In Progress'] }}</span>
        <span class="stat-label">In Progress</span>
      </div>
      <div class="stat-card">
        <span class="stat-num">{{ store.stats.byStatus['Completed'] }}</span>
        <span class="stat-label">Completed</span>
      </div>
    </section>

    <section v-if="!auth.isLoggedIn" class="card login-card">
      <h3>Log in to add or update orders</h3>
      <LoginForm />
    </section>
    <OrderForm v-else />

    <div v-if="store.error" class="error">{{ store.error }}</div>
    <FilterBar />
    <OrderTable />
  </div>
</template>

<style scoped>
.page { max-width: 960px; margin: 0 auto; padding: 24px 16px 48px; }
header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
h1 { margin: 0; font-size: 24px; }
.sub { margin: 4px 0 0; color: #616e7c; font-size: 14px; }
.card {
  background: #fff;
  border: 1px solid #e4e7eb;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}
.card h3 { margin: 0 0 12px; font-size: 15px; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
.stat-card {
  background: #fff;
  border: 1px solid #e4e7eb;
  border-radius: 8px;
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.stat-num { font-size: 22px; font-weight: 700; }
.stat-label { font-size: 13px; color: #616e7c; }
@media (max-width: 640px) { .stats { grid-template-columns: repeat(2, 1fr); } }
</style>
