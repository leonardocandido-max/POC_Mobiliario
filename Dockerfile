# Copyright 2026 Google LLC
# SPDX-License-Identifier: Apache-2.0

# Stage 1: Build Vite frontend and bundle Express/TypeScript server
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html tsconfig.json vite.config.ts server.ts ./
COPY firebase-applet-config.json ./firebase-applet-config.json
COPY public ./public
COPY src ./src

RUN npm run build

# Stage 2: Minimal production runtime
FROM node:20-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package.json ./
COPY --from=builder /app/dist ./dist
COPY public ./public
COPY data ./data
COPY firebase-applet-config.json ./firebase-applet-config.json

RUN mkdir -p /app/uploads

EXPOSE 8080

CMD ["node", "dist/server.cjs"]
