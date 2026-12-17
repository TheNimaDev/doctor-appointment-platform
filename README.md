# 🩺 Doctor Appointment Platform

**A Full-Stack Healthcare Appointment Booking Platform**

A modular doctor appointment platform built with NestJS, React, TypeScript, and MySQL.

[Overview](#overview) · [Features](#features) · [Tech Stack](#tech-stack) · [Project Structure](#project-structure) · [Getting Started](#getting-started) · [Documentation](#documentation) · [Author](#author)

![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)

## Overview

Doctor Appointment Platform is a full-stack application designed to simplify the process of finding doctors, managing schedules, and booking medical appointments.

The project is organized as a Monorepo containing separate Backend and Frontend applications, each with its own dependencies, configuration, and development workflow.

The goal is to build a maintainable healthcare appointment booking system with a focus on modular architecture, reliable business logic, security, and a consistent user experience.

## Features

- **User Management** — User accounts and profile management.
- **Authentication & Authorization** — Secure authentication and role-based access control.
- **Doctor Management** — Doctor profiles, specialties, and schedules.
- **Appointment Booking** — Appointment scheduling and time-slot management.
- **Payment Management** — Appointment payment workflows.
- **API Documentation** — Interactive REST API documentation.

## Tech Stack

| Component | Technologies |
|---|---|
| Backend | NestJS, TypeScript, Node.js |
| Frontend | React, TypeScript, Vite |
| Database | MySQL |
| ORM | TypeORM |
| Authentication | JWT, Passport |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker, Docker Compose |

## Project Structure

```text
doctor-appointment-platform/
├── backend/
│   ├── src/
│   ├── db/
│   ├── scripts/
│   ├── public/
│   ├── Dockerfile
│   ├── package.json
│   └── README.md
│
├── frontend/
│   └── (under development)
│
├── docker-compose.yml
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- Docker Desktop

### Clone the Repository

```bash
git clone https://github.com/TheNimaDev/doctor-appointment-platform.git

cd doctor-appointment-platform
```

### Configure Environment Variables

Backend environment files are located in the `backend/` directory.

Refer to the [Backend README](backend/README.md) for environment configuration and setup instructions.

### Run with Docker

Build and start the available services using the root Docker Compose configuration:

```bash
npm run docker:up
```

To stop the containers:

```bash
npm run docker:down
```

**Note:** Docker Compose configuration and service dependencies are managed at the project root.

### Run Backend Locally

The Backend can also be started independently without Docker.

Follow the setup instructions in [Backend README](backend/README.md).

### Frontend

The Frontend application is planned and will be added in a future development phase.

## Documentation

| Documentation | Description |
|---|---|
| [Backend Documentation](backend/README.md) | Backend setup, architecture, and API |

## Author

**Nima**

[GitHub](https://github.com/TheNimaDev)

[Repository](https://github.com/TheNimaDev/doctor-appointment-platform)
