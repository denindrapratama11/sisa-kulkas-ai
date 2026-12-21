// Request a token for the current server session, including after login in another tab.
async function sessionPost(url, options={}) {
  const target=new URL(url,location.href);
  if (target.origin!==location.origin) throw new Error('Tujuan tidak valid.');
  const response=await fetch('/backend/csrf.php',{cache:'no-store',signal:options.signal});
  if (!response.ok) throw new Error('Sesi tidak tersedia.');
  const {csrf}=await response.json();
  return fetch(target,{...options,method:'POST',redirect:'error',
    headers:{...options.headers,'X-CSRF-Token':csrf}});
}

if ('BroadcastChannel' in window) window.accountUpdates=new BroadcastChannel('sisa-account');

document.addEventListener('click',async event=>{
  const link=event.target.closest('a[href="/backend/logout.php"]');
  if (!link) return;
  event.preventDefault();
  if(document.body.hasAttribute('data-confirm-logout')){
    const modal=document.createElement('dialog');
    modal.id='logout-dialog';
    modal.setAttribute('aria-labelledby','logout-title');
    modal.innerHTML='<form method="dialog"><h2 id="logout-title">Keluar dari Sisa Kulkas?</h2><p>Kamu perlu masuk lagi untuk membuka resep favorit dan profilmu.</p><div><button autofocus value="cancel">Batal</button><button id="confirm-exit" value="logout">Keluar</button></div></form>';
    document.body.append(modal);
    modal.onclick=e=>{if(e.target===modal) modal.close();};
    const closed=new Promise(resolve=>modal.onclose=resolve);
    modal.showModal();
    await closed;
    modal.remove();
    if(modal.returnValue!=='logout'){
      document.querySelector('#profile-menu summary')?.focus();
      return;
    }
  }
  try {
    const response=await sessionPost(link.href);
    if (!response.ok) throw new Error();
    window.accountUpdates?.postMessage('changed');
    window.dispatchEvent(new Event('sisa-logout'));
    location.replace('/frontend/views/login.html');
  } catch {
    alert('Gagal keluar. Silakan coba lagi.');
  }
});
window.addEventListener('pageshow',event=>{
  if (event.persisted) location.reload();
});
