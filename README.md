# Team05
# Car Rental System

A full-stack car rental web application built by a team of 5 as a university project
at Suranaree University of Technology.

## My contribution

I developed two subsystems:

- **Insurance and claims management** - <2-3 features, e.g. what a user or admin can do>
- **Pricing policy and promotion management** - <2-3 features, e.g. how prices and discounts are defined and applied>

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Backend | Go |
| Database | PostgreSQL 17 (Docker Compose), pgAdmin |
| File storage | Supabase Storage (optional) |



## Getting started

Requirements: Go, Node.js (LTS), Docker Desktop.

### 1. Database

```bash
cd backend
docker compose up -d
```

PostgreSQL runs on `localhost:5433`. pgAdmin is available at `http://localhost:8081`.
These credentials are for local development only.

### 2. Backend

```bash
cd backend
cp .env.example .env      # Windows: copy .env.example .env
go mod download
go run ./cmd/<folder>
```

The API listens on port `8080`. Sample cars and bookings are seeded on first run.
Set `JWT_SECRET` in `.env` to your own random string.
File upload features need your own Supabase project and a bucket named `car-rental`;
fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env`. The rest runs without it.

### 3. Frontend

```bash
cd frontend
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## Team

<name> - <their subsystem>, ... (6 members)

## Notes

This repository is a copy of the team's original project, published with the team's
permission as a portfolio piece. Commit history is not included.