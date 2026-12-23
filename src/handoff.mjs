import {calculate} from './pricing.mjs';
const cash=x=>'HK$'+(x/100).toFixed(2);
const safe=x=>String(x??'').trim().replaceAll(/[\r\n\u0000-\u001f]/g,' ');
export function orderMessage(lines,info,promo){
 if(!lines.length||!safe(info.contact)||!safe(info.phone)||!safe(info.address))throw Error('Missing details');
 const sum=calculate(lines,promo);
 const gross=Object.values(sum.groups).reduce((a,g)=>a+g.value,0);
 const items=lines.map(p=>{let g=sum.groups[p.group],unit=g.unit??(p.group==='retail'&&g.qty>=promo.min?Math.round(p.price*promo.rate/100):p.price);return [p.sku,p.name[0],p.qty,cash(unit),cash(unit*p.qty)].join(' | ')});
 return ['INFINITY 網站訂單（待公司確認）','公司：'+safe(info.company),'聯絡人：'+safe(info.contact),'電話：'+safe(info.phone),'送貨資料：'+safe(info.address),'備註：'+safe(info.note),'SKU | 品名 | 數量 | 單價 | 小計',...items,'優惠前貨值：'+cash(gross),'優惠後貨品小計：'+cash(sum.subtotal),'運費：'+cash(sum.shipping),'應付金額：'+cash(sum.total)].join('\n');
}
export const whatsappUrl=msg=>'https://wa.me/85294980098?text='+encodeURIComponent(msg);

