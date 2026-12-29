# Build stage
FROM node:22-bookworm-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY prisma ./prisma
COPY prisma7.config.ts tsconfig.json ./
COPY src ./src

ENV DIRECT_URL="postgresql://user:password@localhost:5432/fintrack"

RUN npx prisma generate
RUN npm run build


# Production stage
FROM node:22-bookworm-slim AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source, including generated Prisma Client
COPY --from=builder /app/src ./src

EXPOSE 5000

CMD ["npx", "tsx", "src/server.ts"]