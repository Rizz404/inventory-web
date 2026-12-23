FROM docker.io/library/node:24-slim@sha256:115c0283a4266dd3efe6c0cd3841738842d8fd66fb8b4fd2eebbaee2ff7d27b8 AS build
WORKDIR /app
COPY package.json package-lock.json ./
# Vendored SheetJS tarball (cdn.sheetjs.com is the only source of current releases).
COPY vendor ./vendor
RUN npm ci
COPY . .
RUN npm run build

FROM docker.io/nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
# API_KEY is supplied at runtime from the server .env; the image never contains it.
ENV API_TARGET=https://inventory-api.nexlabs.cloud API_KEY= NGINX_ENVSUBST_FILTER=^API_
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
# Pull Alpine security fixes that landed after the base image was published.
# Runs after the app files so application changes also refresh a stale cached upgrade.
USER 0
RUN apk upgrade --no-cache
USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -q -T 3 -O /dev/null http://127.0.0.1:8080/healthz || exit 1
