#!/bin/bash
# Выкатывает текущую версию бэкенда на EC2. Запускается локально (Git Bash / Linux / macOS),
# нужен настроенный AWS CLI (aws login).
#
#   bash deploy/deploy-backend.sh           # обновить код
#   bash deploy/deploy-backend.sh --seed    # + заполнить базу демо-данными (первый деплой)
#
# Что происходит:
#   1. Код упаковывается в архив и загружается в приватный S3-бакет
#   2. Через SSM Run Command (без SSH) на сервере запускается deploy/server-deploy.sh
set -euo pipefail
export MSYS_NO_PATHCONV=1   # Git Bash на Windows не должен превращать /opt/... в C:/...

REGION="eu-north-1"
DEPLOY_BUCKET="my-songs-deploy-755376534970"
INSTANCE_ID="i-0ab5b04550da750e1"
SEED="${1:-}"

cd "$(dirname "$0")/.."

ARCHIVE="backend.tgz"
tar --exclude=node_modules --exclude=dist --exclude=.git --exclude=.env --exclude=.env.docker \
    --exclude="$ARCHIVE" -czf "../$ARCHIVE" .
aws s3 cp "../$ARCHIVE" "s3://$DEPLOY_BUCKET/$ARCHIVE" --region "$REGION" --only-show-errors
rm "../$ARCHIVE"
echo "Archive uploaded to s3://$DEPLOY_BUCKET/$ARCHIVE"

REMOTE="set -e; aws s3 cp s3://$DEPLOY_BUCKET/$ARCHIVE /tmp/b.tgz --region $REGION --only-show-errors; \
tar -xzf /tmp/b.tgz -O ./deploy/server-deploy.sh > /tmp/server-deploy.sh; \
bash /tmp/server-deploy.sh $DEPLOY_BUCKET $SEED 2>&1 | tail -20"

COMMAND_ID=$(aws ssm send-command --region "$REGION" --instance-ids "$INSTANCE_ID" \
  --document-name AWS-RunShellScript \
  --parameters "$(node -e 'console.log(JSON.stringify({commands:[process.argv[1]],executionTimeout:["1500"]}))' "$REMOTE")" \
  --query Command.CommandId --output text)
echo "SSM command $COMMAND_ID sent, waiting..."

while :; do
  STATUS=$(aws ssm get-command-invocation --region "$REGION" --command-id "$COMMAND_ID" --instance-id "$INSTANCE_ID" --query Status --output text 2>/dev/null || true)
  case "$STATUS" in Success|Failed|Cancelled|TimedOut) break;; esac
  sleep 10
done

PYTHONUTF8=1 aws ssm get-command-invocation --region "$REGION" --command-id "$COMMAND_ID" --instance-id "$INSTANCE_ID" \
  --query StandardOutputContent --output text
echo "Deploy status: $STATUS"
[ "$STATUS" = "Success" ]
