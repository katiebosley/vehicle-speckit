<script setup>
import MenuBar from "./components/MenuBar.vue";
</script>

<template>
  <v-app class="oc-app">
    <MenuBar />
    <v-main class="oc-main">
      <router-view />
    </v-main>
  </v-app>
</template>

<style>
.oc-app {
  font-family: "Source Sans 3", "Segoe UI", sans-serif !important;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.01em;
  background: rgb(var(--v-theme-background)) !important;
}

.oc-main {
  background: rgb(var(--v-theme-background));
}

.v-application :is(h1, h2, h3, h4, h5, h6) {
  font-family: "Source Sans 3", "Segoe UI", sans-serif !important;
  font-weight: 700;
  color: rgb(var(--v-theme-on-surface));
  letter-spacing: -0.02em;
  line-height: 1.25;
}

.v-application h1,
.v-application .text-h4 {
  font-size: clamp(1.5rem, 1.25rem + 0.8vw, 1.875rem);
}

.v-application h2,
.v-application .text-h5 {
  font-size: clamp(1.2rem, 1.1rem + 0.4vw, 1.35rem);
  font-weight: 600;
}

.v-btn.oc-cta {
  font-size: 0.875rem !important;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: none;
  min-height: 40px;
  padding-inline: 1.25rem;
}

.oc-row-link {
  color: rgb(var(--v-theme-primary));
  font-weight: 600;
  text-decoration: none;
  border-bottom: 1px solid color-mix(in srgb, rgb(var(--v-theme-primary)) 35%, transparent);
}

.oc-row-link:hover,
.oc-row-link:focus-visible {
  border-bottom-color: rgb(var(--v-theme-primary));
}

.oc-row-link:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.oc-row-action.v-btn {
  min-width: 40px;
  min-height: 40px;
}

@media (pointer: coarse) {
  .oc-row-action.v-btn {
    min-width: 44px;
    min-height: 44px;
  }
}

.oc-status {
  display: inline-flex;
  align-items: center;
  min-height: 1.5rem;
  padding: 0.15rem 0.55rem;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid transparent;
}

.oc-status--pending {
  color: #2f5d8a;
  background: #d6e4f2;
  border-color: color-mix(in srgb, #2f5d8a 25%, transparent);
}

.oc-status--approved,
.oc-status--active,
.oc-status--completed {
  color: #2e6b4f;
  background: #dceee4;
  border-color: color-mix(in srgb, #2e6b4f 25%, transparent);
}

.oc-status--denied,
.oc-status--cancelled,
.oc-status--retired,
.oc-status--inactive {
  color: #c45c26;
  background: #f7e4d8;
  border-color: color-mix(in srgb, #c45c26 30%, transparent);
}

.oc-schedule-table {
  font-variant-numeric: tabular-nums;
  border: 1px solid rgb(var(--v-theme-surface-variant));
  border-radius: 8px;
  overflow: hidden;
  background: rgb(var(--v-theme-surface));
}

.oc-schedule-table thead th {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-secondary));
  border-bottom: 1px solid rgb(var(--v-theme-surface-variant)) !important;
  background: color-mix(in srgb, rgb(var(--v-theme-background)) 80%, white);
}

.oc-schedule-table tbody td {
  border-bottom: 1px solid rgb(var(--v-theme-surface-variant)) !important;
}

.oc-schedule-table tbody tr:last-child td {
  border-bottom: none !important;
}

.oc-page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 1.5rem;
}

.oc-page-header h1 {
  margin: 0;
}

::selection {
  background: color-mix(in srgb, #2f5d8a 28%, white);
  color: #1a2332;
}

.v-application :focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
