import React,{useState} from 'react'
import {calculate,salon} from './pricing.mjs'
import CartQuantity from './CartQuantity.jsx'
import './offers.css'
export default function Offers({promo,records,l,t,money,cart,draft}){
 const [group,pick]=useState('salon'),[q,search]=useState(''),[max,more]=useState(6),[example,set]=useState('2352'),[sku,choose]=useState('')
 const s=group==='salon',r=group==='retail',m=!s&&!r
 const items=records.filter(x=>x.group===group&&x.price!==null),sample=items.find(x=>x.sku===sku)||items[0]
 const n=Number(example),a=s?salon(n*100):calculate([{...sample,qty:n}],promo).groups[group]
 const filtered=items.filter(x=>[x.sku,...x.name].join(' ').toLowerCase().includes(q.toLowerCase().trim()))
 function change(g){pick(g);set(String(g==='salon'?2352:g==='retail'?promo.min:100));search('');more(6)}
 const labels={salon:t('美容院裝','Salon'),retail:t('客貨裝','Retail'),mask:t('面膜紙','Sheet masks'),serum:t('精華面膜紙','Serum masks')}
 const row=(x,y)=><div className="prRow" key={x}><span>{x}</span><b>{y}</b></div>
 return <div className="priv">
 <div className="prHero"><small>MERCURY　―　PRIVILEGES</small><h1>{t('精選禮遇','Privileges')}</h1><p>{t('由院線護理到日常保養，','From salon to home,')}<br/>{t('為每一次補貨，多添一份心意。','a little more with every order.')}</p><button className="btn" onClick={()=>document.getElementById('prTabs').scrollIntoView()}>{t('探索禮遇','Explore')}　↓</button></div>
 <div id="prTabs">{['salon','retail','mask'].map((g,i)=><button key={g} aria-pressed={(m?'mask':group)===g} onClick={()=>change(g)}><svg viewBox="0 0 32 32"><path d={ICONS[i]}/></svg>{labels[g]}</button>)}</div>
 <div className="prPanel"><article><small>{s?'SALON PRIVILEGES':r?'RETAIL PRIVILEGES':'SHEET MASKS'}</small>
 <h2>{s?t('院裝贈貨禮遇','Salon rewards'):r?t('客貨裝混款優惠','Mix & match'):t('面膜紙數量優惠','Volume pricing')}</h2>
 {s?<>{[800,1600].map((v,i)=>row(t('選購滿 ','Spend ')+money(v*100),t('贈 ','Receive ')+money(i?70000:20000)+t(' 貨品',' in products')))}<p>{t('選購 HK$2,300 院裝產品，只需付 HK$1,600。贈額可循環計算。','Choose HK$2,300 of salon products for HK$1,600. Rewards repeat.')}</p></>:r?<>{row(t('同組別任選 ','Choose ')+promo.min+t(' 件或以上',' or more'),t(promo.rate/10+' 折',100-promo.rate+'% off'))}<p>{t('不同款式可合併計算，整組客貨裝同享優惠。','Mix eligible styles to save on the whole group.')}</p></>:<>
 {['mask','serum'].map(k=><button key={k} aria-pressed={group===k} onClick={()=>change(k)}>{labels[k]}</button>)}
 {promo[group].map(([v,u],i,b)=>row(v+(b[i+1]?' – '+(b[i+1][0]-1):'+')+t(' 張',' sheets'),money(u)+t('／張',' each')))}
 <p>{t('兩類面膜紙分開累計，各自可混款。','Mix within each mask category. Quantities count separately.')}</p></>}
 <button className="prLink" onClick={()=>document.getElementById('prList').scrollIntoView()}>{t('選購','Shop ')}{labels[group]}　→</button></article>
 <aside><h3>{t('禮遇試算','Estimate savings')}</h3>
 {r&&<select aria-label={t('試算產品','Product')} value={sample.sku} onChange={e=>choose(e.target.value)}>{items.map(x=><option key={x.sku} value={x.sku}>{x.name[l]} · {money(x.price)}</option>)}</select>}
 <label>{s?t('院裝貨值（港元）','Product value (HK$)'):t('選購數量','Quantity')}<input type="text" inputMode="numeric" value={example} onChange={e=>{if(/^\d{0,5}$/.test(e.target.value))set(e.target.value)}}/></label>
 <div aria-live="polite">{a&&n>0?<>{s?row(t('已用贈額','Reward used'),money(n*100-a.pay)):row(t('每件單價','Unit price'),money(m?a.unit:Math.round(a.pay/n)))}{row(t('貨品應付','Subtotal'),money(a.pay))}{s&&a.unused>0&&row(t('尚可選購','Unused allowance'),money(a.unused))}</>:t('請輸入數值','Enter a value')}</div>
 <p>{t('試算不會更改購物車，金額未計運費。','Estimate only, excluding delivery. Your bag stays unchanged.')}</p></aside></div>
 <div id="prList"><small>THE COLLECTION</small><h2>{labels[group]}</h2><input type="search" aria-label={t('搜尋產品','Search')} placeholder={t('搜尋貨號或產品名稱','SKU or product name')} value={q} onChange={e=>search(e.target.value)}/>
 {filtered.slice(0,max).map(x=><div className="prItem" key={x.sku}><div><small>{x.sku}</small><br/>{x.name[l]}</div><span>{money(m?promo[group][0][1]:x.price)} / {x.unit[l]}</span><CartQuantity item={{...x,qty:cart[x.sku]||0}} onQuantity={draft} t={t}/></div>)}
 {!filtered.length&&<p>{t('未找到產品','No matches')}</p>}
 {filtered.length>max&&<button onClick={()=>more(max+6)}>{t('顯示更多','Show more')} ＋</button>}
 <p>{t('各類禮遇分開計算。折後訂單滿 HK$600 免運，否則運費 HK$100。','Offers apply separately. Free delivery at HK$600 after discounts, otherwise HK$100.')}</p>
 <a className="btn" href="#cart">{t('查看購物車','View bag')}　→</a></div></div>
}
const ICONS=["M10 12h12v16H10zM12 12V8h8v4M16 8V4h8l2 2M10 17h12M10 24h12M12 4h5", "M5 6h12l-2 17H7L5 6m2 17v5h8v-5M5 9h11M21 14h7v14h-7zM22 14V9h5v5M24.5 9V5M21 19h7", "M16 3C7 3 4 9 5 17s7 12 11 12 10-4 11-12S25 3 16 3ZM9 13q2-3 5 0-3 3-5 0m9 0q3-3 5 0-2 3-5 0M16 15l-1 3h2M13 22q3-2 6 0-3 2-6 0M5 17l4 2m18-2-4 2"]