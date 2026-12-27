#!/bin/bash
# Разворачивает / обновляет API на EC2. Запускается на сервере (через SSM Run Command):
#   bash server-deploy.sh <deploy-bucket> [--seed]
#
# 1. Скачивает архив с кодом из S3
# 2. Достаёт секреты из SSM Parameter Store и собирает .env.docker
# 3. Пересобирает и перезапускает контейнеры (миграции применяются автоматически сервисом migrate)
# 4. С флагом --seed — заполняет базу демо-данными
set -euo pipefail

BUCKET="$1"
SEED="${2:-}"
REGION="eu-north-1"
APP_DIR="/opt/my-songs/app"

aws s3 cp "s3://${BUCKET}/backend.tgz" /tmp/backend.tgz --region "$REGION" --only-show-errors
rm -rf "$APP_DIR" && mkdir -p "$APP_DIR"
tar -xzf /tmp/backend.tgz -C "$APP_DIR"

param() {
  aws ssm get-parameter --region "$REGION" --name "/my-songs/$1" --with-decryption --query Parameter.Value --output text
}

umask 077
cat > "$APP_DIR/.env.docker" <<ENV
POSTGRES_USER=my_songs
POSTGRES_PASSWORD=$(param POSTGRES_PASSWORD)
POSTGRES_DB=my_songs
JWT_SECRET=$(param JWT_SECRET)
JWT_REFRESH_SECRET=$(param JWT_REFRESH_SECRET)
SEED_ADMIN_PASSWORD=$(param SEED_ADMIN_PASSWORD)
API_PORT=80
TRUST_PROXY=1
LOG_LEVEL=info
ENV

cd "$APP_DIR"
docker compose --env-file .env.docker up -d --build --remove-orphans

if [ "$SEED" = "--seed" ]; then
  docker compose --env-file .env.docker run --rm tools npm run db:seed
fi

# Убираем старые образы, чтобы не забивать диск
docker image prune -f >/dev/null
docker compose --env-file .env.docker ps
