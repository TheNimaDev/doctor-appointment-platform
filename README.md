<div align="center">

# 🩺 Doctor Appointment Platform

**A Modular Healthcare Appointment Booking Backend API**

Built with NestJS, TypeScript, MySQL, and TypeORM.

[Features](#features) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Getting Started](#getting-started) · [Author](#author)

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![TypeORM](https://img.shields.io/badge/TypeORM-FE0803?style=flat-square&logo=typeorm&logoColor=white)

</div>

## Overview

A backend application designed to manage doctor appointments, scheduling, user authentication, and access control.

Built with a modular architecture, focusing on maintainability, type safety, and reliable business logic.

## Features

- **Authentication** — JWT-based authentication, session management, and refresh tokens.
- **Authorization** — Role-based access control (RBAC), permissions, and resource ownership validation.
- **User Management** — Account management, email verification, and password recovery.
- **Doctor Management** — Doctor profiles, medical specialties, and schedules.
- **Appointment Booking** — Time-slot management, temporary reservations, and appointment expiration.
- **Payment Modeling** — Appointment payments and payment-attempt data modeling.
- **Scheduled Jobs** — Automated handling of expired appointments.
- **API Documentation** — Swagger / OpenAPI integration.

## Tech Stack

- **Framework:** NestJS
- **Language:** TypeScript
- **Database:** MySQL
- **ORM:** TypeORM
- **Authentication:** JWT & Passport
- **Validation:** class-validator

## Architecture

Designed around modularity, separation of concerns, explicit state transitions, and database transaction consistency.

- Feature-based modular structure.
- Centralized authentication and authorization.
- Version-controlled database migrations.
- Transaction-based database operations.
- Automated database seeding.
- Consistent API response and exception handling.

## Getting Started

The project supports two independent development environments: Local and Docker.

Both environments use the same database migrations and seed implementation. TypeORM schema synchronization is disabled.

### Prerequisites

- Node.js 24+ and npm (Local setup only).
- MySQL 8.0+ (Local setup only).
- Docker Desktop (Docker setup only).

### Local Development

Run the backend directly on your machine using a local MySQL instance.

1. Install dependencies:

```bash
npm ci
```

2. Create your local environment file:

```powershell
copy .env.example .env
```

3. Configure your database connection and required environment variables in `.env`.

4. Create the database and run migrations:

```bash
npm run db:setup
```

5. Seed the database:

```bash
npm run seed
```

6. Start the development server:

```bash
npm run start:dev
```

### Docker Development

Run the backend and MySQL in separate containers using Docker Compose.

1. Create your Docker environment file:

```powershell
copy .env.docker.example .env.docker
```

2. Configure the required environment variables in `.env.docker`.

3. Build and start the containers:

```bash
npm run docker:up
```

Database migrations and seeding run automatically before the backend starts.

To stop the containers while preserving database data:

```bash
npm run docker:down
```

### Environment Files

| File | Purpose |
|---|---|
| `.env` | Local development configuration |
| `.env.example` | Local environment template |
| `.env.docker` | Docker development configuration |
| `.env.docker.example` | Docker environment template |

Actual environment files contain local configuration and secrets and should never be committed.

## API Documentation

After starting the application, Swagger documentation is available at:

**Local:**

```text
http://localhost:3000/api/v1/docs
```

**Docker:**

```text
http://localhost:3001/api/v1/docs
```

The Docker address assumes the default `DOCKER_PUBLISHED_PORT=3001` configuration.

## Author

**Nima** · [GitHub](https://github.com/TheNimaDev)

[Repository](https://github.com/TheNimaDev/doctor-appointment-platform)
