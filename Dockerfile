# ---------- build: все зависимости, компиляция TypeScript, Prisma Client ----------
# Этот же stage используется для миграций и seed (там нужны prisma CLI и tsx из devDependencies)
FROM node:22-slim AS build

# Prisma нужен OpenSSL, в slim-образе его нет
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY prisma ./prisma
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src
RUN npm run build


# ---------- runtime: только production-зависимости и собранный код ----------
FROM node:22-slim AS runtime

RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Сгенерированный Prisma Client и скомпилированный код берём из build-stage
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/dist ./dist
COPY prisma ./prisma

# Запускаем не от root
USER node

EXPOSE 3222
CMD ["node", "dist/server.js"]
