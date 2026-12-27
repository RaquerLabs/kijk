# syntax=docker/dockerfile:1

# 1. Build the static SvelteKit frontend into /src/be/pb_public
FROM node:24-slim AS fe-builder
WORKDIR /src/fe

RUN corepack enable && corepack prepare pnpm@11 --activate

COPY fe/package.json fe/pnpm-lock.yaml fe/pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY fe/ ./
RUN mkdir -p /src/be/pb_public && pnpm run build

# 2. Build the Go + PocketBase backend (pure Go SQLite via modernc.org/sqlite)
FROM golang:bookworm AS be-builder
WORKDIR /src/be

ENV GOTOOLCHAIN=auto
ENV CGO_ENABLED=0

COPY be/go.mod be/go.sum ./
RUN go mod download

COPY be/ ./
RUN go build -trimpath -ldflags="-s -w" -o /out/kijk .

# 3. Minimal runtime image with yt-dlp and Python 3 (for YouTube captions & auto-seeding)
FROM debian:bookworm-slim AS runtime

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl python3 \
  && curl -fsSL https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && rm -rf /var/lib/apt/lists/*

RUN useradd --system --create-home --uid 10001 kijk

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
