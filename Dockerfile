# syntax=docker/dockerfile:1
# 618hub web: `nsh package --target web` builds a static site; Caddy serves it.
# Pure TSX app, so no Rust toolchain or wasm-bindgen is needed.

FROM debian:trixie-slim AS build
ARG NSH_VERSION=v0.11.0
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*
ENV PATH=/root/.nsh/bin:/root/.local/bin:$PATH
RUN curl -fsSL https://nsh.dev/install.sh | NSH_VERSION=$NSH_VERSION sh
WORKDIR /app
COPY . .
# Writes /out/<name from nsh.json>, i.e. /out/618hub
RUN nsh package --target web -o /out

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /out/618hub /srv
EXPOSE 80
