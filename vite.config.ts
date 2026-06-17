import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // Forward skin-API calls to the local proxy that holds the Haut.ai key.
    proxy: {
      "/api": "http://localhost:8787",
    },
  },
});
