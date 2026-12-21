'use strict';
const get=id=>document.getElementById(id);
const personal=get('personal'), password=get('password'), portrait=get('portrait');
const original=portrait.getAttribute('src');
const joined=document.querySelector('time');
if(joined) joined.textContent='Bergabung '+new Date(joined.dateTime+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'});
const fields=personal.elements;
let preview;
function feedback(form,message,failed=false){
  const line=form.querySelector('[role=status]');
  line.classList.toggle('failed',failed);
  line.textContent=message;
}
function showPhoto(src){
  if(preview) URL.revokeObjectURL(preview);
  preview=src?.startsWith('blob:')?src:null;
  if(src) portrait.src=src;
  else portrait.removeAttribute('src');
  portrait.hidden=!src;
  get('pick').textContent=src?'Ganti foto':'Unggah foto';
  get('delete-photo').hidden=!src;
}
function verifyEmail(){
  const same=fields.email.value.trim()===fields.email.defaultValue;
  get('verify').hidden=fields.current.disabled=same;
  if(same) fields.current.value='';
}
function route(){
  const tab=['#pengaturan','#keamanan'].includes(location.hash)?location.hash:'#profil';
  document.querySelectorAll('nav a').forEach(link=>{
    if(link.hash===tab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  get('info').hidden=tab!=='#profil';
  get('settings').hidden=tab!=='#pengaturan';
  get('security').hidden=tab!=='#keamanan';
  password.reset();
  strength();
  feedback(password,'');
  hideSecrets();
}
function hideSecrets(){
  document.querySelectorAll('.secret button').forEach(btn=>{
    btn.previousElementSibling.type='password';
    btn.setAttribute('aria-pressed','false');
  });
}
const editor=get('editor');
get('edit').onclick=get('avatar-camera').onclick=get('manage').onclick=()=>{
  personal.reset();
  showPhoto(original);
  verifyEmail();
  feedback(personal,'');
  editor.showModal();
};
get('cancel').onclick=()=>editor.close();
editor.onclose=()=>{
  personal.reset();
  hideSecrets();
  showPhoto(original);
};
fields.email.oninput=verifyEmail;
get('pick').onclick=()=>get('photo').click();
get('photo').onchange=e=>{
  const file=e.target.files[0];
  if(!file) return;
  fields.remove.value='0';
  if(file.size>2097152 || !['image/jpeg','image/png','image/webp'].includes(file.type)){
    e.target.value='';
    showPhoto(original);
    return feedback(personal,'Pilih JPG, PNG atau WebP hingga 2 MB.',true);
  }
  feedback(personal,'');
  showPhoto(URL.createObjectURL(file));
};
get('delete-photo').onclick=()=>{
  get('photo').value='';
  fields.remove.value='1';
  showPhoto(null);
};
for(const button of document.querySelectorAll('.secret button')){
  button.onclick=()=>{
    const input=button.previousElementSibling;
    const visible=input.type==='password';
    input.type=visible?'text':'password';
    button.setAttribute('aria-pressed',String(visible));
  };
}
function strength(){
  const value=password.elements.password.value;
  const score=value.length<8?Number(!!value):2+Number(value.length>=12)+Number(value.length>=15 && /[^a-z]/i.test(value));
  password.querySelector('meter').value=score;
  password.querySelector('.strength span').textContent=['Minimal 8 karakter','Terlalu pendek','Cukup','Baik','Kuat'][score];
}
password.elements.password.oninput=strength;
for(const form of [personal,password]){
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form===personal && !fields.namedItem('name').value.trim()) return feedback(form,'Masukkan nama lengkap.',true);
    if(form===password && password.elements.confirm.value!==password.elements.password.value)
      return feedback(form,'Konfirmasi kata sandi belum sama.',true);
    const data=new FormData(form);
    const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(b=>b.disabled=true);
    feedback(form,'Menyimpan…');
    try{
      const response=await sessionPost('/backend/profile.php',{body:data});
      const result=await response.json();
      if(!response.ok || !result.success) return feedback(form,result.message||'Perubahan gagal disimpan.',true);
      if(form===personal){
        try{sessionStorage.setItem('profileSaved',document.body.dataset.user);}catch{}
        history.scrollRestoration='manual';
        location.reload();
      }else{
        password.reset();
        hideSecrets();
        strength();
        feedback(form,'Kata sandi berhasil diubah.');
      }
    }catch{feedback(form,'Gagal menyimpan. Periksa koneksimu.',true);}
    finally{buttons.forEach(b=>b.disabled=false);}
  };
}
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{if(e.persisted) location.reload();});
route();
try{
  if(sessionStorage.getItem('profileSaved')===document.body.dataset.user) {get('success').hidden=false;setTimeout(()=>get('success').hidden=true,3000);}
  sessionStorage.removeItem('profileSaved');
}catch{}
