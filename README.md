# TernyGym

Production-ready React application for TernyGym and the backend API.

## Structure

- `app/` — active Vite/React frontend.
- `backend/` — Express/MongoDB API.
- `archive/legacy-cra/` — archived original Create React App project.
- `.github/workflows/ci.yml` — lint, test and build checks.

## Requirements

- Node.js 20 or newer
- MongoDB connection

## Installation

```bash
npm run install:all
cp backend/.env.example backend/.env
cp app/.env.example app/.env
```

Set `MONGO_URI` and a randomly generated `JWT_SECRET` of at least 32 bytes in `backend/.env`.
The backend validates the JWT and approval status against the current database account on every protected request. Public registration creates a pending account; it cannot be used until an administrator reviews it. In the administrator dashboard, open **Реєстрації** to review each pending account and approve it as either a student or a trainer. Administrators can also delete a student account and its profile, plans, workout history, requests, and course progress.

The first administrator and trainer accounts must be registered through the public form, then assigned their staff role by the database owner. Set `MONGO_URI` in `backend/.env`, then run:

```bash
npm run assign:staff -- owner@example.com admin
npm run assign:staff -- trainer@example.com trainer
```

The command only assigns a role to an already registered email and approves that account; it never creates or sets passwords. Do not put account passwords or credentials in source code. After the first administrator is provisioned, they can approve new registrations as students or trainers, then assign approved trainers to student profiles. Trainers can access only assigned students' plans, workout history, progress, and plan requests. Only administrators can manage news, approvals, and user assignments.
Students' membership details and nutrition targets are stored in `StudentProfile` and synced through the profile API. Weekly workout plans use the `TrainingDiary` model; completed workouts remain separate journal entries. Plan-change requests and news are persisted in MongoDB.

Training diaries support a three-day full-body plan (Monday/Wednesday/Friday by default) and coach-configured programs of one to seven days. Each exercise can apply to every session or a specific session. Students record actual reps, load, and comments for every prescribed set; these are visible in student and staff history. The next week's load increases only when each prescribed set reaches its target reps at the assigned weight across the required sessions (1 kg per dumbbell, 2.5 kg for other weighted exercises; bodyweight loads remain unchanged).

Before deploying this schema update to a database with existing users, back up MongoDB and run the idempotent migration:

```bash
npm run migrate:profiles
```

It copies legacy student membership, trainer assignment, and nutrition fields into `StudentProfile`. Existing training-plan and request collections are retained under their current MongoDB collection names.

Students receive only their own active weekly diary from `GET /api/plans/mine`; workout entries and course progress are scoped to their authenticated account.

For local development, `VITE_API_URL` in `app/.env` points to `http://localhost:5000`. Leave it unset in Vercel so the frontend calls the API on the same origin.

## Vercel and MongoDB Atlas

The root `vercel.json` configures one Vercel project for the whole repository: Vite builds to `app/dist`, and the shared Express API is deployed as one function at `api/index.js`. Set the Vercel project root to the repository root. The config supplies the install command, build command, output directory, API rewrite, and SPA fallback.

Add these environment variables in **Vercel → Project Settings → Environment Variables** for Preview and Production. Do not send them in chat or commit them:

- `MONGO_URI` — the Atlas connection string for a database user limited to this application's database.
- `JWT_SECRET` — a random secret of at least 32 bytes. Generate one locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste it directly into Vercel.

In the Vercel project, create a **public** Blob store and connect it to the project for Preview and Production. The SDK uses Vercel-managed OIDC credentials; no Blob token needs to be added manually. News images are resized to at most 1600 px, uploaded to Blob, and stored in MongoDB as URLs (maximum 3 MB after compression). For local image uploads, set `BLOB_READ_WRITE_TOKEN` in `backend/.env`.

Configure Atlas network access so the Vercel functions can reach the cluster. Prefer a supported private-network or static-egress setup; do not leave a broad IP allowlist in place for production. The API responds at `/api/health` with database status after the connection succeeds. Missing or unreachable configuration returns a service error rather than crashing the function.

The API and frontend share the Vercel origin, so `CORS_ORIGINS` and `VITE_API_URL` are not needed for a Vercel deployment. Deploy the review branch as a Preview first; keep `main` as the Production branch until the preview has been verified.

If MongoDB already contains Base64 news images, configure Atlas and Blob credentials locally and run `npm run migrate:news-images` once. The migration is safe to rerun; it updates only images that are still stored as data URLs.

## Commands

```bash
npm run dev
npm run lint
npm run test
npm run build
npm run check
npm run backend
```
