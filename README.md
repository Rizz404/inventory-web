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

More: [product requirements](docs/prd.md), [roadmap](docs/roadmap.md), [bundle notes](docs/bundle.md).
