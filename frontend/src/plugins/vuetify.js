import { createVuetify } from "vuetify";
import { loadFonts } from "./webfontloader.js";

loadFonts();

import "vuetify/styles";
import "@mdi/font/css/materialdesignicons.css";

/**
 * Registrar Schedule Grid — OC Vehicle Scheduling
 * Cool daylight neutrals, slate-blue shell, stamped status.
 * Hex values live here only — components use theme color names.
 */
const ocSchedule = {
  dark: false,
  colors: {
    primary: "#2F5D8A",
    "primary-container": "#D6E4F2",
    "on-primary": "#FFFFFF",
    secondary: "#5A6573",
    "secondary-container": "#E4E8ED",
    "on-secondary": "#FFFFFF",
    surface: "#FFFFFF",
    "surface-variant": "#E8ECF0",
    "on-surface": "#1A2332",
    background: "#F4F6F8",
    "on-background": "#1A2332",
    outline: "#9AA3AE",
    error: "#B3261E",
    "on-error": "#FFFFFF",
    success: "#2E6B4F",
    warning: "#C45C26",
    info: "#2F5D8A",
  },
};

const vuetify = createVuetify({
  theme: {
    defaultTheme: "ocSchedule",
    themes: { ocSchedule },
  },
  defaults: {
    VBtn: {
      rounded: "md",
      elevation: 0,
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
