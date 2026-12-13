import { createFirestoreStore, firestoreConfigured } from "./firestoreStore.ts"
import { createJsonStore } from "./jsonStore.ts"
import { createPgStore } from "./pgStore.ts"
import type { Store } from "./store.ts"

export async function openStore(): Promise<Store> {
  if (process.env.DATABASE_URL) return createPgStore(process.env.DATABASE_URL)
  if (firestoreConfigured()) return createFirestoreStore()
  return createJsonStore(process.env.DATA_FILE || "data/db.json")
}

export function storeLabel() {
  if (process.env.DATABASE_URL) return "postgres"
  if (firestoreConfigured()) return "firestore"
  return "json"
}
