# CareTrack API

The CareTrack API is the quiet engine behind the clinical workspace. It protects administrative access, keeps doctor and patient records connected, and turns raw operational data into answers the interface can use immediately. A user sees a simple caseload chart; behind it, the API is joining collections, counting relationships, and returning only the small shape the chart needs.

This repository contains the Express and MongoDB service. The Next.js experience, screenshots, and client-side decisions are documented separately in `frontend/README.md`.

## What the service is responsible for

- Authenticating the administrator and issuing a 24-hour signed access token
- Hashing the initial administrator password before persistence
- Protecting doctor, patient, dashboard, and current-user endpoints
- Validating incoming login, doctor, and patient payloads
- Creating, finding, and deleting doctors
- Creating, assigning, editing, finding, and deleting patients
- Returning page metadata with bounded doctor and patient lists
- Searching records with MongoDB text indexes
- Calculating doctor caseloads, 30-day patient trends, and condition summaries
- Producing consistent validation, duplicate, invalid-ID, not-found, and server errors

## Backend stack

| Area | Technology |
| --- | --- |
| Runtime and language | Node.js with TypeScript |
| HTTP service | Express 5 |
| Database | MongoDB |
| Object modeling | Mongoose 9 |
| Authentication | HMAC-SHA256 bearer tokens |
| Password security | bcryptjs, cost factor 12 |
| Development runner | tsx watch mode |
| Package manager | Bun |

## Local setup

### Prerequisites

- Node.js 20+
- Bun 1.2+ for dependency and script management
- MongoDB running locally or a MongoDB Atlas connection string

The scripts use `tsx`, so the application itself runs in Node even when Bun is used to install packages and launch scripts.

### 1. Install dependencies

From the `backend` directory:

```bash
bun install
```

### 2. Create the environment file

The included `.env.example` contains every required setting:

```env
PORT=8080
MONGODB_URI=mongodb://localhost:27017/doctor-tracker
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:3000
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@doctortracker.com
ADMIN_PASSWORD=Admin123!
```

Copy it before starting the service:

```bash
cp .env.example .env
```

Use a long, unpredictable `JWT_SECRET` and non-default administrator credentials outside local development. Never commit the resulting `.env` file.

### 3. Start MongoDB

For a local installation, ensure MongoDB is listening at the URI configured in `.env`. For Atlas, replace `MONGODB_URI` with the provided connection string and allow the deployment environment to connect.

### 4. Run the API

```bash
bun run dev
```

The default base URL is `http://localhost:8080/api`. Confirm the process is healthy with:

```bash
curl http://localhost:8080/health
```

On the first successful database connection, the server creates the configured administrator only if that email does not already exist. This makes a fresh local database usable without keeping a plaintext password in application records.

### 5. Verify the backend

```bash
bun run typecheck
bun start
```

## Request lifecycle

```mermaid
flowchart LR
    Client[Next.js client] -->|JSON request| Express[Express app]
    Express --> Auth[Bearer authentication]
    Auth --> Validation[Request validation]
    Validation --> Controller[Controller]
    Controller --> Model[Mongoose model]
    Model --> Mongo[(MongoDB)]
    Mongo --> Model
    Model --> Controller
    Controller -->|Records or aggregates| Client
    Express -. failures .-> Errors[Central error handler]
    Errors -->|Consistent JSON error| Client
```

`app.ts` composes cross-origin handling, body parsing, routes, authentication, the health endpoint, the 404 response, and centralized error handling. Routes remain thin: they connect HTTP methods to validation and controller functions. Controllers coordinate queries and response shapes, while Mongoose schemas own persistence rules and indexes.

## API reference

All `/api/doctors`, `/api/patients`, and `/api/dashboard` requests require:

```http
Authorization: Bearer <token>
Content-Type: application/json
```

| Method | Endpoint | Authentication | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Public | Validate credentials and issue a token |
| `GET` | `/api/auth/me` | Required | Return the current administrator |
| `GET` | `/api/doctors` | Required | Search, filter, and paginate doctors with caseload counts |
| `POST` | `/api/doctors` | Required | Create a doctor |
| `GET` | `/api/doctors/:id` | Required | Return one doctor and assigned patients |
| `DELETE` | `/api/doctors/:id` | Required | Delete a doctor and associated patients |
| `GET` | `/api/patients` | Required | Search, filter, and paginate patients |
| `POST` | `/api/patients` | Required | Create and assign a patient |
| `PUT` | `/api/patients/:id` | Required | Replace editable patient details |
| `DELETE` | `/api/patients/:id` | Required | Delete a patient |
| `GET` | `/api/dashboard` | Required | Return chart-ready operational aggregates |
| `GET` | `/health` | Public | Report that the HTTP service is running |

### List query parameters

Both list endpoints accept:

| Parameter | Meaning |
| --- | --- |
| `page` | One-based page number; defaults to `1` |
| `limit` | Results per page; defaults to `10` and is capped at `100` |
| `search` | MongoDB text search |
| `from` | Inclusive creation-date lower bound |
| `to` | Inclusive creation-date upper bound |

Doctors additionally accept `specialization` and `hospital`. Patients additionally accept `condition`, `gender`, and `doctorId`.

List responses include predictable pagination metadata:

```json
{
  "success": true,
  "data": [],
  "meta": {
    "total": 0,
    "page": 1,
    "limit": 10,
    "pages": 1
  }
}
```

## Data model

```mermaid
erDiagram
    USER {
        ObjectId id
        string name
        string email UK
        string passwordHash
        string role
    }
    DOCTOR {
        ObjectId id
        string name
        string specialization
        string hospital
        string phone
        string email UK
    }
    PATIENT {
        ObjectId id
        string name
        number age
        string gender
        string condition
        string phone
        ObjectId doctorId FK
    }
    DOCTOR ||--o{ PATIENT : cares_for
```

Every patient must reference a doctor. Patient creation verifies that the referenced doctor exists before writing the record. Deleting a doctor also deletes associated patients, making that endpoint intentionally destructive; clients should always confirm the action first.

## Authentication and security

The login path normalizes the email, selects the normally hidden password hash, and compares it with bcrypt. A successful login produces a compact HMAC-SHA256 token containing the user ID, email, role, and expiry. Middleware verifies the signature with a timing-safe comparison and rejects missing, malformed, or expired sessions before protected controllers run.

The initial password is hashed with bcrypt cost factor 12. `passwordHash` uses `select: false`, so ordinary user queries do not accidentally return it.

For production:

- Replace all example credentials and use a secret manager for `JWT_SECRET` and `MONGODB_URI`.
- Restrict CORS to the deployed frontend origin. The current application permits every origin and should be tightened before handling real data.
- Prefer a backend-issued `HttpOnly`, `Secure`, `SameSite` cookie with appropriate CSRF protection over browser-readable token storage.
- Add rate limiting to login and other abuse-sensitive routes.
- Use TLS everywhere and avoid putting patient data in logs.
- Introduce role and permission checks if the user model grows beyond one administrator role.
- Add audit events for record creation, edits, deletion, and authentication activity.

The current project is an administrative demonstration, not a claim of regulatory compliance. A real clinical deployment would require a formal privacy, threat-modeling, retention, access-control, auditing, backup, and compliance program.

## Query optimization

The backend does the expensive work close to the data:

- List endpoints apply filters, sorting, skip, and limit in MongoDB rather than in the browser.
- Page size is capped at 100 to prevent unexpectedly large responses.
- Result and count operations run concurrently with `Promise.all`.
- Patient lists use `.lean()` because the response does not need hydrated document methods.
- Patient records populate only the doctor's `name` and `specialization`.
- Doctor aggregation projects away the joined patient array after calculating `patientCount`.
- Dashboard counts and aggregations run concurrently and return chart-ready shapes.
- Dashboard pipelines cap doctor distribution to 8 entries and conditions to 6.

Current indexes reflect actual access paths:

| Collection | Index purpose |
| --- | --- |
| Doctors | Individual indexes on name, specialization, and hospital; unique email; compound text search across name, specialization, hospital, and email |
| Patients | Individual indexes on name, condition, and doctor assignment; compound text search across name, condition, and phone |
| Users | Unique administrator email |

Indexes are not free: each one adds write and storage cost. As data grows, inspect real queries with MongoDB `explain("executionStats")`, then add compound indexes for measured filter-and-sort patterns. Large or frequently changing collections should eventually move from offset pagination to cursor pagination.

## Two backend decisions that matter

### Database-side aggregation instead of stitching analytics together in the client

The dashboard is meant to answer questions, not ship a database snapshot to a browser. MongoDB counts records, joins patients to doctors, groups registrations by day, and groups patients by condition. The API returns just enough data for cards and charts. That protects response size, avoids duplicating business rules in the frontend, and lets the database use its aggregation engine where the records already live.

### A small authentication boundary instead of a large auth framework

CareTrack currently has one administrator role and a straightforward internal login flow. A compact token utility keeps the important behavior visible: HMAC signing, expiry, timing-safe verification, bcrypt comparison, and middleware protection. That makes the implementation easy to inspect for this scope. If the product adds password recovery, rotation, multiple roles, social login, refresh tokens, or enterprise identity, adopting a mature identity provider would be safer than continuing to grow a custom authentication system.

## Error contract and validation

Validation runs before write controllers and returns all discovered field problems together:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": ["name is required", "age must be between 0 and 130"]
}
```

The centralized error handler maps Mongoose validation failures to `400`, duplicate-key errors to `409`, invalid object IDs to `400`, and unexpected failures to `500`. Controllers use `404` when a requested doctor, patient, or user cannot be found. Keeping these shapes consistent gives the frontend one predictable error path.

## Project structure

```text
src/
├── config/          # MongoDB connection
├── controllers/     # Auth, doctor, patient, and dashboard operations
├── middlewares/     # Authentication, validation, and error handling
├── models/          # User, Doctor, and Patient schemas and indexes
├── routes/          # REST endpoint composition
├── utils/           # Token and pagination helpers
├── validators/      # Request-body rules
├── app.ts           # Express application
└── server.ts        # Database connection, admin seed, and listener
```

## Scalability roadmap

- Replace offset pagination with cursor pagination for very large collections.
- Add query-specific compound indexes after examining production query plans.
- Use transactions if future workflows require atomic changes across collections.
- Replace synchronous cascade behavior with an explicit retention policy or background job when deletion volume grows.
- Add structured logging, request IDs, metrics, and tracing around slow database operations.
- Add integration tests with an isolated MongoDB database and contract tests for frontend response shapes.
- Version the API before introducing incompatible response changes.
- Move identity to a managed provider when authentication requirements become broader than this service's core domain.

## Scripts

| Command | Purpose |
| --- | --- |
| `bun run dev` | Start the API with automatic TypeScript reloads |
| `bun start` | Start the API without watch mode |
| `bun run typecheck` | Check TypeScript without emitting files |
