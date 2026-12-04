<script setup>
import { ref, watch } from 'vue';
import { useOrdersStore } from '../stores/orders';

const store = useOrdersStore();
const search = ref('');
const status = ref('');
const sort = ref('');

// debounce the search box a bit so we don't fire a request per keystroke
let timer;
watch(search, (val) => {
  clearTimeout(timer);
  timer = setTimeout(() => store.setFilters({ search: val }), 300);
});
watch(status, (val) => store.setFilters({ status: val }));
watch(sort, (val) => store.setFilters({ sort: val }));
</script>

<template>
  <div class="filters">
    <input v-model="search" type="text" placeholder="Search by product name…" />
    <select v-model="status">
      <option value="">All statuses</option>
      <option>Pending</option>
      <option>In Progress</option>
      <option>Completed</option>
      <option>Cancelled</option>
    </select>
    <select v-model="sort">
      <option value="">Newest first</option>
      <option value="priority">Priority (high → low)</option>
    </select>
  </div>
</template>

<style scoped>
.filters { display: flex; gap: 10px; margin-bottom: 16px; }
.filters input { flex: 1; }
</style>
