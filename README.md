# PowerPulse

**PowerPulse** is a full-stack web application for households and small institutions to track cumulative electricity meter readings, estimate bills from user-configured tariffs, and spot unusual usage increases with an explainable, rule-based detector.

> **Scope note:** PowerPulse works exclusively from manual meter entries and CSV imports. It does **not** connect to smart-meter hardware or claim to measure live electricity use. All bill calculations are user-configured **estimates**, not official utility bills.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Recharts, React Router
- **Backend:** Node.js, Express.js, TypeScript, Mongoose (MongoDB)
- **Shared Domain & Validation:** `@powerpulse/shared` (Zod schemas, interval math, CSV validator, alert rule, bill estimator, deterministic insights)
- **Authentication & Security:** Email/password with `bcryptjs` hashing, JWT in `HttpOnly` cookies, ownership checks on every user-specific route, `helmet`, `cors`, rate limiting on auth endpoints, and centralized error handling.

---

## Project Structure

```text
PowerPulse/
├── shared/          # Shared TypeScript DTOs, Zod schemas, CSV parser, and domain logic
├── server/          # Express REST API, Mongoose models, auth, and integration tests
├── client/          # React + Vite + Tailwind + Recharts frontend
├── .env.example     # Environment variable placeholders
└── package.json     # npm workspace scripts
```

---

## Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`
- **MongoDB** (local `mongod` instance or MongoDB Atlas connection string)

---

## Setup & Environment Variables

1. Install dependencies across all workspaces:

```bash
npm install
```

2. Create your `.env` file from `.env.example` in the repository root:

```bash
cp .env.example .env
```

3. Fill in `.env` with your local values:

| Variable | Description | Example / Placeholder |
| --- | --- | --- |
| `PORT` | Port for the Express API server | `4000` |
| `NODE_ENV` | Runtime environment (`development`, `production`, `test`) | `development` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/powerpulse` |
| `JWT_SECRET` | Strong random secret (>= 16 chars; >= 32 recommended) | `replace-with-a-strong-random-secret` |
| `JWT_EXPIRES_IN` | JWT session lifetime | `7d` |
| `COOKIE_SECURE` | Set `true` behind HTTPS in production, `false` for local HTTP | `false` |
| `CLIENT_ORIGIN` | Allowed frontend origin for CORS | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Frontend API base path/URL | `/api` |

> **Security note:** Never commit `.env` or real secrets. `.env.example` contains placeholders only.

---

## Running the Application

### Development (hot reload for `shared`, `server`, and `client`)

Make sure MongoDB is running, then from the repository root:

```bash
npm run dev
```

- Frontend: `http://localhost:5173` (proxies `/api` to `http://localhost:4000`)
- Backend API: `http://localhost:4000/api/health`

### Production Build

```bash
npm run build
npm start
```

### Live Deployment (Vercel or Render + MongoDB Atlas)

#### Option 1: Vercel (Frontend + Serverless API at one URL)

PowerPulse includes [vercel.json](vercel.json) and [api/index.mjs](api/index.mjs) so both `client/dist` and the Express `/api` routes deploy together on Vercel:

1. Create a **MongoDB Atlas** cluster, add a database user, allow network access (`0.0.0.0/0`), and copy your `MONGODB_URI`.
2. Import your GitHub repository in **Vercel** (`Framework Preset: Other` or auto-detected via `vercel.json`).
3. Add Environment Variables in Vercel:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-32+-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `COOKIE_SECURE=true`
   - `CLIENT_ORIGIN=https://<your-vercel-domain>.vercel.app`
4. Click **Deploy**.

#### Option 2: Render (Single-URL Web Service)

1. Create a **MongoDB Atlas** cluster and copy the connection string into `MONGODB_URI`.
2. Configure environment variables on your hosting service:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-32+-char-secret>`
   - `COOKIE_SECURE=true`
   - `SERVE_CLIENT=true` (serves the built React app from Express so frontend + `/api` share one HTTPS origin)
   - `CLIENT_ORIGIN=https://<your-deployed-domain>`
3. Build command: `npm install --include=dev && npm run build`
4. Start command: `npm start`

### Typechecking and Tests

```bash
npm run typecheck
npm test
```

- `shared` tests verify interval calculation, validation rules, CSV parsing, bill estimation, insights, and alert rules.
- `server` integration tests verify authentication, cross-user ownership isolation, reading CRUD validation, alert recalculation, CSV preview/import error handling, tariff estimates, and CSV report export against MongoDB.
- `client` tests verify form validation and date-range controls.

---

## Expected CSV Import Format

PowerPulse imports cumulative meter readings from CSV files with the exact header:

```csv
date,kwh,note
2026-10-01,10500.0,Initial meter check
2026-10-08,10584.5,Week 1 reading
2026-10-15,10672.0,Week 2 reading
```

### CSV Rules

- **Header:** Must be exactly `date,kwh,note`.
- **`date`:** Calendar date in `YYYY-MM-DD` format, not in the future, and not duplicated within the file or your existing account readings.
- **`kwh`:** Non-negative cumulative meter reading (`>= 0`) that is monotonically non-decreasing in chronological order relative to both other CSV rows and your existing readings.
- **`note`:** Optional text up to 280 characters (leave empty after the second comma if unused, e.g. `2026-10-15,10672.0,`).
- **Validation Preview:** Every row is previewed and validated before import. PowerPulse **never silently skips invalid rows**—if any row has an error, the import is blocked until you fix the file or cancel.

---

## How Unusual Usage Alerts Work

PowerPulse uses a transparent, **rule-based** detector (not machine learning or AI):

1. Consecutive cumulative meter readings are converted into consumption intervals (`consumptionKwh = next.kwh - prev.kwh`, `avgDailyKwh = consumptionKwh / days`).
2. For each interval, PowerPulse computes a **baseline** from the arithmetic mean of the **previous 7 valid intervals** (when at least 7 prior intervals exist, i.e., starting from the 8th interval / 9th reading).
3. An interval is flagged **only when both conditions hold**:
   - Average daily consumption is **at least 30% higher** than the 7-interval baseline, **and**
   - Average daily consumption is **at least 1 kWh/day higher** than the baseline.
4. When fewer than 8 intervals exist, PowerPulse explicitly reports that there is not enough history yet rather than inventing a result.
5. Alerts are recalculated automatically whenever readings are added, edited, deleted, or imported.

---

## Bill Estimates & Tariff Settings

- PowerPulse does **not** hardcode local utility rates. Each user sets their own **currency**, **price per kWh**, and **optional fixed charge** in **Tariff Settings**.
- Every estimated bill displays the exact formula used:
  `(Period kWh × Price per kWh) + Fixed Charge = Estimated Total`
- All calculated amounts are labeled as **estimates** and are not official utility bills.
