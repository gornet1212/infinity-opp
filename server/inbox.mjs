import {RecordCipher} from './crypto.mjs';
// Dedicated intake-only Redis REST service. No production sheet, owner OAuth, or invoice API access.
// Keys share a Redis hash tag for atomic evaluation. Do not share database credentials with other workloads.
const keys=['{intake-v103-preview}:requests','{intake-v103-preview}:rate'];
export const acceptScript=`
local previous=redis.call('HGET', KEYS[1], ARGV[1])
if previous then
  local item=cjson.decode(previous)
  if item.digest~=ARGV[2] then return {'CONFLICT'} end
  return {'REPLAY',item.ref}
end
if redis.call('HLEN',KEYS[1])>=5000 then return {'FULL'} end
local count=redis.call('INCR',KEYS[2])
if count==1 then redis.call('EXPIRE',KEYS[2],60) end
if count>60 then return {'RATE_LIMIT'} end
redis.call('HSET',KEYS[1],ARGV[1],cjson.encode({digest=ARGV[2],ref=ARGV[3],record=ARGV[4]}))
return {'ACCEPTED',ARGV[3]}
`;
export class RedisInbox{
 constructor({url,token,secret,fetchImpl=fetch}){
   if(!url||!token||new URL(url).protocol!=='https:'||new URL(url).username||new URL(url).password)throw Error('INBOX_NOT_CONFIGURED');
   this.cipher=new RecordCipher(secret);this.url=url;this.token=token;this.fetchImpl=fetchImpl;
 }
 async command(command){
   const res=await this.fetchImpl(this.url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+this.token,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(7000)});
   if(!res.ok)throw Error('INBOX_UNAVAILABLE');
   const answer=await res.json();
   if(answer.error||!Object.hasOwn(answer,'result'))throw Error('INBOX_UNAVAILABLE');
   return answer.result;
 }
 async accept({requestId,digest,record}){
   return this.command(['EVAL',acceptScript,2,...keys,requestId,this.cipher.digest(digest),record.receiptReference,this.cipher.seal(requestId,record)]);
 }
 async list(start,limit){
   const result=await this.command(['HSCAN',keys[0],start,'COUNT',limit]);
   if(!Array.isArray(result)||!Array.isArray(result[1]))throw Error('INBOX_UNAVAILABLE');
   const orders=[];for(let i=0;i<result[1].length;i+=2){const item=JSON.parse(result[1][i+1]);orders.push(this.cipher.open(result[1][i],item.ref,item.record));}
   return {orders,nextCursor:String(result[0])==='0'?null:String(result[0])};
 }
}
export function inboxFromEnv(env=process.env){
 if(env.VERCEL_ENV!=='preview'||env.INTAKE_ENABLED!=='true')throw Error('INBOX_NOT_ENABLED');
 return new RedisInbox({url:env.KV_REST_API_URL,token:env.KV_REST_API_TOKEN,secret:env.INTAKE_RECORD_KEY});
}
