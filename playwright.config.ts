import { defineConfig } from "@playwright/test"

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  use: {
    baseURL: "http://127.0.0.1:4317",
    video: "on",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "NODE_ENV=development PORT=4317 ADMIN_PASSCODE=church-test DATA_FILE=data/e2e.json tsx server.ts",
    url: "http://127.0.0.1:4317",
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
