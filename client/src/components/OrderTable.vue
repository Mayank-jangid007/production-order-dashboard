<script setup>
import { useOrdersStore } from '../stores/orders';
import { useAuthStore } from '../stores/auth';
import StatusPill from './StatusPill.vue';

const store = useOrdersStore();
const auth = useAuthStore();
const STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'];

function formatDate(iso) {
  return new Date(iso.replace(' ', 'T') + 'Z').toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric',
  });
}

async function onStatusChange(order, event) {
  try {
    await store.changeStatus(order.id, event.target.value);
  } catch (e) {
    store.error = e.message;
    event.target.value = order.status; // put the old value back
  }
}

async function onDelete(order) {
  if (!window.confirm(`Delete order #${order.id} (${order.product_name})?`)) return;
  try {
    await store.deleteOrder(order.id);
  } catch (e) {
    store.error = e.message;
  }
}
</script>

<template>
  <div class="card">
    <div v-if="store.loading" class="state">Loading orders…</div>
    <div v-else-if="store.orders.length === 0" class="state">No orders match your filters.</div>
    <table v-else>
      <thead>
        <tr>
          <th>Order ID</th>
          <th>Product</th>
          <th>Quantity</th>
          <th>Status</th>
          <th>Priority</th>
          <th>Created</th>
          <th v-if="auth.isLoggedIn"></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in store.orders" :key="order.id">
          <td>#{{ order.id }}</td>
          <td>{{ order.product_name }}</td>
          <td>{{ order.quantity }}</td>
          <td>
            <select
              v-if="auth.isLoggedIn"
              :value="order.status"
              @change="onStatusChange(order, $event)"
            >
              <option v-for="s in STATUSES" :key="s">{{ s }}</option>
            </select>
            <StatusPill v-else :status="order.status" />
          </td>
          <td>{{ order.priority }} <span v-if="order.priorityScore">({{ order.priorityScore }})</span></td>
          <td>{{ formatDate(order.created_at) }}</td>
          <td v-if="auth.isLoggedIn">
            <button class="btn ghost small" @click="onDelete(order)">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div class="pager" v-if="store.totalPages > 1">
      <button class="btn ghost" :disabled="store.page <= 1" @click="store.setPage(store.page - 1)">Prev</button>
      <span>Page {{ store.page }} of {{ store.totalPages }}</span>
      <button class="btn ghost" :disabled="store.page >= store.totalPages" @click="store.setPage(store.page + 1)">Next</button>
    </div>
  </div>
</template>

<style scoped>
.card { background: #fff; border: 1px solid #e4e7eb; border-radius: 8px; padding: 8px 16px 16px; }
.state { padding: 24px 0; text-align: center; color: #616e7c; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #edf0f2; }
th { color: #616e7c; font-weight: 600; }
.pager { display: flex; gap: 12px; align-items: center; justify-content: flex-end; padding-top: 12px; font-size: 14px; }
.btn.small { padding: 4px 10px; font-size: 13px; }
</style>
