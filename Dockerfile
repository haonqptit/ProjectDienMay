FROM node:24.24.0-bookworm-slim AS base
WORKDIR /app
RUN npm install --global pnpm@10.34.5
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS tooling
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ENV PAYLOAD_CONFIG_PATH=src/payload.config.ts

FROM tooling AS build
RUN mkdir -p public && pnpm build

FROM node:24.24.0-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 MEDIA_DIR=/app/media NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
RUN mkdir -p /app/media && chown node:node /app/media
USER node
EXPOSE 3000
CMD ["node", "server.js"]
