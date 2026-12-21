const key='infinity-intake-v98.pending';
export const stablePayload=(lines,info,expectedTotal)=>({
 info:Object.fromEntries(['company','contact','phone','address','note'].map(k=>[k,info[k].trim()])),
 lines:lines.map(p=>({sku:p.sku,qty:p.qty})).sort((a,b)=>a.sku<b.sku?-1:a.sku>b.sku?1:0),
 expectedTotal
});
export function createSubmit({storage=globalThis.sessionStorage,crypto=globalThis.crypto,fetchImpl=globalThis.fetch}={}){
 return async function(payload){
   // Retain only non-secret id + fingerprint, not customer fields. Exact retry after uncertain transport.
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(payload))))).map(n=>n.toString(16).padStart(2,'0')).join('');
   let pending;
   try{pending=JSON.parse(storage.getItem(key));}catch{throw Error('RETRY_STORAGE_REQUIRED')}
   if(pending&&pending.digest!==digest)throw Error('UNCONFIRMED_PREVIOUS');
   const requestId=pending?.requestId??crypto.randomUUID();
   try{storage.setItem(key,JSON.stringify({requestId,digest}));}catch{throw Error('RETRY_STORAGE_REQUIRED')}
   let res, data;
   try{res=await fetchImpl('/api/order-requests',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId,...payload}),signal:AbortSignal.timeout(12000)});data=await res.json();}catch{throw Error('RECEIPT_UNCONFIRMED')}
   if(res.ok&&data.status==='PENDING_OWNER_REVIEW'&&/^WEB-[A-F0-9-]{36}$/.test(data.receiptReference||'')){try{storage.removeItem(key)}catch{};return data.receiptReference;}
   // A definite invalid response before any uncertain prior transmission can be corrected.
   // If an earlier attempt was unresolved, preserve its ID even if current catalog/validation changed.
   if(!pending&&([400,413,415].includes(res.status)||data.error==='PRICE_CHANGED')){try{storage.removeItem(key)}catch{}}
   throw Error(data.error==='INVALID_REQUEST'?'INVALID_REQUEST':data.error==='PRICE_CHANGED'?'PRICE_CHANGED':'RECEIPT_UNCONFIRMED');
 };
}
