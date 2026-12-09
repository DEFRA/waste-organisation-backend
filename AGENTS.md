<!-- Managed by agent: keep commands and paths aligned with the repository. Maintain AGENTS.md only; do not generate CLAUDE.md or GEMINI.md. -->
<!-- Last updated: 2026-12-04 -->

# Waste Organisation Backend

This Node.js service runs a Hapi API, an SQS spreadsheet worker and scheduled jobs in one process. It uses JavaScript ES modules; there is no TypeScript build step.

**Precedence:** the closest `AGENTS.md` wins for its directory. Explicit user instructions take precedence.

## Commands

Run from the repository root with the Node version in [.nvmrc](./.nvmrc). [package.json](./package.json) defines the scripts.

- `npm ci` — install from the lockfile, as CI does.
- `npm run start:docker` / `npm run stop:docker` — start or stop the service with its dependencies. Use `npm run dev` for a host-side watcher when infrastructure is already running. See [README.md](./README.md) for setup and environment variables.
- `npm test -- src/routes/organisation.test.js` — run one test file; substitute the file you changed. `npm test` runs the whole Vitest suite in UTC with coverage.
- `npm run format:check` and `npm run lint` — check formatting and JavaScript. The [pre-commit hook](./.husky/pre-commit) also runs the suite with extended timeouts.

## Where to make changes

- **API routes:** Define paths in [src/config/paths.js](./src/config/paths.js) and register route groups in [src/plugins/router.js](./src/plugins/router.js). Follow [the organisation routes](./src/routes/organisation.js) for auth, Joi validation and Swagger response schemas. Domain rules live in [src/domain/](./src/domain/); MongoDB access lives in [src/repositories/](./src/repositories/).
- **Database changes:** Add a timestamped migration in [migrations/](./migrations/) and cover it in [the migration tests](./src/plugins/mongodb.migrations.test.js). The [MongoDB plugin](./src/plugins/mongodb.js) applies pending migrations under a shared lock before the server is ready.
- **Spreadsheets:** Start with the [upload flow](./docs/spreadsheet-upload.md). [src/backgroundProcessor.js](./src/backgroundProcessor.js) orchestrates jobs; the [sandbox](./src/services/spreadsheetSandbox.js) runs download and parsing in a resource-limited child process. For template changes, start with [worksheetMetadata.js](./src/services/spreadsheetImport/worksheetMetadata.js) and exercise the matching workbook from [test-resources/](./test-resources/) in [the import tests](./src/services/spreadsheetImport.test.js).
- **Startup and configuration:** [src/index.js](./src/index.js) creates the server before starting the worker and scheduled tasks; server creation sets up the SSL context used by later MongoDB connections. Define environment settings and defaults in [src/config.js](./src/config.js).

## Testing conventions

Keep tests alongside the implementation as `*.test.js`. For route tests, [src/routes/organisation.test.js](./src/routes/organisation.test.js) shows how to use `initialiseServer()` and `server.inject()` without a listening HTTP server. [vitest.config.js](./vitest.config.js) loads the shared MongoDB memory-server and fetch-mock setup. The Notify integration tests are skipped when `GOV_NOTIFY_KEY` is unset.

`mongodb-memory-server` binds a local port during Vitest runs; execute `npm test` / `npx vitest` outside sandboxed shells (or with `--fileParallelism=false` if parallel workers contend on startup).

**Changelog:** There is no tracked changelog file or per-PR entry; recent merged PRs record changes in their descriptions and Git history.

## Scoped AGENTS.md

For CI, integration tests and publishing, see [.github/workflows/AGENTS.md](./.github/workflows/AGENTS.md).
