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
  const id=location.hash.slice(1);
  const panel=get(id==='pengaturan'?'editor':id);
  for(const open of document.querySelectorAll('.panel[open]')) if(open!==panel) open.close();
  if(!panel?.matches('dialog.panel') || panel.open) return;
  panel.querySelector('form')?.reset();
  if(panel===editor) {
    showPhoto(original);
    verifyEmail();
  }
  if(id==='masakan') renderFoods(JSON.parse(tags.dataset.items));
  const form=panel.querySelector('form');
  if(form) feedback(form,'');
  panel.showModal();
  panel.scrollTop=0;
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
get('avatar-camera').onclick=()=>location.hash='pengaturan';
const tags=get('food-tags'), ingredient=get('avoid');
let foods=[];
function renderFoods(items){
  foods=items;
  tags.replaceChildren();
  for(const item of foods){
    const remove=document.createElement('button');
    remove.type='button';
    remove.textContent=item+' ×';
    remove.setAttribute('aria-label','Hapus '+item);
    remove.onclick=()=>renderFoods(foods.filter(v=>v!==item));
    tags.append(remove);
  }
}
function addFood(){
  const value=ingredient.value.trim();
  if(!value) return true;
  if(!/^[\p{L}\p{N}][\p{L}\p{N} .'-]{0,39}$/u.test(value) || foods.length>=20){
    feedback(ingredient.form,'Periksa nama bahan. Maksimal 20 bahan.',true);
    return false;
  }
  if(!foods.some(v=>v.toLowerCase()===value.toLowerCase())) renderFoods([...foods,value]);
  ingredient.value='';
  feedback(ingredient.form,'');
  return true;
}
get('add-food').onclick=addFood;
ingredient.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addFood();}};
for(const panel of document.querySelectorAll('dialog.panel')){
  panel.setAttribute('aria-label',panel.querySelector('h2').textContent);
  panel.querySelectorAll('.cancel,.back').forEach(b=>b.onclick=()=>panel.close());
  panel.onclose=()=>{
    if(!document.querySelector('.panel[open]')) history.replaceState(null,'',location.pathname+location.search);
    panel.querySelector('form')?.reset();
    hideSecrets();
    if(panel===editor) showPhoto(original);
  };
}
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
for(const form of document.querySelectorAll(".panel form")){
  form.onsubmit=async e=>{
    e.preventDefault();
    if(form===personal && !fields.namedItem('name').value.trim()) return feedback(form,'Masukkan nama lengkap.',true);
    if(form===password && password.elements.confirm.value!==password.elements.password.value)
      return feedback(form,'Konfirmasi kata sandi belum sama.',true);
    const cooking=form===ingredient.form;
    if(cooking && !addFood()) return;
    const data=new FormData(form);
    if(cooking) foods.forEach(item=>data.append('avoid[]',item));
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
      }else if(form!==password){
        for(const input of form.querySelectorAll('input[type=checkbox],input[type=radio]')) input.defaultChecked=input.checked;
        if(cooking) tags.dataset.items=JSON.stringify(foods);
        feedback(form,'Preferensi tersimpan.');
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
