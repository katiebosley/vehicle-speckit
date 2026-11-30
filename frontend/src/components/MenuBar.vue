<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import Utils from "../config/utils.js";
import authServices from "../services/authServices.js";

const NAV_ITEMS = [
  { title: "My Requests", name: "my-requests", roles: ["requestor"] },
  { title: "Users", name: "users", roles: ["admin"] },
  { title: "Profile", name: "profile" },
  { title: "Vehicle Types", name: "vehicle-types", roles: ["admin"] },
  { title: "Fleet", name: "fleet", roles: ["admin", "area_admin"] },
  { title: "Review", name: "review", roles: ["area_admin", "admin"] },
  { title: "Calendar", name: "calendar", roles: ["admin", "area_admin"] },
  { title: "Check availability", name: "availability" },
];

const route = useRoute();
const router = useRouter();
const user = ref(Utils.getStore("user"));
const drawer = ref(false);

const refreshUser = () => {
  user.value = Utils.getStore("user");
};

const navItems = computed(() =>
  user.value ? NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user.value.role)) : []
);

watch(() => route.fullPath, () => {
  refreshUser();
  drawer.value = false;
});
onMounted(() => window.addEventListener("user-changed", refreshUser));
onBeforeUnmount(() => window.removeEventListener("user-changed", refreshUser));

async function signOut() {
  drawer.value = false;
  try {
    await authServices.logoutUser();
  } catch {
    // The local session is cleared even if the server session is already gone.
  }
  window.google?.accounts?.id?.disableAutoSelect();
  Utils.removeItem("user");
  user.value = null;
  router.push({ name: "login" });
}
</script>

<template>
  <v-app-bar color="primary" flat height="56" class="oc-app-bar px-2">
    <v-app-bar-nav-icon
      v-if="user"
      class="d-md-none"
      aria-label="Open menu"
      data-test="nav-menu"
      @click="drawer = !drawer"
    />
    <v-app-bar-title class="oc-brand text-body-1 font-weight-bold">
      OC Vehicle Scheduling
    </v-app-bar-title>

    <template v-if="user">
      <div class="d-none d-md-flex align-center flex-grow-1 justify-end ga-1">
        <v-btn
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          variant="text"
          class="oc-nav-link"
        >
          {{ item.title }}
        </v-btn>
        <span class="mx-3 text-body-2 oc-user-chip" data-test="user-name">
          {{ user.firstName }} {{ user.lastName }}
        </span>
        <v-btn variant="outlined" class="oc-sign-out" @click="signOut">Sign out</v-btn>
      </div>
    </template>
  </v-app-bar>

  <v-navigation-drawer
    v-if="user"
    v-model="drawer"
    class="d-md-none"
    temporary
    location="start"
    width="280"
  >
    <div class="pa-4 text-body-2 font-weight-medium">
      {{ user.firstName }} {{ user.lastName }}
    </div>
    <v-divider />
    <v-list nav>
      <v-list-item
        v-for="item in navItems"
        :key="item.name"
        :to="{ name: item.name }"
        :title="item.title"
        rounded="md"
        color="primary"
      />
    </v-list>
    <template #append>
      <div class="pa-4">
        <v-btn block variant="outlined" color="primary" @click="signOut">Sign out</v-btn>
      </div>
    </template>
  </v-navigation-drawer>
</template>

<style scoped>
.oc-brand {
  letter-spacing: -0.01em;
}

.oc-nav-link {
  text-transform: none;
  font-weight: 500;
  letter-spacing: 0.01em;
}

.oc-user-chip {
  opacity: 0.92;
}

.oc-sign-out {
  text-transform: none;
  font-weight: 600;
  border-color: rgba(255, 255, 255, 0.55) !important;
  color: inherit !important;
}
</style>
