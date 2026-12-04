<script setup>
import { reactive, ref } from 'vue';
import { useOrdersStore } from '../stores/orders';

const store = useOrdersStore();
const form = reactive({ productName: '', quantity: '', status: 'Pending' });
const error = ref(null);
const saving = ref(false);

async function submit() {
  error.value = null;
  if (!form.productName.trim()) { error.value = 'Product name is required'; return; }
  if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) <= 0) {
    error.value = 'Quantity must be a positive number';
    return;
  }
  saving.value = true;
  try {
    await store.createOrder({
      productName: form.productName.trim(),
      quantity: Number(form.quantity),
      status: form.status,
    });
    form.productName = '';
    form.quantity = '';
    form.status = 'Pending';
  } catch (e) {
    error.value = e.message;
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <form class="card" @submit.prevent="submit">
    <h3>New production order</h3>
    <div v-if="error" class="error">{{ error }}</div>
    <div class="row">
      <input v-model="form.productName" type="text" placeholder="Product name" />
      <input v-model="form.quantity" type="number" min="1" placeholder="Quantity" />
      <select v-model="form.status">
        <option>Pending</option>
        <option>In Progress</option>
        <option>Completed</option>
        <option>Cancelled</option>
      </select>
      <button class="btn" type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Add order' }}</button>
    </div>
  </form>
</template>

<style scoped>
.card {
  background: #fff;
  border: 1px solid #e4e7eb;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}
.card h3 { margin: 0 0 12px; font-size: 15px; }
.row { display: flex; gap: 10px; flex-wrap: wrap; }
.row input[type="text"] { flex: 2; }
.row input[type="number"] { flex: 1; }
</style>
