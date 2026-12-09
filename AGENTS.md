# AI-Powered Test Engineer

A full-stack portfolio app that turns user stories into structured test cases, and those test cases into Playwright TypeScript. Users manage projects and user stories, generate test cases and scripts, and review them in the browser. Generated scripts are stored in PostgreSQL and can be copied to the clipboard or downloaded as `.spec.ts` from the UI. The app never runs them.

**Stack:** Java 21 + Spring Boot 3.5 (Maven Wrapper) · Next.js 16 (Pages Router), React 18, TypeScript, Tailwind · PostgreSQL 16 + Flyway · AI through `AiClient`: `MockAiClient` (default, local, no key) or `OpenAiClient` (OpenAI Responses API, optional).

## Structure
- `backend/src/main/java/.../aipoweredtestengineer/`: one package per feature (`project`, `userstory`, `testcase`, `playwright`, `health`), plus `ai` (providers), `model` (JPA entities), `repository`, `config` (CORS) and `error` (`GlobalExceptionHandler`, `ApiErrorResponse`).
- `backend/src/main/resources/application.yml` holds config. `db/migration/V1..V6__*.sql` are the Flyway migrations.
- `backend/src/test/`: JUnit/Mockito/MockMvc tests for each feature, plus `PostgresIntegrationTest` (Testcontainers, needs Docker).
- `frontend/pages/` (routes), `components/` (`ProjectWorkspace`, `UserStoryWorkspace`), `lib/api.ts` (API client), `types/api.ts`.
- `frontend/tests/example.spec.ts`: the Playwright E2E suite. It mocks every backend call with `page.route`, so it needs no backend or DB.
- `docs/`: architecture, API reference, DB design, setup and roadmap. The top-level `tests/` folder is reserved and empty.
- `docker-compose.yml`: local PostgreSQL 16 for development. Same user, database and port as the defaults in `application.yml`.

## Run locally
From the repo root, `docker compose up -d` starts PostgreSQL. The container name is `aipowered-postgres`. `docker compose stop` stops it. If a container with that name already exists from an older `docker run`, start that one with `docker start aipowered-postgres`, or remove it and let Compose create it.
```powershell
cd backend; .\mvnw.cmd spring-boot:run      # http://localhost:8080/api/health ; Flyway migrates on start
cd frontend; npm install; npm run dev       # http://localhost:3000
```

## Check a change (these mirror `.github/workflows/ci.yml`)
| Check | Command | Needs | Status on 2026-12-09 |
|---|---|---|---|
| Backend tests | `cd backend; .\mvnw.cmd test` (`./mvnw test` on Linux/CI) | **Docker running** (Testcontainers) | Passes: 58 tests, 0 failures, including `PostgresIntegrationTest` |
| Backend without Docker | `.\mvnw.cmd test '-Dtest=!PostgresIntegrationTest'` | nothing | Not re-run today. On 2026-12-06: 55 tests, 0 failures |
| Frontend install | `cd frontend; npm ci` | nothing | Not re-run today. `node_modules` was already present |
| Typecheck | `npm run typecheck` (`tsc --noEmit`) | nothing | Passes with no output |
| Build | `npm run build` | nothing | Passes. Routes: `/`, `/404`, `/projects/[projectId]`, `/projects/[projectId]/user-stories/[userStoryId]` |
| E2E | `npx playwright install chromium` once, then `npm run test:e2e` | nothing (it starts `npm run dev` itself) | Not re-run today. On 2026-12-06: `8 passed` |

- There is **no lint step**: the frontend has no ESLint config or `lint` script. Don't claim lint ran.
- Run `npm audit` after any dependency change. The README says the project keeps it clean.
- CI runs on every PR and on pushes to `main`, with two jobs: backend tests and frontend checks.

## Config (env vars, names only)
Backend (`application.yml`): `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `AI_PROVIDER`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `FRONTEND_ORIGIN`.
Frontend (`frontend/.env.example`): `NEXT_PUBLIC_API_BASE_URL`. E2E only: `PLAYWRIGHT_BASE_URL`.
- `AI_PROVIDER` defaults to `mock` (`MockAiClient` uses `matchIfMissing = true`), so local runs and tests need **no API key** and make no external calls. Only `AI_PROVIDER=openai` needs `OPENAI_API_KEY`.
- The DB defaults in `application.yml` are local dev values only. Spring does not load `.env` files, so set variables in the shell.

## Rules a newcomer would break
- **Secrets:** never commit API keys or put them in any `NEXT_PUBLIC_*`/frontend env var. `.env*` is gitignored except `.env.example`.
- **Schema:** change it only through a new Flyway migration (`V7__...sql`). Never edit an applied one. Hibernate runs with `ddl-auto: validate`, so entities must match the migrated schema or the app won't start.
- **Errors:** API errors go through `GlobalExceptionHandler` → `ApiErrorResponse`. Add a feature-specific `*NotFoundException` and map it there instead of returning ad-hoc bodies. The E2E suite checks that raw JSON never reaches the UI.
- **Generated code is data.** Never execute generated Playwright scripts inside the Spring Boot process. See the execution notes in `docs/architecture.md`. `OpenAiClient` treats user stories as data to resist prompt injection. Keep it that way.
- **AI providers:** a new provider implements `AiClient` and is selected via `@ConditionalOnProperty(name = "ai.provider")`. The mock must stay the default.
- **E2E tests:** new UI tests must mock the API with `page.route`, like the existing ones, so CI never needs a backend.
- **Windows:** use `.\mvnw.cmd`. `debug.log` at the root is a stray tracked Chrome crash log, not app output.
- **Git:** commit and push only when Jonathan says so. Use conventional commits (`feat:`, `fix:`, `test:`, `docs:`). Do each feature on an `agent/<feature>` branch and merge it to `main` through a GitHub PR.

## Branches
Work from an up-to-date `main`. The export-playwright branch (copy and `.spec.ts` download) is already on `main` through PR #30.
