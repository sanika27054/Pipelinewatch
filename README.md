# PipelineWatch

PipelineWatch keeps the build history of your CI pipelines in one place. Each pipeline gets a signed webhook URL. When a CI job posts its result, PipelineWatch stores the build and shows pass rates, build times and a duration chart, so a team can see at a glance which pipelines are healthy and which keep failing.

Built with MongoDB, Express, React and Node for the Frigga Cloud Labs software developer intern assessment.

## Live demo

Visit [PipelineWatch](https://pipelinewatchproject.vercel.app/) and create an account to try the app.

## The problem

Teams run builds across many repositories. Build results live inside each CI tool, which makes it hard to answer simple questions: which pipeline fails most, is a build getting slower, what failed on the last run. PipelineWatch collects results from any CI system that can send an HTTP request.

## Features

- Create, edit and delete pipelines with a name, repository URL and description. Each one gets a webhook URL; owners can generate or rotate a secret.
- Webhook endpoint that verifies an HMAC SHA-256 signature before accepting a build event.
- Build numbers assigned per pipeline with an atomic counter, so concurrent events never collide.
- Overview page with a build matrix: the last 30 builds of every pipeline at a glance.
- Pipeline page with success rate, average build time, failure count and a duration chart for the last 20 finished builds.
- Builds table with status and branch filters and pagination.
- Simulate build button so the app can be demoed without a real CI system.
- Validation on both client and server, and one consistent JSON error format.
- Registration and sign-in with private pipeline/build history, signed seven-day session cookies and an auth-protected UI.
- New passwords must be 8-128 characters and include uppercase and lowercase letters, a number, and a special character.
- Webhook secrets are never returned by read APIs; owners can rotate and copy a secret once.
- CI execution through GitHub Actions for server tests and the production client build.

## Tech stack

| Layer | Tools |
|---|---|
| Database | MongoDB with Mongoose |
| Backend | Node.js, Express 4, Zod for validation |
| Frontend | React 18, React Router, Recharts, Vite |
| Authentication | HMAC-signed cookies, scrypt password hashing |
| Tests | Jest, Supertest, mongodb-memory-server |
| Tooling | Docker Compose, GitHub Actions |

## Architecture

```
React (Vite)  --HTTP/JSON-->  Express API  --Mongoose-->  MongoDB
                                  |
        routes -> validation -> controllers -> services -> models
                                  |
                          central error handler
```

```
server/src
  config/        env and database connection
  models/        User, Pipeline, Build
  routes/        auth, pipeline, build and webhook URL mappings
  controllers/   request handling, thin
  services/      build recording, stats aggregation
  middleware/    authentication, validation, verifySignature, errorHandler
  validators/    Zod schemas
  app.js         Express app (exported for tests)
  server.js      connects to MongoDB and starts listening

client/src
  api/           fetch wrapper and API functions
  components/    Sidebar, BuildTable, DurationChart, WebhookPanel, forms
  context/       shared pipeline list for the sidebar and overview
  hooks/         useFetch
  pages/         Dashboard, PipelineDetail, BuildDetail
```

How a build arrives:

1. CI sends `POST /api/webhooks/:pipelineId` with a JSON body and an `x-pipelinewatch-signature` header.
2. Express keeps the raw request body, and `verifySignature` recomputes the HMAC with the pipeline's secret and compares it using `crypto.timingSafeEqual`.
3. The body is validated with Zod.
4. `recordBuild` increments the pipeline's counter in one atomic update, then stores the build with that number.

Design choices worth knowing:

- Stats are computed in MongoDB with `$facet` and `$group` aggregations, not in JavaScript.
- Success rate counts finished builds only. Running builds are excluded from it and from average duration.
- Secrets and counters are `select: false` on the model, so they never leak into normal responses.
- Pipeline names are unique case-insensitively through a collation index.

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | API health check |
| GET, POST | `/api/pipelines` | List with summary figures, create |
| GET, PUT, DELETE | `/api/pipelines/:id` | Read, update, delete (also deletes its builds) |
| GET | `/api/pipelines/:id/stats` | Success rate, average duration, duration trend |
| POST | `/api/auth/register` | Create an account and start a session |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get the signed-in user |
| POST | `/api/auth/logout` | End the session |
| GET | `/api/pipelines/:id/webhook` | Webhook URL (never returns the secret) |
| POST | `/api/pipelines/:id/webhook/rotate` | Rotate the secret; returned once |
| POST | `/api/pipelines/:id/simulate` | Record a random build for demos |
| POST | `/api/webhooks/:pipelineId` | Signed build event |
| GET | `/api/builds` | Filter by `pipeline`, `status`, `branch`; `page`, `limit` |
| GET | `/api/builds/:id` | One build |

All pipeline and build management routes require a signed-in user and only return that user's records. Sessions are kept in an HttpOnly cookie, signed for seven days, and HMAC-authenticated webhook events remain accessible to CI systems only through their pipeline secret.

Errors always look like `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`.

Webhook payload:

```json
{ "status": "success", "branch": "main", "commit": "a1b2c3d", "durationSeconds": 84 }
```

`status` is `success`, `failed` or `running`. `startedAt` is optional.

## Setup

You need Node.js 20 or newer and a MongoDB instance (local, or a free Atlas cluster). The first account created claims previously unowned pipelines; all pipelines created afterward are private to their creator.

```bash
git clone <your-repo-url>
cd pipelinewatch

cd server
cp .env.example .env      # edit MONGODB_URI, CLIENT_ORIGIN, PUBLIC_URL and SESSION_SECRET
npm install

cd ../client
npm install
```

## Run

Terminal 1:

```bash
cd server
npm run dev
```

Terminal 2:

```bash
cd client
npm run dev
```

Open http://localhost:5173, create an account, and sign in. The Vite dev server proxies `/api` to the backend on port 5000.

To seed sample pipelines before starting the server, set a demo account and run the seed script from `server`:

```powershell
$env:SEED_USER_EMAIL = "demo@example.com"
$env:SEED_USER_PASSWORD = "Demo-Password9!"
npm run seed
```

Sign in using those credentials after starting the client and server.

### With Docker

```powershell
$env:SESSION_SECRET = "use-a-random-value-of-at-least-32-characters"
docker compose up --build
```

Open http://localhost:8080 and create an account.

To seed sample pipelines that belong to a user, configure the demo account before running the seed command from the `server` folder:

```powershell
$env:SEED_USER_EMAIL = "demo@example.com"
$env:SEED_USER_PASSWORD = "Demo-Password9!"
npm run seed
```

### Sending a real build event

Open a pipeline, generate a webhook secret, and copy it while it is displayed. The secret is only shown once. Then use the generated command, or:

```bash
BODY='{"status":"failed","branch":"main","commit":"a1b2c3d","durationSeconds":120}'
SIG=$(printf '%s' "$BODY" | openssl dgst -sha256 -hmac "<secret>" | sed 's/^.* //')
curl -X POST http://localhost:5000/api/webhooks/<pipelineId> \
  -H "Content-Type: application/json" \
  -H "x-pipelinewatch-signature: sha256=$SIG" \
  -d "$BODY"
```

## Tests

```bash
cd server
npm test
```

34 tests cover authentication, ownership boundaries, pipeline CRUD and validation, webhook signing and secret rotation, stats calculations, and build filtering and pagination. Tests run against an in-memory MongoDB, so nothing needs to be installed beforehand (the first run downloads a MongoDB binary).

## Screenshots

### Sign-in

![PipelineWatch account registration screen](docs/login.png)

### Dashboard

![Pipeline overview and build matrix](docs/overview-1.png)

![Dashboard showing recent pipeline builds](docs/overview-2.png)

### Pipeline builds

![Pipeline metrics and build duration chart](docs/simulate-build-1.png)

![Build duration chart and build filters](docs/simulate-build-2.png)

![Pipeline build history and filters](docs/simulate-build-3.png)

![Pipeline build table](docs/simulate-build-4.png)

### Webhook setup

![Webhook setup and signing instructions](docs/webhook-1.png)

![Webhook setup with pipeline statistics](docs/webhook-2.png)

### Test suite

![Server test suite passing](docs/test.png)

## Known limitations

- There is no password-reset or multi-factor authentication flow.
- Existing pipelines without an owner are claimed by the first account registered after upgrading.
- Each webhook event creates a new build. A build cannot be moved from `running` to `success` by a later event.
- The payload format is PipelineWatch's own. It does not parse GitHub Actions or GitLab payloads directly.
- The UI does not update live. Reload the page to see builds that arrived from outside.
- The overview reads the last 30 statuses per pipeline by grouping all builds, which is fine for thousands of builds but would need a different approach at much larger scale.
- The Docker setup has not been run on every platform.

## AI development experience

I used Code0, an AI-powered development assistant integrated into VS Code, throughout the development of PipelineWatch. Rather than relying on it to generate the entire application, I used it as an engineering assistant to understand the existing codebase, investigate potential security vulnerabilities, review implementation decisions, and evaluate the user interface.

I followed an iterative approach: provide Code0 with a specific task, review its findings, inspect the relevant source code, and independently verify its suggestions before deciding whether to apply them.

## Tasks Performed Using Code0

-Codebase Architecture Review

Used Code0 to analyze the existing project structure, technology stack, API endpoints, and frontend-backend communication.
Reviewed its recommendations for improving code organization and maintainability.

-Security Vulnerability Investigation

Used the Security Reviewer agent to investigate potential exposure of webhook secrets.
Traced the relevant Express route, controller implementation, and MongoDB schema.
Identified the lack of authentication and authorization checks on the webhook information endpoint.

-Security Verification

Used targeted prompts to independently verify the identified vulnerability.
Examined how webhook secrets are retrieved, returned through API responses, and used for signature verification.
Evaluated proposed remediation strategies and identified weaknesses in an initial AI-generated solution.
