<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import Utils from "../config/utils.js";
import authServices from "../services/authServices.js";

const NAV_ITEMS = [
  { title: "My Requests", name: "my-requests", roles: ["requestor"] },
  { title: "Users", name: "users", roles: ["admin"] },
  { title: "Areas", name: "areas", roles: ["admin"] },
  { title: "My Areas", name: "my-areas", roles: ["area_admin"] },
  { title: "Vehicle Types", name: "vehicle-types", roles: ["admin"] },
  { title: "Fleet", name: "fleet", roles: ["admin", "area_admin"] },
  { title: "Review", name: "review", roles: ["area_admin", "admin"] },
  { title: "Calendar", name: "calendar", roles: ["admin", "area_admin"] },
  {
    title: "Maintenance requests",
    name: "maintenance-requests",
    roles: ["admin", "area_admin", "requestor", "maintenance"],
  },
  { title: "Check availability", name: "availability" },
  { title: "Profile", name: "profile" },
];

/** Inline nav for admin links + name + Sign out; drawer below this width. */
const INLINE_NAV_MIN_WIDTH = 1100;

const route = useRoute();
const router = useRouter();
const user = ref(Utils.getStore("user"));
const drawer = ref(false);
const useInlineNav = ref(
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia(`(min-width: ${INLINE_NAV_MIN_WIDTH}px)`).matches
    : true
);

let mediaQuery;

const refreshUser = () => {
  user.value = Utils.getStore("user");
};

const navItems = computed(() =>
  user.value ? NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user.value.role)) : []
);

function onViewportChange(event) {
  useInlineNav.value = event.matches;
  if (event.matches) {
    drawer.value = false;
  }
}

watch(() => route.fullPath, () => {
  refreshUser();
  drawer.value = false;
});

onMounted(() => {
  window.addEventListener("user-changed", refreshUser);
  if (typeof window.matchMedia !== "function") {
    return;
  }
  mediaQuery = window.matchMedia(`(min-width: ${INLINE_NAV_MIN_WIDTH}px)`);
  useInlineNav.value = mediaQuery.matches;
  mediaQuery.addEventListener("change", onViewportChange);
});

onBeforeUnmount(() => {
  window.removeEventListener("user-changed", refreshUser);
  mediaQuery?.removeEventListener("change", onViewportChange);
});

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
      v-if="user && !useInlineNav"
      aria-label="Open menu"
      data-test="nav-menu"
      @click="drawer = !drawer"
    />

    <router-link
      :to="{ name: 'home' }"
      class="oc-brand-link"
      data-test="brand-home"
      aria-label="OC Vehicle Scheduling home"
    >
      <img
        src="/brand/oc-logo-white.png"
        alt=""
        class="oc-brand-logo"
        width="40"
        height="34"
      />
      <span class="oc-brand-title">OC Vehicle Scheduling</span>
    </router-link>

    <template v-if="user && useInlineNav">
      <div class="d-flex align-center flex-grow-1 justify-end ga-1 oc-inline-nav">
        <v-btn
          v-for="item in navItems"
          :key="item.name"
          :to="{ name: item.name }"
          variant="text"
          class="oc-nav-link"
          :data-test="item.name === 'profile' ? 'profile-link' : undefined"
        >
          {{ item.title }}
        </v-btn>
        <router-link
          :to="{ name: 'profile' }"
          class="oc-user-chip text-body-2"
          data-test="user-name"
        >
          {{ user.firstName }} {{ user.lastName }}
        </router-link>
        <v-btn variant="outlined" class="oc-sign-out" @click="signOut">Sign out</v-btn>
      </div>
    </template>
  </v-app-bar>

  <v-navigation-drawer
    v-if="user && !useInlineNav"
    v-model="drawer"
    temporary
    location="start"
    width="280"
  >
    <router-link
      :to="{ name: 'profile' }"
      class="d-block px-4 pt-5 pb-3 text-body-2 font-weight-medium text-medium-emphasis text-decoration-none"
      data-test="drawer-user-name"
      @click="drawer = false"
    >
      {{ user.firstName }} {{ user.lastName }}
    </router-link>
    <v-divider />
    <v-list nav class="px-2 py-2">
      <v-list-item
        v-for="item in navItems"
        :key="item.name"
        :to="{ name: item.name }"
        :title="item.title"
        rounded="md"
        color="primary"
        min-height="44"
        :data-test="item.name === 'profile' ? 'drawer-profile' : undefined"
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
.oc-brand-link {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  flex: 0 1 auto;
  min-height: 44px;
  padding-inline: 0.35rem 0.75rem;
  text-decoration: none;
  color: inherit;
  white-space: nowrap;
}

.oc-brand-link:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.85);
  outline-offset: 2px;
  border-radius: 6px;
}

.oc-brand-logo {
  display: block;
  height: 34px;
  width: auto;
  flex: 0 0 auto;
  object-fit: contain;
}

.oc-brand-title {
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  white-space: nowrap;
  overflow: visible;
  text-overflow: clip;
}

.oc-inline-nav {
  min-width: 0;
}

.oc-nav-link {
  text-transform: none;
  font-weight: 500;
  letter-spacing: 0.01em;
  opacity: 0.88;
  flex: 0 0 auto;
}

.oc-nav-link.v-btn--active {
  font-weight: 700;
  opacity: 1;
  box-shadow: inset 0 -2px 0 currentColor;
}

.oc-user-chip {
  margin-inline: 0.75rem 0.15rem;
  padding-inline-start: 0.85rem;
  border-inline-start: 1px solid rgba(255, 255, 255, 0.35);
  opacity: 0.92;
  white-space: nowrap;
  text-decoration: none;
  color: inherit;
  cursor: pointer;
  flex: 0 0 auto;
}

.oc-user-chip:hover,
.oc-user-chip:focus-visible {
  opacity: 1;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.oc-user-chip:focus-visible {
  outline: 2px solid rgba(255, 255, 255, 0.85);
  outline-offset: 2px;
  border-radius: 4px;
}

.oc-sign-out {
  text-transform: none;
  font-weight: 600;
  border-color: rgba(255, 255, 255, 0.55) !important;
  color: inherit !important;
  flex: 0 0 auto;
}
</style>
