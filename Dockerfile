FROM node:24-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Vite embeds these public settings at build time. Never pass service secrets.
ARG VITE_SERVER_URL
ARG VITE_AUTH0_DOMAIN
ARG VITE_AUTH0_CLIENT_ID
ARG VITE_AUTH0_AUDIENCE
ARG VITE_AUTH0_REDIRECT_URI
ARG VITE_USERBACK_ID

RUN case "$VITE_SERVER_URL" in \
      http://*|https://*) ;; \
      *) echo "Set VITE_SERVER_URL to the public API origin for this release." >&2; exit 1 ;; \
    esac \
    && test -n "$VITE_AUTH0_DOMAIN" \
    && test -n "$VITE_AUTH0_CLIENT_ID" \
    && test -n "$VITE_AUTH0_AUDIENCE" \
    && npm run typecheck \
    && npm run build

FROM nginx/nginx-unprivileged:stable-alpine AS runtime

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
