# syntax=docker/dockerfile:1

# 1. Build the static SvelteKit frontend into /src/be/pb_public
FROM node:24-alpine AS fe-builder
WORKDIR /src/fe

ENV PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1

RUN corepack enable && corepack prepare pnpm@11 --activate

COPY fe/package.json fe/pnpm-lock.yaml fe/pnpm-workspace.yaml ./
COPY fe/ ./
RUN mkdir -p /src/be/pb_public \
  && pnpm install --frozen-lockfile \
  && pnpm run build \
  && rm -rf node_modules /root/.local/share/pnpm/store

# 2. Build the Go + PocketBase backend (pure Go SQLite via modernc.org/sqlite)
FROM golang:alpine AS be-builder
WORKDIR /src/be

ENV GOTOOLCHAIN=auto
ENV CGO_ENABLED=0

COPY be/go.mod be/go.sum ./
COPY be/ ./
RUN go build -trimpath -ldflags="-s -w" -o /out/kijk . \
  && go clean -cache -modcache

# 3. Minimal Alpine runtime image with yt-dlp (Python zipapp) and Python 3
FROM alpine:3.21 AS runtime

RUN apk add --no-cache ca-certificates curl python3 \
  && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp

RUN addgroup -S -g 10001 kijk && adduser -S -D -H -u 10001 -G kijk kijk

WORKDIR /app

COPY --from=be-builder /out/kijk /app/be/kijk
COPY --from=fe-builder /src/be/pb_public /app/be/pb_public
COPY scripts/build_dictionary.py /app/scripts/build_dictionary.py
COPY scripts/docker-entrypoint.sh /app/scripts/docker-entrypoint.sh
COPY fe/src/lib/lesson/dictionary.json /app/fe/src/lib/lesson/dictionary.json

RUN chmod +x /app/scripts/docker-entrypoint.sh \
  && mkdir -p /app/be/pb_data \
  && chown -R kijk:kijk /app

USER kijk

EXPOSE 8090

ENTRYPOINT ["/app/scripts/docker-entrypoint.sh"]
