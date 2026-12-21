import React, {useState} from 'react';

export default function CartQuantity({item, onQuantity, t}) {
  const {sku, qty} = item;
  const [pendingText, setPendingText] = useState(null);
  function setQuantity(value) {
    setPendingText(null);
    onQuantity(sku, String(value));
  }
  function edit(value) {
    if (!/^\d{0,4}$/.test(value)||Number(value)>1000) return;
    if (Number(value) > 0) setQuantity(Number(value));
    else setPendingText(value);
  }
  function finish() {
    if (pendingText !== null && pendingText !== '') setQuantity(0);
    else setPendingText(null);
  }
  return <div className="cartQuantity" role="group" aria-label={t('更改數量','Change quantity')+' '+sku}>
    <button type="button" aria-label={t('減少數量','Decrease quantity')+' '+sku}
      onMouseDown={event=>event.preventDefault()} onClick={()=>setQuantity(qty-1)}>−</button>
    <input type="text" inputMode="numeric" aria-label={t('購物車數量','Bag quantity')+' '+sku}
      value={pendingText ?? qty} onFocus={event=>event.target.select()}
      onChange={event=>edit(event.target.value)} onBlur={finish}
      onKeyDown={event=>{if (event.key==='Enter') event.currentTarget.blur();}} />
    <button type="button" disabled={qty>=1000} aria-label={t('增加數量','Increase quantity')+' '+sku}
      onMouseDown={event=>event.preventDefault()} onClick={()=>setQuantity(qty+1)}>＋</button>
  </div>;
}
