import mongoose from 'mongoose'
const client=new mongoose.mongo.MongoClient('mongodb://127.0.0.1:27017/?directConnection=true')
await client.connect()
const admin=client.db('admin')
const hello=()=>admin.command({hello:1})
let info=await hello()
if(!info.setName){
 if(!info.isreplicaset)throw Error('Start a dedicated test mongod with --replSet qa')
 await admin.command({replSetInitiate:{_id:'qa',members:[{_id:0,host:'127.0.0.1:27017'}]}})
}
for(let i=0;i<40;i++){
 info=await hello()
 if(info.isWritablePrimary && info.setName==='qa')break
 await new Promise(resolve=>setTimeout(resolve,500))
}
await client.close()
if(!info.isWritablePrimary || info.setName!=='qa')throw Error('Expected isolated qa primary')
