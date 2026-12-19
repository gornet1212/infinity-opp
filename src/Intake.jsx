import React from 'react';
import {calculate} from './pricing.mjs';
export const keyFor=k=>'p3-preview-v81.'+k;
export function Gate({children}){
  if(location.pathname==='/staff')return <main className="desk"><h1>私人後台未接駁</h1><p>正式收件、交易及查閱均停用。</p><a href="/">返回預覽</a></main>;
  return <><div className="session">P3 PRIVATE PREVIEW · 合成產品／價格 · 不接受真實訂單 · Synthetic catalogue; no order submission</div>{children}</>;
}
export function History(){return <section className="section"><h1>收件功能未接駁</h1><p>預覽版不儲存或提交真實資料。</p><a href="#shop">返回產品目錄</a></section>}
export function Checkout({lines,pending,l}){
 const sum=calculate(lines.filter(p=>p.price!==null));const money=n=>'HK$'+(n/100).toLocaleString('en-HK',{maximumFractionDigits:2});
 return <section className="section narrow"><h1>{l?'Preview order review':'預覽訂單核對'}</h1>{lines.map(p=><div className="line" key={p.sku}>{p.name[l]} · {p.sku} × {p.qty}</div>)}<p>{l?'Illustrative total':'示範應付金額'}：{pending?'—':money(sum.total)}</p><p role="status">{l?'Submission disabled. No data is transmitted.':'正式提交已停用，不會傳送資料或分配單號。'}</p><a className="btn" href="#cart">{l?'Return to bag':'返回購物車'}</a></section>;
}
