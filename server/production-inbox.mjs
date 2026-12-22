import {RecordCipher} from './crypto.mjs';
// Distinct production keyspace; no read/write to any v103 TEST keys.
const keys=['{infinity-v109-prod}:requests','{infinity-v109-prod}:queue','{infinity-v109-prod}:rate'];
export const acceptScript=`
local ht=redis.call('TYPE',KEYS[1]).ok; local lt=redis.call('TYPE',KEYS[2]).ok; local rt=redis.call('TYPE',KEYS[3]).ok
if (ht~='none' and ht~='hash') or (lt~='none' and lt~='list') or (rt~='none' and rt~='string') then return redis.error_reply('TYPE_DRIFT') end
if redis.call('HLEN',KEYS[1])~=redis.call('LLEN',KEYS[2]) then return redis.error_reply('INDEX_DRIFT') end
local old=redis.call('HGET',KEYS[1],ARGV[1])
if old then
 local x=cjson.decode(old)
 if x.digest~=ARGV[2] then return {'CONFLICT'} end
 return {'REPLAY',x.ref}
end
if redis.call('HLEN',KEYS[1])>=5000 then return {'FULL'} end
local n=redis.call('INCR',KEYS[3]); if n==1 then redis.call('EXPIRE',KEYS[3],60) end
if n>30 then return {'RATE_LIMIT'} end
redis.call('HSET',KEYS[1],ARGV[1],cjson.encode({digest=ARGV[2],ref=ARGV[3],record=ARGV[4]}))
redis.call('RPUSH',KEYS[2],ARGV[1])
return {'ACCEPTED',ARGV[3]}
`;
export const listScript=`
local n=redis.call('LLEN',KEYS[2])
if n~=redis.call('HLEN',KEYS[1]) then return redis.error_reply('INDEX_DRIFT') end
local ids=redis.call('LRANGE',KEYS[2],ARGV[1],tonumber(ARGV[1])+tonumber(ARGV[2])-1)
local out={tostring(n)}
for _,id in ipairs(ids) do
 local v=redis.call('HGET',KEYS[1],id)
 if not v then return redis.error_reply('INDEX_DRIFT') end
 table.insert(out,id);table.insert(out,v)
end
return out
`;
export class ProductionInbox {
 constructor({url,token,secret,fetchImpl=fetch}) {
   const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||!token)throw Error('CONFIG');
   this.url=url;this.token=token;this.cipher=new RecordCipher(secret);this.fetchImpl=fetchImpl;
 }
 async command(args) {
   const r=await this.fetchImpl(this.url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},body:JSON.stringify(args),signal:AbortSignal.timeout(7000)});
   if(!r.ok)throw Error('STORAGE'); const j=await r.json();if(j.error||!Object.hasOwn(j,'result'))throw Error('STORAGE');return j.result;
 }
 async accept({requestId,digest,record}) {
   return this.command(['EVAL',acceptScript,3,...keys,requestId,this.cipher.digest(digest),record.receiptReference,this.cipher.seal(requestId,record)]);
 }
 async list(cursor,limit) {
   const a=await this.command(['EVAL',listScript,2,...keys.slice(0,2),String(cursor),String(limit)]);
   if(!Array.isArray(a)||a.length%2!==1||!/^\d+$/.test(a[0]))throw Error('INDEX');
   const total=Number(a[0]);if(total>5000||cursor>total||(a.length-1)/2!==Math.min(total-cursor,limit))throw Error('INDEX');
   const orders=[],refs=new Set();
   for(let i=1;i<a.length;i+=2){const item=JSON.parse(a[i+1]),record=this.cipher.open(a[i],item.ref,item.record);if(refs.has(item.ref))throw Error('DUPLICATE');refs.add(item.ref);orders.push(record);}
   const next=cursor+orders.length;return {orders,nextCursor:next<total?next:null,total};
 }
}
export function productionStore(env=process.env) {
 if(env.VERCEL_ENV!=='production'||(env.INFINITY_V109_INTAKE_ENABLED!=='true'&&env.INFINITY_V110_OWNER_READ_ENABLED!=='true'))throw Error('DISABLED');
 return new ProductionInbox({url:env.KV_REST_API_URL,token:env.KV_REST_API_TOKEN,secret:env.INFINITY_PROD_RECORD_KEY});
}
