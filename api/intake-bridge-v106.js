import {checkGoogleIdentity} from '../server/google-identity.mjs';
import {inboxFromEnv} from '../server/inbox.mjs';
const reference='WEB-818DCCF8-5905-4F41-A290-FCFC64CA7E92';
export default async function(req,res){
 res.setHeader('X-Infinity-Bridge','v106');res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Robots-Tag','noindex,nofollow');
 const e=process.env;
 if(e.VERCEL_ENV!=='preview'||e.INTAKE_ENABLED!=='true'||e.V106_IDENTITY_BRIDGE_ENABLED!=='true'||!Number.isFinite(Date.parse(e.V106_IDENTITY_BRIDGE_EXPIRY||''))||Date.now()>=Date.parse(e.V106_IDENTITY_BRIDGE_EXPIRY))return res.status(404).end();
 if(req.method!=='GET')return res.status(405).end();
 const auth=req.headers.authorization;
 if(typeof auth!=='string'||!auth.startsWith('Bearer '))return res.status(401).json({code:'APP_IDENTITY_REQUIRED'});
 try{await checkGoogleIdentity(auth.slice(7),{aud:e.V106_GOOGLE_AUDIENCE,sub:e.V106_GOOGLE_SUBJECT});}
 catch{return res.status(401).json({code:'APP_IDENTITY_REJECTED'});}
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
