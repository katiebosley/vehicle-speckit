<script setup>
defineProps({
  label: { type: String, required: true },
  column: { type: String, required: true },
  active: { type: Boolean, default: false },
  icon: { type: String, default: "mdi-swap-vertical" },
  ariaSort: { type: String, default: "none" },
});

defineEmits(["sort"]);
</script>

<template>
  <th
    class="oc-sortable-th"
    :class="{ 'oc-sortable-th--active': active }"
    scope="col"
    :aria-sort="ariaSort"
  >
    <button
      type="button"
      class="oc-sortable-th__btn"
      :data-test="`sort-${column}`"
      @click="$emit('sort', column)"
    >
      <span>{{ label }}</span>
      <v-icon size="14" class="oc-sortable-th__icon" aria-hidden="true">{{ icon }}</v-icon>
    </button>
  </th>
</template>
