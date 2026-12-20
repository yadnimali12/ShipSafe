# ShipSafe — Deployment Readiness & Incident Management Platform

ShipSafe is a MERN-stack application designed to help development and operations teams manage software releases, verify deployment readiness, record simulated deployments, and track incidents from reporting to resolution.

It provides a centralized operational dashboard for monitoring release and incident information.

## Problem Statement

Software releases require multiple checks before deployment. Missing checks, incomplete preparation, and poorly tracked incidents can increase operational risk.

ShipSafe addresses this problem by providing a structured release-readiness workflow and an incident-management system in one application.

## Features

### 1. Operational Dashboard
- View total releases, deployed releases, and pending releases.
- Monitor open and critical incidents.
- View release success rate and incident severity metrics.

### 2. Release Management
- Create and manage software releases.
- Store project name, version, environment, and description.
- Search and filter releases.
- Update release information.

### 3. Deployment Readiness Checks

Each release has five mandatory readiness checks:

- Code review completed
- Automated tests passed
- Database backup verified
- Environment configuration verified
- Rollback plan prepared

A release becomes READY only after all five checks pass.

### 4. Simulated Deployment
- Prevent deployment when readiness requirements are incomplete.
- Allow deployment only for eligible READY releases.
- Record deployment notes and deployment timestamp.
- Preserve the release lifecycle after deployment.

**Note:** Deployment is simulated within the application. It does not perform an actual deployment to a cloud provider.

### 5. Incident Management
- Create and track incidents.
- Set severity: Low, Medium, High, or Critical.
- Update status: Open, Investigating, or Resolved.
- Record descriptions, root causes, and resolutions.
- Require resolution information before resolving an incident.

### 6. Validation and Error Handling
- Validate incoming API requests.
- Handle invalid input, missing records, and lifecycle conflicts.
- Use centralized backend error handling.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Validation | Zod |
| API communication | REST APIs, Fetch |
| Development tools | VS Code, Code0, Git, GitHub |
| Testing | Node.js built-in test runner |

## Application Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[API Service]
    C --> D[Express.js REST API]
    D --> E[Zod Validation]
    D --> F[Mongoose Models]
    F --> G[(MongoDB Atlas)]
    D --> H[Centralized Error Handler]
    D --> I[Dashboard / Release / Incident Routes]
```

## Project Structure

```text
ShipSafe/
├── client/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── api.js
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
│
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       ├── releases.png
│       ├── readiness-deployment.png
│       └── incidents.png
│
├── .gitignore
└── README.md
```

## Installation and Setup

### Prerequisites
- Node.js 18 or newer
- npm
- MongoDB Atlas account or an accessible MongoDB deployment
- Git

### 1. Clone the repository

```bash
git clone https://github.com/yadnimali12/ShipSafe.git
cd ShipSafe
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
```

Replace the MongoDB URI with your own connection string. Never commit your `.env` file.

### 3. Install frontend dependencies

Open a second terminal from the project root:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_URL=http://localhost:5000
```

### 4. Run the application

Start the backend in the first terminal:

```bash
cd server
npm start
```

Start the frontend in the second terminal:

```bash
cd client
npm run dev
```

Open the local URL printed by Vite in your browser.

The backend health endpoint is:

`http://localhost:5000/api/health`

### 5. Production build

From the project root:

```bash
npm --prefix client run build
```

## Backend API Documentation

All endpoints are prefixed with `/api`.

### Releases

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/releases` | Create a release |
| GET | `/api/releases` | List and filter releases |
| GET | `/api/releases/:id` | Retrieve a release |
| PATCH | `/api/releases/:id` | Update release details |
| PATCH | `/api/releases/:id/readiness` | Update readiness checks |
| POST | `/api/releases/:id/deploy` | Simulate deployment |

### Incidents

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents` | List and filter incidents |
| GET | `/api/incidents/:id` | Retrieve an incident |
| PATCH | `/api/incidents/:id` | Update an incident |

### Dashboard

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Retrieve operational metrics |

## Testing and Verification

The backend uses Node.js's built-in test runner.

Run backend checks:

```bash
npm --prefix server run check
```

Verification performed during development:

- Frontend production build completed successfully.
- Backend test suite: 29 tests passed, 0 failed.
- Release creation, filtering, and updates tested.
- Readiness lifecycle and deployment restrictions tested.
- Incident creation, filtering, and resolution tested.
- Dashboard metrics and empty-data behavior tested.
- API validation and error handling tested.
- `git diff --check` completed without errors.
- Major frontend workflows manually exercised in the browser.

## Screenshots and Demonstration

### 1. Operations Dashboard

![ShipSafe Operations Dashboard](docs/screenshots/dashboard.png)

### 2. Release Management

![ShipSafe Release Management](docs/screenshots/releases.png)

### 3. Readiness Checks and Simulated Deployment

![ShipSafe Readiness and Deployment](docs/screenshots/readiness-deployment.png)

### 4. Incident Management

![ShipSafe Incident Management](docs/screenshots/incidents.png)

## AI Development Experience — Code0

Code0, the VS Code extension provided by Frigga Cloud Labs, was used during development to assist with application understanding, implementation planning, backend development, frontend development, and debugging.

The following activities document how Code0 contributed and how the implementation was independently verified.

### Activity 1 — Project Scaffolding and Architecture

**Code0 assistance:** Used Code0 to plan and create the initial JavaScript project scaffold, including separate React/Vite frontend and Express backend applications, package configurations, environment templates, and the health endpoint.

**Independent verification:** Inspected the generated folder structure, reviewed the package configurations, and started the backend health endpoint.

**Outcome:** Established a working and maintainable MERN project structure.

### Activity 2 — Backend Foundation and Database Models

**Code0 assistance:** Used Code0 to plan and implement MongoDB connectivity, Mongoose Release and Incident models, Zod validators, request-validation middleware, and centralized error handling.

**Independent verification:** Reviewed the model and validation files, checked the environment configuration, connected the application to MongoDB Atlas, and executed backend checks.

**Outcome:** Established the database and validation foundation.

### Activity 3 — Release Management and Deployment Readiness APIs

**Code0 assistance:** Used Code0 to plan and implement release APIs, readiness-check validation, release lifecycle rules, and simulated deployment endpoints.

**Independent verification:** Tested release creation, all five readiness checks, deployment restrictions, and deployment timestamp recording through automated tests.

**Outcome:** Implemented the release-readiness lifecycle and deployment simulation.

### Activity 4 — Incident Management and Operational Dashboard APIs

**Code0 assistance:** Used Code0 to implement incident-management endpoints, resolution requirements, filtering, and dashboard metrics.

**Independent verification:** Ran tests for incident creation, filtering, status updates, resolution validation, dashboard metrics, and empty database behavior.

**Outcome:** Implemented incident tracking and operational metrics.

### Activity 5 — React Frontend and API Integration

**Code0 assistance:** Used Code0 to plan and implement the frontend dashboard, release and incident workflows, readiness interface, simulated deployment interaction, and API service module.

**Independent verification:** Fixed frontend integration issues, configured local CORS support, ran the production build, and manually tested release creation, deployment, and incident updates in the browser.

**Outcome:** Delivered a functional React frontend integrated with the Express backend.

**Development approach:** Code0 assisted with planning and implementation. The generated code was reviewed, tested, debugged, and verified during development.

## Known Limitations

- Deployment is simulated and does not execute a real cloud deployment.
- No CI/CD pipeline integration is currently implemented.
- The application does not currently include user authentication or role-based access control.
- Monitoring and alerting are not connected to live infrastructure.
- The application is intended as a functional development assessment MVP.

## Future Improvements

- Integrate cloud deployment providers.
- Add CI/CD pipeline integrations.
- Introduce authentication and role-based access control.
- Add deployment history and audit tracking.
- Integrate infrastructure monitoring and alerting.

## Repository

GitHub: https://github.com/yadnimali12/ShipSafe

---

**ShipSafe — Plan safer releases. Track incidents. Learn from failures.**