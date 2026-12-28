#!/bin/sh
set -eu

export BETTER_AUTH_URL="${BETTER_AUTH_URL:-${RENDER_EXTERNAL_URL:-}}"
export RELEASE_SHA="${RELEASE_SHA:-${RENDER_GIT_COMMIT:-}}"
export SEED_CANCER_DIRECTORY_ON_START=1
export SEED_PENDING_OPPORTUNITIES_ON_START=1

pnpm db:migrate:deploy
exec pnpm --filter @studepartment/web start
