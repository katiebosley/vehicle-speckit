<script setup>
import MenuBar from "./components/MenuBar.vue";
</script>

<template>
  <Teleport to="body">
    <div class="oc-fleet-bg" aria-hidden="true">
      <img class="oc-fleet-bg__img" src="/brand/fleet-lot.jpg" alt="" />
    </div>
  </Teleport>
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

/* Fleet atmosphere lives on body (Teleport), never shares a filter layer with UI. */
.oc-fleet-bg {
  position: fixed;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  overflow: hidden;
  background: #f4ecd0;
}

.oc-fleet-bg__img {
  position: absolute;
  inset: -28px;
  width: calc(100% + 56px);
  height: calc(100% + 56px);
  object-fit: cover;
  /* Bias toward the vans — the photo’s upper third is mostly pale sky */
  object-position: center 70%;
  filter: blur(12px);
  opacity: 1;
  transform: scale(1.08);
}

.oc-fleet-bg::after {
  content: "";
  position: absolute;
  inset: 0;
  /* Soft brand wash — light enough that the lot stays visible */
  background: linear-gradient(
    to bottom,
    color-mix(in srgb, #f4ecd0 42%, transparent) 0%,
    color-mix(in srgb, #f4ecd0 18%, transparent) 45%,
    color-mix(in srgb, #f4ecd0 22%, transparent) 100%
  );
}

#app {
  position: relative;
  z-index: 1;
  isolation: isolate;
}

.oc-app {
  font-family: "Source Sans 3", "Segoe UI", sans-serif !important;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  letter-spacing: 0.01em;
  caret-color: rgb(var(--v-theme-primary));
  background: transparent !important;
}

.oc-main,
.oc-app .v-main__wrap {
  background: transparent !important;
}

.oc-schedule-table {
  background-color: rgb(var(--v-theme-secondary-container)) !important;
}

.oc-empty-panel,
.oc-schedule-strip,
.v-card {
  background-color: rgb(var(--v-theme-surface)) !important;
}

.oc-page-header,
.v-container > h1.text-h4,
.v-container > .text-h4 {
  text-shadow: 0 0 18px #f4ecd0, 0 1px 0 color-mix(in srgb, #f4ecd0 70%, transparent);
}

@media (prefers-reduced-motion: reduce) {
  .oc-fleet-bg__img {
    filter: blur(6px);
    opacity: 0.7;
  }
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

.oc-sortable-th {
  padding: 0 !important;
}

.oc-sortable-th__btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  width: 100%;
  margin: 0;
  padding-block: 0.75rem;
  padding-inline: 1rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  text-align: left;
  cursor: pointer;
}

.oc-sortable-th__btn:hover,
.oc-sortable-th--active .oc-sortable-th__btn {
  background: color-mix(in srgb, #ffffff 12%, #811429);
}

.oc-sortable-th__btn:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: -2px;
}

.oc-sortable-th__icon {
  opacity: 0.75;
}

.oc-sortable-th--active .oc-sortable-th__icon {
  opacity: 1;
}

.oc-table-pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.25rem;
  margin-top: 1rem;
  padding: 0.25rem 0.15rem;
}

.oc-table-pager__label {
  color: rgb(var(--v-theme-secondary));
  font-variant-numeric: tabular-nums;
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
