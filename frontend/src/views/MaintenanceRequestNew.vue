<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import maintenanceRequestServices from "../services/maintenanceRequestServices.js";

const router = useRouter();
const vehicles = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref("");

const form = ref({
  vehicleId: null,
  title: "",
  description: "",
  urgency: "medium",
  mileageAtReport: null,
  notes: "",
});

const urgencyOptions = [
  { title: "Low", value: "low" },
  { title: "Medium", value: "medium" },
  { title: "High", value: "high" },
];

async function loadVehicles() {
  loading.value = true;
  error.value = "";
  try {
    const response = await maintenanceRequestServices.vehicleOptions();
    vehicles.value = response.data.map((vehicle) => ({
      ...vehicle,
      label: vehicle.licensePlate
        ? `${vehicle.displayName} (${vehicle.licensePlate})`
        : vehicle.displayName,
    }));
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load vehicles.";
  } finally {
    loading.value = false;
  }
}

async function submit() {
  saving.value = true;
  error.value = "";
  try {
    const body = {
      vehicleId: form.value.vehicleId,
      title: form.value.title,
      description: form.value.description,
      urgency: form.value.urgency,
    };
    if (form.value.mileageAtReport !== null && form.value.mileageAtReport !== "") {
      body.mileageAtReport = Number(form.value.mileageAtReport);
    }
    if (form.value.notes?.trim()) {
      body.notes = form.value.notes.trim();
    }
    const response = await maintenanceRequestServices.create(body);
    router.push({ name: "maintenance-request-detail", params: { id: response.data.id } });
  } catch (err) {
    error.value = err.response?.data?.message || "Could not submit the maintenance request.";
  } finally {
    saving.value = false;
  }
}

onMounted(loadVehicles);
</script>

<template>
  <v-container class="py-8" style="max-width: 720px">
    <h1 class="text-h4 mb-6">Report issue</h1>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-form @submit.prevent="submit">
      <v-select
        v-model="form.vehicleId"
        :items="vehicles"
        item-title="label"
        item-value="id"
        label="Vehicle"
        class="mb-3"
        required
        data-test="vehicle-select"
      />
      <v-text-field v-model="form.title" label="Title" class="mb-3" maxlength="120" required />
      <v-textarea
        v-model="form.description"
        label="Description"
        class="mb-3"
        rows="4"
        required
        data-test="description"
      />
      <v-select
        v-model="form.urgency"
        :items="urgencyOptions"
        item-title="title"
        item-value="value"
        label="Urgency"
        class="mb-3"
      />
      <v-text-field
        v-model="form.mileageAtReport"
        label="Mileage at report (optional)"
        type="number"
        class="mb-3"
        min="0"
      />
      <v-textarea v-model="form.notes" label="Notes (optional)" class="mb-6" rows="2" />

      <div class="d-flex ga-3">
        <v-btn color="primary" class="oc-cta" type="submit" :loading="saving" data-test="submit">
          Submit
        </v-btn>
        <v-btn variant="text" :to="{ name: 'maintenance-requests' }">Cancel</v-btn>
      </div>
    </v-form>
  </v-container>
</template>
