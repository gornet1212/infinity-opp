export function salon(value) {
  if (!Number.isSafeInteger(value) || value < 0) throw RangeError('Invalid cents');
  const cycles = Math.floor(value / 230000), rest = value % 230000;
  const big = rest >= 160000, small = !big && rest >= 80000;
  const grant = cycles * 70000 + (big ? 70000 : small ? 20000 : 0);
  const used = cycles * 70000 + (big ? rest - 160000 : small ? Math.min(rest - 80000, 20000) : 0);
  return {pay:value-used, grant, unused:grant-used, big:cycles+Number(big), small:Number(small), next:rest<80000 ? 80000-rest : 160000-rest};
}
import {initial} from './policy.mjs';
export function calculate(lines,promo=initial) {
  const groups = {};
  for (const {group,price,qty} of lines) {
    if (!['salon','retail','mask','serum'].includes(group) || !Number.isSafeInteger(price) || price<0 || !Number.isSafeInteger(qty) || qty<0 || qty>99999) throw RangeError('Invalid item');
    if (!qty) continue;
    const g = groups[group] ||= {qty:0,value:0};
    if(group==='retail')g.discounted=(g.discounted||0)+qty*Math.round(price*promo.rate/100);
    g.qty+=qty; g.value+=qty*price;
    if (!Number.isSafeInteger(g.value)) throw RangeError('Invalid total');
  }
  let subtotal=0;
  for (const [id,g] of Object.entries(groups)) {
    if(id==='salon') Object.assign(g,salon(g.value));
    else if(id==='retail') g.pay=g.qty>=promo.min ? g.discounted : g.value;
    else {
      
      g.unit=promo[id].filter(x=>g.qty>=x[0]).pop()[1];
      g.pay=g.unit*g.qty;
    }
    delete g.discounted;subtotal+=g.pay;
  }
  const shipping=Object.keys(groups).length && subtotal<60000 ? 10000 : 0;
  return {groups,subtotal,shipping,total:subtotal+shipping};
}

