# ShipSafe

ShipSafe is a deployment readiness and incident management platform built with
the MERN stack. This repository contains separate React/Vite and Express
applications; the current scaffold includes only a minimal frontend, an API
health check, and optional Mongoose connection configuration.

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
respective directories, then replace the placeholder values as needed. The API
does not connect to MongoDB automatically; its connection helper must be
explicitly called after `MONGODB_URI` is configured.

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
