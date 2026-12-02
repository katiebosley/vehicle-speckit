import { load } from "webfontloader";

/** Registrar Schedule Grid — Source Sans 3 (Operate workhorse) */
export async function loadFonts() {
  load({
    google: { families: ["Source+Sans+3:400,500,600,700&display=swap"] },
  });
}
