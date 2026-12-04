<script setup>
defineProps({ status: { type: String, required: true } });
</script>

<template>
  <span class="pill" :class="status.toLowerCase().replace(' ', '-')">{{ status }}</span>
</template>

<style scoped>
.pill {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.pending { background: #fef3c7; color: #92400e; }
.in-progress { background: #dbeafe; color: #1e40af; }
.completed { background: #dcfce7; color: #166534; }
.cancelled { background: #fee2e2; color: #991b1b; }
</style>
