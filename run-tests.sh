#!/usr/bin/env bash
# One command for the whole CSC411 suite, from a fresh clone.
#
#   npm test        (or: bash run-tests.sh)
#
# It does what the CI workflow does, in the same order: installs the backend and
# the test workspace, links the backend runtime modules into the test workspace,
# installs TypeScript and builds the client logic the component cases import,
# then runs every Jest project - component, integration, system, acceptance and
# the three BDD scenarios.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

echo "== [1/5] backend dependencies"
(cd backend && (npm ci --no-audit --no-fund || npm install --no-audit --no-fund))

echo "== [2/5] test dependencies"
(cd testing && (npm ci --no-audit --no-fund || npm install --no-audit --no-fund))

echo "== [3/5] link backend runtime modules into testing/"
cd testing
for p in mongoose express bcryptjs jsonwebtoken cors qrcode stripe socket.io \
         node-cron uuid dotenv multer express-rate-limit nodemailer openai; do
  [ -e "node_modules/$p" ] || ln -sfn "../../backend/node_modules/$p" "node_modules/$p"
done
cd "$ROOT"

echo "== [4/5] client logic the component cases import"
npm install --no-save --no-audit --no-fund typescript@5
mkdir -p Frontend/tazkarty-frontend/node_modules
ln -sfn ../../../node_modules/typescript Frontend/tazkarty-frontend/node_modules/typescript
(cd testing && node tools-build-client-logic.mjs)

echo "== [5/5] the suite: component, integration, system, acceptance, bdd"
cd testing
NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand "$@"
