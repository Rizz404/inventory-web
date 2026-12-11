FROM docker.io/library/node:25-slim@sha256:81db02c4b671288a03915da9534dbd54f96d0e7c24d80ccc54f5b36b2e684370 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM docker.io/nginxinc/nginx-unprivileged:1.31-alpine@sha256:b5047b9b76845eac124358373c6852377c52e4b05834a47647e955dd91cb8f1e
# Pull Alpine security fixes that landed after the base image was published.
USER 0
RUN apk upgrade --no-cache
# API_KEY is supplied at runtime from the server .env; the image never contains it.
ENV API_TARGET=https://inventory-api.nexlabs.cloud API_KEY= NGINX_ENVSUBST_FILTER=^API_
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
USER 101:101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 CMD wget -q -T 3 -O /dev/null http://127.0.0.1:8080/healthz || exit 1
