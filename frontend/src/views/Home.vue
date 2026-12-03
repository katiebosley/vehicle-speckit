<script setup>
import { onMounted, ref } from "vue";
import Utils from "../config/utils.js";
import scheduleServices from "../services/scheduleServices.js";
import TripActions from "../components/TripActions.vue";
import { statusClass } from "../utils/statusClass.js";

const user = Utils.getStore("user");
const dashboard = ref(null);
const loading = ref(false);
const error = ref("");

function canManage(trip) {
  return user?.role === "admin" || user?.userId === trip.driverId;
}

async function load() {
  loading.value = true;
  error.value = "";
  try {
    const response = await scheduleServices.dashboard();
    dashboard.value = response.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load the dashboard.";
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <v-container class="py-10">
    <h1 class="text-h4 mb-6">Welcome, {{ user?.firstName }}</h1>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <template v-if="dashboard?.role === 'requestor'">
      <h2 class="text-h5 mb-3">Pending requests</h2>
      <p v-if="dashboard.pendingRequests.length === 0" class="mb-6">No pending requests.</p>
      <v-list v-else class="mb-8 oc-schedule-table" bg-color="surface">
        <v-list-item
          v-for="item in dashboard.pendingRequests"
          :key="item.id"
          :to="{ name: 'request-detail', params: { id: item.id } }"
          :title="item.purpose"
          :subtitle="item.departureAt"
        >
          <template #append>
            <span :class="statusClass('pending')">Pending</span>
          </template>
        </v-list-item>
      </v-list>

      <h2 class="text-h5 mb-3">Upcoming trips</h2>
      <p v-if="dashboard.upcomingTrips.length === 0">No upcoming trips.</p>
      <v-card
        v-for="trip in dashboard.upcomingTrips"
        :key="trip.assignmentId"
        class="pa-4 mb-3"
      >
        <div class="font-weight-semibold">{{ trip.vehicleName }}</div>
        <div class="text-body-2 text-medium-emphasis">{{ trip.departureAt }}</div>
        <TripActions
          v-if="canManage(trip)"
          class="mt-3"
          :assignment-id="trip.assignmentId"
          :picked-up-at="trip.pickedUpAt"
          :returned-at="trip.returnedAt"
          @saved="load"
        />
      </v-card>
      <v-btn color="primary" class="oc-cta mt-6" :to="{ name: 'request-new' }">New Request</v-btn>
    </template>

    <template v-else-if="dashboard?.role === 'area_admin'">
      <h2 class="text-h5 mb-3">Pending requests</h2>
      <p v-if="dashboard.pendingRequests.length === 0" class="mb-6">No pending requests for your areas.</p>
      <v-list v-else class="mb-8 oc-schedule-table" bg-color="surface">
        <v-list-item
          v-for="item in dashboard.pendingRequests"
          :key="item.id"
          :to="{ name: 'review' }"
          :title="item.purpose"
          :subtitle="item.departureAt"
        />
      </v-list>
      <h2 class="text-h5 mb-3">Vehicles in maintenance</h2>
      <p v-if="dashboard.maintenanceVehicles.length === 0">No vehicles in maintenance.</p>
      <v-list v-else class="mb-6 oc-schedule-table" bg-color="surface">
        <v-list-item
          v-for="vehicle in dashboard.maintenanceVehicles"
          :key="vehicle.id"
          :to="{ name: 'fleet' }"
          :title="vehicle.name"
        >
          <template #append>
            <span :class="statusClass('maintenance')">Maintenance</span>
          </template>
        </v-list-item>
      </v-list>
      <v-btn color="primary" class="oc-cta" :to="{ name: 'calendar' }">Calendar</v-btn>
    </template>

    <template v-else-if="dashboard?.role === 'admin'">
      <div class="d-flex flex-wrap ga-6 mb-6">
        <div>
          <div class="text-caption text-medium-emphasis text-uppercase">Pending requests</div>
          <div class="text-h4">{{ dashboard.pendingRequestCount }}</div>
        </div>
        <div>
          <div class="text-caption text-medium-emphasis text-uppercase">In maintenance</div>
          <div class="text-h4">{{ dashboard.maintenanceVehicleCount }}</div>
        </div>
      </div>
      <h2 class="text-h5 mb-3">Pending requests</h2>
      <p v-if="dashboard.pendingRequests.length === 0">No pending requests.</p>
      <v-list v-else class="mb-6 oc-schedule-table" bg-color="surface">
        <v-list-item
          v-for="item in dashboard.pendingRequests"
          :key="item.id"
          :to="{ name: 'review' }"
          :title="item.purpose"
          :subtitle="item.status"
        >
          <template #append>
            <span :class="statusClass(item.status)">{{ item.status }}</span>
          </template>
        </v-list-item>
      </v-list>
      <v-btn color="primary" class="oc-cta" :to="{ name: 'calendar' }">Calendar</v-btn>
    </template>

    <template v-else-if="dashboard?.role === 'maintenance'">
      <h2 class="text-h5 mb-3">Open maintenance requests</h2>
      <p v-if="dashboard.openMaintenanceRequests.length === 0">No open maintenance requests.</p>
      <v-list v-else class="mb-6 oc-schedule-table" bg-color="surface">
        <v-list-item
          v-for="item in dashboard.openMaintenanceRequests"
          :key="item.id"
          :to="{ name: 'maintenance-request-detail', params: { id: item.id } }"
          :title="item.title"
          :subtitle="item.vehicleName"
        >
          <template #append>
            <span :class="statusClass(item.status)">{{ item.status }}</span>
          </template>
        </v-list-item>
      </v-list>
      <v-btn color="primary" class="oc-cta" :to="{ name: 'maintenance-requests' }">
        Maintenance requests
      </v-btn>
    </template>
  </v-container>
</template>
