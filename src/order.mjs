export const catalogVersion='TEST-0.5.2-FIX009';
export const valid=q=>Number.isInteger(q)&&q>0&&q<=99999;
export function readCatalogue({items,nodes,legacySkus}){
  const records=items.filter(Boolean);
  const bySku=new Map(records.map(p=>[p.sku,p]));
  function restore(current,legacy){
    const old=current==null;
    const raw=old?legacy:current?.version===2?current.cart:null;
    const cart={};
    if(raw&&typeof raw==='object'&&!Array.isArray(raw)){
      for(const [key,q] of Object.entries(raw)){
        const sku=old&&/^INF-P\d{4}$/.test(key)?legacySkus[Number(key.slice(5))]:key;
        const qty=old&&typeof q==='string'&&/^\d{1,5}$/.test(q)?Number(q):q;
        if(bySku.has(sku)&&valid(qty))cart[sku]=qty;
      }
    }
    return cart;
  }
  return {records,nodes,restore};
}
