<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import SortableTh from "../components/SortableTh.vue";
import TablePager from "../components/TablePager.vue";
import { useTablePage } from "../composables/useTablePage.js";
import { useTableSort } from "../composables/useTableSort.js";
import requestServices from "../services/requestServices.js";
import { statusClass } from "../utils/statusClass.js";

const router = useRouter();
const requests = ref([]);
const loading = ref(false);
const error = ref("");

const { sortedRows: sortedRequests, toggleSort, isActive, sortIcon, ariaSort } = useTableSort(requests, {
  getters: {
    schedule: (row) => (row.departureAt ? new Date(row.departureAt) : null),
    purpose: (row) => displayPurpose(row.purpose, row.status),
    area: (row) => row.areaName || "",
    status: (row) => row.status || "",
  },
});

const {
  page,
  pageSize,
  pageCount,
  total,
  pageRows: pagedRequests,
  rangeLabel,
} = useTablePage(sortedRequests);

function parseDate(value) {
  if (!value) {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDatePart(date) {
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTimePart(date) {
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Compact departure→return window for schedule scanning (no seconds). */
function formatScheduleWindow(departureAt, returnAt) {
  const start = parseDate(departureAt);
  if (!start) {
    return "";
  }
  const end = parseDate(returnAt);
  const datePart = formatDatePart(start);
  const startTime = formatTimePart(start);
  if (!end) {
    return `${datePart}, ${startTime}`;
  }
  if (start.toDateString() === end.toDateString()) {
    return `${datePart}, ${startTime} – ${formatTimePart(end)}`;
  }
  return `${datePart}, ${startTime} – ${formatDatePart(end)}, ${formatTimePart(end)}`;
}

/** Keep status authority on the stamp; strip trailing "— {status}" from purpose copy. */
function displayPurpose(purpose, status) {
  if (!purpose) {
    return "";
  }
  if (!status) {
    return purpose;
  }
  const cleaned = purpose.replace(new RegExp(`\\s*[—–-]\\s*${status}\\s*$`, "i"), "").trim();
  return cleaned || purpose;
}

function openDetail(id) {
  router.push({ name: "request-detail", params: { id } });
}

function onRowKeydown(event, id) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openDetail(id);
  }
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const res = await requestServices.list();
    requests.value = res.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load requests.";
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <v-container class="py-6 py-md-8">
    <div class="oc-page-header">
      <h1 class="text-h4">My Requests</h1>
      <v-btn color="primary" variant="flat" class="oc-cta" :to="{ name: 'request-new' }">
        New Request
      </v-btn>
    </div>

    <v-progress-linear v-if="loading" indeterminate color="primary" data-test="requests-loading" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4" data-test="requests-error">
      <div class="d-flex flex-wrap align-center justify-space-between ga-3">
        <span>{{ error }}</span>
        <v-btn color="error" variant="outlined" size="small" data-test="requests-retry" @click="load">
          Retry
        </v-btn>
      </div>
    </v-alert>

    <div
      v-if="!loading && !error && requests.length === 0"
      data-test="requests-empty"
      class="oc-empty-panel"
    >
      <p class="text-body-1 mb-0">No requests yet. Create your first request.</p>
    </div>

    <template v-else-if="requests.length > 0">
      <div class="d-md-none" data-test="requests-mobile">
        <router-link
          v-for="row in pagedRequests"
          :key="row.id"
          data-test="request-row"
          class="oc-schedule-strip"
          :to="{ name: 'request-detail', params: { id: row.id } }"
        >
          <div class="d-flex justify-space-between align-start ga-3">
            <div class="oc-schedule-time">{{ formatScheduleWindow(row.departureAt, row.returnAt) }}</div>
            <span :class="statusClass(row.status)">{{ row.status }}</span>
          </div>
          <div class="oc-schedule-purpose">
            {{ displayPurpose(row.purpose, row.status) }}
          </div>
          <div class="oc-schedule-meta">{{ row.areaName || "—" }}</div>
        </router-link>
      </div>

      <div class="d-none d-md-block oc-schedule-table">
        <v-table>
          <thead>
            <tr>
              <SortableTh
                label="Schedule"
                column="schedule"
                :active="isActive('schedule')"
                :icon="sortIcon('schedule')"
                :aria-sort="ariaSort('schedule')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Purpose"
                column="purpose"
                :active="isActive('purpose')"
                :icon="sortIcon('purpose')"
                :aria-sort="ariaSort('purpose')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Area"
                column="area"
                :active="isActive('area')"
                :icon="sortIcon('area')"
                :aria-sort="ariaSort('area')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Status"
                column="status"
                :active="isActive('status')"
                :icon="sortIcon('status')"
                :aria-sort="ariaSort('status')"
                @sort="toggleSort"
              />
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in pagedRequests"
              :key="row.id"
              data-test="request-row"
              class="oc-schedule-row"
              tabindex="0"
              role="link"
              :aria-label="`Open request ${displayPurpose(row.purpose, row.status)}`"
              @click="openDetail(row.id)"
              @keydown="onRowKeydown($event, row.id)"
            >
              <td class="oc-schedule-time">{{ formatScheduleWindow(row.departureAt, row.returnAt) }}</td>
              <td>{{ displayPurpose(row.purpose, row.status) }}</td>
              <td>{{ row.areaName || "—" }}</td>
              <td><span :class="statusClass(row.status)">{{ row.status }}</span></td>
            </tr>
          </tbody>
        </v-table>
      </div>

      <TablePager
        v-model:page="page"
        :page-count="pageCount"
        :total="total"
        :page-size="pageSize"
        :range-label="rangeLabel"
      />
    </template>
  </v-container>
</template>
