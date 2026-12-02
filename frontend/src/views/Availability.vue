<script setup>
import AvailabilityPanel from "../components/AvailabilityPanel.vue";
</script>

<template>
  <v-container class="py-8">
    <div class="oc-page-header">
      <h1 class="text-h4">Check availability</h1>
    </div>
    <v-card class="pa-6" border>
      <AvailabilityPanel />
    </v-card>
  </v-container>
</template>
