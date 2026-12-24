import {intakeEnabled} from './Intake.jsx';
import CartQuantity from './CartQuantity.jsx';
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {calculate} from './pricing.mjs';
import {categories} from './catalog.mjs';
import data from './public-catalog.json';
import {readCatalogue} from './order.mjs';
const {nodes:allNodes,records,restore}=readCatalogue(data);
import {Gate,History,Checkout,keyFor} from './Intake.jsx';

import Summary from './Summary.jsx';
import visuals from './visuals.json';
import contact from './contact.json';
import './style.css';
const media=name=>'./media/'+name;
const money=n=>'HK$'+(n/100).toLocaleString('en-HK',{maximumFractionDigits:2});
function saved(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}}
import Offers from './Offers.jsx';
import {initial,policy} from './policy.mjs';
const labels={about:['關於我們','About'],brand:['品牌','Brand'],oem:['OEM / ODM','OEM / ODM'],shop:['產品目錄','Shop'],offers:['精選禮遇','Privileges'],contact:['聯絡我們','Contact']};
function App(){
 const [promo,setPromo]=useState(initial),[sync,mark]=useState(0)
 useEffect(()=>{
 if(!intakeEnabled&&!location.hostname.endsWith('infinityskincareapp.com')){mark(1);return}
 let live=true,busy=false
 async function refresh(){
 if(busy||document.hidden)return
 busy=true
 try{const r=await fetch('/api/privileges',{cache:'no-store',signal:AbortSignal.timeout(10000)})
 if(!r.ok)throw Error()
 const v=policy(await r.json())
 if(live){setPromo(last=>last.rev>v.rev?last:v);mark(1)}
 }catch{if(live)mark(-1)}finally{busy=false}
 }
 refresh()
 const timer=setInterval(refresh,60000)
 document.addEventListener('visibilitychange',refresh)
 return()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
 },[])
 const storageKey=keyFor('cart');

 const [l,lang]=useState(saved('iv2lang',0)===1?1:0),t=(zh,en)=>l?en:zh;
 const [path,route]=useState(location.hash.slice(1)||'home'),[menu,toggle]=useState(false);
 const [page,mainId,subId]=path.split('/');
 const nodes=allNodes.filter(n=>n.visible).sort((a,b)=>a.order-b.order);
 const main=nodes.find(n=>!n.parent&&n.id===mainId);
 const sub=main&&nodes.find(n=>n.parent===main.id&&n.id===subId);
 const leaves=new Set(nodes.filter(n=>nodes.some(parent=>!parent.parent&&parent.id===n.parent)).map(n=>n.id));
 const [cart,setCart]=useState(()=>restore(saved(storageKey,null),{})),[q,search]=useState(''),[sort,order]=useState('display'),[notice,tell]=useState('');
 useEffect(()=>{const change=()=>{route(location.hash.slice(1)||'home');search('');toggle(false);tell('');setExpanded(false);scrollTo(0,0)};window.addEventListener('hashchange',change);return()=>window.removeEventListener('hashchange',change)},[]);
 useEffect(()=>{document.documentElement.lang=l?'en':'zh-HK';try{localStorage.setItem('iv2lang',JSON.stringify(l))}catch{}},[l]);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify({version:2,cart}))}catch{}},[cart]);
 const lines=records.map(p=>({...p,qty:Number(cart[p.sku])})).filter(p=>Number.isInteger(p.qty)&&p.qty>0&&p.qty<=1000),pending=lines.some(p=>p.price===null),sum=calculate(lines.filter(p=>p.price!==null),promo),count=lines.reduce((n,p)=>n+p.qty,0);

 const [receipt,confirmReceipt]=useState('');
 function replace(next){
   setCart(next);  confirmReceipt(''); tell('');
 }
 function draft(sku,value){
   if(!/^\d{0,4}$/.test(value)||Number(value)>1000)return;
   const next={...cart};
   if(Number(value))next[sku]=Number(value);
   else delete next[sku];
   replace(next);
 }
 function update(p,n){draft(p.sku,String(Math.max(0,p.qty+n)))}
 const resetAll=lines.length>0&&<button className="clear" onClick={()=>{
   if(window.confirm(t('清空整張訂單？','Clear all items?')))replace({});
 }}>{t('全部重設','Reset all')}</button>;
 const pageSize=12;
 const [limit,setLimit]=useState(pageSize);
 useEffect(()=>setLimit(pageSize),[q,path,sort]);
 const query=q.trim().toLowerCase();
 const showProducts=Boolean(query||sub);
 const reviewed=records.filter(p=>{
   const leaf=p.category;
   if(!leaves.has(leaf)) return false;
   if(query) return [...p.name,p.sku].some(value=>value.toLowerCase().includes(query));
   return leaf===sub?.id;
 }).sort((a,b)=>sort==='display'?0:a.price===null?1:b.price===null?-1:sort==='asc'?a.price-b.price:b.price-a.price);

 const [expanded,setExpanded]=useState(false);
 const shopping=page==='shop';
 const summary=<Summary promo={promo} {...{lines,sum,pending,l,t,money}} onQuantity={page==="checkout"?undefined:draft}/>;
 function link(target,txt,cls=''){return <a className={cls} href={'#'+target}>{txt}</a>}
 function browse(i){const leaf=nodes.find(n=>n.parent&&n.name[0]===categories[i][0]);search('');location.hash=leaf?'shop/'+leaf.parent+'/'+leaf.id:'shop'}
 const story=t('衍廷貿易有限公司（INFINITY CHEMICAL TRADING LIMITED）於 2003 年在香港成立，專注香港製造的護膚產品、配方研發及品牌營銷。旗下專業美容品牌 MERCURY 服務美容院客戶，公司亦為新品牌提供 OEM／ODM 開發服務。','Founded in Hong Kong in 2003, INFINITY CHEMICAL TRADING LIMITED (衍廷貿易有限公司) develops and markets Hong Kong-made skincare. MERCURY is our professional beauty brand. Our OEM/ODM services support independent skincare brands.');
 function editorial(k){const info={
 about:[t('關於 INFINITY','About INFINITY'),story,'lab.webp'],
 brand:['MERCURY',t('INFINITY 旗下旗艦院線品牌，為專業美容護理而設。','Our flagship skincare brand for professional salon treatments.'),'glass.webp'],
 oem:[t('您的構想，我們的專業。','Your Vision. Our Expertise.'),t('由配方討論開始，為新品牌規劃首批產品。指定配方可由 5 kg 起訂，實際數量視乎生產條件。','Develop your first skincare collection with us. Selected formulas start at 5 kg, subject to production requirements.'),'botanical.webp']}[k];return <section className="spread"><div><small>{k==='about'?'HONG KONG · 2003':k.toUpperCase()}</small><h1>{info[0]}</h1><p>{info[1]}</p>
 {k==='oem'&&<><img width="86" src={media('logo.png')} alt="INFINITY"/><h2>{t('香港製造','Made in Hong Kong')}</h2><ol className="process">{(l?['Requirements consultation','Formula development','Sampling','Quotation and production planning','Production and quality control','Delivery']:['需求諮詢','配方研發','樣品','報價與生產規劃','正式生產與品質控制','交付']).map(x=><li key={x}>{x}</li>)}</ol></>}</div><img src={media(info[2])} alt=""/></section>}
 const feature= <section className="section"><h2>{t('精選護理分類','Featured collections')}</h2><div className="tiles">{[4,13,0,3].map((i,j)=><button key={i} onClick={()=>browse(i)}><img alt="" src={media(['lab.webp','glass.webp','botanical.webp','hero.webp'][j])}/>{categories[i][l]}</button>)}</div></section>;
 return <><header><a href="#home" aria-label="INFINITY"><img src={media('logo.png')} alt="INFINITY"/></a><div className="identity">衍廷貿易有限公司<span>INFINITY CHEMICAL TRADING LIMITED</span></div><nav className={menu?'open':''}>{Object.entries(labels).map(([k,n])=><a key={k} href={'#'+k} aria-current={page===k?'page':undefined}>{n[l]}</a>)}</nav><div className="tools"><button onClick={()=>lang(1-l)}>{l?'繁中':'EN'}</button>{link('cart',t('購物車','Bag')+' ('+count+')')}<button className="mobile" aria-expanded={menu} onClick={()=>toggle(!menu)}>{t('選單','Menu')}</button></div></header><main>
 {(page==='home'||shopping)&&<a className="privilegesRibbon" href="#offers" onClick={()=>toggle(false)}><span>MERCURY</span>{labels.offers[l]} <span aria-hidden="true">→</span></a>}
 {sync!==1&&['offers','shop','cart','checkout'].includes(page)&&!receipt&&<p role="status" style={{textAlign:'center'}}>{sync<0?t('暫時未能核實優惠，請重新整理後再提交。','Unable to verify offers. Refresh before checkout.'):t('核對優惠中…','Checking offers…')}</p>}
 {page==='offers'&&sync===1&&<Offers {...{promo,records,l,t,money,cart,draft}}/>}

 {(shopping||page==='cart'||page==='checkout')&&<ol className="flow">{(l?['Select products','Live summary','Review order',intakeEnabled?'Submit request':'WhatsApp request']:['選擇貨品','即時摘要','核對訂單',intakeEnabled?'提交訂單':'WhatsApp 確認']).map((name,i)=><li key={i} aria-current={i===(shopping?0:page==='cart'?1:receipt?3:2)?'step':undefined}>{i+1} · {name}</li>)}</ol>}
 {page==='home'&&<><section className="hero"><article><small><span className="mobileHeroName" lang="zh-HK">衍廷貿易有限公司</span>INFINITY CHEMICAL TRADING LIMITED</small><h1>{t('以科研之力，','The Science of')}<br/>{t('成就肌膚之美。','Beautiful Skin.')}</h1><p>{t('香港製造 · 專業護膚研發、品牌營銷及 OEM／ODM。','Made in Hong Kong. Professional skincare formulation, brand marketing and OEM/ODM.')}</p><div>{link('shop',labels.shop[l],'btn')} {link('oem','OEM / ODM','outline')}</div></article><img src={media('hero.webp')} alt={t('配方研究概念圖','Formulation research concept image')}/></section><section className="intro"><small>SINCE 2003</small><h2>{t('從香港出發，專研護膚。','Skincare research, rooted in Hong Kong.')}</h2><p>{story}</p>{link('about',labels.about[l])}</section>{feature}<section className="twins">{['brand','oem'].map((k,i)=><article key={k}><small>INFINITY</small><h2>{i?t('由構想到配方','From idea to formula'):'MERCURY'}</h2>{link(k,i?'OEM / ODM':labels.brand[l])}</article>)}</section><section className="section tiles three">{['lab.webp','botanical.webp','glass.webp'].map((x,i)=><article key={x}><img src={media(x)} alt=""/><h3>{(l?['Science','Nature','Innovation']:['科研','自然','創新'])[i]}</h3></article>)}</section>{link('contact',labels.contact[l],'btn contact')}</>}
 {['about','brand','oem'].includes(page)&&editorial(page)}
 {shopping&&<div className="shopLayout"><section className="section catalogue">
 <div className="crumb" aria-label={t('目錄路徑','Breadcrumb')}><a href="#shop" onClick={()=>search('')}>{labels.shop[l]}</a>{main&&<> › <a href={'#shop/'+main.id} onClick={()=>search('')}>{main.name[l]}</a></>}{sub&&<> › <span>{sub.name[l]}</span></>}</div><div className="shophead"><small>MERCURY</small><h1>{query?t('搜尋結果','Search results'):sub?.name[l]||main?.name[l]||labels.shop[l]}</h1></div>
 <div className="filters"><input type="search" aria-label={t('搜尋產品','Search products')} placeholder={t('搜尋產品名稱或 SKU','Search products or SKU')} value={q} onChange={e=>search(e.target.value)}/>{showProducts&&<select aria-label={t('排序','Sort')} value={sort} onChange={e=>order(e.target.value)}>{['display','asc','desc'].map((x,i)=><option key={x} value={x}>{(l?['Featured','Price: low first','Price: high first']:['預設排序','價格由低至高','價格由高至低'])[i]}</option>)}</select>}</div>
 {!showProducts&&<div className="collections">{nodes.filter(n=>n.parent===(main?.id||null)).map(n=><a key={n.id} href={'#shop/'+(n.parent?n.parent+'/':'')+n.id}><img src={media(n.image)} alt=""/><strong>{n.name[l]}</strong></a>)}</div>}
 {showProducts&&<> <div className="count">{reviewed.length} {t('款產品','products')}<span role="status">{notice}</span></div>
 <div className="grid">{reviewed.slice(0,limit).map(p=><article className="card product" key={p.sku}>
 {visuals.productImages[p.sku]?<img loading="lazy" decoding="async" width="800" height="800" className="productPhoto" src={media(visuals.productImages[p.sku])} alt={p.name[l]}/>:<div className="placeholder" aria-label={t('產品圖片待補','Product image pending')}><span aria-hidden="true">MERCURY</span></div>}
 <div className="details"><small>{p.sku}</small><h3 title={p.name[l]}>{p.name[l]}</h3><div className="size">{visuals.capacityML[p.sku] ? visuals.capacityML[p.sku]+' mL' : t('單位','Unit')} · {p.unit[l]}</div>
 <b>{p.price===null?t('價格待核對','Price pending'):money(['mask','serum'].includes(p.group)?promo[p.group][0][1]:p.price)}</b>
 <div className="step"><button aria-label={t('減少數量','Decrease quantity')} onClick={()=>draft(p.sku,String(Math.max(0,Number(cart[p.sku]||0)-1)||''))}>−</button>
 <input inputMode="numeric" aria-label={t('數量','Quantity')+' '+p.sku} value={cart[p.sku]||''} onChange={e=>draft(p.sku,e.target.value)}/>
 <button aria-label={t('增加數量','Increase quantity')} onClick={()=>draft(p.sku,String(Math.min(1000,Number(cart[p.sku]||0)+1)))}>＋</button></div>
 <button className="reset" onClick={()=>draft(p.sku,'')}>{t('重設','Reset')}</button>
</div></article>)}</div>
 {limit<reviewed.length&&<button className="more" onClick={()=>setLimit(limit+pageSize)}>{t('顯示更多產品','Show more products')}</button>}{!reviewed.length&&<p>{t('沒有符合條件的貨品','No matching products')}</p>}</>}</section>
 <aside className={'liveBag '+(expanded?'expanded':'')}><button className="bagToggle" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t('購物車','Bag')} ({lines.length} {t('款','items')}) · {pending?t('價格待核對','Pending'):t('應付 ','Due ')+money(sum.total)} {expanded?'▾':'▴'}</button><div className="liveContent">{summary}{resetAll} {link('cart',t('查看購物車','View bag'),'outline')}</div></aside></div>}
 {page==='history'&&<History/>}
 {page==='checkout'&&(receipt||sync===1)&&<Checkout promo={promo} lines={lines} pending={pending} l={l} receipt={receipt} done={id=>{setCart({});confirmReceipt(id)}}/>}
  {page==='cart'&&<section className="section"><h1>{t('購物車','Shopping bag')}</h1>{!lines.length?<p>{t('購物車暫時未有貨品。','Your bag is empty.')} {link('shop',labels.shop[l])}</p>:<div className="basket"><div>{lines.map(p=><article className="line" key={p.sku}><div><small>{p.sku}</small><h3>{p.name[l]}</h3></div><CartQuantity item={p} onQuantity={draft} t={t}/><button onClick={()=>update(p,-p.qty)}>{t('移除','Remove')}</button></article>)}</div><aside>{summary}{resetAll} {link('shop',t('繼續選購','Continue shopping'),'outline')} {!pending&&link('checkout',t('核對訂單','Review order'),'btn')}</aside></div>}</section>}
  {page==='contact'&&<section className="section narrow"><img width="86" src={media('logo.png')} alt="INFINITY"/><h1>{labels.contact[l]}</h1><p>{t('產品及 OEM／ODM 查詢','Product and OEM/ODM enquiries')}</p>
    <dl className="contactDetails">
      {contact.email&&<div><dt>{t('電郵','Email')}</dt><dd><a href={'mailto:'+contact.email}>{contact.email}</a></dd></div>}
      <div><dt>{t('公司電話','Office telephone')}</dt><dd><a href={'tel:'+contact.officeDial}>{contact.officeDisplay}</a></dd></div>
      <div><dt>{t('傳真','Fax')}</dt><dd>{contact.fax}</dd></div>
    </dl><a className="btn" href={contact.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {t('聯絡我們','Chat with us')}</a></section>}
 {!shopping&&!['cart','checkout','contact','history'].includes(page)&&<div className={'otherBag '+(expanded?'expanded':'')}><button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{t('購物車','Bag')} ({lines.length} {t('款','items')}) · {pending?t('待核價','Pending'):t('應付 ','Due ')+money(sum.total)} {expanded?'▾':'▴'}</button>{expanded&&<div>{summary}{resetAll} {link('cart',t('查看購物車','View bag'))}</div>}</div>}
 </main><footer><b>衍廷貿易有限公司<br/>INFINITY CHEMICAL TRADING LIMITED</b>{link('contact',labels.contact[l])}</footer></>
}
createRoot(document.getElementById('root')).render(<Gate><App/></Gate>);

