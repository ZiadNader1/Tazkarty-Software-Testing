import {test,before,after,beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import Seat from '../src/models/Seat.js'
import Promo from '../src/models/PromoCode.js'
import Review from '../src/models/Review.js'
const uri='mongodb://127.0.0.1:27017/tazkarty_qa'
assert.equal(process.env.MONGO_URI,uri)
const [event,show,seat,a,b,absent]=[1,2,3,4,5,6].map(i=>String(i).repeat(24))
const oid=x=>new mongoose.Types.ObjectId(x)
const db=mongoose.connection
before(async()=>{await mongoose.connect(uri)})
after(async()=>{await mongoose.disconnect()})
beforeEach(async()=>{
  for(const name of ['events','shows','seats','users','promocodes','reviews','tickets','payments','notifications'])await db.collection(name).deleteMany({})
  await db.collection('users').insertMany([a,b].map(x=>({_id:oid(x),email:x+'@example.invalid',phone:x,name:'QA'+x[0],role:'user'})))
  await db.collection('events').insertOne({_id:oid(event),title:'QA Concert'})
  await db.collection('shows').insertOne({_id:oid(show),event_id:oid(event),price:100,start_time:new Date(Date.now()+172800000)})
  await Seat.create({_id:seat,show_id:show,row:1,column:1,row_label:'A',seat_label:'A1'})
  await Promo.create({code:'SAVE',discount_percentage:20,valid_from:new Date(0),valid_to:new Date(Date.now()+3600000)})
})
async function http(path,body,user,method=body?'POST':'GET'){
  const headers={'Content-Type':'application/json'}
  if(user)headers.Authorization='Bearer '+jwt.sign({id:user},process.env.JWT_SECRET,{expiresIn:'5m'})
  const r=await fetch('http://127.0.0.1:5000/api/'+path,{method,headers,body:JSON.stringify(body)})
  const data=await r.json()
  console.log(method,path,r.status,JSON.stringify(data).slice(0,270))
  return {status:r.status,data}
}
const available=async()=>{const r=await http('seat-lock/available/'+show);assert.equal(r.status,200);return r.data.map(s=>s._id)}
const hold=user=>http('seat-lock/lock',{seatIds:[seat]},user)
const release=()=>http('seat-lock/unlock',{seatIds:[seat]},a)
const apply=(code='SAVE',extra={},user=a)=>http('promocodes/apply',{code,...extra},user)
const review=rating=>http('reviews',{rating,user_id:a,event_id:event},a)
const change=patch=>Promo.updateOne({code:'SAVE'},patch)
const clientError=r=>assert.ok(r.status>=400 && r.status<500,'Expected 4xx, received '+r.status)
const cases={
 integration:{
 'I1 hold persisted':async()=>{assert.equal((await hold(a)).status,200);assert.equal(String((await Seat.findById(seat)).locked_by),a)},
 'I2 active lock excluded':async()=>{await hold(a);assert.deepEqual(await available(),[])},
 'I3 expired hold released':async()=>{await Seat.updateOne({_id:seat},{status:'locked',locked_by:a,locked_until:new Date(0)});assert.deepEqual(await available(),[seat]);assert.equal((await Seat.findById(seat)).locked_by,null)},
 'I4 booked unavailable':async()=>{await Seat.updateOne({_id:seat},{status:'booked'});assert.deepEqual(await available(),[]);clientError(await hold(a))},
 'I5 invalid review creation':async()=>{clientError(await review(6));assert.equal(await Review.countDocuments(),0)},
 'I6 invalid edit rollback':async()=>{const id=(await review(3)).data._id;clientError(await http('reviews/'+id,{rating:6},a,'PUT'));assert.equal((await Review.findById(id)).rating,3)},
 'I7 restricted customer':async()=>{await change({applicable_users:[a]});assert.equal((await apply()).status,200);clientError(await apply('SAVE',{},b))},
 'I8 future promotion':async()=>{await change({valid_from:new Date(Date.now()+60000)});clientError(await apply())}
 },
 system:{
 'S6 pending to booked to refunded':async()=>{
    const r=await http('bookings',{show_id:show,seatIds:[seat],promoCode:'SAVE'},a)
    assert.equal(r.status,201)
    assert.equal(r.data.ticket.status,'pending')
    assert.equal(r.data.ticket.total_price,80)
    const ticketId=r.data.ticket._id
    const confirmed=await http('bookings/confirm',{ticketId,transaction_id:'LOCAL-SIMULATION'},a)
    assert.equal(confirmed.data.ticket.status,'booked')
    assert.deepEqual(await available(),[])
    const refund=await http('bookings/cancel',{ticketId},a)
    assert.equal(refund.data.ticket.status,'refunded')
    assert.deepEqual(await available(),[seat])
 },
 'S7 cancel pending':async()=>{
    const r=await http('bookings',{show_id:show,seatIds:[seat]},a)
    assert.equal(r.data.ticket.status,'pending')
    const cancelled=await http('bookings/cancel',{ticketId:r.data.ticket._id},a)
    assert.equal(cancelled.data.ticket.status,'cancelled')
    assert.deepEqual(await available(),[seat])
 },
 'S1 catalog':async()=>{assert.equal((await http('events/'+event)).data.title,'QA Concert');assert.equal((await http('events/'+absent)).status,404)},
 'S2 guest':async()=>{assert.equal((await hold()).status,401);assert.deepEqual(await available(),[seat])},
 'S3 double selection':async()=>{assert.equal((await hold(a)).status,200);clientError(await hold(b));assert.equal((await release()).status,200);assert.deepEqual(await available(),[seat])},
 'S4 review lifecycle':async()=>{const r=await review(1);assert.equal(r.status,201);const path='reviews/'+r.data._id;assert.equal((await http(path,{rating:5},a,'PUT')).status,200);assert.equal((await http(path)).data.rating,5);assert.equal((await http(path,undefined,a,'DELETE')).status,200);assert.equal((await http(path)).status,404)},
 'S5 unknown offer':async()=>{assert.equal((await apply('UNKNOWN')).status,404)}
 },
 acceptance:{
 'A4 Given SAVE When quoting 10000 Then pay 8000':async()=>assert.equal((await apply('SAVE',{subtotal_cents:10000})).data.total_cents,8000),
 'A5 Given half off When quoting 101 Then pay 51':async()=>{await change({discount_percentage:50});assert.equal((await apply('SAVE',{subtotal_cents:101})).data.total_cents,51)},
 'A6 Given negative amount When quoting Then reject':async()=>assert.equal((await apply('SAVE',{subtotal_cents:-1})).status,400),
 'A1 Given a concert When I select its available seat Then I receive a hold deadline':async()=>{assert.equal((await http('events/'+event)).data.title,'QA Concert');assert.deepEqual(await available(),[seat]);assert.ok(Date.parse((await hold(a)).data.lock_expires)>Date.now())},
 'A2 Given my hold When released Then another fan can reserve':async()=>{assert.equal((await hold(a)).status,200);assert.equal((await release()).status,200);assert.deepEqual(await available(),[seat]);assert.equal((await hold(b)).status,200)},
 'A3 Given a promotion When it expires Then the previous discount is unavailable':async()=>{assert.equal((await apply()).data.discount_percentage,20);await change({valid_to:new Date(0)});clientError(await apply())}
 }}
for(let n=0;n<8;n++){
 const bits=n.toString(2).padStart(3,'0')
 cases.integration['D'+bits]=async()=>{
   await change({is_active:Boolean(n&4),valid_to:new Date(n&2?Date.now()+60000:0),used_count:n&1?0:100})
   const r=await apply()
   if(n===7)assert.equal(r.data.discount_percentage,20)
   else clientError(r)
 }
}
for(const [name,fn] of Object.entries(cases[process.argv[2]]))test(name,fn)
