# Lottery Fun Backend

A NestJS-based lottery system with round management, ticket processing, and scheduled job execution.

## Features

- **Round Management**: Daily, weekly, and monthly lottery rounds
- **Ticket Processing**: User ticket purchases and validation
- **Scheduled Jobs**: Automated round generation and number drawing
- **Authentication**: User authentication and authorization
- **Background Processing**: Queue-based job processing with Redis

## Tech Stack

- **Framework**: NestJS with TypeScript
- **Database**: MongoDB with Mongoose
- **Queue**: BullMQ with Redis
- **Authentication**: JWT-based auth
- **Scheduling**: Cron jobs for automated tasks

## Prerequisites

- Docker and Docker Compose installed
- Environment variables configured in `.env` file

## Environment Setup

1. Create your `.env` file based on `.env.example`:

```bash
cp .env.example .env
```

2. Configure required environment variables in .env:

## Deployment

Step 1: Start Infrastructure Services
Start MongoDB, Redis, Redis Commander, backend API and job processor :

docker-compose up -d --build

This will start:

- MongoDB: Database server with replica set configuration
- Redis: Cache and queue storage
- Redis Commander: Web UI for Redis monitoring (accessible at http://localhost:8082)
- lottery-fun-backend: Main API server
- lottery-fun-job: Background job processor for scheduled tasks

Step 2: Verify Deployment
Check that all services are running:
docker ps

You should see 5 containers:

- mongo
- redis
- redis-commander
- lottery-fun-backend
- lottery-fun-job

Step 3: Health Checks
API Health: curl http://localhost:3000/health
Redis UI: Open http://localhost:8082 in browser
Check logs: docker logs lottery-fun-backend and docker logs lottery-fun-job

Job Schedule Configuration
The backend uses NestJS Scheduler and BullMQ to run automated jobs. Job times are set with the @Cron() decorator in:
src/modules/round/round.schedule.ts

| Job                         | Time (UTC)   | Description           |
| --------------------------- | ------------ | --------------------- |
| `DAILY_RANDOM_JOB`          | 15:00        | Draw daily rounds     |
| `WEEKLY_RANDOM_JOB`         | 18:00 Mon    | Draw weekly rounds    |
| `MONTHLY_RANDOM_JOB`        | 21:00 1st    | Draw monthly rounds   |

How to Change Time

Edit the cron string in the @Cron() decorator.
Example: Change daily job to 17:30 UTC:
@Cron('30 17 * * *', { timeZone: 'UTC' })


