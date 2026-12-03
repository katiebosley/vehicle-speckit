<script setup>
import { computed, onMounted, ref, watch } from "vue";
import areaServices from "../services/areaServices.js";
import scheduleServices from "../services/scheduleServices.js";
import vehicleServices from "../services/vehicleServices.js";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MAX_CHIPS = 3;

const areas = ref([]);
const vehicles = ref([]);
const events = ref([]);
const areaId = ref(null);
const vehicleId = ref(null);
const loading = ref(false);
const error = ref("");

const now = new Date();
const anchorDate = ref(new Date(now.getFullYear(), now.getMonth(), 1));

const selectedEvent = ref(null);
const detailOpen = ref(false);
const dayListOpen = ref(false);
const dayListEvents = ref([]);
const dayListLabel = ref("");

const vehicleOptions = computed(() => {
  if (!areaId.value) {
    return vehicles.value;
  }
  return vehicles.value.filter((vehicle) => vehicle.areaId === areaId.value);
});

const monthLabel = computed(() =>
  anchorDate.value.toLocaleDateString(undefined, { month: "long", year: "numeric" })
);

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function mondayOnOrBefore(date) {
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  return addDays(startOfLocalDay(date), mondayOffset);
}

/** Visible Monday-start grid covering the anchored month. */
function visibleGridRange(anchor) {
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const gridStart = mondayOnOrBefore(firstOfMonth);
  const lastOfMonth = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const lastWeekMonday = mondayOnOrBefore(lastOfMonth);
  const gridEndExclusive = addDays(lastWeekMonday, 7);
  return { gridStart, gridEndExclusive };
}

const gridCells = computed(() => {
  const { gridStart, gridEndExclusive } = visibleGridRange(anchorDate.value);
  const cells = [];
  for (let cursor = new Date(gridStart); cursor < gridEndExclusive; cursor = addDays(cursor, 1)) {
    const dayStart = startOfLocalDay(cursor);
    const dayEnd = addDays(dayStart, 1);
    const dayEvents = events.value.filter((event) => {
      const departure = new Date(event.departureAt);
      const ret = new Date(event.returnAt);
      if (Number.isNaN(departure.getTime()) || Number.isNaN(ret.getTime())) {
        return false;
      }
      return departure < dayEnd && ret > dayStart;
    });
    cells.push({
      key: dayStart.toISOString(),
      date: dayStart,
      inMonth: dayStart.getMonth() === anchorDate.value.getMonth(),
      dayNumber: dayStart.getDate(),
      events: dayEvents,
    });
  }
  return cells;
});

function driverName(event) {
  return [event.driverFirstName, event.driverLastName].filter(Boolean).join(" ") || "—";
}

function formatWhen(value) {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function areaName(event) {
  if (!event?.areaId) {
    return "—";
  }
  return areas.value.find((area) => area.id === event.areaId)?.name ?? `Area ${event.areaId}`;
}

async function loadEvents() {
  loading.value = true;
  error.value = "";
  const { gridStart, gridEndExclusive } = visibleGridRange(anchorDate.value);
  const params = {
    start: gridStart.toISOString(),
    end: gridEndExclusive.toISOString(),
    view: "month",
  };
  if (areaId.value) {
    params.areaId = areaId.value;
  }
  if (vehicleId.value) {
    params.vehicleId = vehicleId.value;
  }
  try {
    const response = await scheduleServices.calendar(params);
    events.value = response.data;
  } catch (err) {
    events.value = [];
    error.value = err.response?.data?.message || "Could not load the calendar.";
  } finally {
    loading.value = false;
  }
}

async function loadFilters() {
  try {
    const [areaResponse, vehicleResponse] = await Promise.all([
      areaServices.mine(),
      vehicleServices.list(),
    ]);
    areas.value = areaResponse.data;
    vehicles.value = vehicleResponse.data;
  } catch (err) {
    error.value = err.response?.data?.message || "Could not load calendar filters.";
  }
}

function goPrev() {
  const current = anchorDate.value;
  anchorDate.value = new Date(current.getFullYear(), current.getMonth() - 1, 1);
}

function goNext() {
  const current = anchorDate.value;
  anchorDate.value = new Date(current.getFullYear(), current.getMonth() + 1, 1);
}

function goToday() {
  const today = new Date();
  anchorDate.value = new Date(today.getFullYear(), today.getMonth(), 1);
}

function openDetail(event) {
  selectedEvent.value = event;
  detailOpen.value = true;
  dayListOpen.value = false;
}

function openDayList(cell) {
  dayListEvents.value = cell.events;
  dayListLabel.value = cell.date.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  dayListOpen.value = true;
}

watch(areaId, () => {
  if (vehicleId.value && !vehicleOptions.value.some((vehicle) => vehicle.id === vehicleId.value)) {
    vehicleId.value = null;
  }
});

watch([anchorDate, areaId, vehicleId], loadEvents);

onMounted(async () => {
  await loadFilters();
  await loadEvents();
});
</script>

<template>
  <v-container class="py-8">
    <div class="oc-page-header d-flex flex-wrap align-center justify-space-between ga-4 mb-4">
      <h1 class="text-h4 mb-0">Calendar</h1>
      <div class="d-flex align-center ga-2">
        <v-btn variant="outlined" data-test="calendar-prev" @click="goPrev">Previous</v-btn>
        <v-btn variant="outlined" data-test="calendar-today" @click="goToday">Today</v-btn>
        <v-btn variant="outlined" data-test="calendar-next" @click="goNext">Next</v-btn>
      </div>
    </div>

    <p class="text-h6 mb-4" data-test="month-label">{{ monthLabel }}</p>

    <v-row class="mb-4" density="comfortable" align="center">
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="areaId"
          :items="areas"
          item-title="name"
          item-value="id"
          label="Area"
          clearable
          hide-details
        />
      </v-col>
      <v-col cols="12" sm="6" md="4">
        <v-select
          v-model="vehicleId"
          :items="vehicleOptions"
          item-title="displayName"
          item-value="id"
          label="Vehicle"
          clearable
          hide-details
        />
      </v-col>
    </v-row>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
    <p v-if="!loading && !error && events.length === 0" class="mb-4">
      No assignments in this range.
    </p>

    <div class="oc-calendar-grid" data-test="calendar-grid">
      <div v-for="label in WEEKDAYS" :key="label" class="oc-calendar-weekday">{{ label }}</div>
      <div
        v-for="cell in gridCells"
        :key="cell.key"
        class="oc-calendar-cell"
        :class="{ 'oc-calendar-cell--muted': !cell.inMonth }"
        :data-test="`day-${cell.dayNumber}`"
      >
        <div class="oc-calendar-daynum">{{ cell.dayNumber }}</div>
        <button
          v-for="event in cell.events.slice(0, MAX_CHIPS)"
          :key="`${cell.key}-${event.assignmentId}`"
          type="button"
          class="oc-calendar-chip"
          :data-test="`chip-${event.assignmentId}`"
          @click="openDetail(event)"
        >
          {{ event.vehicleName }}
        </button>
        <button
          v-if="cell.events.length > MAX_CHIPS"
          type="button"
          class="oc-calendar-more"
          :data-test="`more-${cell.dayNumber}`"
          @click="openDayList(cell)"
        >
          +{{ cell.events.length - MAX_CHIPS }} more
        </button>
      </div>
    </div>

    <v-dialog v-model="detailOpen" max-width="480">
      <v-card v-if="selectedEvent" data-test="reservation-dialog">
        <v-card-title>Reservation detail</v-card-title>
        <v-card-text>
          <v-list density="compact" bg-color="transparent">
            <v-list-item title="Vehicle" :subtitle="selectedEvent.vehicleName || '—'" />
            <v-list-item title="License plate" :subtitle="selectedEvent.licensePlate || '—'" />
            <v-list-item title="Driver" :subtitle="driverName(selectedEvent)" />
            <v-list-item title="Area" :subtitle="areaName(selectedEvent)" />
            <v-list-item title="Purpose" :subtitle="selectedEvent.purpose || '—'" />
            <v-list-item title="Departure" :subtitle="formatWhen(selectedEvent.departureAt)" />
            <v-list-item title="Return" :subtitle="formatWhen(selectedEvent.returnAt)" />
            <v-list-item
              title="Request id"
              :subtitle="selectedEvent.requestId != null ? String(selectedEvent.requestId) : '—'"
            />
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" data-test="dialog-close" @click="detailOpen = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="dayListOpen" max-width="420">
      <v-card data-test="day-list-dialog">
        <v-card-title>{{ dayListLabel }}</v-card-title>
        <v-card-text>
          <v-list>
            <v-list-item
              v-for="event in dayListEvents"
              :key="event.assignmentId"
              :title="event.vehicleName"
              :subtitle="driverName(event)"
              @click="openDetail(event)"
            />
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dayListOpen = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<style scoped>
.oc-calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 1px;
  background: rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 8px;
  overflow: hidden;
}

.oc-calendar-weekday {
  background: rgb(var(--v-theme-surface));
  padding: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  text-align: center;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.oc-calendar-cell {
  background: rgb(var(--v-theme-surface));
  min-height: 110px;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  align-items: stretch;
}

.oc-calendar-cell--muted {
  opacity: 0.45;
}

.oc-calendar-daynum {
  font-size: 0.8rem;
  font-weight: 600;
  margin-bottom: 2px;
}

.oc-calendar-chip,
.oc-calendar-more {
  border: 0;
  border-radius: 4px;
  padding: 2px 6px;
  font-size: 0.7rem;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.oc-calendar-chip {
  background: rgba(var(--v-theme-primary), 0.15);
  color: rgb(var(--v-theme-primary));
}

.oc-calendar-more {
  background: transparent;
  color: rgba(var(--v-theme-on-surface), 0.7);
  text-decoration: underline;
}
</style>
