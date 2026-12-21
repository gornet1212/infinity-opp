import {randomUUID} from 'node:crypto';
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(process.env.VERCEL_ENV!=='preview') return res.status(404).end();
  // This deployment is Vercel-authenticated and preview-only. Fixed synthetic values; no customer data.
  if(req.method!=='GET') return res.status(405).end();
  const url=process.env.KV_REST_API_URL, token=process.env.KV_REST_API_TOKEN;
  if(!url||!token) return res.status(503).json({ok:false,stage:'missing_preview_config'});
  const key='{infinity-v101-synthetic}:'+randomUUID(), script="local prev=redis.call('GET',KEYS[1]); if prev then if prev==ARGV[1] then return 'REPLAY' else return 'CONFLICT' end end; redis.call('SET',KEYS[1],ARGV[1],'EX',3600);return 'ACCEPTED'";
  async function run(cmd){const r=await fetch(url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(cmd),signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('provider request failed');const x=await r.json();if(x.error||!Object.hasOwn(x,'result'))throw Error('provider response failed');return x.result}
  let stage='atomic_parallel';
  try{
    const a=await Promise.all(Array.from({length:6},()=>run(['EVAL',script,1,key,'TEST_ONLY'])));
    stage='conflict';const conflict=await run(['EVAL',script,1,key,'SYNTHETIC_DIFFERENT']);
    stage='readback';const read=await run(['GET',key]);const replay=await run(['EVAL',script,1,key,'TEST_ONLY']);
    const pass=a.filter(v=>v==='ACCEPTED').length===1&&a.filter(v=>v==='REPLAY').length===5&&conflict==='CONFLICT'&&read==='TEST_ONLY'&&replay==='REPLAY';
    return res.status(pass?200:500).json({ok:pass,parallelAccepted:a.filter(v=>v==='ACCEPTED').length,parallelReplayed:a.filter(v=>v==='REPLAY').length,conflictBlocked:conflict==='CONFLICT',durableRead:read==='TEST_ONLY',retryReplayed:replay==='REPLAY',syntheticOnly:true,automaticExpirySeconds:3600});
  }catch(e){return res.status(503).json({ok:false,stage})}
}
