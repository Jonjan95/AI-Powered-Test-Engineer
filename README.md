# AI-Powered Test Engineer

AI-Powered Test Engineer is a full-stack test-design workspace that turns user stories into structured test cases and Playwright TypeScript. It demonstrates backend API design, relational persistence, AI-provider integration, frontend workflow development, and automated testing in one portfolio project.

The application is functional end to end: users can organize projects and user stories, generate test cases, generate Playwright automation from those test cases, and review the stored results in the browser. Local development is free by default through a deterministic mock AI provider; live OpenAI generation is optional.

> Generated Playwright scripts are stored in PostgreSQL for review. They are not currently written into the frontend test suite or executed automatically.

## Implemented Features

- Spring Boot REST API with validation and a health endpoint
- Project CRUD operations
- User story CRUD operations scoped to projects
- AI-assisted test-case generation with persisted results
- Playwright TypeScript generation from stored test cases
- PostgreSQL persistence with versioned Flyway migrations
- Next.js workflow for creating and selecting projects and user stories, generating test assets, and reviewing results
- Free local mock AI provider and optional OpenAI provider
- Configurable frontend API URL and backend CORS origin
- Backend unit and controller tests with JUnit, Mockito, and MockMvc
- PostgreSQL and Flyway integration tests with Testcontainers
- Playwright end-to-end coverage of the frontend workflow using mocked API responses
- GitHub Actions CI for backend tests, frontend type-checking and builds, and Playwright E2E tests
- Audited frontend dependencies with `npm audit` passing

## Application Workflow

1. Create or select a project.
2. Add and select a user story with its description and acceptance criteria.
3. Generate structured test cases through the configured AI provider.
4. Review the stored preconditions, steps, expected results, and test types.
5. Generate Playwright TypeScript from the story's test cases.
6. Review the generated script in the frontend.

## Technology Stack

- **Frontend:** Next.js 16, React, TypeScript, Tailwind CSS
- **Backend:** Java 21, Spring Boot, Spring Data JPA
- **Database:** PostgreSQL 16, Flyway
- **AI:** Local mock provider (default), OpenAI Responses API (optional)
- **Testing:** JUnit 5, Mockito, MockMvc, Testcontainers, Playwright
- **CI:** GitHub Actions

## Architecture

```text
Browser
  |
  v
Next.js frontend
  |
  v
Spring Boot REST API
  |-- PostgreSQL (projects, user stories, test cases, Playwright scripts)
  `-- AI provider
      |-- Mock provider (default, local, no API key)
      `-- OpenAI provider (optional)
```

The backend is organized by feature with controllers, services, DTOs, entities, and Spring Data repositories. Flyway owns schema evolution, while Hibernate validates entity mappings against the migrated schema.

## Project Structure

```text
AI-Powered-Test-Engineer/
|-- backend/           Spring Boot API, Flyway migrations, and backend tests
|-- docs/              Architecture, API, setup, and project documentation
|-- frontend/          Next.js application and Playwright E2E tests
|-- tests/             Reserved top-level test area
|-- .github/           GitHub Actions workflow and repository configuration
|-- docker-compose.yml Local PostgreSQL 16 for development
`-- README.md
```

## Local Development

### Prerequisites

- Java 21
- Node.js 20 or later with npm
- Docker Desktop or another Docker-compatible runtime
- Git

The repository includes the Maven Wrapper, so Maven does not need to be installed separately.

### 1. Start PostgreSQL

From the repository root:

```bash
docker compose up -d
```

This starts PostgreSQL 16 as `aipowered-postgres`, with user `aipower`, database `aipowered` and port `5432`. Those match the backend defaults. Data stays in a Docker volume. On later days, run the same command.

If a container named `aipowered-postgres` already exists from an older `docker run`, Compose will not replace it. Start that container with `docker start aipowered-postgres`, or remove it and run `docker compose up -d`.

Stop PostgreSQL with `docker compose stop`.

These credentials are development defaults only. Flyway applies pending migrations when the backend starts.

### 2. Start the Backend

The default configuration uses the local PostgreSQL container and mock AI provider.

Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

macOS or Linux:

```bash
cd backend
./mvnw spring-boot:run
```

Verify the API at `http://localhost:8080/api/health`.

### 3. Start the Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. By default, the frontend calls the backend at `http://localhost:8080`.

For reproducible dependency installation in CI or from an unchanged lockfile, use `npm ci` instead of `npm install`.

### Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | No | `jdbc:postgresql://localhost:5432/aipowered` | PostgreSQL JDBC URL |
| `DATABASE_USERNAME` | No | `aipower` | PostgreSQL username |
| `DATABASE_PASSWORD` | No | `123` | Local PostgreSQL password |
| `AI_PROVIDER` | No | `mock` | Selects `mock` or `openai` generation |
| `OPENAI_API_KEY` | OpenAI mode only | Empty | Authenticates OpenAI API requests |
| `OPENAI_MODEL` | No | Application default | Selects the OpenAI model |
| `FRONTEND_ORIGIN` | No | `http://localhost:3000` | Browser origin allowed by backend CORS |
| `NEXT_PUBLIC_API_BASE_URL` | No | `http://localhost:8080` | Backend base URL used by the frontend |

## AI Provider Modes

### Mock Provider (Default)

With `AI_PROVIDER=mock`—or with no AI environment variables—the backend generates story-aware sample test cases and Playwright code locally. This mode:

- requires no API key;
- makes no external AI requests;
- consumes no OpenAI quota; and
- is suitable for local development, demonstrations, and automated tests.

### OpenAI Provider (Optional)

To use live AI generation, set the provider and API key before starting the backend.

PowerShell:

```powershell
$env:AI_PROVIDER="openai"
$env:OPENAI_API_KEY="your-api-key"
```

macOS or Linux:

```bash
export AI_PROVIDER="openai"
export OPENAI_API_KEY="your-api-key"
```

`OPENAI_MODEL` can override the configured model. Environment variables must be available to the backend process, so restart it after changing modes. Never commit API keys or place them in frontend environment variables.

## Testing

### Backend Tests

Docker must be running because the integration suite starts a disposable PostgreSQL container and verifies both Flyway migrations and repository persistence.

Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd test
```

macOS or Linux:

```bash
cd backend
./mvnw test
```

### Frontend Checks

```bash
cd frontend
npm ci
npm run typecheck
npm run build
```

### Playwright E2E Tests

Install Chromium once, then run the test suite:

```bash
cd frontend
npx playwright install chromium
npm run test:e2e
```

Playwright starts the Next.js development server automatically. The E2E suite mocks backend responses so it can verify the complete UI workflow independently of a running backend and database.

Optional interactive commands:

```bash
npm run test:e2e:headed
npm run test:e2e:ui
npm run test:e2e:report
```

To verify dependency security after changes:

```bash
npm audit
```

## Continuous Integration

The GitHub Actions workflow runs on pull requests and pushes to `main`. It performs two jobs:

- **Backend tests:** sets up Java 21 and runs the Maven test suite, including Testcontainers PostgreSQL/Flyway integration tests.
- **Frontend checks:** installs locked dependencies with `npm ci`, type-checks and builds the Next.js application, installs Chromium, and runs the Playwright E2E suite.

CI configuration is available in [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Current Status and Next Steps

The core portfolio workflow is implemented and covered by automated tests. The main current boundary is between generated automation and test execution: Playwright scripts can be generated, persisted, and reviewed, but are not yet exported as runnable files or executed by the platform.

Potential future work includes generated-test execution, result history and reporting, AI-assisted failure analysis, authentication, containerized application deployment, and cloud hosting. These are roadmap items rather than current capabilities.

## Documentation

- [Setup guide](docs/setup.md)
- [Quick start](docs/quick-start.md)
- [API reference](docs/api-reference.md)
- [Architecture](docs/architecture.md)
- [Database design](docs/database-design.md)
- [Requirements](docs/requirements.md)
- [Roadmap](docs/roadmap.md)
- [Project vision](docs/project-vision.md)
- [Future ideas](docs/future-ideas.md)

## Author

Jonathan Jansson

Junior System Developer focused on software development, testing, automation, AI, and cloud technologies.
