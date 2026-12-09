<!-- Managed by agent: keep this guide aligned with the workflow YAML. -->
<!-- Last updated: 2026-12-04 -->

# GitHub Actions

## Overview

The backend checks and the cross-repository integration suite are separate jobs. The package scripts in this checkout cover the backend only.

## Workflow files

- [check-pull-request.yml](./check-pull-request.yml) runs for PRs targeting `main` or `minimal`. The integration job depends on `pr-validator`.
- [publish.yml](./publish.yml) tests and publishes pushes to `main` using the CDP build action.
- [publish-hotfix.yml](./publish-hotfix.yml) is manually dispatched. Its full-history checkout (`fetch-depth: 0`) supports branch-based versioning.

## Tests

The PR validator audits production dependencies at the high threshold and all dependencies at critical, then checks formatting, lint, Vitest coverage and the Docker build. The Sonar scan waits for the quality gate except on Dependabot PRs, where the scan is skipped.

## Workflow conventions

Use the Node version file and npm cache for the checkout whose tests are running. Backend jobs read the backend `.nvmrc`; the integration suite uses its own `.nvmrc` and lockfile.

## Security

The validator has read-only contents access. The integration job also needs PR write access to post report links. Notify and Pay keys come from Actions secrets; the integration job passes them to the frontend Compose stack.

## PR integration checklist

When changing the integration job, check which repository owns each input: `DEFRA/waste-organisation-frontend` supplies the Compose files, and `DEFRA/digital-waste-tracking-fe-uat` supplies the test and report scripts. Preserve Compose teardown on failure after services have started.

## Examples

In the integration job, the grid run uses ZAP as its proxy. The subsequent report check uses `PROXY_MODE=off` to read the downloaded report without starting a new ZAP session.

## Troubleshooting

For a backend check failure, start with the failing `pr-validator` step. For a grid failure, inspect the Compose readiness step, then the `integration-test-report` and `zap-test-report` artifacts when available.
