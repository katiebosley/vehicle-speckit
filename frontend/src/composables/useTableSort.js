import { computed, ref, unref } from "vue";

function compareValues(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;

  if (typeof a === "number" && typeof b === "number") {
    return a - b;
  }

  if (typeof a === "boolean" && typeof b === "boolean") {
    return Number(a) - Number(b);
  }

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() - b.getTime();
  }

  return String(a).localeCompare(String(b), undefined, {
    sensitivity: "base",
    numeric: true,
  });
}

/**
 * Client-side table sorting for list pages.
 * @param {import('vue').Ref|Array} rows
 * @param {{ getters?: Record<string, (row: any) => any>, initialKey?: string|null, initialDir?: 'asc'|'desc' }} [options]
 */
export function useTableSort(rows, options = {}) {
  const sortKey = ref(options.initialKey ?? null);
  const sortDir = ref(options.initialDir ?? "asc");
  const getters = options.getters || {};

  function toggleSort(key) {
    if (sortKey.value === key) {
      sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
      return;
    }
    sortKey.value = key;
    sortDir.value = "asc";
  }

  function isActive(key) {
    return sortKey.value === key;
  }

  function sortIcon(key) {
    if (sortKey.value !== key) {
      return "mdi-swap-vertical";
    }
    return sortDir.value === "asc" ? "mdi-arrow-up" : "mdi-arrow-down";
  }

  function ariaSort(key) {
    if (sortKey.value !== key) {
      return "none";
    }
    return sortDir.value === "asc" ? "ascending" : "descending";
  }

  const sortedRows = computed(() => {
    const list = [...(unref(rows) || [])];
    const key = sortKey.value;
    if (!key) {
      return list;
    }

    const getValue = getters[key] || ((row) => row[key]);
    const direction = sortDir.value === "asc" ? 1 : -1;

    list.sort((left, right) => compareValues(getValue(left), getValue(right)) * direction);
    return list;
  });

  return {
    sortedRows,
    sortKey,
    sortDir,
    toggleSort,
    isActive,
    sortIcon,
    ariaSort,
  };
}
