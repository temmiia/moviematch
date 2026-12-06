FROM node:26-bookworm-slim AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

RUN npm install -g pnpm@12.26.0

WORKDIR /app

FROM base AS builder

COPY . .

RUN pnpm install --frozen-lockfile

RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    pnpm --filter api build

FROM builder AS migration

WORKDIR /app/apps/api

CMD ["pnpm", "db:deploy"]

FROM base AS runner

ENV NODE_ENV=production
ENV PORT=4000

COPY --from=builder --chown=node:node /app/package.json /app/package.json
COPY --from=builder --chown=node:node /app/pnpm-workspace.yaml /app/pnpm-workspace.yaml
COPY --from=builder --chown=node:node /app/node_modules /app/node_modules
COPY --from=builder --chown=node:node /app/apps/api /app/apps/api

WORKDIR /app/apps/api

USER node

EXPOSE 4000

CMD ["pnpm", "start:prod"]