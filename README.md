# Smart Wristband EMS Backend Prototype

Node.js backend prototype for a Smart Wristband emergency and location tracking system with:

- REST API for devices, parent app, and school dashboard
- Redis + BullMQ async ingestion pipeline for telemetry
- PostgreSQL + Prisma relational data model with PostGIS fields
- Socket.io real-time location streaming
- Virtual wristband simulator for hardware-less development

## Tech Stack

- Node.js + Express (JavaScript)
- PostgreSQL + PostGIS
- Prisma ORM
- Redis + BullMQ
- Socket.io

## Prisma Configuration

This project uses Prisma v7-style configuration:

- Prisma schema at `prisma/schema.prisma`
- Prisma config at `prisma.config.ts`
- Adapter-based Prisma client setup in `src/config/prisma.js`

## Project Structure

```
prisma/
  schema.prisma
  seed.js
scripts/
  deviceSimulator.js
src/
  app.js
  server.js
  config/
  jobs/
  middlewares/
  modules/
    auth/
    devices/
    parents/
    schools/
    students/
  routes/
  services/
  utils/
```

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start infrastructure:

   ```bash
   docker compose up -d
   ```

3. Configure environment:

   ```bash
   cp .env.example .env
   ```

4. Generate Prisma client and migrate:

   ```bash
   npm run prisma:generate
   npm run prisma:migrate -- --name init
   npm run prisma:seed
   ```

5. Start API:

   ```bash
   npm run dev
   ```

   If Redis is not running locally, use:

   ```bash
   ENABLE_WORKER=false npm run start
   ```

6. Optional dedicated worker process:

   ```bash
   npm run worker
   ```

7. Start virtual wristband:

   ```bash
   npm run simulate
   ```

## Auth and Roles

- `POST /api/v1/auth/login` returns JWT.
- Parent-only student access is enforced via middleware.
- Device endpoints require `x-device-token`.

## Implemented Endpoints

### Telemetry / Device

- `POST /api/v1/devices/:device_id/telemetry`
- `POST /api/v1/devices/:device_id/sos`
- `POST /api/v1/devices/:device_id/rfid`
- `PATCH /api/v1/devices/:device_id/tracking`

### Parent App

- `GET /api/v1/parents/:parent_id/students`
- `GET /api/v1/students/:student_id/location/latest`
- `GET /api/v1/students/:student_id/location/history?start_time=&end_time=`
- `POST /api/v1/students/:student_id/geofences`

### School Dashboard

- `GET /api/v1/schools/:school_id/insights`
- `GET /api/v1/schools/:school_id/attendance`

## Device Simulator Notes

- Sends telemetry every 30 seconds by default.
- Uses seeded `device-001` unless overridden with env vars.
- Trigger SOS while simulator runs:

  ```bash
  pkill -SIGUSR1 -f deviceSimulator.js
  ```

- Trigger RFID event while simulator runs:

  ```bash
  pkill -SIGUSR2 -f deviceSimulator.js
  ```

## Privacy / DPDP Support

- `explicitConsentSigned` blocks telemetry persistence when false.
- Parent ownership middleware rejects unauthorized access with `403`.
- Tracking pause toggles device status to `PAUSED`, returning accepted but non-persisted telemetry.
