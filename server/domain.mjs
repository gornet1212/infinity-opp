import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {calculate} from '../src/pricing.mjs';
const catalogBytes=readFileSync(new URL('../src/public-catalog.json',import.meta.url));
const records=JSON.parse(catalogBytes).items;
const catalog=new Map(records.map(x=>[x.sku,x]));
const catalogHash=createHash('sha256').update(catalogBytes).digest('hex');
export class InputError extends Error {constructor(code,status=400){super(code);this.status=status;this.code=code}}
const invalid=()=>{throw new InputError('INVALID_REQUEST')};
const fields=(obj,allowed)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===allowed.length&&allowed.every(k=>Object.hasOwn(obj,k));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clean=(value,max,required=false)=>{
 if(typeof value!=='string'||value.length>max||/[\x00-\x1f\x7f]/.test(value))invalid();
 const x=value.trim(); if(required&&!x)invalid(); return x;
};
export function prepare(input,now=new Date(),promo){
 if(!fields(input,['requestId','info','lines','expectedTotal'])||typeof input.requestId!=='string'||!uuid.test(input.requestId)||!fields(input.info,['company','contact','phone','address','note'])||!Array.isArray(input.lines)||input.lines.length<1||input.lines.length>catalog.size||!Number.isSafeInteger(input.expectedTotal)||input.expectedTotal<0)invalid();
 const info={company:clean(input.info.company,100),contact:clean(input.info.contact,100,true),phone:clean(input.info.phone,100,true),address:clean(input.info.address,300,true),note:clean(input.info.note,300)};
 if(!/^[+0-9() .-]{6,35}$/.test(info.phone)||info.phone.replace(/\D/g,'').length<6)invalid();
 const seen=new Set();
 const lines=input.lines.map(x=>{
   if(!fields(x,['sku','qty'])||typeof x.sku!=='string'||!Number.isInteger(x.qty)||x.qty<1||x.qty>1000||seen.has(x.sku))invalid();
   const p=catalog.get(x.sku);if(!p||p.price===null)invalid();seen.add(x.sku);
   return {sku:p.sku,qty:x.qty,price:p.price,group:p.group};
 }).sort((a,b)=>a.sku<b.sku?-1:a.sku>b.sku?1:0);
 const quote=calculate(lines,promo);
 if(quote.total!==input.expectedTotal)throw new InputError('PRICE_CHANGED',409);
 const content={info,lines:lines.map(({sku,qty})=>({sku,qty})),expectedTotal:input.expectedTotal};
 const digest=createHash('sha256').update(JSON.stringify(content)).digest('hex');
 return {requestId:input.requestId.toLowerCase(),digest,record:{schema:1,receiptReference:'WEB-'+randomUUID().toUpperCase(),receivedAt:now.toISOString(),catalogHash,state:'PENDING_OWNER_REVIEW',info,lines,quote}};
}

