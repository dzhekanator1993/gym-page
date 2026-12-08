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
The backend validates the JWT and approval status against the current database account on every protected request. Public registration creates a pending student account; it cannot be used until an administrator approves it. The administrator can review pending registrations, approve them, or delete a student account and its profile, plans, workout history, requests, and course progress.

The first administrator and trainer accounts must be registered through the public form, then assigned their staff role by the database owner. Set `MONGO_URI` in `backend/.env`, then run:

```bash
npm run assign:staff -- owner@example.com admin
npm run assign:staff -- trainer@example.com trainer
```

The command only assigns a role to an already registered email and approves that account; it never creates or sets passwords. Do not put account passwords or credentials in source code. After the first administrator is provisioned, they can approve new students and assign approved trainers to their profiles. Trainers can access only assigned students' plans, workout history, progress, and plan requests. Only administrators can manage news, approvals, and user assignments.
Students' membership details and nutrition targets are stored in `StudentProfile` and synced through the profile API. Weekly workout plans use the `TrainingDiary` model; completed workouts remain separate journal entries. Plan-change requests and news are persisted in MongoDB.

Training diaries support a three-day full-body plan (Monday/Wednesday/Friday by default) and coach-configured programs of one to seven days. Each exercise can apply to every session or a specific session. Students record actual reps, load, and comments for every prescribed set; these are visible in student and staff history. The next week's load increases only when each prescribed set reaches its target reps at the assigned weight across the required sessions (1 kg per dumbbell, 2.5 kg for other weighted exercises; bodyweight loads remain unchanged).

Before deploying this schema update to a database with existing users, back up MongoDB and run the idempotent migration:

```bash
npm run migrate:profiles
```

It copies legacy student membership, trainer assignment, and nutrition fields into `StudentProfile`. Existing training-plan and request collections are retained under their current MongoDB collection names.

Students receive only their own active weekly diary from `GET /api/plans/mine`; workout entries and course progress are scoped to their authenticated account.

Set `VITE_API_URL` in `app/.env` to the backend URL.

## Commands

```bash
npm run dev
npm run lint
npm run test
npm run build
npm run check
npm run backend
```
