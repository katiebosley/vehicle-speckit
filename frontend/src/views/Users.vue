<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import Utils from "../config/utils.js";
import userServices from "../services/userServices.js";
import EditUserDialog from "../components/EditUserDialog.vue";
import SortableTh from "../components/SortableTh.vue";
import TablePager from "../components/TablePager.vue";
import { useTablePage } from "../composables/useTablePage.js";
import { useTableSort } from "../composables/useTableSort.js";
import { roleLabel } from "../utils/roles.js";
import { statusClass } from "../utils/statusClass.js";

const SEARCH_DEBOUNCE_MS = 300;

const currentUserId = Utils.getStore("user")?.userId;

const users = ref([]);
const loading = ref(false);
const error = ref("");
const search = ref("");
const dialogOpen = ref(false);
const editingUser = ref(null);

const { sortedRows: sortedUsers, toggleSort, isActive, sortIcon, ariaSort } = useTableSort(users, {
  getters: {
    name: (user) => `${user.lastName || ""}, ${user.firstName || ""}`,
    email: (user) => user.email || "",
    role: (user) => roleLabel(user.role),
    approvedDriver: (user) => Boolean(user.isApprovedDriver),
    licenseExpires: (user) => user.licenseExpiration || "",
    status: (user) => (user.isActive ? "Active" : "Inactive"),
  },
});

const {
  page,
  pageSize,
  pageCount,
  total,
  pageRows: pagedUsers,
  rangeLabel,
} = useTablePage(sortedUsers);

let latestRequest = 0;
let searchTimer = null;

async function loadUsers() {
  const requestId = ++latestRequest;
  loading.value = true;
  error.value = "";

  try {
    const res = await userServices.getUsers(search.value.trim());
    if (requestId === latestRequest) {
      users.value = res.data;
    }
  } catch (err) {
    if (requestId === latestRequest) {
      error.value = err.response?.data?.message || "Could not load users.";
    }
  } finally {
    if (requestId === latestRequest) {
      loading.value = false;
    }
  }
}

function openEdit(user) {
  editingUser.value = user;
  dialogOpen.value = true;
}

function onSaved(updated) {
  users.value = users.value.map((user) => (user.id === updated.id ? updated : user));
}

watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadUsers, SEARCH_DEBOUNCE_MS);
});
onMounted(loadUsers);
onBeforeUnmount(() => clearTimeout(searchTimer));
</script>

<template>
  <v-container class="py-8">
    <h1 class="text-h4 mb-4">Users</h1>

    <v-text-field
      v-model="search"
      label="Search users"
      prepend-inner-icon="mdi-magnify"
      clearable
      data-test="user-search"
    />

    <v-progress-linear v-if="loading" indeterminate color="primary" data-test="users-loading" />
    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <p v-if="!loading && !error && users.length === 0" data-test="users-empty">
      No users match your search.
    </p>

    <template v-else-if="users.length > 0">
      <div class="d-md-none" data-test="users-mobile">
        <v-card
          v-for="user in pagedUsers"
          :key="`mobile-${user.id}`"
          rounded="lg"
          class="pa-4 mb-3"
          elevation="1"
        >
          <div class="d-flex justify-space-between align-start ga-3">
            <div>
              <div class="text-subtitle-1 font-weight-medium">
                {{ user.lastName }}, {{ user.firstName }}
              </div>
              <div class="text-body-2">{{ user.email }}</div>
              <div class="text-body-2 mt-2">
                {{ roleLabel(user.role) }} ·
                {{ user.isApprovedDriver ? "Approved driver" : "Not approved" }} ·
                {{ user.isActive ? "Active" : "Inactive" }}
              </div>
              <div class="text-body-2">License {{ user.licenseExpiration || "—" }}</div>
            </div>
            <div class="d-flex flex-column align-end ga-2">
              <span :class="statusClass(user.isActive ? 'active' : 'inactive')">
                {{ user.isActive ? "Active" : "Inactive" }}
              </span>
              <v-btn
                icon="mdi-pencil"
                variant="text"
                class="oc-row-action"
                aria-label="Edit user"
                @click="openEdit(user)"
              />
            </div>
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
                label="Email"
                column="email"
                :active="isActive('email')"
                :icon="sortIcon('email')"
                :aria-sort="ariaSort('email')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Role"
                column="role"
                :active="isActive('role')"
                :icon="sortIcon('role')"
                :aria-sort="ariaSort('role')"
                @sort="toggleSort"
              />
              <SortableTh
                label="Approved driver"
                column="approvedDriver"
                :active="isActive('approvedDriver')"
                :icon="sortIcon('approvedDriver')"
                :aria-sort="ariaSort('approvedDriver')"
                @sort="toggleSort"
              />
              <SortableTh
                label="License expires"
                column="licenseExpires"
                :active="isActive('licenseExpires')"
                :icon="sortIcon('licenseExpires')"
                :aria-sort="ariaSort('licenseExpires')"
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
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in pagedUsers" :key="user.id" data-test="user-row">
              <td>{{ user.lastName }}, {{ user.firstName }}</td>
              <td>{{ user.email }}</td>
              <td>{{ roleLabel(user.role) }}</td>
              <td>{{ user.isApprovedDriver ? "Yes" : "No" }}</td>
              <td>{{ user.licenseExpiration || "—" }}</td>
              <td>
                <span :class="statusClass(user.isActive ? 'active' : 'inactive')">
                  {{ user.isActive ? "Active" : "Inactive" }}
                </span>
              </td>
              <td class="text-right">
                <v-btn
                  icon="mdi-pencil"
                  variant="text"
                  class="oc-row-action"
                  aria-label="Edit user"
                  @click="openEdit(user)"
                />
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

    <EditUserDialog
      v-model="dialogOpen"
      :user="editingUser"
      :is-self="editingUser?.id === currentUserId"
      @saved="onSaved"
    />
  </v-container>
</template>
