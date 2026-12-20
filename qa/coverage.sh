set -e
cd backend
for stage in initial final; do
 if [ "$stage" = initial ];then export INITIAL=1;else unset INITIAL;fi
 out="../qa/evidence/$stage"
 node_modules/.bin/c8 --include=src/models/PromoCode.js --reporter=text --reporter=json --reporter=html --reports-dir="$out" node --test qa/component.mjs >"$out.txt" || { tail "$out.txt"; exit 1; }
 tail -5 "$out.txt"
done
