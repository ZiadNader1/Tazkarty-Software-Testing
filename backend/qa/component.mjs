import test from 'node:test'
import assert from 'node:assert/strict'
import Promo from '../src/models/PromoCode.js'
import Review from '../src/models/Review.js'
const id='1'.repeat(24), other='2'.repeat(24)
const sample = (changes={})=>new Promo({valid_from:new Date(0),valid_to:new Date(Date.now()+60000),...changes})
test('C01 valid promo',()=>assert.equal(sample().isValid(),true))
test('C02 unrestricted user',()=>assert.equal(sample().canBeUsedBy(id),true))
if (!process.env.INITIAL) {
  for(const [i,change] of [{is_active:false},{valid_from:new Date(Date.now()+50000)},{valid_to:new Date(0)},{used_count:100},{valid_from:null},{valid_to:null}].entries())
    test('C'+(i+3)+' '+JSON.stringify(change),()=>assert.equal(sample(change).isValid(),i>=4))
  for(const user of [id,other])test('C-allow-'+user[0],()=>assert.equal(sample({applicable_users:[id]}).canBeUsedBy(user),user===id))
  for(const [model,key,values,max] of [[Review,'rating',[0,1,2,4,5,6,2.5],5],[Promo,'discount_percentage',[0,1,2,99,100,101],100]]){
    for (const v of values)test((max===5?'R':'P')+v,()=>{
      const err=new model({[key]:v}).validateSync([key])
      assert.equal(!err,v>=1 && v<=max && Number.isInteger(v))
    })
  }
}
