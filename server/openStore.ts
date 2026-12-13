import { isCloudSqlConfigured } from "../src/db/index.ts"
import { createCloudSqlStore } from "../src/db/participants.ts"
import { createJsonStore } from "./jsonStore.ts"
import type { Store } from "./store.ts"

let activeStore: "cloudsql" | "json" = "json"

export async function openStore(): Promise<Store> {
  if (isCloudSqlConfigured()) {
    activeStore = "cloudsql"
    return createCloudSqlStore()
  }
  activeStore = "json"
  return createJsonStore(process.env.DATA_FILE || "data/db.json")
}

export function storeLabel() {
  return activeStore
}
