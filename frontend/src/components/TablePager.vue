<script setup>
defineProps({
  page: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  total: { type: Number, required: true },
  pageSize: { type: Number, default: 10 },
  rangeLabel: { type: String, default: "" },
});

defineEmits(["update:page"]);
</script>

<template>
  <div
    v-if="total > pageSize"
    class="oc-table-pager"
    data-test="table-pager"
  >
    <div class="oc-table-pager__label text-body-2">
      {{ rangeLabel || `Showing page ${page} of ${pageCount}` }}
    </div>
    <v-pagination
      :model-value="page"
      :length="pageCount"
      :total-visible="7"
      density="comfortable"
      rounded
      active-color="primary"
      data-test="table-pagination"
      @update:model-value="$emit('update:page', $event)"
    />
  </div>
</template>
