set -eu
export MONGO_URI=mongodb://127.0.0.1:27017/tazkarty_qa
export JWT_SECRET=$(node -p "require('crypto').randomBytes(32).toString('hex')")
export STRIPE_SECRET_KEY=sk_test_local_placeholder NODE_ENV=test PORT=5000 FRONTEND_URL=http://localhost:4200
if curl -s -o /dev/null http://127.0.0.1:5000; then echo 'Port 5000 busy'; exit 1; fi
node backend/qa/replica.mjs
node backend/server.js >qa/evidence/api.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..45}; do
 if curl -fsS http://127.0.0.1:5000/ >qa/evidence/health.txt 2>/dev/null; then break; fi
 sleep 1
done
kill -0 "$pid"
test -s qa/evidence/health.txt
