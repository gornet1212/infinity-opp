import {createHash,timingSafeEqual} from 'node:crypto';
import {inboxFromEnv} from '../server/inbox.mjs';
const reference='WEB-818DCCF8-5905-4F41-A290-FCFC64CA7E92';
export default async function(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex,nofollow');
 const e=process.env, expiry=Date.parse(e.V104_TEST_BRIDGE_EXPIRY||'');
 if(e.VERCEL_ENV!=='preview'||e.INTAKE_ENABLED!=='true'||!Number.isFinite(expiry)||Date.now()>=expiry)return res.status(404).end();
 if(req.method!=='GET')return res.status(405).end();
 const hash=e.V104_TEST_BRIDGE_TOKEN_HASH,auth=req.headers.authorization;
 if(!/^[0-9a-f]{64}$/.test(hash||'')||typeof auth!=='string'||!/^Bearer [A-Za-z0-9_-]{43}$/.test(auth)||!timingSafeEqual(Buffer.from(hash,'hex'),createHash('sha256').update(auth.slice(7)).digest()))return res.status(401).end();
 try{
   const port=inboxFromEnv(e);let cursor='0',record=null;
   for(let i=0;i<20;i++){
     const p=await port.list(cursor,100);
     for(const r of p.orders)if(r.receiptReference===reference){if(record&&JSON.stringify(record)!==JSON.stringify(r))throw Error('CONFLICT');record=r}
     if(!p.nextCursor)break;cursor=p.nextCursor;if(i===19)throw Error('LIMIT');
   }
   if(!record||record.info.company!=='QA SIMULATION'||record.info.contact!=='Synthetic Test'||record.info.phone!=='00000000'||record.info.address!=='TEST ONLY'||record.info.note!==''||record.state!=='PENDING_OWNER_REVIEW'||record.lines.length!==1||record.lines[0].sku!=='PM-001'||record.lines[0].qty!==1||record.quote.total!==12400)return res.status(404).end();
   return res.status(200).json({mode:'TEST_ONLY',formalIssuanceEnabled:false,record});
 }catch{return res.status(503).end()}
}
