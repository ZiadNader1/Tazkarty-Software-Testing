set -eo pipefail
source qa/start.sh
node --test backend/qa/{component,quote}.mjs
for stage in integration system acceptance;do
 echo "=== $stage ==="
 node backend/qa/api.mjs "$stage"
done
