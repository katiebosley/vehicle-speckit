import { createVuetify } from "vuetify";
import { loadFonts } from "./webfontloader.js";

loadFonts();

import "vuetify/styles";
import "@mdi/font/css/materialdesignicons.css";

/**
 * OC Vehicle Scheduling — official OC brand palette
 * Maroon shell, cream ground, silver surfaces, storm muted.
 * Hex values live here only — components use theme color names.
 */
const ocSchedule = {
  dark: false,
  colors: {
    primary: "#811429",
    "primary-container": "#f0d5da",
    "on-primary": "#FFFFFF",
    "on-primary-container": "#48111c",
    secondary: "#708e9a",
    "secondary-container": "#d5dfe7",
    "on-secondary": "#FFFFFF",
    "on-secondary-container": "#48111c",
    surface: "#FFFFFF",
    "surface-variant": "#e8eef2",
    "on-surface": "#48111c",
    "on-surface-variant": "#48111c",
    background: "#f4ecd0",
    "on-background": "#48111c",
    outline: "#9aa8b0",
    error: "#B3261E",
    "on-error": "#FFFFFF",
    success: "#2E6B4F",
    warning: "#C45C26",
    info: "#708e9a",
  },
};

const vuetify = createVuetify({
  theme: {
    defaultTheme: "ocSchedule",
    themes: { ocSchedule },
  },
  defaults: {
    VApp: {
      style: 'font-family: "Source Sans 3", "Segoe UI", sans-serif',
    },
    VBtn: {
      rounded: "md",
      elevation: 0,
    },
    VTable: {
      density: "comfortable",
    },
    VCard: {
      rounded: "md",
      color: "surface",
      elevation: 0,
      border: true,
    },
    VTextField: {
      density: "comfortable",
      variant: "outlined",
      rounded: "md",
      color: "primary",
    },
    VSelect: {
      density: "comfortable",
      variant: "outlined",
      rounded: "md",
      color: "primary",
    },
    VTextarea: {
      density: "comfortable",
      variant: "outlined",
      rounded: "md",
      color: "primary",
    },
    VCombobox: {
      density: "comfortable",
      variant: "outlined",
      rounded: "md",
      color: "primary",
    },
    VDateInput: {
      density: "comfortable",
      variant: "outlined",
      rounded: "md",
      color: "primary",
    },
    VAlert: {
      density: "comfortable",
      rounded: "md",
      variant: "tonal",
    },
    VDialog: {
      scrim: true,
    },
    VChip: {
      rounded: "md",
      size: "small",
    },
  },
  icons: { defaultSet: "mdi" },
});

export default vuetify;
