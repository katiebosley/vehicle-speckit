<script setup>
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import Utils from "../config/utils.js";
import authServices from "../services/authServices.js";

const GOOGLE_IDENTITY_SRC = "https://accounts.google.com/gsi/client";
const DEMO_ROLES = [
  { role: "admin", label: "Demo as admin" },
  { role: "area_admin", label: "Demo as area admin" },
  { role: "requestor", label: "Demo as requestor" },
];

const router = useRouter();
const googleButton = ref(null);
const loading = ref(false);
const error = ref("");
const showDemo = import.meta.env.DEV;

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = GOOGLE_IDENTITY_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Could not load Google sign-in."));
    document.head.appendChild(script);
  });
}

async function applySession(res) {
  Utils.setStore("user", res.data);
  window.dispatchEvent(new CustomEvent("user-changed"));
  await router.push({ name: "home" });
}

async function handleCredential(response) {
  if (!response?.credential) {
    return;
  }

  loading.value = true;
  error.value = "";

  try {
    const res = await authServices.loginUser(response.credential);
    await applySession(res);
  } catch (err) {
    error.value = err.response?.data?.message || "Google sign-in failed.";
  } finally {
    loading.value = false;
  }
}

async function handleDemoLogin(role) {
  loading.value = true;
  error.value = "";

  try {
    const res = await authServices.demoLogin(role);
    await applySession(res);
  } catch (err) {
    error.value = err.response?.data?.message || "Demo sign-in failed.";
  } finally {
    loading.value = false;
  }
}

onMounted(async () => {
  try {
    const google = await loadGoogleIdentity();
    google.accounts.id.initialize({
      client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
      callback: handleCredential,
    });
    google.accounts.id.renderButton(googleButton.value, {
      theme: "outline",
      size: "large",
      text: "signin_with",
    });
  } catch (err) {
    error.value = err.message;
  }
});
</script>

<template>
  <v-container class="py-12 oc-login">
    <v-row justify="center">
      <v-col cols="12" sm="10" md="5" lg="4">
        <v-card class="pa-8 oc-login-card" border>
          <div class="oc-login-brand mb-6">
            <img
              src="/brand/oc-logo-maroon.png"
              alt="Oklahoma Christian"
              class="oc-login-logo"
              width="120"
              height="98"
            />
            <h1 class="text-h4 mt-4 mb-2">OC Vehicle Scheduling</h1>
            <p class="text-body-2 text-medium-emphasis mb-0">
              Sign in with your OC Google account to reserve fleet vehicles.
            </p>
          </div>

          <div ref="googleButton" class="d-flex justify-center" data-test="google-button" />

          <div v-if="showDemo" class="mt-8" data-test="demo-mode">
            <p class="text-caption text-medium-emphasis mb-3 text-center">
              Demo mode (local only)
            </p>
            <div class="d-flex flex-column ga-2">
              <v-btn
                v-for="option in DEMO_ROLES"
                :key="option.role"
                variant="outlined"
                color="secondary"
                :loading="loading"
                :data-test="`demo-${option.role}`"
                @click="handleDemoLogin(option.role)"
              >
                {{ option.label }}
              </v-btn>
            </div>
          </div>

          <v-progress-linear
            v-if="loading"
            indeterminate
            color="primary"
            class="mt-8"
            data-test="login-loading"
          />

          <v-alert v-if="error" type="error" class="mt-8">{{ error }}</v-alert>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<style scoped>
.oc-login-brand {
  text-align: center;
}

.oc-login-logo {
  display: inline-block;
  height: 88px;
  width: auto;
  max-width: 140px;
  object-fit: contain;
}

.oc-login-card {
  border-color: color-mix(in srgb, rgb(var(--v-theme-primary)) 18%, rgb(var(--v-theme-surface-variant))) !important;
}
</style>
