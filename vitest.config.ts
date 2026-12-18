import { defineConfig } from "vitest/config";

export default defineConfig({
  define: {
    "import.meta.env.VITE_SERVER_URL": JSON.stringify("https://arena.test/api"),
  },
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "https://arena.test/find" } },
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "vite-plugin-llms.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
    pool: "threads",
    maxWorkers: 1,
  },
});
