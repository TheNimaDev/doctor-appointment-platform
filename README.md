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

The goal is to provide a maintainable foundation for a healthcare appointment booking system, with a focus on modular architecture, reliable business logic, and a consistent user experience.

## Features

- **User Management** — User accounts and profile management.
- **Authentication & Authorization** — Secure authentication and role-based access control.
- **Doctor Management** — Doctor profiles, specialties, and schedules.
- **Appointment Booking** — Appointment scheduling and time-slot management.
- **Payment Management** — Appointment payment workflows.
- **API Documentation** — Interactive REST API documentation.
- **Responsive Interface** — A user-facing interface for interacting with the platform.

## Tech Stack

| Component         | Technologies                |
| ----------------- | --------------------------- |
| Backend           | NestJS, TypeScript, Node.js |
| Frontend          | React, TypeScript, Vite     |
| Database          | MySQL                       |
| ORM               | TypeORM                     |
| Authentication    | JWT, Passport               |
| API Documentation | Swagger / OpenAPI           |
| Containerization  | Docker, Docker Compose      |

## Project Structure

```text
doctor-appointment-platform/
├── backend/
│   ├── src/
│   ├── db/
│   ├── scripts/
│   ├── Dockerfile
│   └── README.md
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── Dockerfile
│   └── README.md
│
├── docker-compose.yml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 24+
- npm
- Docker Desktop (for containerized development)

### Clone the Repository

```bash
git clone https://github.com/TheNimaDev/doctor-appointment-platform.git

cd doctor-appointment-platform
```

### Configure Environment Variables

Configure the environment files separately for Backend and Frontend.

Refer to each application's README for the required environment variables and setup instructions.

### Run with Docker

Build and start the applications using the root Docker Compose configuration:

```bash
docker compose up -d --build
```

To start only the Backend:

```bash
docker compose up backend
```

To start only the Frontend:

```bash
docker compose up frontend
```

To stop the containers:

```bash
docker compose down
```

**Note:** The exact services and their dependencies are defined in the root `docker-compose.yml`.

### Run Applications Locally

Each application can also be started independently without Docker.

See the individual setup instructions:

- [Backend Setup](backend/README.md)
- [Frontend Setup](frontend/README.md)

## Documentation

The project maintains separate documentation for the repository and each application.

| Documentation                                   | Description                                    |
| ----------------------------------------------- | ---------------------------------------------- |
| [Backend Documentation](backend/README.md)      | Backend setup, architecture, and API           |
| [Frontend Documentation](frontend/README.md)    | Frontend setup and application structure       |


## Author

**Nima** · [GitHub](https://github.com/TheNimaDev)

[Repository](https://github.com/TheNimaDev/doctor-appointment-platform)
