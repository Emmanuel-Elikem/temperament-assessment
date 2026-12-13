import { randomBytes } from "node:crypto"

import { defineConfig } from "@playwright/test"

const e2ePassword = process.env.E2E_ADMIN_PASSWORD || randomBytes(24).toString("base64url")
process.env.E2E_ADMIN_PASSWORD = e2ePassword

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  use: {
    baseURL: "http://127.0.0.1:4317",
    video: "on",
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: `rm -f data/e2e.json && NODE_ENV=development PORT=4317 DATA_FILE=data/e2e.json ADMIN_PASSWORD=${e2ePassword} tsx server.ts`,
    env: {
      ADMIN_PASSWORD: e2ePassword,
      NODE_ENV: "development",
      PORT: "4317",
      DATA_FILE: "data/e2e.json",
    },
    url: "http://127.0.0.1:4317",
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
