import CartQuantity from './CartQuantity.jsx';
import React from 'react';
import {salonBars} from './progress.mjs';
export default function Summary({promo,lines,sum,pending,l,t,money,onQuantity}){
 const salon=sum.groups.salon;
 const gross=Object.values(sum.groups).reduce((v,g)=>v+g.value,0);
 return <section className="summary"><h2>{t('訂單摘要','Order summary')}</h2>
 {!lines.length&&<p>{t('購物車暫時未有貨品','Your bag is empty')}</p>}
 {lines.map(p=>{
 const g=sum.groups[p.group];
 const unit=p.price===null?null:g?.unit??(p.group==='retail'&&g.qty>=promo.min?Math.round(p.price*promo.rate/100):p.price);
 return <div className="receipt" key={p.sku}><strong>{p.name[l]}</strong><small>{p.sku}</small><span>{unit===null?t('待核價','Pending'):money(unit)} × {p.qty}</span><b>{unit===null?'—':money(Math.round(unit*p.qty))}</b>{onQuantity&&<CartQuantity item={p} onQuantity={onQuantity} t={t}/>}</div>;
 })}
 {pending?<p>{t('貨品單價待核對，暫未能計算整張訂單。','Product price pending. Order total unavailable.')}</p>:<>
 <p>{t('優惠前貨品總值','Goods before offers')} <b>{money(gross)}</b></p>
 {salon&&<div className="promo"><h3>{t('美容院裝優惠進度','Salon offer progress')}</h3>
 <p>{t('參與優惠的美容院裝貨值','Eligible salon goods before offers')} <b>{money(salon.value)}</b></p>
 {salonBars(salon.value).map((bar,i)=><div className={'meter '+bar.kind} key={i}><span>{bar.kind==='small'?'$800':'$1,600'} {t('送','+')} {bar.kind==='small'?'$200':'$700'} {bar.count?'×'+bar.count:''}</span><b>{bar.percent}%</b><progress aria-label={t('優惠進度','Offer progress')} max="100" value={bar.percent}/></div>)}
 <p>{t('已獲贈品額','Earned product allowance')} {money(salon.grant)}{salon.big>0&&<span> · $1,600 {t('送','+')} $700 ×{salon.big}</span>}{salon.small>0&&<span> · $800 {t('送','+')} $200 ×{salon.small}</span>}</p>
 <p>{t('今單已扣贈品額','Allowance used on this order')} <b>{money(salon.value - salon.pay)}</b></p>
 <p>{t('尚餘免費產品可選金額','Allowance remaining')} {money(salon.unused)}</p>
 </div>}
 {Object.entries(sum.groups).filter(([k])=>k!=='salon').map(([k,g])=><p key={k}>{({mask:t('一般面膜紙','Sheet masks'),serum:t('精華面膜紙','Serum masks'),retail:t('客貨裝','Retail')})[k]} · {g.unit?money(g.unit)+' × '+g.qty:(g.qty>=promo.min?t('已享 ','Applied '):t('尚差 '+(promo.min-g.qty)+' 件可享 ',(promo.min-g.qty)+' more for '))+t((promo.rate/10)+' 折',(100-promo.rate)+'% off')} · {money(g.pay)}</p>)}
 <p>{t('優惠後貨品小計','Goods after offers')} <b>{money(sum.subtotal)}</b></p>
 <progress aria-label={t('免運進度','Delivery progress')} max="60000" value={Math.min(60000,sum.subtotal)}/>
 {!lines.length?<p>{t('空購物車不收運費','No delivery charge for an empty bag')}</p>:sum.subtotal>=60000?<p>{t('已享免費送貨','Free delivery earned')} · <del>HK$100</del></p>:<p>{t('尚欠','Remaining')} {money(60000-sum.subtotal)} {t('即可享免費送貨','for free delivery')} · {t('運費','Delivery')} {money(sum.shipping)}</p>}
 <h3>{t('應付金額','Total due')} {money(sum.total)}</h3></>}
 </section>;
}

