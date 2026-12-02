<script setup>
import { computed, onMounted, ref } from "vue";
import scheduleServices from "../services/scheduleServices.js";
import vehicleTypeServices from "../services/vehicleTypeServices.js";

const types = ref([]);
const vehicleTypeId = ref(null);
const dateRange = ref([]);
const departureTime = ref("");
const returnTime = ref("");
const vehicles = ref(null);
const loading = ref(false);
const checking = ref(false);
const error = ref("");

function pad(part) {
  return String(part).padStart(2, "0");
}

function toDateOnly(value) {
  if (!value) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function composeLocal(dateValue, timeValue) {
  const datePart = toDateOnly(dateValue);
  if (!datePart || !timeValue) {
    return null;
  }
  const date = new Date(`${datePart}T${timeValue}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const departureIso = computed(() => composeLocal(dateRange.value?.[0], departureTime.value));
const returnIso = computed(() =>
  composeLocal(dateRange.value?.[1] ?? dateRange.value?.[0], returnTime.value)
);

async function loadTypes() {
  loading.value = true;
  error.value = "";
  try {
    const response = await vehicleTypeServices.list();
    types.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load vehicle types.";
  } finally {
    loading.value = false;
  }
}

async function check() {
  error.value = "";
  vehicles.value = null;
  const departure = departureIso.value;
  const ret = returnIso.value;
  if (!vehicleTypeId.value || !departure || !ret) {
    error.value = "Vehicle type, departure, and return are required.";
    return;
  }
  checking.value = true;
  try {
    const response = await scheduleServices.availability({
      vehicleTypeId: vehicleTypeId.value,
      departureAt: departure,
      returnAt: ret,
    });
    vehicles.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not check availability.";
  } finally {
    checking.value = false;
  }
}

onMounted(loadTypes);
</script>

<template>
  <div>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
    <v-select
      v-model="vehicleTypeId"
      :items="types"
      item-title="name"
      item-value="id"
      label="Vehicle type"
      density="comfortable"
    />
    <v-date-input
      v-model="dateRange"
      label="Trip dates"
      multiple="range"
      prepend-icon=""
      prepend-inner-icon="mdi-calendar-range"
      class="mb-2"
      data-test="availability-dates"
    />
    <v-text-field
      v-model="departureTime"
      label="Departure time"
      type="time"
      density="comfortable"
      data-test="availability-departure"
    />
    <v-text-field
      v-model="returnTime"
      label="Return time"
      type="time"
      density="comfortable"
      data-test="availability-return"
    />
    <v-btn color="primary" class="oc-cta" :loading="checking" @click="check">Check availability</v-btn>
    <p v-if="vehicles && vehicles.length === 0" class="mt-4">No vehicles of this type are free for those dates.</p>
    <v-list v-else-if="vehicles?.length">
      <v-list-item v-for="vehicle in vehicles" :key="vehicle.id" :title="vehicle.name" :subtitle="vehicle.licensePlate" />
    </v-list>
  </div>
</template>
