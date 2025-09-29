// @ts-check

import yaml from "@rollup/plugin-yaml";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://omega-salud.com", // Add site URL for proper canonical and OG URLs
  vite: {
    plugins: [tailwindcss(), yaml()],
  },
});
