# syntax=docker/dockerfile:1
# One image: the API serves the built web app from the same origin (docs/DEPLOYMENT.md).

FROM node:26-slim AS build
WORKDIR /app
COPY . .
# Installs every workspace (dev dependencies too, for the web build); the API's postinstall
# generates the Prisma client into apps/api/src/generated.
RUN npm ci
RUN npm run build --workspace=@frc/web
RUN npm prune --omit=dev

FROM node:26-slim
ENV NODE_ENV=production \
    API_HOST=0.0.0.0 \
    API_PORT=3000 \
    WEB_DIST_DIR=/app/apps/web/dist
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json /app/package-lock.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/packages/shared ./packages/shared
COPY --from=build --chown=node:node /app/apps/api ./apps/api
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist
COPY --from=build --chown=node:node /app/content ./content
USER node
WORKDIR /app/apps/api
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
CMD ["sh", "docker-start.sh"]
