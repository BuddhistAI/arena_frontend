import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const configuredTarget = env.DEV_API_TARGET || env.VITE_SERVER_URL;
  const target = configuredTarget?.startsWith("http") ? configuredTarget : "http://127.0.0.1:8000";
  return {
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: true,
  },
  server: {
    port: 3000,
    host: true, // Listen on all network interfaces
    allowedHosts: true,
    proxy: {
      "/api": {
        target,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  preview: {
    port: parseInt(process.env.PORT || "10000"),
    host: true,
    allowedHosts: true
  },
  };
});
