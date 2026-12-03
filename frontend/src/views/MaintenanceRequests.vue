<script setup>
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import Utils from "../config/utils.js";
import maintenanceRequestServices from "../services/maintenanceRequestServices.js";
import { statusClass } from "../utils/statusClass.js";

const router = useRouter();
const user = Utils.getStore("user");
const canCreate = ["admin", "area_admin", "requestor"].includes(user?.role);
const isShop = user?.role === "maintenance" || user?.role === "admin";

const tickets = ref([]);
const loading = ref(false);
const error = ref("");
const statusFilter = ref(isShop && user?.role === "maintenance" ? "active" : "all");

const filterOptions = [
  { title: "Open + In progress", value: "active" },
  { title: "Open", value: "open" },
  { title: "In progress", value: "in_progress" },
  { title: "Resolved", value: "resolved" },
  { title: "All", value: "all" },
];

const visibleTickets = computed(() => {
  if (statusFilter.value === "active") {
    return tickets.value.filter((row) => row.status === "open" || row.status === "in_progress");
  }
  if (statusFilter.value === "all") {
    return tickets.value;
  }
  return tickets.value.filter((row) => row.status === statusFilter.value);
});

function formatCreated(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function vehicleLabel(ticket) {
  const vehicle = ticket.vehicle;
  if (!vehicle) {
    return "";
  }
  return vehicle.licensePlate
    ? `${vehicle.displayName} (${vehicle.licensePlate})`
    : vehicle.displayName;
}

function openDetail(id) {
  router.push({ name: "maintenance-request-detail", params: { id } });
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const params = {};
    if (statusFilter.value !== "all" && statusFilter.value !== "active") {
      params.status = statusFilter.value;
    }
    const response = await maintenanceRequestServices.list(params);
    tickets.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load maintenance requests.";
  } finally {
    loading.value = false;
  }
}

watch(statusFilter, () => {
  if (statusFilter.value === "active" || statusFilter.value === "all") {
    load();
  } else {
    load();
  }
});

onMounted(load);
</script>

<template>
  <v-container class="py-8">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <h1 class="text-h4">Maintenance requests</h1>
      <v-btn
        v-if="canCreate"
        color="primary"
        class="oc-cta"
        data-test="report-issue"
        :to="{ name: 'maintenance-request-new' }"
      >
        Report issue
      </v-btn>
    </div>

    <v-select
      v-if="isShop || user?.role === 'maintenance'"
      v-model="statusFilter"
      :items="filterOptions"
      item-title="title"
      item-value="value"
      label="Status"
      density="comfortable"
      hide-details
      class="mb-4"
      style="max-width: 280px"
      data-test="status-filter"
    />

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">
      {{ error }}
      <template #append>
        <v-btn variant="text" @click="load">Retry</v-btn>
      </template>
    </v-alert>

    <p v-if="!loading && !error && visibleTickets.length === 0">No maintenance requests.</p>

    <v-table v-else-if="visibleTickets.length" class="oc-schedule-table">
      <thead>
        <tr>
          <th>Urgency</th>
          <th>Title</th>
          <th>Vehicle</th>
          <th>Status</th>
          <th>Created</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="ticket in visibleTickets"
          :key="ticket.id"
          class="cursor-pointer"
          tabindex="0"
          @click="openDetail(ticket.id)"
          @keydown.enter="openDetail(ticket.id)"
        >
          <td>{{ ticket.urgency }}</td>
          <td>{{ ticket.title }}</td>
          <td>{{ vehicleLabel(ticket) }}</td>
          <td>
            <span :class="statusClass(ticket.status)">{{ ticket.status }}</span>
          </td>
          <td>{{ formatCreated(ticket.createdAt) }}</td>
        </tr>
      </tbody>
    </v-table>
  </v-container>
</template>
