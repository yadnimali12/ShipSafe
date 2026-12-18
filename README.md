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
