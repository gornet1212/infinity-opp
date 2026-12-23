import React,{useRef,useState} from 'react';
import {calculate} from './pricing.mjs';
import {orderMessage,whatsappUrl} from './handoff.mjs';
import {createSubmit,stablePayload} from './order-receipt.mjs';
export const intakeEnabled=import.meta.env.VITE_INTAKE_ENABLED==='true';
export const keyFor=k=>'infinity-public-v94.'+k;
export function Gate({children}){return children}
export function History(){return <section className="section"><h1>訂單查詢</h1><p>請透過 WhatsApp 聯絡我們查詢訂單。客人無需登入。</p><a className="btn" href="https://wa.me/85294980098">WhatsApp</a></section>}
export function Checkout({promo,lines,pending,l,receipt,done}){
 const [info,setInfo]=useState({company:'',contact:'',phone:'',address:'',note:''});
 const [review,setReview]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 React.useEffect(()=>setReview(false),[promo.rev]);const lock=useRef(false);
 const t=(z,e)=>l?e:z;
 const sum=calculate(lines.filter(p=>p.price!==null),promo);
 const money=n=>'HK$'+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
 if(intakeEnabled&&receipt)return <section className="section narrow"><h1>{t('已收到訂單申請','Order request received')}</h1><p role="status">{t('收件編號','Receipt reference')}：<strong>{receipt}</strong></p><p>{t('公司會核實資料及確認正式訂單；收件編號並非正式單號，未代表已發單或付款。','Our team will review and confirm your order; this reference is not an invoice or payment confirmation.')}</p><a className="btn" href={'https://wa.me/85294980098?text='+encodeURIComponent('訂單收件編號 / Order reference: '+receipt)}>{t('WhatsApp 確認','Confirm via WhatsApp')}</a> <a href="#shop">{t('繼續選購','Continue shopping')}</a></section>;
 if(!lines.length||pending)return <section className="section narrow"><h1>{t('核對訂單','Review order')}</h1><p>{t('請先選擇可落單貨品。','Choose available products first.')}</p><a href="#shop">{t('產品目錄','Shop')}</a></section>;
 const fields=[['company',t('公司（可選）','Company (optional)')],['contact',t('聯絡人','Contact name')],['phone',t('聯絡電話','Phone')],['address',t('送貨地址（自取請備註，公司確認運費）','Delivery address (collection: note for confirmation)')],['note',t('其他備註（可選）','Other notes (optional)')]];
 function validate(e){e.preventDefault();try{orderMessage(lines,info,promo);setError('');setReview(true)}catch{setError(t('請填妥聯絡人、電話及送貨資料。','Complete contact, phone and delivery details.'))}}
 async function send(){if(lock.current)return;lock.current=true;setBusy(true);setError('');
  try{const id=await createSubmit()(stablePayload(lines,info,sum.total));done(id,lines)}
  catch(e){setError(e.message==='PRICE_CHANGED'?t('優惠已更新，請重新核對金額。','Offers changed. Review the new total.'):e.message==='UNCONFIRMED_PREVIOUS'?t('之前的申請未確認，請以相同訂單及聯絡資料重試，或聯絡公司核實，避免重複。','An earlier request is unconfirmed. Retry with the exact same details or contact us to verify it.'):e.message==='INVALID_REQUEST'?t('聯絡資料格式有誤，請核對電話。','Please check contact details and phone format.'):t('暫時未能確認收件。請保留資料並重試；不要另送重複訂單。','Receipt not confirmed. Keep the details and retry; do not submit a duplicate.'))}
  finally{lock.current=false;setBusy(false)}
 }
 return <section className="section narrow"><h1>{t('核對訂單','Review order')}</h1>{lines.map(p=>{const g=sum.groups[p.group];const unit=g.unit??(p.group==='retail'&&g.qty>=promo.min?Math.round(p.price*promo.rate/100):p.price);return <div className="receipt" key={p.sku}><strong>{p.name[l]}</strong><small>{p.sku}</small><span>{money(unit)} × {p.qty}</span><b>{money(unit*p.qty)}</b></div>})}<p>{t('優惠後貨品小計','Goods after offers')}：{money(sum.subtotal)}</p><p>{t('運費','Delivery')}：{money(sum.shipping)}</p><h2>{t('應付金額','Total due')}：{money(sum.total)}</h2>{!busy&&<a className="outline" href="#cart">{t('返回修改','Edit order')}</a>}
 {!review?<form onSubmit={validate}>{fields.map(([k,label])=><label key={k}>{label}<input required={['contact','phone','address'].includes(k)} maxLength={k==='address'||k==='note'?300:100} type={k==='phone'?'tel':'text'} value={info[k]} onChange={e=>setInfo({...info,[k]:e.target.value})}/></label>)}<button className="btn" type="submit">{t('確認資料','Confirm details')}</button><p role="alert">{error}</p></form>:<><p>{intakeEnabled?t('提交後只會收到收件編號；公司核實後才確認正式訂單。','Submit an order request; our team will review it before confirming an order.'):t('請在 WhatsApp 親自傳送訂單，公司確認後才算完成收件。','Send the order in WhatsApp yourself; our team will confirm receipt.')}</p><button className="outline" disabled={busy} onClick={()=>setReview(false)}>{t('修改聯絡資料','Edit details')}</button> {intakeEnabled?<button type="button" className="btn" disabled={busy} onClick={send}>{busy?t('正在提交…','Submitting…'):t('提交訂單申請','Submit order request')}</button>:<a className="btn" href={whatsappUrl(orderMessage(lines,info,promo))} target="_blank" rel="noopener noreferrer">{t('開啟 WhatsApp 確認訂單','Open WhatsApp to confirm order')}</a>}<p role="alert">{error}</p></>}
 </section>
}

