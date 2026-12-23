import {current} from './offers.mjs';
import {prepare,InputError} from './domain.mjs';
import {productionStore} from './production-inbox.mjs';
import {checkGoogleIdentity} from './google-identity.mjs';
const allowed=new Set(['https://www.infinityskincareapp.com','https://infinityskincareapp.com']);
const reply=(res,n,x)=>{res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex,nofollow');return res.status(n).json(x)};
const enabled=e=>e.VERCEL_ENV==='production'&&e.INFINITY_V109_INTAKE_ENABLED==='true';
const ownerEnabled=e=>e.VERCEL_ENV==='production'&&(e.INFINITY_V109_INTAKE_ENABLED==='true'||e.INFINITY_V110_OWNER_READ_ENABLED==='true');
const receipt=/^WEB-[A-F0-9]{8}-[A-F0-9]{4}-4[A-F0-9]{3}-[89AB][A-F0-9]{3}-[A-F0-9]{12}$/;
export function submit({env=process.env,store=()=>productionStore(env)}={}) {
 return async(req,res)=>{
   if(!enabled(env))return reply(res,503,{error:'RECEIPT_UNCONFIRMED'});
   if(req.method!=='POST')return reply(res,405,{error:'METHOD_NOT_ALLOWED'});
   if(!allowed.has(req.headers.origin)||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return reply(res,403,{error:'ORIGIN_NOT_ALLOWED'});
   if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||''))return reply(res,415,{error:'JSON_REQUIRED'});
   try{
    const length=req.headers['content-length'];if(length!==undefined&&(!/^\d+$/.test(String(length))||+length>24576))return reply(res,413,{error:'BODY_TOO_LARGE'});
    if(req.body===undefined)return reply(res,400,{error:'INVALID_REQUEST'});
    const raw=typeof req.body==='string'||Buffer.isBuffer(req.body)?req.body.toString():JSON.stringify(req.body);
    if(Buffer.byteLength(raw)>24576)return reply(res,413,{error:'BODY_TOO_LARGE'});
    let input;try{input=JSON.parse(raw)}catch{return reply(res,400,{error:'INVALID_REQUEST'})}
    if(input?.info?.company==='QA SIMULATION'||input?.info?.phone==='00000000')return reply(res,400,{error:'TEST_DATA_NOT_ALLOWED'});
    const db=store(),order=prepare(input,new Date(),await current(db)),[state,ref]=await db.accept(order);
    if((state==='ACCEPTED'||state==='REPLAY')&&receipt.test(ref))return reply(res,state==='ACCEPTED'?202:200,{receiptReference:ref,status:'PENDING_OWNER_REVIEW'});
    if(state==='CONFLICT')return reply(res,409,{error:'REQUEST_CONFLICT'});
    if(state==='RATE_LIMIT')return reply(res,429,{error:'TRY_AGAIN'});
    return reply(res,503,{error:'RECEIPT_UNCONFIRMED'});
   }catch(e){return reply(res,e instanceof InputError?e.status:503,{error:e instanceof InputError?e.code:'RECEIPT_UNCONFIRMED'})}
 };
}
export function ownerList({env=process.env,store=()=>productionStore(env),verify=checkGoogleIdentity}={}) {
 return async(req,res)=>{
   if(!ownerEnabled(env))return reply(res,404,{error:'NOT_FOUND'});
   if(req.method!=='GET')return reply(res,405,{error:'METHOD_NOT_ALLOWED'});
   const h=req.headers.authorization;
   if(typeof h!=='string'||!h.startsWith('Bearer '))return reply(res,401,{error:'AUTH_REQUIRED'});
   const auth={aud:env.INFINITY_PROD_GOOGLE_AUDIENCE,sub:env.INFINITY_PROD_GOOGLE_SUBJECT};
   try{await verify(h.slice(7),auth)}catch(error){
    const aud=env.INFINITY_PRIVATE_PILOT_READ_AUDIENCE;
    if(error?.message!=='IDENTITY_CLAIMS'||!aud||aud===auth.aud)
      return reply(res,401,{error:'AUTH_REQUIRED'});
    try{await verify(h.slice(7),{aud,sub:auth.sub})}
    catch{return reply(res,401,{error:'AUTH_REQUIRED'})}
   }
   const p=new URL(req.url,'https://www.infinityskincareapp.com').searchParams;
   if([...p.keys()].some(k=>!['cursor','limit'].includes(k))||p.getAll('cursor').length>1||p.getAll('limit').length>1)return reply(res,400,{error:'INVALID_CURSOR'});
   const cursor=p.get('cursor')??'0',limit=p.get('limit')??'10';
   if(!/^\d{1,4}$/.test(cursor)||+cursor>5000||!/^\d{1,2}$/.test(limit)||+limit<1||+limit>10)return reply(res,400,{error:'INVALID_CURSOR'});
   try{return reply(res,200,{mode:'PRODUCTION_INTAKE',...(await store().list(+cursor,+limit))})}catch{return reply(res,503,{error:'INBOX_UNAVAILABLE'})}
 };
}

