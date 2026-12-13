import path from "node:path"

import dotenv from "dotenv"
import express from "express"

import { createRouter, csrf } from "./server/routes.ts"
import { openStore, storeLabel } from "./server/openStore.ts"
import type { Store } from "./server/store.ts"

dotenv.config()

export function createApp(store: Store) {
  const app = express()
  app.disable("x-powered-by")
  app.use(express.json({ limit: "32kb" }))
  app.use("/api", csrf, createRouter(store))
  return app
}

export async function start() {
  const store = await openStore()
  const app = createApp(store)

  if (process.env.NODE_ENV === "production") {
    const dist = path.resolve("dist/client")
    app.use(express.static(dist, { index: false }))
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api")) {
        next()
        return
      }
      res.sendFile(path.join(dist, "index.html"))
    })
  } else {
    const { createServer } = await import("vite")
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa",
    })
    app.use(vite.middlewares)
  }

  const port = Number(process.env.PORT) || 3000
  app.listen(port, "0.0.0.0", () => {
    console.log(`First Love temperament test on http://127.0.0.1:${port} (${storeLabel()})`)
  })
}

const entry = process.argv[1] ?? ""
if (/[/\\]server\.(ts|js|cjs|mjs)$/.test(entry)) {
  start().catch((error: unknown) => {
    console.error(error)
    process.exit(1)
  })
}
