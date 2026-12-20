source qa/start.sh
cd backend
node --input-type=module <<'JS'
import mongoose from 'mongoose'
await mongoose.connect(process.env.MONGO_URI)
await mongoose.connection.collection('events').updateOne({_id:new mongoose.Types.ObjectId('1'.repeat(24))},{$set:{title:'QA Concert'}},{upsert:true})
await mongoose.disconnect()
JS
cd ../qa/performance
mkdir -p raw
for n in 1 10 30; do
 for r in 1 2; do
 python -m locust -f locustfile.py --headless -u "$n" -r 30 -t 12s --csv "raw/u${n}_$r" >"raw/u${n}_$r.txt" 2>&1 || { tail "raw/u${n}_$r.txt"; exit 1; }
 tail -1 "raw/u${n}_${r}_stats.csv"
 done
done
