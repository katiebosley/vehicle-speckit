<script setup>
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import Utils from "../config/utils.js";
import maintenanceRequestServices from "../services/maintenanceRequestServices.js";
import { statusClass } from "../utils/statusClass.js";

const props = defineProps({
  id: { type: [String, Number], required: true },
});

const route = useRoute();
const router = useRouter();
const user = Utils.getStore("user");
const canAct = user?.role === "maintenance" || user?.role === "admin";

const ticket = ref(null);
const loading = ref(false);
const acting = ref(false);
const error = ref("");
const resolveDialog = ref(false);
const resolutionNotes = ref("");

const ticketId = computed(() => props.id ?? route.params.id);

function vehicleLabel(vehicle) {
  if (!vehicle) {
    return "";
  }
  return vehicle.licensePlate
    ? `${vehicle.displayName} (${vehicle.licensePlate})`
    : vehicle.displayName;
}

function formatWhen(value) {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString();
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const response = await maintenanceRequestServices.get(ticketId.value);
    ticket.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Maintenance request not found.";
    if (err.response?.status === 404) {
      ticket.value = null;
    }
  } finally {
    loading.value = false;
  }
}

async function startWork() {
  acting.value = true;
  error.value = "";
  try {
    const response = await maintenanceRequestServices.start(ticketId.value);
    ticket.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not start work.";
  } finally {
    acting.value = false;
  }
}

async function resolve() {
  acting.value = true;
  error.value = "";
  try {
    const body = {};
    if (resolutionNotes.value.trim()) {
      body.resolutionNotes = resolutionNotes.value.trim();
    }
    const response = await maintenanceRequestServices.resolve(ticketId.value, body);
    ticket.value = response.data;
    resolveDialog.value = false;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not resolve the request.";
  } finally {
    acting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <v-container class="py-8" style="max-width: 800px">
    <v-btn variant="text" class="mb-4" @click="router.push({ name: 'maintenance-requests' })">
      Back to list
    </v-btn>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <template v-if="ticket">
      <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-4">
        <h1 class="text-h4">{{ ticket.title }}</h1>
        <span :class="statusClass(ticket.status)">{{ ticket.status }}</span>
      </div>

      <v-list bg-color="transparent" class="mb-6">
        <v-list-item title="Vehicle" :subtitle="vehicleLabel(ticket.vehicle)" />
        <v-list-item
          title="Vehicle status"
          :subtitle="ticket.vehicle?.status || '—'"
        />
        <v-list-item title="Urgency" :subtitle="ticket.urgency" />
        <v-list-item
          title="Reporter"
          :subtitle="
            ticket.reporter
              ? `${ticket.reporter.firstName} ${ticket.reporter.lastName}`
              : '—'
          "
        />
        <v-list-item title="Created" :subtitle="formatWhen(ticket.createdAt)" />
        <v-list-item title="Started" :subtitle="formatWhen(ticket.startedAt)" />
        <v-list-item title="Resolved" :subtitle="formatWhen(ticket.resolvedAt)" />
      </v-list>

      <h2 class="text-h6 mb-2">Description</h2>
      <p class="mb-6" style="white-space: pre-wrap">{{ ticket.description }}</p>

      <template v-if="ticket.notes">
        <h2 class="text-h6 mb-2">Notes</h2>
        <p class="mb-6" style="white-space: pre-wrap">{{ ticket.notes }}</p>
      </template>

      <template v-if="ticket.resolutionNotes">
        <h2 class="text-h6 mb-2">Resolution notes</h2>
        <p class="mb-6" style="white-space: pre-wrap">{{ ticket.resolutionNotes }}</p>
      </template>

      <div v-if="canAct" class="d-flex flex-wrap ga-3">
        <v-btn
          v-if="ticket.status === 'open'"
          color="primary"
          class="oc-cta"
          :loading="acting"
          data-test="start-work"
          @click="startWork"
        >
          Start work
        </v-btn>
        <v-btn
          v-if="ticket.status === 'open' || ticket.status === 'in_progress'"
          color="primary"
          variant="outlined"
          :loading="acting"
          data-test="resolve"
          @click="resolveDialog = true"
        >
          Resolve
        </v-btn>
      </div>
    </template>

    <v-dialog v-model="resolveDialog" max-width="480">
      <v-card>
        <v-card-title>Resolve maintenance request</v-card-title>
        <v-card-text>
          <v-textarea
            v-model="resolutionNotes"
            label="Resolution notes (optional)"
            rows="3"
            data-test="resolution-notes"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="resolveDialog = false">Cancel</v-btn>
          <v-btn color="primary" class="oc-cta" :loading="acting" @click="resolve">
            Resolve
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
