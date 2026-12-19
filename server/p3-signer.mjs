// Server-only Vercel module. No HTTP route is exposed; caller must supply owner-reviewed DB draft.
// Never use browser input directly; never put key in VITE_* or client bundle.
import {createHmac,randomBytes} from 'node:crypto';
export function signReviewedDraft(draft, masterSeed, key=process.env.P3_HANDOFF_HMAC_KEY,now=Date.now()){
 if(!/^[a-f0-9]{64}$/.test(key||''))throw Error('KEY_NOT_CONFIGURED');
 const payload=JSON.stringify({schema:'INFINITY-P3-HANDOFF-1',issuer:'INFINITY-WEB-SERVER',audience:'INFINITY-LOCKED-DESK',purpose:'DRAFT_REVIEW_ONLY',draftId:draft.id,revision:draft.revision,sequence:draft.sequence,nonce:randomBytes(16).toString('hex'),issuedAt:now,expiresAt:now+899000,masterSeed,customerId:draft.customerId,items:draft.items.map(i=>({sku:i.sku,qty:i.qty}))});
 return {payload,signature:createHmac('sha256',key).update(payload,'utf8').digest('hex')};
}
