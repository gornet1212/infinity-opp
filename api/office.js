import {randomBytes, scrypt, createHash, timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {productionStore} from '../server/production-inbox.mjs';
const derive=promisify(scrypt);
const hex=s=>createHash('sha256').update(s).digest('hex');
const key='{infinity-office}:account-v1';
const limit="local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],300) end; return n";
const digest=(user,password,salt)=>derive(JSON.stringify([user,password]),salt,64,{N:32768,r:8,p:3,maxmem:67108864});
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 const deny=(status=401)=>res.status(status).json({ok:false});
 if(req.method!=='POST') return deny(405);
 if(!['www.infinityskincareapp.com','infinityskincareapp.com'].includes(req.headers.host)||req.headers.origin!=='https://'+req.headers.host||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return deny(403);
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')||Number(req.headers['content-length'])>4096)return deny(400);
 try{
  const {user,password,setup}=req.body||{};
  if(typeof user!=='string'||!user.trim()||user.length>64||typeof password!=='string'||password.length<15||password.length>256)return deny();
  const db=productionStore();
  const ip=String(req.headers['x-real-ip']||'unknown');
  const n=await db.command(['EVAL',limit,1,'{infinity-office}:rate:'+hex(ip)]);
  if(!Number.isInteger(n)||n>10)return deny(429);
  if(setup!==undefined){
   const [expected,expires]=(process.env.OFFICE_ENROLL_V1||'').split('.');
   if(typeof setup!=='string'||!/^[a-f0-9]{64}$/.test(setup)||hex(setup)!==expected||!(Date.now()<Number(expires)))return deny(403);
   const salt=randomBytes(24).toString('hex');
   const hash=(await digest(user,password,salt)).toString('hex');
   if(await db.command(['SET',key,salt+':'+hash,'NX'])!=='OK')return deny(409);
   return res.status(200).json({created:true});
  }
  const saved=await db.command(['GET',key]);
  const [salt,hash]=String(saved||'').split(':');
  if(!/^[a-f0-9]{48}$/.test(salt)||!/^[a-f0-9]{128}$/.test(hash)||!timingSafeEqual(await digest(user,password,salt),Buffer.from(hash,'hex')))return deny();
  return res.status(200).json({next:'https://script.google.com/a/macros/infinityskincareapp.com/s/AKfycbzBFCG8P7uOBBTXWJ9oLgvpurnuv0jkprb-i4Cnr6D3-mHERsnRjmQCvRJY5Ha7fGiI/exec'});
 }catch{return deny(503)}
}
