'use strict';

const $ = selector => document.querySelector(selector);
const icons = {
  check:'M4 12l5 5L20 6',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  share:'M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2',
  shareRecipe:'M8 11l8-5M8 13l8 5M8 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  star:'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0Zm6 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  profile:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21a7.5 6 0 0 1 15 0',
  logout:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5',
  left:'M15 5 8 12l7 7',
  right:'M9 5l7 7-7 7',
  pause:'M8 5v14M16 5v14',
  play:'M6 4l13 8-13 8Z',
  home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
  upload:'M12 16V3m-5 5 5-5 5 5M3 14v5q0 2 2 2h14q2 0 2-2v-5',
  heart:'M12 21 3.7 12C-1 5 7 0 12 6c5-6 13-1 8.3 6Z',
  chef:'M6 15a5 5 0 1 1 1-10 6 6 0 0 1 10 0 5 5 0 1 1 1 10v6H6Zm0 2h12',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6',
  arrow:'M3 12h18m-7-7 7 7-7 7',
  close:'M5 5l14 14M5 19 19 5',
  leaf:'M4 19C0 4 14 6 21 2c1 14-6 21-17 17ZM2 22 15 10',
  sprout:'M12 22Q12 12 6 9M12 16Q12 9 17 6M11 14Q2 15 2 6q10 0 9 8ZM13 11Q11 2 22 2q0 10-9 9Z',
  meat:'M8 14C4 7 16-2 21 4c5 8-6 17-11 12L6 20q-2 4-4 1t2-3ZM18 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  pan:'M2 12h14q-1 7-7 7t-7-7Zm14 0 6-5M6 9q-3-2 0-5m5 5q-3-2 0-5',
  soup:'M2 12h20q-3 9-10 9T2 12ZM8 9 6 5m6 4V3m4 6 2-4',
  fries:'M4 10l3 11h10l3-11q-8 5-16 0Zm2 0L4 4h4l1 7m1 0V2h4v9m1 0 2-7h4l-2 6',
  photo:'M4 3h16q1 0 1 1v16q0 1-1 1H4q-1 0-1-1V4q0-1 1-1ZM3 17l6-6 4 4 3-3 5 5M17 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  camera:'M3 6h4l2-3h6l2 3h4q1 0 1 2v11q0 1-2 1H4q-2 0-2-1V8q0-2 1-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  scan:'M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4M3 16v4q0 1 1 1h4m8 0h4q1 0 1-1v-4M2 12h20',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

const dialog = $('dialog');
const grid = $('#grid');
const query = $('#query');
const statusLine = $('#status');
const saved = new Set();
let recipes = [], category = '', user, loading = true, warning = '';
const guestAccount = $('#account').innerHTML;
const image = r => {
  return r.photo || '../assets/login-food.jpg';
};
const escapeHTML = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const find = id => recipes.find(r => String(r.id) === String(id).replace(/^demo-(1[3-8])$/, '$1'));

async function api(path, data) {
  const options = {headers: {Accept:'application/json'}};
  if (data) {
    options.method = 'POST';
    if (data instanceof FormData) options.body = data;
    else {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(data);
    }
  }
  const response = await (data?sessionPost:fetch)('/backend/' + path + '.php', options);
  if (response.status===401 || (path==='favorites_api' && response.status===409)) {
    throw Object.assign(new Error('Sesi berubah.'),{status:response.status});
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || result.success === false) throw new Error(result?.message || 'Layanan sedang tidak tersedia.');
  return result;
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
// Fetch grid photos a little before they scroll into view.
const gridPhotos = new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting || !target.isConnected) continue;
    target.src = target.dataset.src;
    gridPhotos.unobserve(target);
  }
}, {rootMargin:'480px 0px'});
const reveal = new IntersectionObserver(entries=>{
  let order = 0;
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting || !target.isConnected) continue;
    reveal.unobserve(target);
    if (reduced.matches) continue;
    target.style.setProperty('--delay', Math.min(order++,4)*75+'ms');
    target.classList.add('arrive');
  }
});
reveal.observe($('#heading'));
reveal.observe($('.line'));
const hero = $('.hero');
new IntersectionObserver(([entry])=>{
  hero.classList.toggle('offscreen',!entry.isIntersecting);
}).observe(hero);

// One delegated pointer handler also covers cards replaced by search or filtering.
let pointerFrame = 0, target;
function resetPointer() {
  cancelAnimationFrame(pointerFrame);
  target?.style.removeProperty('--x');
  target?.style.removeProperty('--y');
  target = null;
}
function followPointer(e) {
  if (reduced.matches || !finePointer.matches || e.pointerType !== 'mouse') return;
  const next = e.target.closest('.copy button,.hero,#grid article');
  if (next !== target) resetPointer();
  if (!next) return;
  target = next;
  cancelAnimationFrame(pointerFrame);
  pointerFrame = requestAnimationFrame(()=>{
    const rect = next.getBoundingClientRect();
    next.style.setProperty('--x', ((e.clientX-rect.left)/rect.width-.5).toFixed(3));
    next.style.setProperty('--y', ((e.clientY-rect.top)/rect.height-.5).toFixed(3));
  });
}
document.addEventListener('pointermove',followPointer,{passive:true});
document.documentElement.addEventListener('pointerleave',resetPointer);
window.addEventListener('pagehide',resetPointer);
reduced.addEventListener('change',resetPointer);
$('#clear-query').onclick = ()=>{
  query.value = '';
  query.focus();
  render();
};

// The current scanner returns examples. Never interpret them as verified photo detections.
const ingredients=new Set();
const manual=new Set(), excluded=new Set();
const combos=[['tahu','tempe'],['wortel','kentang','kubis','daun bawang'],['ayam','bawang merah','bawang putih','cabai']];
const presets=[...document.querySelectorAll('#presets button')];
const drop=$('#drop'), preview=$('#preview'), scan=$('#start-scan'), threshold=$('#threshold');
let file=null, stream=null, preset=-1, busy=false, choice=0, candidates=null;
function refreshSource(){
  preview.hidden=$('#photo-tools').hidden=!file;
  $('#choose').hidden=!!file;
  presets.forEach((el,i)=>el.setAttribute('aria-pressed',preset===i));
  threshold.disabled=busy || preset>=0;
  $('#sensitivity-note').textContent=preset>=0?'Kepekaan hanya berlaku untuk foto.':'Makin tinggi nilainya, makin banyak saran bahan yang ditampilkan.';
  scan.disabled=busy || (!file && preset<0);
  scan.querySelector('span').textContent=busy?'Memindai…':preset>=0?'Cari Resep':'Scan Bahan';
  $('#scan-note').textContent=preset>=0?'Resep dicocokkan dengan bahan pilihanmu.':'Pastikan bahan terlihat jelas dan tidak saling menutupi.';
}
function clearSource(index=-1){
  choice++;
  stopCamera();
  if(file) URL.revokeObjectURL(preview.src);
  preview.removeAttribute('src');
  photoLabels.replaceChildren();
  file=null;
  candidates=null;
  manual.clear();
  excluded.clear();
  preset=index;
  ingredients.clear();
  $('#ingredients').hidden=true;
  $('#scan-message').textContent=$('#photo-error').textContent='';
  refreshSource();
  render();
}
function photoError(message){ $('#photo-error').textContent=message; }
async function selectImage(image){
  if(!image || busy) return;
  const version=++choice;
  if(!['image/jpeg','image/png','image/webp'].includes(image.type) || image.size>10*1024*1024)
    return photoError('Pilih JPG, PNG, atau WebP hingga 10 MB.');
  const url=URL.createObjectURL(image);
  const test=new Image();
  test.src=url;
  try { await test.decode(); }
  catch { URL.revokeObjectURL(url); if(version===choice) photoError('Foto tidak bisa dibaca. Pilih foto lain.'); return; }
  if(version!==choice || busy){URL.revokeObjectURL(url);return;}
  clearSource();
  file=image;
  preview.src=url;
  refreshSource();
}
for(const input of [$('#photo-file'),$('#camera-file')]) input.onchange=()=>{
  selectImage(input.files[0]);
  input.value='';
};
$('#choose').onclick=$('#replace').onclick=()=>$('#photo-file').click();
$('#remove').onclick=()=>{clearSource();$('#choose').focus();};
drop.ondragover=e=>{e.preventDefault();if(!busy) drop.classList.add('over');};
drop.ondragleave=e=>{if(!drop.contains(e.relatedTarget)) drop.classList.remove('over');};
drop.ondrop=e=>{
  e.preventDefault();
  drop.classList.remove('over');
  if(e.dataTransfer.files.length!==1) return photoError('Pilih satu foto saja.');
  selectImage(e.dataTransfer.files[0]);
};
function stopCamera(){
  stream?.getTracks().forEach(track=>track.stop());
  if(stream) refreshSource();
  stream=null;
  $('#cam-box video').srcObject=null;
  $('#cam-box').hidden=true;
  drop.hidden=$('#camera').hidden=false;
}
window.addEventListener('pagehide',stopCamera);
document.addEventListener('visibilitychange',()=>{if(document.hidden) stopCamera();});
$('#camera').onclick=async()=>{
  if (!navigator.mediaDevices?.getUserMedia || matchMedia('(pointer:coarse)').matches)
    return $('#camera-file').click();
  const version=++choice;
  photoError('');
  try {
    const capture=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
    if(version!==choice || $('#scanner').hidden || document.hidden || busy){
      capture.getTracks().forEach(track=>track.stop());
      return;
    }
    stream=capture;
    $('#cam-box video').srcObject=stream;
    $('#cam-box').hidden=false;
    drop.hidden=$('#camera').hidden=true;
    scan.disabled=true;
  } catch {photoError('Kamera tidak tersedia. Izinkan akses kamera atau pilih foto dari perangkat.');}
};
$('#cancel-cam').onclick=()=>{stopCamera();refreshSource();};
$('#snap').onclick=()=>{
  const video=$('#cam-box video');
  if(!video.videoWidth) return;
  const canvas=document.createElement('canvas');
  canvas.width=video.videoWidth;
  canvas.height=video.videoHeight;
  canvas.getContext('2d').drawImage(video,0,0);
  const version=choice;
  stopCamera();
  refreshSource();
  canvas.toBlob(blob=>{
    if(blob && choice===version) selectImage(new File([blob],'kamera.jpg',{type:'image/jpeg'}));
  },'image/jpeg',.9);
};
const photoLabels=$('#photo-labels');
const boxesByName=new Map();
function drawLabels(){
  photoLabels.replaceChildren();
  const w=preview.clientWidth, h=preview.clientHeight;
  if(!candidates || !w || !h || !preview.naturalWidth) return;
  // Follow object-fit: contain, including the margins around portrait photos.
  const scale=Math.min(w/preview.naturalWidth,h/preview.naturalHeight);
  const width=preview.naturalWidth*scale, height=preview.naturalHeight*scale;
  const colors=['#168443','#007caa','#a44d0b','#6944af','#a53562'];
  const placed=[];
  for(const [name,box] of boxesByName){
    if(!box) continue;
    const [left,top,right,bottom]=box;
    const x=(w-width)/2+left*width, y=(h-height)/2+top*height;
    const frame=document.createElement('div');
    const label=document.createElement('span');
    const color=colors[candidates.findIndex(item=>item.name===name)%colors.length];
    frame.style.setProperty('--outline',color);
    Object.assign(frame.style,{
      left:x+'px',top:y+'px',width:(right-left)*width+'px',height:(bottom-top)*height+'px'
    });
    label.textContent=name;
    frame.append(label);
    photoLabels.append(frame);
    const lw=label.offsetWidth, lh=label.offsetHeight;
    const start=Math.min(x,w-lw);
    let tagY=y-lh;
    if(tagY<0 || placed.some(p=>start<p.end && start+lw>p.x && Math.abs(p.y-tagY)<lh)){
      tagY=Math.min(y,h-lh);
    }
    placed.push({x:start,y:tagY,end:start+lw});
    label.style.left=start-x+'px';
    label.style.top=tagY-y+'px';
  }
}
new ResizeObserver(drawLabels).observe(preview);
preview.addEventListener('load',drawLabels);
function showIngredients(){
  $('#ingredients').hidden=false;
  const count=candidates?boxesByName.size:0;
  $('#ingredients h2').textContent=count?count+' bahan terdeteksi':candidates&&!ingredients.size?'Hasil pemindaian':'Bahan pilihanmu';
  $('#chips').innerHTML=[...ingredients].map(item=>{
    const name=escapeHTML(item);
    return `<button type="button" data-name="${name}" aria-label="Hapus ${name}">${name}<i>${icon('close')}</i></button>`;
  }).join('');
  drawLabels();
  $('#scan-message').textContent=ingredients.size?'':candidates?'Belum ada bahan yang terlihat. Coba naikkan kepekaan, ganti foto, atau tambahkan bahan sendiri.':'Tambahkan bahan untuk mencari resep.';
  if(ingredients.size>30) $('#scan-message').textContent='Pilih maksimal 30 bahan untuk bertanya kepada Chef AI.';
  render();
}
$('#chips').onclick=e=>{
  const btn=e.target.closest('button');
  if(btn){
    const name=btn.dataset.name;
    excluded.add(name);
    manual.delete(name);
    ingredients.delete(name);
    boxesByName.delete(name);
    showIngredients();
  }
};
$('#add-ingredient').onsubmit=e=>{
  e.preventDefault();
  const input=e.target.querySelector('input');
  const name=input.value.trim().toLowerCase();
  if(name) {
    manual.add(name);
    excluded.delete(name);
    ingredients.add(name);
  }
  input.value='';
  showIngredients();
};
presets.forEach((btn,i)=>btn.onclick=()=>{
  clearSource(preset===i?-1:i);
  if(preset>=0) $('#scan-note').textContent=combos[i].join(' · ');
});
function filterCandidates(){
  ingredients.clear();
  boxesByName.clear();
  for(const item of candidates){
    if(typeof item.confidence==='number' && item.confidence < 1-threshold.value/100) continue;
    const name=typeof item==='string'?item:item.name;
    if(name && !excluded.has(name.toLowerCase())){
      const key=name.toLowerCase();
      ingredients.add(key);
      if(!manual.has(key)) boxesByName.set(key,item.box);
    }
  }
  manual.forEach(name=>ingredients.add(name));
  showIngredients();
}
threshold.oninput=()=>{
  $('.sensitivity output').textContent=threshold.value+'%';
  threshold.style.setProperty('--position',threshold.value+'%');
  if(candidates) filterCandidates();
};
scan.onclick=async()=>{
  if(busy) return;
  if(preset>=0){
    ingredients.clear();
    combos[preset].forEach(item=>ingredients.add(item));
    showIngredients();
    $('#ingredients').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
    return;
  }
  if(!file) return;
  const data=new FormData();
  data.set('image',file);
  busy=true;
  photoError('');
  drop.classList.add('scanning');
  const controls=[$('#replace'),$('#remove'),$('#camera'),...presets,threshold];
  controls.forEach(el=>el.disabled=true);
  refreshSource();
  try {
    const response=await api('scan_api',data);
    candidates=response.detected_ingredients;
    filterCandidates();
    if(!$('#scanner').hidden) (boxesByName.size?drop:$('#ingredients')).scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'center'});
  } catch(error){photoError(error.message);}
  finally{
    busy=false;
    drop.classList.remove('scanning');
    controls.forEach(el=>el.disabled=false);
    refreshSource();
  }
};

function render() {
  resetPointer();
  $('#clear-query').hidden = !query.value;
  const favorites = !!user && location.hash === '#favorit';
  const scanning = !!user && location.hash === '#unggah';
  const chatting = !!user && location.hash === '#chef';
  $('#chef').hidden=!chatting && !$('#chef').closest('dialog[open]');
  $('main>header').hidden=chatting;
  $('.skip').textContent=chatting?'Langsung ke pesan':'Langsung ke resep';
  const term = query.value.trim().replace(/\s+/g, ' ').toLowerCase();
  const showingUpload = scanning && !term;
  $('.skip').onclick=e=>{if(scanning || favorites){e.preventDefault();(showingUpload?$('#choose').hidden?$('#camera'):$('#choose'):$('#koleksi')).focus();}};
  if (!showingUpload) stopCamera();
  $('#scanner').hidden=!showingUpload;
  $('#ask-chef').hidden=location.hash==='#chef' || !!window.frameElement;
  $('#ask-chef').disabled=showingUpload && ingredients.size>30;
  if(chatting) $('.skip').onclick=e=>{e.preventDefault();$('#chef textarea')?.focus();};
  $('#intro').hidden = chatting || scanning || favorites || !!term;
  $('#koleksi').hidden = chatting || (showingUpload && !ingredients.size);
  $('#koleksi').classList.toggle('collection',favorites || scanning);
  $('#heading').innerHTML = favorites ? 'Resep <span>Favorit</span>' : term ? 'Hasil pencarian' : scanning ? 'Rekomendasi <span>Resep</span>' : 'Jelajahi Resep Nusantara';
  $('#sub').hidden = !favorites && !showingUpload && !!term;
  $('#sub').textContent = favorites ? (warning ? 'Resep yang kamu simpan.' : saved.size+' resep tersimpan. Temukan lagi masakan yang kamu suka.') :
    showingUpload ? 'Diurutkan berdasarkan kecocokan bahan utama.' : 'Koleksi resep rumahan lezat, lengkap dengan nilai gizi & estimasi waktu.';
  $('#no-favorites').hidden=!(favorites && !loading && !warning && !saved.size);
  $('.filters').hidden=showingUpload || !$('#no-favorites').hidden;
  updateCount();
  document.querySelectorAll('nav a,nav [data-panel]').forEach(link => {
    if (chatting ? link.dataset.panel==='chat' : scanning ? link.dataset.panel==='scan' : link.hash === (favorites ? '#favorit' : '#home')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.querySelectorAll('[data-key]').forEach(btn => btn.setAttribute('aria-pressed',btn.dataset.key === category));
  const scores=new Map();
  const total=showingUpload ? new Set([...ingredients].map(ingredientKey)).size : 0;
  const matches = recipes.filter(r => {
    if (showingUpload) {

      const {matched,missing}=ingredientMatch(r);
      scores.set(r,{hits:matched.length,needed:missing.length});
      return matched.length>0;
    }
    if (favorites && !saved.has(String(r.id))) return false;
    if (category === 'meat' && !r.main_ingredients.some(item => /ayam|sapi|kambing|bebek/i.test(item))) return false;
    if (category && category !== 'meat' && r.category !== category) return false;
    return [r.title,r.category,...r.main_ingredients,...(r.seasonings || [])].join(' ').toLowerCase().includes(term);
  });
  if(showingUpload && matches.length){
    matches.sort((a,b)=>scores.get(b).hits-scores.get(a).hits || scores.get(a).needed-scores.get(b).needed);
    const best=scores.get(matches[0]).hits;
    $('#sub').textContent=best===total
      ? 'Resep yang memakai semua bahan pilihanmu tampil lebih dulu.'
      : `Belum ada resep yang memakai semua bahan. Pilihan teratas memakai ${best} dari ${total} bahanmu.`;
  }
  const empty = favorites && !saved.size ? '' : showingUpload ? 'Belum ada resep yang cocok. Coba tambahkan bahan lain.' : 'Tidak ada resep yang cocok. Coba bahan atau kategori lain.';
  statusLine.textContent = [warning,loading ? 'Memuat resep…' : matches.length ? '' : empty].filter(Boolean).join(' ');
  gridPhotos.disconnect();
  for (const card of grid.children) reveal.unobserve(card);
  grid.innerHTML = matches.map(r => {
    const title = escapeHTML(r.title), id = escapeHTML(r.id);
    return `<article>
      <div class="cover">
        <img data-src="${escapeHTML(image(r))}" alt="" width="617" height="406" decoding="async">
        <button class="heart" data-save="${id}" aria-label="Favoritkan ${title}" aria-pressed="${saved.has(String(r.id))}"><i data-icon="heart">${icon('heart')}</i></button>
        <span class="time"><i>${icon('clock')}</i>${escapeHTML(r.prep_time_minutes)} menit</span>
      </div>
      <div class="details">
        <h3>${title}</h3>
        <p>${escapeHTML(r.main_ingredients.slice(0,favorites ? 5 : 3).join(', '))}</p>
        <div class="meta"><span>${showingUpload ? scores.get(r).hits+' dari '+total+' bahan' : escapeHTML(r.difficulty || 'Kesulitan belum dinilai')}</span>
          <button data-detail="${id}" aria-label="Lihat Resep ${title}">Lihat Resep <i data-icon="arrow">${icon('arrow')}</i></button>
        </div>
      </div></article>`;
  }).join('');
  for (const photo of grid.querySelectorAll('img[data-src]')) gridPhotos.observe(photo);
  if (!term) for (const card of grid.children) reveal.observe(card);
}

function show(title, html) {
  $('#title').textContent = title;
  $('#content').innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $('.close').focus();
}
function ingredientKey(name){
  const aliases={toge:'tauge',kubis:'kol',cabe:'cabai','daging ayam':'ayam','telur ayam':'telur',mie:'mi'};
  return name.trim().replace(/\s+/g, ' ').toLowerCase().replace(/\b(toge|kubis|cabe|daging ayam|telur ayam|mie)\b/g,key=>aliases[key]);
}
function ingredientMatch(recipe){
  const available=new Set([...ingredients].map(ingredientKey));
  const tags=[...new Set(recipe.ingredient_tags.map(ingredientKey))];
  const matched=tags.filter(tag=>available.has(tag));
  return {matched,missing:tags.filter(tag=>!available.has(tag)),percentage:Math.round(100*matched.length/tags.length)};
}
const recipePage = $('#recipe-page');
const homeTitle = document.title;
const recipeId = () => location.hash.match(/^#resep\/(\d+)$/)?.[1];
function detail(r) {
  if (!r || recipePage.open) return;
  const origin={hash:location.hash,y:scrollY,term:query.value,category};
  history.pushState({origin},'', '#resep/'+r.id);
  showRecipe(r,origin);
}

function dismissRecipe(){
  if (recipePage.classList.contains('closing')) return;
  if (recipePage.origin) history.back();
  else location.replace('#home');
}
function backdrop(el,close){
  const outside=e=>e.target===el &&
    (e.clientX<el.offsetLeft || e.clientX>el.offsetLeft+el.offsetWidth || e.clientY<el.offsetTop || e.clientY>el.offsetTop+el.offsetHeight);
  let down=false;
  el.onpointerdown=e=>down=outside(e);
  el.onclick=e=>{ if(down && outside(e)) close(); down=false; };
}
const zoom=$('#recipe-zoom');
backdrop(zoom,()=>zoom.close());
backdrop(recipePage,dismissRecipe);
recipePage.oncancel=e=>{e.preventDefault();dismissRecipe();};
let closeTimer;
function routeRecipe() {
  if(loading) return;
  clearTimeout(closeTimer);
  zoom.close();
  if(recipeId()) return showRecipe(find(recipeId()),history.state?.origin);
  if(!recipePage.open) return reset();
  const origin=recipePage.origin;
  recipePage.classList.add('closing');
  closeTimer=setTimeout(()=>{
    recipePage.close();
    if(recipePage.contains($('#ask-chef'))) $('#home').append($('#ask-chef'));
    $('#ask-chef').hidden=location.hash==='#chef' || !!window.frameElement;
    recipePage.replaceChildren();
    document.title=homeTitle;
    if(origin?.hash===location.hash){
      query.value=origin.term;
      category=origin.category;
      if(location.hash==='#favorit' || !recipePage.trigger?.isConnected) render();
      const target=recipePage.trigger;
      if(target?.isConnected && target.getClientRects().length) target.focus({preventScroll:true});
      else ($('#grid [data-detail="'+recipePage.dataset.id+'"]')||query).focus({preventScroll:true});
      window.scrollTo({top:origin.y,behavior:'instant'});
    }else reset();
  },reduced.matches?0:200);
}
function recipeInteractions(r){
  const body=$('.recipe-body'), bar=$('.recipe-bar');
  const photo=$('.recipe-photo img');
  const ready=()=>photo.classList.add('loaded');
  photo.onload=ready;
  if(photo.complete) ready();
  $('.recipe-photo').onclick=()=>{
    const large=zoom.querySelector('img');
    large.src=photo.src;
    large.alt=r.title;
    zoom.showModal();
  };
  let drag;
  bar.onpointerdown=e=>{
    if(!matchMedia('(max-width:740px)').matches || body.scrollTop>0 || e.target.closest('button')) return;
    drag=e.clientY;
    bar.setPointerCapture(e.pointerId);
  };
  bar.onpointermove=e=>{
    if(drag!=null && !reduced.matches) recipePage.style.translate='0 '+Math.max(0,e.clientY-drag)+'px';
  };
  bar.onlostpointercapture=()=>{drag=null;recipePage.style.translate='';};
  bar.onpointerup=e=>{if(drag!=null && e.clientY-drag>90) dismissRecipe();};

  const key='sisa:prep:'+r.id;
  const checks=[...body.querySelectorAll('fieldset input')];
  const steps=[...body.querySelectorAll('.method input')];
  function progress(selector,n,total){
    $(selector+' .track i').style.transform='scaleX('+(total?n/total:0)+')';
    $(selector+' output').textContent=n+' dari '+total+(selector==='.prep'?' bahan siap':' langkah selesai');
  }
  try{
    const savedChecks=JSON.parse(localStorage.getItem(key)||'[]');
    checks.forEach(c=>c.checked=savedChecks.includes(c.value));
  }catch{}
  function prep(save){
    const checked=checks.filter(c=>c.checked);
    progress('.prep',checked.length,checks.length);
    if(save) try{
      localStorage.setItem(key,JSON.stringify(checked.map(c=>c.value)));
    }catch{ $('#recipe-feedback').textContent='Checklist hanya tersimpan selama resep dibuka.'; }
  }
  const nextStep=$('#method-next');
  nextStep.onclick=()=>{
    const current=steps.find(s=>!s.checked);
    if(!current) return;
    current.checked=true;
    timeline();
  };
  function timeline(){
    const active=steps.find(s=>!s.checked);
    steps.forEach(s=>s.closest('li').classList.toggle('current',s===active));
    const done=steps.filter(s=>s.checked).length;
    progress('.method',done,steps.length);
    nextStep.disabled=!active;
    nextStep.querySelector('span').textContent=!active?'Semua selesai':done===steps.length-1?'Selesai':'Selanjutnya';
    nextStep.querySelector('i').innerHTML=icon(done>=steps.length-1?'check':'arrow');
  }
  prep(false);
  timeline();
  body.onchange=e=>e.target.closest('fieldset')?prep(true):timeline();
  $('#clear-prep').onclick=()=>{checks.forEach(c=>c.checked=false);prep(true);};
}
function amount(item,ratio) {
  if (!item.quantity || /secukupnya/i.test([item.name,item.unit,item.notes].join(' '))) return '';
  const n=item.quantity*ratio, whole=Math.floor(n);
  const fractions={125:'⅛',250:'¼',333:'⅓',375:'⅜',500:'½',625:'⅝',667:'⅔',750:'¾',875:'⅞'};
  const fraction=fractions[Math.round((n-whole)*1000)];
  return fraction ? (whole||'')+fraction : n.toLocaleString('id-ID',{maximumFractionDigits:3});
}

function showRecipe(r,origin) {
  const shortcut=$('#ask-chef');
  recipePage.origin=origin;
  recipePage.dataset.id=r?.id||'';
  recipePage.classList.remove('closing');
  recipePage.trigger=document.activeElement;
  stopCamera();
  document.title=(r?.title||'Resep tidak ditemukan')+' — Sisa Kulkas';
  recipePage.innerHTML=`<div class="recipe-bar"><button id="recipe-back" aria-label="Kembali"><i>${icon('arrow')}</i><span>Kembali</span></button>
    <img alt="Sisa Kulkas" src="${$('.brand img').src}"><button id="recipe-close" aria-label="Tutup resep"><i>${icon('close')}</i></button></div>`;
  $('#recipe-back').onclick=$('#recipe-close').onclick=dismissRecipe;
  if(!recipePage.open) recipePage.showModal();
  if(!window.frameElement){
    shortcut.hidden=false;
    recipePage.append(shortcut);
  }
  if (!r) {
    recipePage.insertAdjacentHTML('beforeend','<h1 id="recipe-name">'+(warning?'Katalog belum terhubung. Coba muat ulang.':'Resep tidak ditemukan.')+'</h1>');
    return;
  }
  const score=origin?.hash==='#unggah' && ingredients.size?ingredientMatch(r):null;
  const esc=escapeHTML;
  const items=[];
  const labels={main:'Bahan Utama',aromatics:'Bumbu Aromatik (Cemplung)',ground_spices:'Bumbu Halus',seasonings:'Bumbu Pelengkap',extras:'Bahan Tambahan'};
  const groups=Object.entries(labels).map(([key,label])=>{
    const list=r.ingredient_groups?.[key];
    if(!list?.length) return '';
    return `<fieldset><legend>${label}</legend>${list.map(item=>{
      items.push(item);
      return `<label><input type="checkbox" value="${esc(key+items.length+item.name)}"><i>${icon("check")}</i><span><b class="measure">${amount(item,1)}</b> ${esc([item.unit,item.name].filter(Boolean).join(' '))}${item.notes?' <small>('+esc(item.notes)+')</small>':''}</span></label>`;
    }).join('')}</fieldset>`;
  }).join('');
  const note=(title,lines)=>lines?.length?`<section><h2>${title}</h2>${lines.map(line=>'<p>'+esc(line)+'</p>').join('')}</section>`:'';
  const base=Number(r.servings);
  const stat=(name,text,label)=>text?`<span><i>${icon(name).repeat(name==='chef'?2:1)}</i>${esc(text)}<small>${label}</small></span>`:'';
  const rating=Number(r.rating);
  const stars=rating>0 && rating<=5
    ? `<span class="recipe-rating"><i style="--score:${rating*20}%">${icon('star').repeat(5)}</i>${rating.toLocaleString('id-ID')}</span>` : '';
  recipePage.insertAdjacentHTML('beforeend',`<div class="recipe-body"><div class="recipe-columns">
    <div class="recipe-side"><button class="recipe-photo" aria-label="Perbesar foto"><img src="${esc(image(r))}" alt="${esc(r.title)}"><i>${icon('expand')}</i></button></div>
    <div class="recipe-copy">
      <span class="recipe-category">${esc(r.category)}</span><h1 id="recipe-name" tabindex="-1">${esc(r.title)}</h1>
      ${r.description?'<p>'+esc(r.description)+'</p>':''}
      <div class="recipe-stats">
        ${stat('clock',r.prep_time_minutes && r.prep_time_minutes+' Menit','Waktu Masak')}
        ${stat('chef',r.difficulty,'Tingkat Kesulitan')}
        ${base>0?`<span class="serving"><i>${icon('profile')}</i>
          <span class="portion-controls"><button aria-label="Kurangi porsi" id="minus">−</button>
          <output id="portion-stat" aria-label="Jumlah porsi" aria-live="polite">${base}</output>
          <button aria-label="Tambah porsi" id="plus">+</button></span><small>Porsi Saji</small></span>`:''}
        ${stars}
      </div>
      ${base>0?`<button id="restore" hidden>Kembali ke ${base} porsi</button>`:''}
      <div class="recipe-actions"><button class="outline" data-save="${esc(r.id)}" aria-pressed="${saved.has(String(r.id))}"><i>${icon('heart')}</i><span>${saved.has(String(r.id))?'Tersimpan':'Simpan'}</span></button>
      <button class="outline" id="share-recipe"><i>${icon('shareRecipe')}</i>Bagikan</button></div>
      <div id="recipe-feedback" role="status"></div>
      ${score?note('Bahan tersedia ('+score.percentage+'% cocok)',[score.matched.join(', ')||'Belum ada','Bahan yang kurang: '+(score.missing.join(', ')||'Semua bahan tersedia')]):''}
      <section class="prep"><h2>Persiapan Bahan</h2><button id="clear-prep">Reset checklist</button><output></output><div class="track"><i></i></div></section>${groups}
    </div></div>
    <section class="method"><h2>Cara Memasak</h2><output></output><div class="track"><i></i></div><ol>${r.steps.map((s,i)=>`<li><label><input type="checkbox"><b>${i+1}</b><span>${s.title?'<strong>'+esc(s.title)+'</strong>':''}${esc(typeof s==='string'?s:s.description||s.text||'')}</span></label></li>`).join('')}</ol>
      <button id="method-next" class="solid"><span>Selanjutnya</span><i></i></button>
    </section>
    </div>`);
  const body = recipePage.querySelector('.recipe-body');
  const method = body.querySelector('.method');
  method.querySelector('h2').textContent = 'Cara Membuat';
  method.querySelector('ol').after(method.querySelector('output'), method.querySelector('.track'));
  body.append(body.querySelector('.prep'), $('#recipe-close'));
  $('#recipe-name').focus({preventScroll:true});
  recipeInteractions(r);
  if(base>0){
    const output=$('.serving output');
    let count=base;
    function change(n){
      const delta=n-count;
      count=Math.max(1,n);
      output.textContent=count;
      $('#minus').disabled=count===1;
      $('#restore').hidden=count===base;
      recipePage.querySelectorAll('.measure').forEach((el,i)=>{
        const next=amount(items[i],count/base);
        if(el.textContent===next) return;
        el.textContent=next;
        if(!reduced.matches) el.animate([{background:'#cce6b3'},{background:'transparent'}],{duration:320});
      });
      if(delta && !reduced.matches && !document.activeElement.matches(':focus-visible')) output.animate([{opacity:.45,transform:'translateY('+Math.sign(delta)*6+'px)'},{opacity:1,transform:'none'}],{duration:180});
    }
    change(base);
    $('#minus').onclick=()=>change(count-1);
    $('#plus').onclick=()=>change(count+1);
    $('#restore').onclick=()=>change(base);
  }
  $('#share-recipe').onclick=async()=>{
    const url=location.href, status=$('#recipe-feedback');
    if(navigator.share){
      try { await navigator.share({title:r.title,url}); status.textContent='Resep dibagikan.'; return; }
      catch(e){ if(e.name==='AbortError') return; }
    }
    try {await navigator.clipboard.writeText(url); status.textContent='Tautan resep disalin.';}
    catch {window.prompt('Salin tautan resep ini',url);}
  };
}
let saveTimer;
function updateCount(){
  const count=$('#saved-count');
  count.hidden=loading || !saved.size;
  count.textContent=saved.size;
}
const pending = new Set();
function requireFavoriteLogin(id, owner, save=true) {
  if (location.hash==='#favorit') history.replaceState(null,'','#home');
  return openAuth('login',{
    message:'Masuk dulu untuk menyimpan resep favoritmu.',
    async onLogin(account){
      // Resume only this modal's action. A stale tab must not change another account.
      if (id && (!owner || String(owner)===String(account.id))) {
        try {
          await api('favorites_api',{recipe_id:Number(id),user_id:account.id,save});
        } catch {
          sessionStorage.setItem('favoriteNotice','Perubahan favorit gagal. Silakan coba lagi.');
        }
      }
      if (!id) history.replaceState(null,'','#favorit');
      location.reload();
    }
  });
}

let expiryTimer;
function clearFavorites(){
  clearTimeout(expiryTimer);
  user=null;
  saved.clear();
  $('#account').innerHTML=guestAccount;
  $('#save-notice').textContent='';
  document.querySelectorAll('[data-save]').forEach(el=>{
    el.setAttribute('aria-pressed','false');
    el.classList.remove('added','removed');
    if(el.querySelector('span')) el.querySelector('span').textContent='Simpan';
  });
  if($('#recipe-feedback')) $('#recipe-feedback').textContent='';
  render();
}
function checkExpiry(seconds){
  clearTimeout(expiryTimer);
  expiryTimer=setTimeout(checkAccount,(seconds || 1801)*1000);
}
async function checkAccount(){
  if (!user || loading) return;
  const owner=user;
  try {
    const session=await api('user_session');
    if(user!==owner) return;
    if(session.user?.id===owner.id) return checkExpiry(session.expires_in);
    clearFavorites();
    if(session.user) location.reload();
    else if(location.hash==='#favorit') requireFavoriteLogin();
  } catch {
    if(user===owner) clearFavorites();
  }
}
window.addEventListener('sisa-logout',clearFavorites);
window.accountUpdates?.addEventListener('message',()=>{
  clearFavorites();
  location.reload();
});
document.addEventListener('visibilitychange',()=>{ if(!document.hidden) checkAccount(); });

async function favorite(id) {
  if (loading || pending.has(id)) return;
  if (!user) return requireFavoriteLogin(id);
  const owner=user, save=!saved.has(id);
  pending.add(id);
  try {
    const result=await api('favorites_api',{recipe_id:Number(id),user_id:owner.id,save});
    if(user!==owner) return;
    const active=result.is_favorite;
    if (active) saved.add(id);
    else saved.delete(id);
    document.querySelectorAll('[data-save]').forEach(el=>{
      if (el.dataset.save !== id) return;
      if (el.classList.contains('heart')) {
        el.setAttribute('aria-pressed',active);
        el.classList.toggle('added',active);
        el.classList.toggle('removed',!active);
      }
      else {
        el.setAttribute('aria-pressed',active);
        el.querySelector('span').textContent=active?'Tersimpan':'Simpan';
      }
    });
    updateCount();
    const message=active?'Resep disimpan ke favorit.':'Resep dihapus dari favorit.';
    if (recipePage.open) $('#recipe-feedback').textContent=message;
    else {
      $('#save-notice').textContent=message;
      clearTimeout(saveTimer);
      saveTimer=setTimeout(()=>$('#save-notice').textContent='',2300);
    }
    if (location.hash==='#favorit') {
      const card=[...grid.querySelectorAll('[data-save]')].find(el=>el.dataset.save===id)?.closest('article');
      if (card && !active && !reduced.matches) {
        await card.animate([{opacity:1},{opacity:0,transform:'translateY(5px) scale(.97)'}],{duration:220,fill:'forwards'}).finished;
      }
      if(location.hash==='#favorit') render();
    }
  } catch (err) {
    if (user!==owner) return;
    if (err.status===401 || err.status===409) {
      clearFavorites();
      if(err.status===409) return location.reload();
      return requireFavoriteLogin(id,owner.id,save);
    }
    const error = 'Gagal memperbarui favorit. Coba masuk lagi atau periksa koneksi.';
    if (recipePage.open) $('#recipe-feedback').textContent = error;
    else show('Favorit belum berubah',error);
  } finally { pending.delete(id); }
}

function panel(key) {
  if (key === 'login' || key === 'register') return openAuth(key);
  if (!user) {
    sessionStorage.setItem('homePanel',key);
    return panel('login');
  }
  location.hash=key==='chat'?'chef':key==='scan'?'unggah':'favorit';
  reset();
  window.scrollTo(0,0);
}

function reset() { query.value=''; category=''; render(); }
document.addEventListener('click',event=>{
  const button = event.target.closest('button,a');
  if (!button) return;
  const data = button.dataset;
  if ('key' in data) { category=data.key; render(); }
  if (data.detail) detail(find(data.detail));
  if (data.save) favorite(data.save);
  if (data.panel) panel(data.panel);
  if (button.classList.contains('close')) dialog.close();
  if (button.id==='all') reset();
  if (button.hash==='#home') {
    event.preventDefault();
    location.hash='home';
    reset();
    window.scrollTo(0,0);
  }
  if (button.hash==='#favorit') {
    event.preventDefault();
    if(!user) return requireFavoriteLogin();
    location.hash='favorit';
    reset();
    window.scrollTo(0,0);
  }
});
dialog.addEventListener('close',()=>sessionStorage.removeItem('homePanel'));
query.addEventListener('input',render);
window.addEventListener('hashchange',()=>{
  routeRecipe();
  if(!loading && location.hash==='#favorit'){
    if(user) checkAccount();
    else requireFavoriteLogin();
  }
});

function initCarousel(items) {
  const root = $('.carousel');
  const viewport = $('.viewport');
  const track = $('#popular');
  const toggle = $('#autoplay');
  let onscreen = false, keyboardFocus = false;
  const n = items.length;
  let index = 0, pitch = 0, visible = 0, timer, motion, drag;
  let paused = reduced.matches, hovering = false, suppressClick = false;

  // Start on the middle copy. The outer copies keep both edges filled during wrapping.
  const cards = items.map(r=>`<button class="feature${r.title.length > 16 ? ' long' : ''}" data-detail="${escapeHTML(String(r.id))}" inert>
    <strong>${escapeHTML(r.title)}</strong><span>Lihat <i data-icon="arrow">${icon('arrow')}</i></span>
    <img src="${image(r)}" width="617" height="406" draggable="false" alt=""></button>`).join('');
  track.innerHTML = cards.repeat(3);
  $('#dots').innerHTML = items.map(r=>`<button aria-label="Tampilkan ${escapeHTML(r.title)}"></button>`).join('');
  const dots = [...$('#dots').children];
  const position = (i, dx=0) => `translateX(${-(n+i)*pitch+dx}px)`;

  function schedule() {
    clearTimeout(timer);
    if (onscreen && !reduced.matches && !paused && !hovering && !drag && !document.hidden && !$('dialog[open]') &&
        !$('#intro').hidden && !keyboardFocus) {
      timer = setTimeout(()=>{
        if (!root.querySelector(':focus-visible')) move(1);
      },3500);
    }
  }
  function draw() {
    track.style.transform = position(index);
    [...track.children].forEach((card,i)=>{
      card.inert = i < n+index || i >= n+index+visible;
    });
    dots.forEach((dot,i)=>{
      if (i === index) dot.setAttribute('aria-current','true');
      else dot.removeAttribute('aria-current');
    });
  }
  function move(step,dx=0) {
    if (motion || drag || !pitch) return;
    const target = index + step;
    const from = position(index,dx);
    index = (target+n)%n;
    draw();
    if (!reduced.matches && (step || dx)) {
      motion = track.animate([{transform:from},{transform:position(target)}],
        {duration:step ? 700 : 260,easing:'cubic-bezier(.25,.8,.25,1)'});
      if (step) {
        // Animate both copies at the seam so the resting image has no offset.
        const end = n+Math.max(target,target-step)+visible;
        const first = n+Math.min(target,target-step);
        for (const card of [...track.children].slice(first,end)) {
          card.querySelector('img').animate(
            [{translate:'0 -50%'},{translate:Math.sign(step)*7+'px -50%'},{translate:'0 -50%'}],
            {duration:700,easing:'ease-in-out'});
        }
      }
      motion.onfinish = ()=>{ motion = null; };
    }
    schedule();
  }
  function layout() {
    motion?.cancel();
    motion = drag = null;
    visible = Number(getComputedStyle(track).getPropertyValue('--count'));
    pitch = track.children[1].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
    draw();
    schedule();
  }
  function setPaused(value) {
    paused = value;
    document.body.classList.toggle('paused',paused);
    toggle.hidden = reduced.matches;
    toggle.textContent = paused ? 'Lanjutkan putaran otomatis' : 'Jeda putaran otomatis';
    schedule();
  }
  $('#prev').onclick = ()=>move(-1);
  $('#next').onclick = ()=>move(1);
  dots.forEach((dot,i)=>dot.onclick = ()=>{
    const diff = i-index;
    move(Math.abs(diff)>n/2 ? diff-Math.sign(diff)*n : diff);
  });
  toggle.onclick = ()=>setPaused(!paused);
  reduced.onchange = ()=>{ layout(); setPaused(reduced.matches); };
  root.onpointerenter = e=>{ hovering = e.pointerType==='mouse'; schedule(); };
  root.onpointerleave = ()=>{ hovering = false; schedule(); };
  root.addEventListener('focusin',e=>{
    keyboardFocus = e.target.matches(':focus-visible');
    schedule();
  });
  root.onkeydown = ()=>{ keyboardFocus = true; schedule(); };
  root.addEventListener('pointerdown',()=>{ keyboardFocus = false; schedule(); },true);
  root.addEventListener('focusout',e=>{
    if (root.contains(e.relatedTarget)) return;
    keyboardFocus = false;
    schedule();
  });
  document.addEventListener('visibilitychange',schedule);
  const visibility = new IntersectionObserver(([entry])=>{
    onscreen = entry.isIntersecting;
    schedule();
  });
  const modal = new MutationObserver(schedule);
  const size = new ResizeObserver(layout);
  function connect() {
    visibility.observe(viewport);
    modal.observe(recipePage,{attributes:true,attributeFilter:['open']});
    modal.observe(dialog,{attributes:true,attributeFilter:['open']});
    modal.observe($('#auth-modal'),{attributes:true,attributeFilter:['open']});
    size.observe(track);
  }
  connect();
  window.addEventListener('pagehide',()=>{
    clearTimeout(timer);
    motion?.cancel();
    visibility.disconnect();
    modal.disconnect();
    size.disconnect();
    window.removeEventListener('pointerup',release);
    window.removeEventListener('pointercancel',release);
  });
  window.addEventListener('pageshow',event=>{
    if (event.persisted) connect();
  });

  viewport.onpointerdown = e=>{
    suppressClick = false;
    if (motion || !e.isPrimary || e.button !== 0) return;
    drag = {id:e.pointerId,start:e.clientX,dx:0};
    window.addEventListener('pointerup',release);
    window.addEventListener('pointercancel',release);
    schedule();
  };
  viewport.onpointermove = e=>{
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX-drag.start;
    if (!suppressClick && Math.abs(dx)<6) return;
    suppressClick = true;
    viewport.setPointerCapture(e.pointerId);
    drag.dx = Math.min(pitch,Math.max(-pitch,dx));
    track.style.transform = position(index,drag.dx);
  };
  function release(e) {
    if (drag && drag.id !== e.pointerId) return;
    window.removeEventListener('pointerup',release);
    window.removeEventListener('pointercancel',release);
    if (!drag) return;
    const {dx} = drag;
    drag = null;
    move(e.type==='pointerup' && Math.abs(dx)>Math.min(60,pitch*.16) ? -Math.sign(dx) : 0,dx);
  }
  viewport.addEventListener('click',e=>{
    if (suppressClick && e.detail) e.stopPropagation();
  },true);
  layout();
  if (!reduced.matches) {
    [...track.children].slice(n,n+visible).forEach((card,i)=>{
      card.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],
        {duration:420,delay:i*75,fill:'backwards',easing:'cubic-bezier(.23,1,.32,1)'});
    });
  }
  setPaused(paused);
}

async function init() {
  const [catalog, session] = await Promise.allSettled([
    api('recipes_api'), api('user_session')
  ]);
  recipes = catalog.value?.recipes || [];
  const examples = recipes.filter(r=>r.featured);
  if (!catalog.value) warning='Katalog belum terhubung.';
  user = session.value?.user;
  if (user) {
    $('#account').innerHTML = `<a id="profile-menu" href="dashboard.php" aria-label="Profil Saya" title="Profil Saya">${user.has_photo?'<img src="/backend/profile.php" alt="">':escapeHTML(([...user.name.trim()][0]||'?').toUpperCase())}</a>`;
    const owner=user;
    checkExpiry(session.value.expires_in);
    try {
      const result=await api('favorites_api');
      if(user!==owner || String(result.user_id)!==String(owner.id)) return location.reload();
      result.recipes.forEach(r=>saved.add(String(r.id)));
      // Only account-scoped legacy keys are attributable. Leave anonymous keys untouched.
      const legacy=new Map();
      for (const {id} of recipes) {
        const keys=['sisa:'+owner.id+':'+id];
        if(id>=13 && id<=18) keys.push('sisa:'+owner.id+':demo-'+id);
        const matches=keys.filter(k=>localStorage.getItem(k)==='true' && !localStorage.getItem(k+':migrated'));
        if(matches.length) legacy.set(String(id),matches);
      }
      if(legacy.size){
        const merged=await api('favorites_api',{merge:[...legacy.keys()],user_id:owner.id});
        if(user!==owner) return;
        for(const id of merged.merged){
          saved.add(String(id));
          for(const k of legacy.get(String(id))) localStorage.setItem(k+':migrated','1');
        }
      }
    } catch(err) {
      if(err.status===409) return location.reload();
      if(err.status===401) clearFavorites();
      else warning='Favorit belum dapat disinkronkan. Muat ulang untuk mencoba lagi.';
    }
  }
  if(sessionStorage.getItem('favoriteNotice')){
    warning=sessionStorage.getItem('favoriteNotice');
    sessionStorage.removeItem('favoriteNotice');
  }
  if (examples.length) initCarousel(examples);
  loading=false;
  if (!examples.length) {
    $('.carousel').hidden = true;
    $('.line').hidden = true;
  }
  render();
  if(recipeId()){
    if(!history.state?.origin){
      const hash=location.hash;
      history.replaceState(null,'','#home');
      history.pushState({origin:{hash:'#home',y:0,term:'',category:''}},'',hash);
    }
    return routeRecipe();
  }
  if (!user && location.hash==='#favorit') return requireFavoriteLogin();
  const next = sessionStorage.getItem('homePanel');
  if (!user && location.hash==='#chef') panel('chat');
  if (!user && location.hash==='#unggah') panel('scan');
  if (user && ['scan','chat','favorit'].includes(next)) {
    sessionStorage.removeItem('homePanel');
    panel(next);
  }
}
init();
