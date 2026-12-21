import React,{useState} from 'react';
import {calculate} from './pricing.mjs';
import {orderMessage,whatsappUrl} from './handoff.mjs';
export const keyFor=k=>'infinity-public-v94.'+k;
export function Gate({children}){return children}
export function History(){return <section className="section"><h1>訂單查詢</h1><p>請透過 WhatsApp 聯絡我們查詢訂單。客人無需登入。</p><a className="btn" href="https://wa.me/85294980098">WhatsApp</a></section>}
export function Checkout({lines,pending,l}){
 const [info,setInfo]=useState({company:'',contact:'',phone:'',address:'',note:''});
 const [review,setReview]=useState(false),[error,setError]=useState('');
 const t=(z,e)=>l?e:z;
 const sum=calculate(lines.filter(p=>p.price!==null));
 const money=n=>'HK$'+(n/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
 if(!lines.length||pending)return <section className="section narrow"><h1>{t('核對訂單','Review order')}</h1><p>{t('請先選擇可落單貨品。','Choose available products first.')}</p><a href="#shop">{t('產品目錄','Shop')}</a></section>;
 const fields=[['company',t('公司（可選）','Company (optional)')],['contact',t('聯絡人','Contact name')],['phone',t('聯絡電話','Phone')],['address',t('送貨地址（自取請備註，公司確認運費）','Delivery address (collection: note for confirmation)')],['note',t('其他備註（可選）','Other notes (optional)')]];
 function validate(e){e.preventDefault();try{orderMessage(lines,info);setError('');setReview(true)}catch{setError(t('請填妥聯絡人、電話及送貨資料。','Complete contact, phone and delivery details.'))}}
 return <section className="section narrow"><h1>{t('核對訂單','Review order')}</h1>{lines.map(p=>{const g=sum.groups[p.group];const unit=g.unit??(p.group==='retail'&&g.qty>=6?p.price*.8:p.price);return <div className="receipt" key={p.sku}><strong>{p.name[l]}</strong><small>{p.sku}</small><span>{money(unit)} × {p.qty}</span><b>{money(unit*p.qty)}</b></div>})}<p>{t('優惠後貨品小計','Goods after offers')}：{money(sum.subtotal)}</p><p>{t('運費','Delivery')}：{money(sum.shipping)}</p><h2>{t('應付金額','Total due')}：{money(sum.total)}</h2><a className="outline" href="#cart">{t('返回修改','Edit order')}</a>
 {!review?<form onSubmit={validate}>{fields.map(([k,label])=><label key={k}>{label}<input required={['contact','phone','address'].includes(k)} maxLength={k==='address'||k==='note'?300:100} type={k==='phone'?'tel':'text'} value={info[k]} onChange={e=>setInfo({...info,[k]:e.target.value})}/></label>)}<button className="btn" type="submit">{t('確認資料','Confirm details')}</button><p role="alert">{error}</p></form>:<><p>{t('請在 WhatsApp 親自傳送訂單，公司確認後才算完成收件。網站不會自動分配正式單號。','Send the order in WhatsApp yourself. Acceptance is subject to our confirmation; no invoice is issued automatically.')}</p><button className="outline" onClick={()=>setReview(false)}>{t('修改聯絡資料','Edit details')}</button> <a className="btn" href={whatsappUrl(orderMessage(lines,info))} target="_blank" rel="noopener noreferrer">{t('開啟 WhatsApp 確認訂單','Open WhatsApp to confirm order')}</a></>}
 </section>
}
