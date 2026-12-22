// Candidate: strict Google ID-token verification, independent of Vercel Deployment Protection.
import {createPublicKey,verify} from 'node:crypto';
const ISSUER='https://accounts.google.com';
const JWKS='https://www.googleapis.com/oauth2/v3/certs';
const parse=s=>JSON.parse(Buffer.from(s,'base64url').toString('utf8'));
let cached;
async function googleKeys(fetchImpl=fetch) {
  if(cached && cached.until>Date.now())return cached.keys;
  const r=await fetchImpl(JWKS,{redirect:'error',signal:AbortSignal.timeout(5000)});
  if(!r.ok)throw Error('IDENTITY_KEYS_UNAVAILABLE');
  const j=await r.json();
  if(!Array.isArray(j.keys)||j.keys.length>32)throw Error('IDENTITY_KEYS_INVALID');
  cached={keys:j.keys,until:Date.now()+120000};return cached.keys;
}
export async function checkGoogleIdentity(token,{aud,sub,now=Math.floor(Date.now()/1000),keys}={}) {
  if(typeof aud!=='string'||!/^[-a-zA-Z0-9.]+\.apps\.googleusercontent\.com$/.test(aud)||typeof sub!=='string'||!/^\d{10,30}$/.test(sub))throw Error('IDENTITY_NOT_CONFIGURED');
  if(typeof token!=='string'||token.length>8192||!/^[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+$/.test(token))throw Error('IDENTITY_REQUIRED');
  const [h,p,s]=token.split('.');const header=parse(h),claim=parse(p);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||header.kid.length>128)throw Error('IDENTITY_ALGORITHM');
  const jwks=keys??await googleKeys();
  const k=jwks.find(x=>x.kid===header.kid&&x.kty==='RSA'&&(!x.alg||x.alg==='RS256')&&(!x.use||x.use==='sig'));
  if(!k||!verify('RSA-SHA256',Buffer.from(h+'.'+p),createPublicKey({key:k,format:'jwk'}),Buffer.from(s,'base64url')))throw Error('IDENTITY_SIGNATURE');
  if(claim.iss!==ISSUER||claim.aud!==aud||claim.sub!==sub||(claim.azp!==undefined&&claim.azp!==aud))throw Error('IDENTITY_CLAIMS');
  if(!Number.isInteger(claim.exp)||!Number.isInteger(claim.iat)||claim.exp<=now||claim.iat>now+30||claim.exp-claim.iat>3700||claim.exp<=claim.iat||(claim.nbf!==undefined&&(!Number.isInteger(claim.nbf)||claim.nbf>now)))throw Error('IDENTITY_EXPIRY');
  return true;
}
