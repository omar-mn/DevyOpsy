#!/usr/bin/env bash
# Creates autodeploy/prod/internal once, with random values. Nothing is printed.
set -euo pipefail
REGION=us-east-1
NAME=autodeploy/prod/internal

if aws secretsmanager describe-secret --region "$REGION" --secret-id "$NAME" >/dev/null 2>&1; then
  echo "$NAME already exists, leaving it unchanged."
  exit 0
fi

json="{"
for key in AUTH_DB_PASSWORD APP_DB_PASSWORD BUILD_DB_PASSWORD DEPLOY_DB_PASSWORD \
           BUILD_SERVICE_TOKEN DEPLOY_SERVICE_TOKEN INTERNAL_SERVICE_TOKEN \
           BUILD_SECRET_KEY DEPLOY_SECRET_KEY; do
  value=$(openssl rand -hex 32)
  json="$json\"$key\":\"$value\","
done
json="${json%,}}"

aws secretsmanager create-secret --region "$REGION" --name "$NAME" \
  --secret-string "$json" --query Name --output text
