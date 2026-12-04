import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Vite configuration for SkillConnect AI frontend
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy /api requests to the Express backend during local development
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
