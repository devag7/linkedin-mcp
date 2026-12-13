# Experimental Linux recipe. Not a verified deployment/first-login path.
FROM node:22-bookworm-slim AS builder
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@10.34.9 && pnpm install --frozen-lockfile
COPY tsconfig.json ./
COPY scripts/build.mjs ./scripts/
COPY src/ ./src/
RUN pnpm run build

FROM node:22-bookworm-slim
WORKDIR /app
# tini runs as PID 1 so Chrome child processes that outlive their parent are
# reaped instead of piling up as zombies. Debian bookworm installs /usr/bin/tini.
RUN apt-get update && apt-get install -y --no-install-recommends tini \
 && rm -rf /var/lib/apt/lists/*
COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm@10.34.9 && pnpm install --frozen-lockfile --prod \
 && pnpm exec patchright install --with-deps chrome && pnpm store prune && npm cache clean --force
COPY --from=builder /app/dist ./dist
COPY LICENSE README.md ./
USER node
ENV TRANSPORT=stdio LOG_LEVEL=info LINKEDIN_ENABLE_WRITES=false
ENTRYPOINT ["/usr/bin/tini", "--", "node", "dist/index.js"]
