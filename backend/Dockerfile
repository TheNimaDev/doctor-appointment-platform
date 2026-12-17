FROM node:24-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --prefer-offline --no-audit --no-fund

COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
COPY db ./db
COPY scripts ./scripts
RUN npm run build
RUN --mount=type=cache,target=/root/.npm npm prune --omit=dev --offline --ignore-scripts --no-audit --no-fund

FROM node:24-bookworm-slim
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY public ./public
COPY scripts/docker-start.sh ./docker-start.sh

USER node
CMD ["sh", "./docker-start.sh"]
