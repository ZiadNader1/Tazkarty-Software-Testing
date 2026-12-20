source qa/start.sh
for stage in integration system acceptance;do
 echo "=== $stage ==="
 node backend/qa/api.mjs "$stage" || echo "Failed $stage"
done
