# ShipSafe

ShipSafe is a deployment readiness and incident management platform built with
the MERN stack. This repository contains separate React/Vite and Express
applications. The API provides a health check, MongoDB-backed release and
incident models, request validation, and centralized error handling.

## Requirements

- Node.js 18 or newer
- npm

## Setup

Install dependencies in each application:

```sh
cd client
npm install
```

```sh
cd server
npm install
```

Copy `client/.env.example` and `server/.env.example` to `.env` in their
respective directories, then replace the placeholder values as needed. Set
`MONGODB_URI` in `server/.env` to your MongoDB Atlas connection string. The API
connects to MongoDB before it starts listening; keep `.env` private.

The frontend reads `VITE_API_URL` from `client/.env`; it should be the API
origin without the `/api` suffix. The example uses `http://localhost:5000`.
Vite reads environment settings at startup, so restart the development server
after changing this value.

## Run

Start the frontend development server:

```sh
cd client
npm run dev
```

Start the API:

```sh
cd server
npm start
```

The API listens on port `5000` by default. Check its health at
`http://localhost:5000/api/health`. To build the frontend for production, run
`npm run build` from `client/`.

For local development, start the API and frontend in separate terminals. The
frontend is available at the URL printed by Vite, and its dashboard, release
pipeline, readiness checks, simulated deployment, and incident log use the
API routes described below.

## Backend API

All API routes are under `/api`. JSON request bodies are validated; invalid
input returns `400`, missing records return `404`, and lifecycle conflicts
return `409`.

### Releases

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/releases` | Create a draft release (`version`, `projectName`, and optional `environment`, `description`) |
| `GET` | `/api/releases` | List releases; optional `environment`, `status`, and `search` filters |
| `GET` | `/api/releases/:id` | Retrieve a release |
| `PATCH` | `/api/releases/:id` | Update release details |
| `PATCH` | `/api/releases/:id/readiness` | Update readiness checks |
| `POST` | `/api/releases/:id/deploy` | Record a simulated deployment |

The `search` filter matches project name or version. Readiness updates accept a
`readinessChecks` object containing any of `codeReview`, `automatedTests`,
`databaseBackup`, `environmentConfig`, and `rollbackPlan`. The API sets status
to `READY` only when all five checks pass; clients cannot set lifecycle status
or deployment timestamps. Readiness checks cannot change after deployment.
Deployment is allowed only for a `READY` release with all checks passing, and
stores optional `deploymentNotes` and a server-generated `deployedAt`. This
records a simulated deployment only; it does not deploy to a cloud provider.

### Incidents

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/incidents` | Create an incident |
| `GET` | `/api/incidents` | List incidents; optional `severity` and `status` filters |
| `GET` | `/api/incidents/:id` | Retrieve an incident |
| `PATCH` | `/api/incidents/:id` | Update an incident |

Incidents support `Low`, `Medium`, `High`, and `Critical` severities and
`Open`, `Investigating`, and `Resolved` statuses. A non-empty `resolution` is
required before resolving an incident. The API sets `resolvedAt` when an
incident becomes resolved and clears it when reopened; clients cannot set it.

### Operational dashboard

`GET /api/dashboard` returns `totalReleases`, `deployedReleases`,
`pendingReleases` (not deployed), `openIncidents`, `criticalIncidents`,
`releaseSuccessRate` (deployed releases as a percentage of all releases, or
zero when there are none), and `incidentCountsBySeverity` for each severity.
