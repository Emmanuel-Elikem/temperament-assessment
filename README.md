# First Love Church temperament test

A short temperament test for leaders at First Love Church, Cape Coast. Someone types their name, answers 28 questions, and gets a blend of the four temperaments: Sanguine, Choleric, Melancholic, and Phlegmatic. If they leave halfway, they type their name again and pick it from the list to continue. At the end they can download a PDF. The pastor opens `/admin` with a passcode to see who has finished and what came back.

This is a reflection tool for ministry, not a clinical assessment.

## Run it locally

```bash
npm install
npm run dev
```

Open the address printed in the terminal. With no database configured, answers are stored in `data/db.json`.

If `ADMIN_PASSWORD` is not set and you are not in production, the pastor's passcode is `flc-dev`. Set your own before sharing the app:

```bash
ADMIN_PASSWORD=choose-a-passcode npm run dev
```

`ADMIN_PASSCODE` is accepted as another name for the same secret.

## Scripts

- `npm run dev` starts the Express server with the Vite app.
- `npm run build` builds the client and bundles the server to `dist/server.cjs`.
- `npm start` serves the production build. Set `ADMIN_PASSWORD` or the dashboard stays locked.
- `npm test` runs the scoring and API tests.
- `npm run test:e2e` runs the browser test.
- `npm run lint` typechecks the project.

## Publish from Google AI Studio

1. Import this repository in AI Studio Build (Add files, then Import from GitHub).
2. When asked, enable Firebase so results are stored in Firestore. The server is the only thing that talks to the database. `firestore.rules` denies browser access.
3. In Settings, add a secret named `ADMIN_PASSWORD` (or `ADMIN_PASSCODE`). That is the pastor's passcode. Pick any value.
4. Use Share, then Publish. The app listens on `PORT` (Cloud Run sets this, otherwise 3000).

The production start script is `node dist/server.cjs`. Do not add a root `server.js`; that file can make AI Studio boot a static server and skip these API routes.

AI Studio's preview can return `PERMISSION_DENIED` for the Firebase Admin SDK until the preview service account is allowed on the project. The published Cloud Run app uses the runtime service account and does not need that extra grant.

If `firebase-applet-config.json` is missing and `DATABASE_URL` is unset, the app falls back to a JSON file. That file does not survive a restart on hosted servers, so enable Firebase before you share the link.

## How the test stays fair

Most questions ask people to choose between reactions, words, or pictures. There is no single "yes" to tap through. Two statements are reverse-worded. Every temperament has the same maximum score. After each of the first three sections, a short note says how the person is leaning so far, always with a Bible moment and a verse, and always as "so far."

If someone answers in a rush, or taps the same quick answer over and over, the pastor's list marks that result Rushed.
