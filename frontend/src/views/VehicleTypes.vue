<script setup>
import { onMounted, ref } from "vue";
import SortableTh from "../components/SortableTh.vue";
import TablePager from "../components/TablePager.vue";
import { useTablePage } from "../composables/useTablePage.js";
import { useTableSort } from "../composables/useTableSort.js";
import vehicleTypeServices from "../services/vehicleTypeServices.js";

const types = ref([]);
const loading = ref(false);
const loadError = ref("");
const dialog = ref(false);
const editing = ref(null);
const saving = ref(false);
const formError = ref("");
const formRef = ref(null);

const { sortedRows: sortedTypes, toggleSort, isActive, sortIcon, ariaSort } = useTableSort(types, {
  getters: {
    name: (type) => type.name || "",
    description: (type) => type.description || "",
    capacity: (type) => type.defaultPassengerCapacity ?? -1,
    status: (type) => (type.isActive ? "Active" : "Inactive"),
  },
});

const {
  page,
  pageSize,
  pageCount,
  total,
  pageRows: pagedTypes,
  rangeLabel,
} = useTablePage(sortedTypes);

const form = ref({
  name: "",
  description: "",
  defaultPassengerCapacity: "",
  isActive: true,
});

const nameRules = [
  (value) => !!value?.trim() || "Required",
  (value) => !value || value.trim().length <= 50 || "Vehicle type name must be 50 characters or fewer.",
];

function resetForm() {
  form.value = {
    name: "",
    description: "",
    defaultPassengerCapacity: "",
    isActive: true,
  };
  formError.value = "";
  editing.value = null;
}

function openCreate() {
  resetForm();
  dialog.value = true;
}

function openEdit(type) {
  editing.value = type;
  form.value = {
    name: type.name,
    description: type.description || "",
    defaultPassengerCapacity: type.defaultPassengerCapacity ?? "",
    isActive: type.isActive,
  };
  formError.value = "";
  dialog.value = true;
}

function closeDialog() {
  dialog.value = false;
}

async function load() {
  loading.value = true;
  loadError.value = "";
  try {
    const response = await vehicleTypeServices.list();
    types.value = response.data;
  } catch (error) {
    loadError.value = error.response?.data?.message || "Unable to load vehicle types.";
  } finally {
    loading.value = false;
  }
}

function capacityPayload() {
  if (form.value.defaultPassengerCapacity === "" || form.value.defaultPassengerCapacity === null) {
    return null;
  }
  return Number(form.value.defaultPassengerCapacity);
}

async function submit() {
  const result = await formRef.value?.validate();
  if (!result?.valid) {
    return;
  }

  saving.value = true;
  formError.value = "";

  const payload = {
    name: form.value.name.trim(),
    description: form.value.description.trim() || null,
    defaultPassengerCapacity: capacityPayload(),
  };

  try {
    if (editing.value) {
      payload.isActive = form.value.isActive;
      await vehicleTypeServices.update(editing.value.id, payload);
    } else {
      await vehicleTypeServices.create(payload);
    }
    dialog.value = false;
    await load();
  } catch (error) {
    formError.value = error.response?.data?.message || "Unable to save vehicle type.";
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <v-container class="py-8">
    <div class="oc-page-header">
      <h1 class="text-h4">Vehicle Types</h1>
      <v-btn color="primary" class="oc-cta" @click="openCreate">+ New type</v-btn>
    </div>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />
    <v-alert v-if="loadError" type="error" class="mb-4">{{ loadError }}</v-alert>

    <p v-if="!loading && !loadError && types.length === 0">
      No vehicle types yet. Create your first type.
    </p>

    <template v-else-if="!loading && types.length > 0">
      <div class="d-md-none">
        <v-card
          v-for="type in pagedTypes"
          :key="type.id"
          rounded="lg"
          class="pa-4 mb-3"
          elevation="1"
        >
          <div class="d-flex justify-space-between align-start ga-3">
            <div>
              <div class="text-subtitle-1 font-weight-medium">{{ type.name }}</div>
              <div class="text-body-2">{{ type.description || "—" }}</div>
              <div class="text-body-2 mt-2">
                Capacity {{ type.defaultPassengerCapacity ?? "—" }} ·
                {{ type.isActive ? "Active" : "Inactive" }}
              </div>
            </div>
            <v-btn
              icon
              class="oc-row-action"
              aria-label="Edit type"
              variant="text"
              @click="openEdit(type)"
            >
              <v-icon>mdi-pencil</v-icon>
            </v-btn>
          </div>
        </v-card>
      </div>

      <div class="d-none d-md-block oc-schedule-table">
        <v-table>
          <thead>
            <tr>
              <SortableTh
                label="Name"
                column="name"
                :active="isActive('name')"
                :icon="sortIcon('name')"
                :aria-sort="ariaSort('name')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Description"
                column="description"
                :active="isActive('description')"
                :icon="sortIcon('description')"
                :aria-sort="ariaSort('description')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Default capacity"
                column="capacity"
                :active="isActive('capacity')"
                :icon="sortIcon('capacity')"
                :aria-sort="ariaSort('capacity')"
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
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="type in pagedTypes" :key="type.id">
              <td>{{ type.name }}</td>
              <td>{{ type.description }}</td>
              <td>{{ type.defaultPassengerCapacity ?? "—" }}</td>
              <td>
                <span :class="type.isActive ? 'oc-status oc-status--approved' : 'oc-status oc-status--inactive'">
                  {{ type.isActive ? "Active" : "Inactive" }}
                </span>
              </td>
              <td>
                <v-btn
                  icon
                  class="oc-row-action"
                  aria-label="Edit type"
                  variant="text"
                  @click="openEdit(type)"
                >
                  <v-icon>mdi-pencil</v-icon>
                </v-btn>
              </td>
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

    <v-dialog v-model="dialog" max-width="520">
      <v-card>
        <v-card-title>{{ editing ? "Edit Vehicle Type" : "Add Vehicle Type" }}</v-card-title>
        <v-card-text>
          <v-alert v-if="formError" type="error" class="mb-4">{{ formError }}</v-alert>
          <v-form ref="formRef" @submit.prevent="submit">
            <v-text-field v-model="form.name" label="Name" :rules="nameRules" maxlength="50" />
            <v-textarea v-model="form.description" label="Description" rows="2" />
            <v-text-field
              v-model="form.defaultPassengerCapacity"
              label="Default passenger capacity"
              type="number"
              min="1"
              max="30"
            />
            <v-switch v-if="editing" v-model="form.isActive" label="Active" color="primary" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeDialog">Cancel</v-btn>
          <v-btn color="primary" class="oc-cta" :loading="saving" @click="submit">
            {{ editing ? "Save" : "Create" }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
