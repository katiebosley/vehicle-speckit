<script setup>
import { computed, ref, watch } from "vue";

const props = defineProps({
  areas: { type: Array, default: () => [] },
  vehicleTypes: { type: Array, default: () => [] },
  initial: { type: Object, default: null },
  submitLabel: { type: String, required: true },
  saving: { type: Boolean, default: false },
  error: { type: String, default: "" },
});

const emit = defineEmits(["submit", "cancel"]);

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

function toTimeOnly(value) {
  if (!value) {
    return "";
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function composeLocal(dateValue, timeValue) {
  const datePart = toDateOnly(dateValue);
  if (!datePart || !timeValue) {
    return null;
  }
  return new Date(`${datePart}T${timeValue}`);
}

const form = ref({
  areaId: null,
  purpose: "",
  destination: "",
  dateRange: [],
  departureTime: "",
  returnTime: "",
  passengerCount: "",
  vehicleTypeId: null,
  vehiclesNeeded: 1,
});
const localError = ref("");
const formRef = ref(null);

const requiredSelect = (label) => (value) => !!value || `${label} is required.`;
const requiredText = (label) => (value) => !!String(value ?? "").trim() || `${label} is required.`;
const requiredNumber = (label) => (value) => {
  if (value === "" || value === null || value === undefined) {
    return `${label} is required.`;
  }
  const number = Number(value);
  if (!Number.isInteger(number) || number < 1) {
    return `${label} must be at least 1.`;
  }
  return true;
};

const dateRangeRules = [
  (value) => (Array.isArray(value) && value.length === 2) || "Trip dates are required.",
];

const composedDeparture = computed(() =>
  composeLocal(form.value.dateRange?.[0], form.value.departureTime)
);
const composedReturn = computed(() =>
  composeLocal(form.value.dateRange?.[1] ?? form.value.dateRange?.[0], form.value.returnTime)
);

watch(
  () => props.initial,
  (value) => {
    if (!value) {
      return;
    }
    const departure = value.departureAt ? new Date(value.departureAt) : null;
    const returning = value.returnAt ? new Date(value.returnAt) : null;
    form.value = {
      areaId: value.areaId ?? null,
      purpose: value.purpose ?? "",
      destination: value.destination ?? "",
      dateRange:
        departure && !Number.isNaN(departure.getTime()) && returning && !Number.isNaN(returning.getTime())
          ? [departure, returning]
          : [],
      departureTime: toTimeOnly(value.departureAt),
      returnTime: toTimeOnly(value.returnAt),
      passengerCount: value.passengerCount ?? "",
      vehicleTypeId: value.vehicleTypeId ?? null,
      vehiclesNeeded: value.vehiclesNeeded ?? 1,
    };
  },
  { immediate: true }
);

function vehiclesNeededValue() {
  const value = form.value.vehiclesNeeded;
  if (value === "" || value === null || value === undefined) {
    return 1;
  }
  return Number(value);
}

function validationMessage() {
  const purpose = String(form.value.purpose ?? "");
  const destination = String(form.value.destination ?? "");
  const passenger = form.value.passengerCount;
  const departure = composedDeparture.value;
  const returning = composedReturn.value;

  if (
    !form.value.areaId ||
    !purpose.trim() ||
    !destination.trim() ||
    !Array.isArray(form.value.dateRange) ||
    form.value.dateRange.length < 1 ||
    !form.value.departureTime ||
    !form.value.returnTime ||
    passenger === "" ||
    passenger === null ||
    passenger === undefined ||
    !form.value.vehicleTypeId
  ) {
    return "All required fields must be provided.";
  }

  if (!departure || !returning || Number.isNaN(departure.getTime()) || Number.isNaN(returning.getTime())) {
    return "All required fields must be provided.";
  }
  if (returning.getTime() <= departure.getTime()) {
    return "Return must be after departure.";
  }
  if (departure.getTime() <= Date.now()) {
    return "Departure must be in the future.";
  }

  const passengers = Number(passenger);
  const vehicles = vehiclesNeededValue();
  if (!Number.isInteger(passengers) || passengers < 1 || !Number.isInteger(vehicles) || vehicles < 1) {
    return "Passenger count and vehicles needed must be at least 1.";
  }
  return "";
}

async function onSubmit() {
  const result = await formRef.value?.validate();
  localError.value = validationMessage();
  if (!result?.valid || localError.value) {
    return;
  }

  emit("submit", {
    areaId: form.value.areaId,
    purpose: String(form.value.purpose).trim(),
    destination: String(form.value.destination).trim(),
    departureAt: composedDeparture.value.toISOString(),
    returnAt: composedReturn.value.toISOString(),
    passengerCount: Number(form.value.passengerCount),
    vehicleTypeId: form.value.vehicleTypeId,
    vehiclesNeeded: vehiclesNeededValue(),
  });
}
</script>

<template>
  <v-form ref="formRef" @submit.prevent="onSubmit">
    <v-alert v-if="localError || error" type="error" class="mb-4" data-test="form-error">
      {{ localError || error }}
    </v-alert>

    <v-row>
      <v-col cols="12" md="6">
        <v-select
          v-model="form.areaId"
          :items="areas"
          item-title="name"
          item-value="id"
          label="Area *"
          density="comfortable"
          :rules="[requiredSelect('Area')]"
          data-test="area"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-select
          v-model="form.vehicleTypeId"
          :items="vehicleTypes"
          item-title="name"
          item-value="id"
          label="Vehicle type *"
          density="comfortable"
          :rules="[requiredSelect('Vehicle type')]"
          data-test="vehicle-type"
        />
      </v-col>
      <v-col cols="12">
        <v-text-field
          v-model="form.purpose"
          label="Purpose *"
          density="comfortable"
          :rules="[requiredText('Purpose')]"
          data-test="purpose"
        />
      </v-col>
      <v-col cols="12">
        <v-text-field
          v-model="form.destination"
          label="Destination *"
          density="comfortable"
          :rules="[requiredText('Destination')]"
          data-test="destination"
        />
      </v-col>
      <v-col cols="12">
        <v-date-input
          v-model="form.dateRange"
          label="Trip dates *"
          multiple="range"
          prepend-icon=""
          prepend-inner-icon="mdi-calendar-range"
          :rules="dateRangeRules"
          data-test="trip-dates"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="form.departureTime"
          label="Departure time *"
          type="time"
          density="comfortable"
          :rules="[requiredText('Departure time')]"
          data-test="departure"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="form.returnTime"
          label="Return time *"
          type="time"
          density="comfortable"
          :rules="[requiredText('Return time')]"
          data-test="return"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="form.passengerCount"
          label="Passenger count *"
          type="number"
          min="1"
          density="comfortable"
          :rules="[requiredNumber('Passenger count')]"
          data-test="passenger-count"
        />
      </v-col>
      <v-col cols="12" md="6">
        <v-text-field
          v-model="form.vehiclesNeeded"
          label="Vehicles needed *"
          type="number"
          min="1"
          density="comfortable"
          :rules="[requiredNumber('Vehicles needed')]"
          data-test="vehicles-needed"
        />
      </v-col>
    </v-row>

    <div class="d-flex flex-wrap ga-2 mt-2">
      <v-btn type="submit" color="primary" variant="elevated" class="oc-cta" :loading="saving">
        {{ submitLabel }}
      </v-btn>
      <v-btn color="secondary" variant="text" type="button" @click="emit('cancel')">
        Cancel
      </v-btn>
    </div>
  </v-form>
</template>
