export const initial={rev:0,min:6,rate:80,mask:[[1,2400],[20,800],[100,600],[500,550],[1000,500]],serum:[[1,2800],[20,1400],[100,1200],[500,950],[1000,800]]}
export function policy({rev,min,rate,mask,serum}){
 const ok=(v,m)=>Number.isSafeInteger(v)&&v>0&&v<=m
 if(!(rev===0||ok(rev,999999999))||!ok(min,99999)||!ok(rate,100))throw Error('policy')
 for(const a of [mask,serum])if(!Array.isArray(a)||a.length!==5||!a.every((x,i)=>Array.isArray(x)&&x.length===2&&ok(x[0],99999)&&ok(x[1],999900)&&(i?x[0]>a[i-1][0]&&x[1]<=a[i-1][1]:x[0]===1)))throw Error('tiers')
 return {rev,min,rate,mask,serum}
}
