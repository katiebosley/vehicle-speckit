<script setup>
import { onMounted, ref } from "vue";
import requestServices from "../services/requestServices.js";
import { statusClass } from "../utils/statusClass.js";

const requests = ref([]);
const loading = ref(false);
const error = ref("");

function formatWhen(value) {
  if (!value) {
    return "";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return date.toLocaleString();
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
  <v-container class="py-8">
    <div class="oc-page-header">
      <h1 class="text-h4">My Requests</h1>
      <v-btn color="primary" variant="flat" class="oc-cta" :to="{ name: 'request-new' }">
        New Request
      </v-btn>
    </div>

    <v-progress-linear v-if="loading" indeterminate color="primary" data-test="requests-loading" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <p v-if="!loading && !error && requests.length === 0" data-test="requests-empty" class="text-body-1">
      No requests yet. Create your first request.
    </p>

    <template v-else-if="requests.length > 0">
      <div class="d-md-none" data-test="requests-mobile">
        <v-card
          v-for="row in requests"
          :key="row.id"
          data-test="request-row"
          class="pa-4 mb-3"
          :to="{ name: 'request-detail', params: { id: row.id } }"
        >
          <div class="d-flex justify-space-between align-start ga-3">
            <div>
              <div class="text-subtitle-1 font-weight-bold">{{ row.purpose }}</div>
              <div class="text-body-2 text-medium-emphasis mt-1">
                {{ formatWhen(row.departureAt) }}
              </div>
              <div class="text-body-2">{{ row.areaName || "—" }}</div>
            </div>
            <span :class="statusClass(row.status)">{{ row.status }}</span>
          </div>
        </v-card>
      </div>

      <div class="d-none d-md-block oc-schedule-table">
        <v-table>
          <thead>
            <tr>
              <th>Purpose</th>
              <th>Area</th>
              <th>Departure</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in requests" :key="row.id" data-test="request-row">
              <td>
                <router-link
                  class="oc-row-link"
                  :to="{ name: 'request-detail', params: { id: row.id } }"
                >
                  {{ row.purpose }}
                </router-link>
              </td>
              <td>{{ row.areaName || "" }}</td>
              <td>{{ formatWhen(row.departureAt) }}</td>
              <td><span :class="statusClass(row.status)">{{ row.status }}</span></td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </template>
  </v-container>
</template>
