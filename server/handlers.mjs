import {createHash,timingSafeEqual} from 'node:crypto';
import {prepare,InputError} from './domain.mjs';
import {inboxFromEnv} from './inbox.mjs';
const maxBytes=24*1024;
function response(res,status,data){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Robots-Tag','noindex, nofollow');
 res.status(status).json(data);
}
async function readBody(req){
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))throw new InputError('JSON_REQUIRED',415);
 const len=req.headers['content-length'];
 if(len!==undefined&&(!/^\d+$/.test(String(len))||Number(len)>maxBytes))throw new InputError('BODY_TOO_LARGE',413);
 if(req.body!==undefined){
   if(Buffer.isBuffer(req.body)||typeof req.body==='string'){
     if(Buffer.byteLength(req.body)>maxBytes)throw new InputError('BODY_TOO_LARGE',413);
     try{return JSON.parse(req.body.toString())}catch{throw new InputError('INVALID_REQUEST')}
   }
   if(Buffer.byteLength(JSON.stringify(req.body))>maxBytes)throw new InputError('BODY_TOO_LARGE',413);
   return req.body;
 }
 const chunks=[];let bytes=0;
 for await(const chunk of req){bytes+=Buffer.byteLength(chunk);if(bytes>maxBytes)throw new InputError('BODY_TOO_LARGE',413);chunks.push(Buffer.from(chunk))}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new InputError('INVALID_REQUEST')}
}
const generic=(res)=>response(res,503,{error:'RECEIPT_UNCONFIRMED'});
const allowedOrigins=env=>String(env.VERCEL_URL?'https://'+env.VERCEL_URL:env.INTAKE_ALLOWED_ORIGINS||'').split(',').filter(s=>/^https:\/\/[a-z0-9.-]+$/i.test(s));
export function submitHandler({env=process.env,storeFactory=()=>inboxFromEnv(env)}={}){
 return async function(req,res){
   if(env.VERCEL_ENV!=='preview')return response(res,404,{error:'NOT_FOUND'});
   if(req.method!=='POST'){res.setHeader('Allow','POST');return response(res,405,{error:'METHOD_NOT_ALLOWED'})}
   const origin=req.headers.origin;
   if(typeof origin!=='string'||!allowedOrigins(env).includes(origin)||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return response(res,403,{error:'ORIGIN_NOT_ALLOWED'});
   try{
     const input=await readBody(req);
     if(input?.info?.company!=='QA SIMULATION'||input.info.contact!=='Synthetic Test'||input.info.phone!=='00000000'||input.info.address!=='TEST ONLY'||input.info.note!=='')return response(res,400,{error:'SYNTHETIC_ONLY'});
     const order=prepare(input);
     if(env.INTAKE_ENABLED!=='true')return generic(res);
     const result=await storeFactory().accept(order);
     const [state,ref]=result;
     if(state==='ACCEPTED'||state==='REPLAY'){
       if(typeof ref!=='string'||!/^WEB-[A-F0-9-]{36}$/.test(ref))return generic(res);
       return response(res,state==='ACCEPTED'?202:200,{receiptReference:ref,status:'PENDING_OWNER_REVIEW'});
     }
     if(state==='CONFLICT')return response(res,409,{error:'REQUEST_CONFLICT'});
     if(state==='RATE_LIMIT')return response(res,429,{error:'TRY_AGAIN'});
     return generic(res);
   }catch(e){
     if(e instanceof InputError)return response(res,e.status,{error:e.code});
     return generic(res); // Never expose PII, credentials, provider errors or stack traces.
   }
 }
}
function matches(a,b){return timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest())}
export function exportHandler({env=process.env,storeFactory=()=>inboxFromEnv(env)}={}){
 return async function(req,res){
   if(env.VERCEL_ENV!=='preview')return response(res,404,{error:'NOT_FOUND'});
   if(req.method!=='GET'){res.setHeader('Allow','GET');return response(res,405,{error:'METHOD_NOT_ALLOWED'})}
   const token=env.INTAKE_OWNER_EXPORT_TOKEN;
   if(typeof token!=='string'||token.length<43||typeof req.headers.authorization!=='string'||!matches(req.headers.authorization,'Bearer '+token))return response(res,401,{error:'AUTH_REQUIRED'});
   if(env.INTAKE_ENABLED!=='true')return generic(res);
   const params=new URL(req.url,'https://localhost').searchParams;
   if([...params.keys()].some(k=>!['cursor','limit'].includes(k))||params.getAll('cursor').length>1||params.getAll('limit').length>1)return response(res,400,{error:'INVALID_CURSOR'});
   const start=params.get('cursor')??'0',limit=params.get('limit')??'50';
   if(!/^\d{1,20}$/.test(start)||!/^\d{1,3}$/.test(limit)||+limit<1||+limit>100)return response(res,400,{error:'INVALID_CURSOR'});
   try{const page=await storeFactory().list(start,+limit);return response(res,200,page);}catch{return generic(res)}
 }
}
