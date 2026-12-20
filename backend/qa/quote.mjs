import test from 'node:test'
import assert from 'node:assert/strict'
import {quote} from '../src/utils/quote.js'
test('BDD1 Given 10000 cents When 20% off Then 8000',()=>assert.equal(quote(10000,20),8000))
test('BDD2 Given 101 cents When 50% off Then round to 51',()=>assert.equal(quote(101,50),51))
test('BDD3 Given invalid inputs When quoted Then reject',()=>{for(const args of [[-1,20],[1,101],[1,0],[1.5,20]])assert.throws(()=>quote(...args),RangeError)})
