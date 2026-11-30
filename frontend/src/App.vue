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
html,
body,
.v-application.oc-app {
  font-family: "Source Sans 3", "Segoe UI", sans-serif !important;
}

.oc-app {
  font-family: "Source Sans 3", "Segoe UI", sans-serif !important;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.01em;
  caret-color: rgb(var(--v-theme-primary));
  background: rgb(var(--v-theme-background)) !important;
}

.oc-main {
  background: rgb(var(--v-theme-background));
}

.oc-app ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

.oc-app ::-webkit-scrollbar-track {
  background: rgb(var(--v-theme-surface-variant));
}

.oc-app ::-webkit-scrollbar-thumb {
  background: rgb(var(--v-theme-outline));
  border-radius: 6px;
  border: 2px solid rgb(var(--v-theme-surface-variant));
}

.oc-app a {
  text-underline-offset: 0.15em;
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
  color: #811429;
  background: #f0d5da;
  border-color: color-mix(in srgb, #811429 25%, transparent);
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

.oc-schedule-time {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  font-size: 0.9375rem;
  line-height: 1.35;
  color: rgb(var(--v-theme-on-surface));
}

.oc-schedule-purpose {
  margin-top: 0.35rem;
  font-size: 1rem;
  font-weight: 700;
  line-height: 1.35;
  color: rgb(var(--v-theme-on-surface));
}

.oc-schedule-meta {
  margin-top: 0.2rem;
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.4;
  color: rgb(var(--v-theme-secondary));
}

.oc-schedule-strip {
  display: block;
  padding: 0.875rem 1rem;
  margin-bottom: 0.5rem;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgb(var(--v-theme-surface-variant));
  border-radius: 8px;
  text-decoration: none;
  color: inherit;
  transition: border-color 120ms ease-out;
}

.oc-schedule-strip:hover {
  border-color: color-mix(in srgb, rgb(var(--v-theme-primary)) 40%, rgb(var(--v-theme-surface-variant)));
}

.oc-schedule-strip:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

.oc-schedule-table {
  font-variant-numeric: tabular-nums;
  border: 1px solid rgb(var(--v-theme-surface-variant));
  border-radius: 8px;
  overflow: hidden;
  background: rgb(var(--v-theme-secondary-container));
}

.oc-schedule-table tbody tr.oc-schedule-row {
  cursor: pointer;
}

.oc-schedule-table tbody tr.oc-schedule-row:hover {
  background: color-mix(in srgb, rgb(var(--v-theme-primary)) 8%, rgb(var(--v-theme-secondary-container)));
}

.oc-schedule-table tbody tr.oc-schedule-row:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: -2px;
}

.oc-schedule-table thead th {
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #FFFFFF;
  padding-block: 0.75rem !important;
  padding-inline: 1rem !important;
  vertical-align: middle;
  border-bottom: 1px solid rgb(var(--v-theme-surface-variant)) !important;
  background: #811429;
}

.oc-schedule-table tbody td {
  padding-block: 0.875rem !important;
  padding-inline: 1rem !important;
  vertical-align: middle;
  border-bottom: 1px solid rgb(var(--v-theme-surface-variant)) !important;
}

.oc-schedule-table tbody tr:last-child td {
  border-bottom: none !important;
}

.oc-empty-panel {
  padding: 1.25rem 1rem;
  background: rgb(var(--v-theme-surface));
  border: 1px solid rgb(var(--v-theme-surface-variant));
  border-radius: 8px;
  color: rgb(var(--v-theme-secondary));
}

.oc-page-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 1.25rem;
}

.oc-page-header h1 {
  margin: 0;
}

::selection {
  background: color-mix(in srgb, #811429 28%, white);
  color: #48111c;
}

.oc-field-readonly .v-field {
  background: rgb(var(--v-theme-surface-variant));
  opacity: 0.92;
}

.oc-field-readonly .v-field__input {
  color: rgb(var(--v-theme-secondary)) !important;
}

.v-application :focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}

/* Text fields: no focus outline / border emphasis */
.v-application .v-field input:focus,
.v-application .v-field input:focus-visible,
.v-application .v-field textarea:focus,
.v-application .v-field textarea:focus-visible {
  outline: none !important;
}

.v-application .v-field--focused .v-field__outline {
  color: rgba(var(--v-border-color), var(--v-border-opacity)) !important;
}

.v-application .v-field--focused:not(.v-field--error) .v-label {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity)) !important;
}

/* Select/combobox menus: keep item labels readable on light active fills */
.v-overlay-container .v-list-item,
.v-overlay-container .v-list-item .v-list-item-title,
.v-overlay-container .v-list-item .v-list-item-subtitle {
  color: #48111c !important;
}

.v-overlay-container .v-list-item--active {
  background: color-mix(in srgb, #811429 14%, white) !important;
}
</style>
