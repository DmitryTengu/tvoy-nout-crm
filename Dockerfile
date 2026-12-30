FROM node:24-bookworm-slim AS base
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit
COPY src ./src

FROM base AS api
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --no-audit --ignore-scripts
COPY --chown=node:node server/ ./
RUN npm run build && chmod -R a+rX dist
USER node
CMD ["npm","start"]

FROM base AS ui
COPY index.html tsconfig*.json vite.config.ts ./
COPY public ./public
RUN VITE_MODE=server npm run build

FROM nginx:stable-alpine AS web
COPY scripts/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=ui /app/dist /usr/share/nginx/html
