# inventory-web

React and Vite frontend for the inventory application. In production, nginx serves the build and proxies the API, so the API key stays on the server.

## Development

```sh
npm ci
npm run dev
```

The dev server proxies `/api` to `API_TARGET` and sends `API_KEY` when it is set. Both are read from your local environment and never bundled.

Before opening a pull request:

```sh
npm run lint
npm run test
npm run build
```

SheetJS is vendored in `vendor/`, see [vendor/README.md](vendor/README.md).

## Releases

Merging to `main` builds the image and releases it to production.

A change that touches only `*.md` files in the root, `docs/`, `.impeccable/`, or `.github/dependabot.yaml` runs only the secret scan and is not released. **Re-run all jobs** on the newest `main` run releases it anyway. Keep `non-app-paths` in `.github/workflows/ci.yaml` and `.dockerignore` in sync.

### Flash release

For a change you are completely sure of, label the pull request and merge it without waiting for its checks:

```sh
gh pr edit <number> --add-label flash
gh pr merge <number> --squash --admin
```

This skips the smoke test and staging and goes straight to production. The image scan runs beside the deployment: if it fails, the release is already live, so fix it or run **Rollback production**. The tests, the secret scan, the backup, and the health check on the server still run. If the new version is unhealthy, the server restores the previous image, but production can be down for a few minutes.

The normal path is used instead when the change touches a migration, schema, or SQL file, when an earlier change has not reached production, or when the run is a re-run. Do not use it for authentication or payment changes. Staging keeps its old version until the next normal release.

More: [product requirements](docs/prd.md), [roadmap](docs/roadmap.md), [bundle notes](docs/bundle.md).
