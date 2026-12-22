(async()=>{
 const $=s=>document.querySelector(s), btn=$('button'), out=$('output'), form=$('form');
 let setup;
 if(location.hash==='#setup'){
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  setup=sessionStorage.getItem('office-init')||hex(crypto.getRandomValues(new Uint8Array(32)));
  sessionStorage.setItem('office-init',setup);
  const id=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(setup))));
  $('#caption').textContent='首次設定 · 請自訂登入名及密碼';
  $('#extra').hidden=false;
  $('#password').autocomplete='new-password';
  $('#password').minLength=15;
  $('#repeat').required=true;
  btn.textContent='儲存登入資料';
  $('#hint').textContent='只限已授權嘅設定分頁 · 分頁識別碼';
  $('code').textContent=id;
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(btn.disabled)return;
  const user=$('#user').value.trim(), password=$('#password').value;
  if(!user||setup&&password!==$('#repeat').value){out.textContent='請檢查登入名同兩次密碼是否一致。';return}
  btn.disabled=true;out.textContent='處理中…';
  try{
   const r=await fetch('/api/office',{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({user,password,setup})});
   if(!r.ok){out.textContent=r.status===429?'請等 5 分鐘再試。':r.status===503?'暫時未能連線，請稍後再試。':setup?'設定未獲授權、已過期或已完成。':'登入名或密碼不正確。';return}
   const result=await r.json();
   if(setup&&result.created){sessionStorage.removeItem('office-init');location.replace('/office.html#created');location.reload();return}
   if(!setup&&result.next){form.reset();location.replace(result.next);return}
   throw Error();
  }catch{out.textContent='暫時未能連線，請稍後再試。'}finally{btn.disabled=false}
 });
 if(location.hash==='#created'){$('#caption').textContent='設定完成，請登入';history.replaceState(null,'','/office.html')}
 btn.disabled=false;
})();