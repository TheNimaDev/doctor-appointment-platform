# 🩺 Doctor Appointment Platform — Backend

**A Modular Healthcare Appointment Booking Backend API**

Built with NestJS, TypeScript, MySQL, and TypeORM.

[Overview](#overview) · [Features](#features) · [Tech Stack](#tech-stack) · [Architecture](#architecture) · [Getting Started](#getting-started) · [API Documentation](#api-documentation) · [Author](#author)

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![TypeORM](https://img.shields.io/badge/TypeORM-FE0803?style=flat-square&logo=typeorm&logoColor=white)

## Overview

The backend application of the Doctor Appointment Platform, responsible for managing users, doctors, appointment scheduling, authentication, and access control.

Built with NestJS and a modular architecture, focusing on maintainability, type safety, transaction consistency, and reliable business logic.

This application exposes a versioned REST API for the platform's frontend.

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

| Category | Technologies |
|---|---|
| Framework | NestJS |
| Language | TypeScript |
| Database | MySQL |
| ORM | TypeORM |
| Authentication | JWT, Passport |
| Validation | class-validator |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |

## Architecture

The backend follows a modular, feature-based architecture with an emphasis on separation of concerns and consistency.

Key architectural principles:

- Feature-based modular structure.
- Centralized authentication and authorization.
- Version-controlled database migrations.
- Transaction-based database operations.
- Explicit business logic and state transitions.
- Automated database seeding.
- Consistent API response and exception handling.
- Database schema synchronization disabled in favor of migrations.

## Getting Started

The backend supports two independent development environments: Local and Docker.

Both environments use the same database migrations and seeding implementation.

### Prerequisites

- Node.js 24+ and npm (Local setup only).
- MySQL 8.0+ (Local setup only).
- Docker Desktop (Docker setup only).

### Local Development

Run the backend directly on your machine using a local MySQL instance.

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Create your local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Configure your database connection and required environment variables in `.env`.

5. Create the database and run migrations:

   ```bash
   npm run db:setup
   ```

6. Seed the database:

   ```bash
   npm run seed
   ```

7. Start the development server:

   ```bash
   npm run start:dev
   ```

### Docker Development

Docker Compose is managed from the project root. The Backend and its infrastructure services run in separate containers.

1. Navigate to the project root:

   ```bash
   cd doctor-appointment-platform
   ```

2. Create your Docker environment file:

   ```powershell
   Copy-Item backend/.env.docker.example backend/.env.docker
   ```

3. Configure the required environment variables in `backend/.env.docker`.

4. Build and start the containers:

   ```bash
   npm run docker:up
   ```

Database migrations and seeding are handled by the Docker startup process before the backend starts.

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

### Health Check

The application exposes a health check endpoint:

```http
GET /health
```

## Author

**Nima**

[GitHub](https://github.com/TheNimaDev)

[Repository](https://github.com/TheNimaDev/doctor-appointment-platform)