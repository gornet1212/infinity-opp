import {randomUUID} from 'node:crypto';
import {submitHandler,exportHandler} from '../server/handlers.mjs';
import {inboxFromEnv} from '../server/inbox.mjs';
export default async function(req,res){
 res.setHeader('Cache-Control','no-store');
 if(process.env.VERCEL_ENV!=='preview'||process.env.INTAKE_ENABLED!=='true'||req.method!=='GET')return res.status(404).end();
 let stage='config';
 try{
  const env=process.env, origin='https://'+env.VERCEL_URL;
  const store=inboxFromEnv(env), body={requestId:randomUUID(), info:{company:'QA SIMULATION',contact:'Synthetic Test',phone:'00000000',address:'TEST ONLY',note:''},lines:[{sku:'PM-001',qty:20}],expectedTotal:26000};
  async function call(h,body,{method='POST',headers={},url='/api/order-requests'}={}){
   const r={};const rr={setHeader(){},status(v){r.status=v;return this},json(v){r.body=v;return this}};
   await h({method,url,headers:{origin,'content-type':'application/json',...headers},body},rr);return r;
  }
  stage='submit';const h=submitHandler();const result=await Promise.all([call(h,body),call(h,body),call(h,body)]);
  const ref=result[0].body?.receiptReference;
  stage='conflict';const conflict=await call(h,{...body,lines:[{sku:'PM-001',qty:1}],expectedTotal:11200});
  stage='raw';const raw=await store.command(['HGET','{intake-v103-preview}:requests',body.requestId]);const stored=JSON.parse(raw);
  const ciphertext=JSON.parse(stored.record);const encrypted=ciphertext.v===1&&!!ciphertext.tag&&!!ciphertext.data&&!raw.includes('Synthetic Test')&&!raw.includes('00000000');
  stage='private export';const eh=exportHandler();const unauth=await call(eh,null,{method:'GET',url:'/api/owner-inbox'});const auth=await call(eh,null,{method:'GET',url:'/api/owner-inbox',headers:{authorization:'Bearer '+env.INTAKE_OWNER_EXPORT_TOKEN}});
  const match=auth.body?.orders?.filter(r=>r.receiptReference===ref)||[];
  const results={accepted:result.filter(r=>r.status===202).length,replayed:result.filter(r=>r.status===200).length,oneReference:!!ref&&result.every(r=>r.body?.receiptReference===ref),conflict:conflict.status===409,encrypted,privateDenied:unauth.status===401,privateRead:auth.status===200&&match.length===1&&match[0].quote.total===26000,syntheticOnly:true};
  const ok=results.accepted===1&&results.replayed===2&&results.oneReference&&results.conflict&&results.encrypted&&results.privateDenied&&results.privateRead;
  return res.status(ok?200:500).json({ok,...results});
 }catch{return res.status(503).json({ok:false,stage})}
}
