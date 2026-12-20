import test from 'node:test'
import assert from 'node:assert/strict'
import {quote} from '../src/utils/quote.js'
test('BDD1 Given 10000 cents When 20% off Then 8000',()=>assert.equal(quote(10000,20),8000))
