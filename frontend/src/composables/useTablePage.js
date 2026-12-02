import { computed, ref, unref, watch } from "vue";

/**
 * Client-side pagination for sorted list pages (default 10 rows).
 * @param {import('vue').Ref|import('vue').ComputedRef|Array} rows
 * @param {{ pageSize?: number }} [options]
 */
export function useTablePage(rows, options = {}) {
  const pageSize = options.pageSize ?? 10;
  const page = ref(1);

  const total = computed(() => (unref(rows) || []).length);
  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

  const pageRows = computed(() => {
    const list = unref(rows) || [];
    const start = (page.value - 1) * pageSize;
    return list.slice(start, start + pageSize);
  });

  const rangeLabel = computed(() => {
    if (total.value === 0) {
      return "0 of 0";
    }
    const start = (page.value - 1) * pageSize + 1;
    const end = Math.min(page.value * pageSize, total.value);
    return `${start}–${end} of ${total.value}`;
  });

  watch(
    () => unref(rows),
    () => {
      page.value = 1;
    }
  );

  watch(pageCount, (count) => {
    if (page.value > count) {
      page.value = count;
    }
  });

  return {
    page,
    pageSize,
    pageCount,
    total,
    pageRows,
    rangeLabel,
  };
}
