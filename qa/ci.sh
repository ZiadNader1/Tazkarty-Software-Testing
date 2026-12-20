#!/usr/bin/env bash
set -euo pipefail
echo 'INSTALL'
npm ci --prefix backend --ignore-scripts --no-audit --no-fund
echo 'STATIC'
bash qa/static.sh
if [[ ${CONTROLLED_FAILURE:-0} = 1 ]];then
 echo 'Intentional wrong expectation: 20% off 100 should not equal 81'
 node --input-type=module -e "import {quote} from './backend/src/utils/quote.js';import assert from 'node:assert/strict';assert.equal(quote(100,20),81)"
fi
echo 'FUNCTIONAL'
bash qa/run.sh
echo 'COVERAGE'
bash qa/coverage.sh
echo 'PIPELINE PASSED'
