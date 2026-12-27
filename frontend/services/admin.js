import {icon,esc,pages,photo,frame,welcome,metrics,distribution,number} from '../components/admin-ui.js';

const $ = selector=>document.querySelector(selector);
const preview = document.body.hasAttribute('data-preview') || location.pathname.endsWith('/admin-preview.html');
const mobile = matchMedia('(max-width: 900px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const portal = $('#portal');
const login = 'login.html';
const pageSize = 6;
let maxMinutes=0;
let data, route, checked, busy=false, page=1, query='', filter='';
const list = values=>(values || []).join(', ');
const date = value=>value ? String(value).slice(0,10).split('-').reverse().join('/') : '—';
const control = (key,label,attr)=>`<button ${attr} title="${label}" aria-label="${label}">${icon(key)}</button>`;

async function request(path,body) {
  if (preview && (path!=='recipes_api' || body)) throw Error();
  const transport=body?sessionPost:fetch;
  const response=await transport('/backend/'+path+'.php',{
    cache:'no-store',credentials:preview?'omit':'same-origin',headers:{Accept:'application/json','Content-Type':'application/json'},
    ...(body ? {method:'POST',body:JSON.stringify(body)} : {})
  });
  if (!preview && [401,403].includes(response.status)) {
    portal.replaceChildren();
    location.replace(login);
    throw Error();
  }
  if (!response.ok) throw Error();
  const result=await response.json();
  if (result.success===false) throw Error();
  return result;
}

async function load() {
  if (busy) return;
  busy=true;
  portal.setAttribute('aria-busy','true');
  if ($('#refresh')) $('#refresh').disabled=true;
  try {
    if (!preview) {
      const session=await request('user_session');
      if (!session.logged_in || session.user?.role!=='admin') {
        portal.replaceChildren();
        location.replace(login);
        return;
      }
    }
    const payload=await request(preview?'recipes_api':'admin_api');
    if (!Array.isArray(payload.recipes)) throw Error();
    data=payload;
    checked=new Date().toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'medium'});
    if (!$('#view')) mount();
    render();
  } catch {
    data=null;
    document.body.classList.remove('drawer');
    portal.innerHTML=`<main class="panel failure"><h1>Data belum dapat dimuat</h1>
      <p>Periksa koneksi ke layanan ${preview?'katalog':'admin'} dan coba lagi.</p>
      <button class="primary" id="retry">Coba lagi</button> <a href="${login}">Login Admin</a></main>`;
    $('#retry').onclick=load;
  } finally {
    busy=false;
    portal.setAttribute('aria-busy','false');
  }
}

function menu(open) {
  document.body.classList.toggle('drawer',open);
  $('.skip').inert=open;
  $('.workspace').inert=open;
  $('#sidebar').inert=mobile.matches && !open;
  $('#collapse').setAttribute('aria-expanded',mobile.matches ? open : !document.body.classList.contains('compact'));
  if (open) $('nav a[aria-current]').focus();
}
function resize() {
  if (!$('#sidebar')) return;
  menu(false);
  $('#collapse').innerHTML=icon(mobile.matches?'menu':'panel');
  $('#collapse').setAttribute('aria-label',mobile.matches?'Buka navigasi':'Ubah lebar menu');
}
function mount() {
  portal.innerHTML=frame(preview,data.admin_name);
  $('#collapse').onclick=()=>{
    if (!mobile.matches) document.body.classList.toggle('compact');
    menu(mobile.matches);
  };
  $('#shade').onclick=()=>{menu(false);$('#collapse').focus();};
  $('#dismiss').onclick=$('#shade').onclick;
  $('nav').onclick=event=>{
    if (event.target.closest('a') && mobile.matches) {menu(false);$('#content').focus();}
  };
  resize();
  $('dialog').onclick=event=>{
    const modal=$('dialog');
    const rect=modal.getBoundingClientRect();
    if (event.target.closest('[data-close]') || (event.target===modal &&
      (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom))) closeModal();
  };
  $('dialog').oncancel=event=>{event.preventDefault();closeModal();};
}

function aiStatus() {
  const value=data.ai_status;
  if (!value) return 'Belum Terhubung';
  if (/offline/i.test(value)) return 'Offline';
  if (/online/i.test(value)) return 'Online';
  return 'Error';
}

function activity() {
  const dates=(data.users||[]).map(user=>user.created_at?.slice(0,10)).filter(day=>/^\d{4}-\d{2}-\d{2}$/.test(day));
  if (!dates.length) return '<p class="empty">'+icon('pengguna')+'Data pendaftaran belum tersedia.</p>';
  const days=Array.from({length:7},(_,i)=>{
    const d=new Date();
    d.setDate(d.getDate()-6+i);
    const key=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    return {label:key.slice(8)+'/'+key.slice(5,7),n:dates.filter(day=>day===key).length};
  });
  const max=Math.max(1,...days.map(day=>day.n));
  const points=days.map(({n},i)=>[5+i*65,94-n/max*85].join(',')).join(' ');
  return `<p>7 hari terakhir</p><svg class="plot" viewBox="0 0 400 100" aria-hidden="true"><polygon fill="#e8efdf" points="5,100 ${points} 395,100"/><polyline points="${points}" fill="none" stroke="#587d36" stroke-width="3"/></svg>
    <div class="days">${days.map(day=>`<span>${day.label}<b>${day.n}</b></span>`).join('')}</div>`;
}

// Match segment and legend by index, even when two categories share a count.
function bindChart(chart) {
  const buttons=[...chart.querySelectorAll('button[data-slice]')];
  const parts=chart.querySelectorAll('[data-slice]');
  const value=chart.querySelector('strong span');
  const label=chart.querySelector('strong small');
  const total=value.textContent;
  let pinned=null;
  function highlight(index) {
    const selected=buttons[index];
    for (const part of parts) {
      part.classList.toggle('muted',!!selected && part.dataset.slice!==index);
      part.classList.toggle('selected',part.dataset.slice===index);
    }
    value.textContent=selected?.dataset.percent ?? total;
    label.textContent=selected?.dataset.part ?? 'Resep';
  }
  function select(index) {
    pinned=pinned===index?null:index;
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.slice===pinned)));
    highlight(pinned);
  }
  for (const part of parts) {
    const index=part.dataset.slice;
    part.onpointerenter=e=>{if (e.pointerType==='mouse') highlight(index);};
    part.onpointerleave=()=>highlight(pinned);
    part.onfocus=()=>highlight(index);
    part.onblur=()=>highlight(pinned);
    part.onclick=()=>select(index);
  }
  chart.onkeydown=e=>{if (e.key==='Escape') select(null);};
}

function dashboard() {
  const status=aiStatus();
  const cards=metrics([
    ['pengguna','Total Pengguna',data.total_users==null?null:Number(data.total_users),preview?'Khusus admin':'Akun terdaftar'],
    ['resep','Total Resep',data.recipes.length,'Resep dalam katalog'],
    ['scan','Total Pemindaian AI',null,'Riwayat belum tersedia'],
    ['monitoring','Status Layanan AI',status==='Belum Terhubung'?'—':status,preview?'Khusus admin':'Koneksi port 8001']
  ]);
  const catalog=data.recipes.slice(0,3).map(r=>`<div class="dish">${photo(r)}<div><b>${esc(r.title)}</b><small>${esc(r.category)}</small></div>
    <small>${icon('clock')}${esc(r.prep_time_minutes)} mnt</small></div>`).join('');
  const charts=`<div class="pair"><section class="panel"><h2>Pendaftaran pengguna</h2>${activity()}</section>
    <section class="panel"><h2>Pemindaian bahan makanan</h2><p class="empty">${icon('scan')}Riwayat pemindaian belum tersedia.</p></section></div>`;
  return (route==='dashboard'?welcome():'')+cards+`
    <div class="pair"><section class="panel"><h2>Distribusi kategori resep</h2>${distribution(data.recipes)}</section>
    ${route==='dashboard'?`<section class="panel"><div class="row"><h2>Katalog resep</h2><a href="#resep">Lihat semua ${icon('right')}</a></div>${catalog||'<p class="empty">Belum ada resep.</p>'}</section>`:
      `<section class="panel"><h2>Pendaftaran pengguna</h2>${activity()}</section>`}
    </div>`+(route==='dashboard'?charts:`<section class="panel"><h2>Pemindaian bahan makanan</h2><p class="empty">Riwayat pemindaian belum tersedia.</p></section>`);
}

function monitoring() {
  const status=aiStatus();
  const labels={missing:'Kunci belum diatur',untested:'Belum diuji',ok:'Berhasil',failed:'Gagal',limited:'Batas kuota'};
  const provider=key=>labels[data.providers?.[key]] || 'Belum diperiksa';
  const states=[data.model_loaded==null?'Belum diperiksa':data.model_loaded?'Model dimuat':'Model belum dimuat',
    status,provider('gemini'),provider('groq'),provider('local')];
  return `<section class="panel"><h2>Koneksi layanan AI</h2>
    <p data-status="${status}">Port 8001 · ${status}${data.ai_status?' · Diperiksa '+checked:''}</p>
    <p>Status Gemini dan Groq mengikuti permintaan terakhir sejak layanan dimulai.</p></section>
    <div class="pair">${['YOLOv8 Scanner','Python FastAPI','Google Gemini','Groq GPT-OSS 20B','Local AI Engine'].map((title,i)=>`
      <section class="panel service"><h2>${icon(['scan','monitoring','statistik','statistik','panel'][i])}${title}</h2>
      <p class="status">${states[i]}</p></section>`).join('')}</div>`;
}

function table() {
  const recipes=route==='resep';
  const rows=recipes?data.recipes:(data.users||[]);
  const key=recipes?'category':'role';
  const options=[...new Set(rows.map(r=>r[key]).filter(Boolean))].sort();
  const label=recipes?'Cari resep atau bahan':'Cari nama atau email';
  return `<section class="panel records"><div class="toolbar">
    <label>${icon('search')}<input type="search" aria-label="${label}" placeholder="${label}" value="${esc(query)}"></label>
    <select aria-label="Filter ${recipes?'kategori':'peran'}"><option value="">${recipes?'Semua kategori':'Semua peran'}</option>
    ${options.map(v=>`<option ${filter===v?'selected':''}>${esc(v)}</option>`).join('')}</select>
    ${recipes?`<select id="duration" aria-label="Batas waktu memasak"><option value="0">Semua durasi</option>
      ${[15,30,45,60].map(n=>`<option value="${n}" ${maxMinutes===n?'selected':''}>Maks. ${n} menit</option>`).join('')}
      </select>${preview?'':'<button id="export-recipes">Unduh CSV</button>'}`:''}</div>
    <div id="results"></div></section>`;
}

function exportRecipes(rows) {
  const lines=[['ID','Nama resep','Kategori','Durasi (menit)','Kesulitan','Porsi'],
    ...rows.map(r=>[r.id,r.title,r.category,r.prep_time_minutes,r.difficulty,r.servings])];
  const cell=value=>{
    const text=String(value??'').replace(/"/g,'""');
    return '"'+(/^\s*[=+@-]/.test(text)?"'":'')+text+'"';
  };
  const csv=lines.map(row=>row.map(cell).join(',')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  link.download='katalog-resep.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  $('#message').textContent='Laporan berisi '+rows.length+' resep. Unduhan CSV dimulai.';
}

function results() {
  const recipes=route==='resep';
  const normalize=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
  const term=normalize(query);
  const rows=(recipes?data.recipes:data.users||[]).filter(r=>{
    if (recipes && maxMinutes && !(r.prep_time_minutes>0 && r.prep_time_minutes<=maxMinutes)) return false;
    const text=recipes?[r.title,list(r.main_ingredients),list(r.seasonings)]:[r.name,r.email];
    return (!filter || filter===(recipes?r.category:r.role)) && normalize(text.join(' ')).includes(term);
  });
  const download=$('#export-recipes');
  if (download) {
    download.disabled=!rows.length;
    download.onclick=()=>exportRecipes(rows);
    $('#message').textContent=term||filter||maxMinutes ? rows.length+' resep sesuai pencarian dan filter.' : '';
  }
  const total=Math.max(1,Math.ceil(rows.length/pageSize));
  page=Math.min(page,total);
  const start=(page-1)*pageSize;
  const headings=recipes?['Foto','Nama resep','Kategori','Bahan utama','Waktu','Kesulitan','Aksi']:['ID','Nama','Email','Terdaftar','Peran','Aksi'];
  const body=rows.slice(start,start+pageSize).map((r,i)=>{
    const id=esc(r.id);
    const cells=recipes?[photo(r),'<b>'+esc(r.title)+'</b>',esc(r.category),esc(list(r.main_ingredients)),esc(r.prep_time_minutes)+' mnt',esc(r.difficulty),
      control('edit','Edit '+esc(r.title),'data-edit="'+id+'"')+control('trash','Hapus '+esc(r.title),'data-delete="'+id+'"')]:
      [id,esc(r.name),esc(r.email),esc(date(r.created_at)),esc(r.role),control('eye','Detail '+esc(r.name),'data-user="'+id+'"')];
    return `<tr style="--order:${i}">${cells.map(v=>'<td>'+v+'</td>').join('')}</tr>`;
  }).join('');
  const empty=!recipes && preview?'Data pengguna hanya tersedia untuk admin.':query||filter?'Tidak ada hasil. Coba kata lain atau ubah filter.':recipes?'Belum ada resep di katalog.':'Belum ada pengguna terdaftar.';
  $('#results').innerHTML=`<div class="scroll" role="region" aria-label="${pages[route]}" tabindex="0"><table>
    <thead><tr>${headings.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
    <tbody>${body}</tbody></table></div>${body?'':'<p class="empty">'+icon(recipes?'resep':'pengguna')+empty+'</p>'}
    <footer><span role="status">${rows.length?start+1+'–'+Math.min(start+pageSize,rows.length)+' dari '+rows.length:'—'}</span>
    ${control('left','Sebelumnya','data-page="-1" '+(page===1?'disabled':''))}${page} / ${total}
    ${control('right','Berikutnya','data-page="1" '+(page===total?'disabled':''))}</footer>`;
}

function render() {
  const hash=location.hash.slice(1);
  const next=Object.hasOwn(pages,hash)?hash:'dashboard';
  $('#view').classList.toggle('entering',route!==next);
  if (next!==route) {page=1;query=filter='';maxMinutes=0;}
  route=next;
  $('h1').textContent=$('.crumb span').textContent=pages[route];
  document.title=pages[route]+' · Admin Sisa Kulkas';
  $('nav').style.setProperty('--index',Object.keys(pages).indexOf(route));
  document.querySelectorAll('nav a').forEach(a=>{
    if (a.hash==='#'+route) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  $('#message').textContent='';
  $('#actions').innerHTML=route==='resep'?`<button id="add" class="primary">${icon('add')}Tambah Resep</button>`:
    `<button id="refresh">${icon('refresh')}Perbarui</button>`;
  const records=['resep','pengguna'].includes(route);
  $('#view').innerHTML=records?table():route==='monitoring'?monitoring():dashboard();
  const chart=$('.distribution');
  if (chart) bindChart(chart);
  const action=$('#actions button');
  const reset=()=>action.style.removeProperty('translate');
  action.onpointermove=e=>{
    if (reduced.matches || e.pointerType!=='mouse') return;
    const rect=action.parentElement.getBoundingClientRect();
    action.style.translate=((e.clientX-rect.left)/rect.width-.5)*6+'px '+((e.clientY-rect.top)/rect.height-.5)*4+'px';
  };
  action.onpointerleave=action.onpointerdown=action.onblur=reset;
  if (records) {
    results();
    $('.toolbar input').oninput=e=>{query=e.target.value;page=1;results();};
    $('.toolbar select').onchange=e=>{filter=e.target.value;page=1;results();};
    if ($('#duration')) $('#duration').onchange=e=>{maxMinutes=Number(e.target.value);page=1;results();};
  }
  if (!reduced.matches && $('#view').classList.contains('entering')) document.querySelectorAll('[data-count]').forEach(el=>{
    const start=performance.now();
    function step(time) {
      if (!el.isConnected) return;
      const ratio=Math.min(1,Math.max(0,(time-start)/600));
      el.textContent=number(Math.round(+el.dataset.count*(1-(1-ratio)**3)));
      if (ratio<1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

async function closeModal() {
  const modal=$('dialog');
  if (!modal?.open || modal.classList.contains('closing') || modal.matches('[aria-busy=true]')) return;
  modal.classList.add('closing');
  await Promise.allSettled(modal.getAnimations().map(a=>a.finished));
  modal.close();
  modal.classList.remove('closing');
  modal.replaceChildren();
}

function editor(r) {
  const input=(key,label,type='text',required=false)=>`<label>${label}<input type="${type}" name="${key}" value="${esc(r[key]??'')}" ${required?'required':''}></label>`;
  const area=(key,label,value)=>`<label>${label}<textarea name="${key}" rows="3">${esc(value)}</textarea></label>`;
  const groups={main:'Bahan utama',seasonings:'Bumbu lainnya',aromatics:'Bumbu aromatik',ground_spices:'Bumbu halus',extras:'Bahan pelengkap'};
  return input('title','Nama resep','text',true)+input('slug','Slug unik')+input('category','Kategori','text',true)+
    input('photo','Lokasi foto di /public/images/')+area('description','Deskripsi',r.description||'')+
    input('prep_time_minutes','Durasi (menit)','number',true)+input('difficulty','Kesulitan')+input('servings','Porsi','number')+
    '<p>Satu bahan per baris. Gunakan format nama | takaran | satuan | catatan. Contoh 0,5 sdt ditulis garam | 0.5 | sdt. Catatan dan takaran boleh kosong.</p>'+
    Object.entries(groups).map(([key,label])=>area('group_'+key,label,(r.ingredient_groups?.[key]||[]).map(v=>[v.name,v.quantity??'',v.unit??'',v.notes??''].join(' | ')).join('\n'))).join('')+
    area('steps','Langkah memasak (satu per baris)',(r.steps||[]).join('\n'))+
    area('ingredient_tags','Tag bahan untuk pencocokan (pisahkan dengan koma)',list(r.ingredient_tags))+
    area('substitutions','Alternatif per baris (bahan | pengganti 1, pengganti 2)',(r.substitutions||[]).map(s=>s.ingredient+' | '+s.alternatives.join(', ')).join('\n'))+
    area('cooking_tips','Tips memasak (satu per baris)',(r.cooking_tips||[]).join('\n'))+
    input('calories','Energi (kkal)','number')+input('protein','Protein (sertakan g)')+
    input('nutrition_basis','Dasar nilai gizi jika diketahui')+input('nutrition_source','Sumber nilai gizi jika diketahui')+
    `<label><input type="checkbox" name="featured" ${r.featured?'checked':''}> Tampilkan di Resep Populer</label>`;
}

function showModal(action,id) {
  const modal=$('dialog');
  const person=action==='user';
  const remove=action==='delete';
  const item=action==='add'?{}:(person?data.users:data.recipes).find(r=>String(r.id)===String(id));
  if (!item) return;
  const heading={add:'Tambah Resep',edit:'Edit Resep',delete:'Hapus resep?',user:'Detail pengguna'}[action];
  const content=person?`<dl>${[['Nama',item.name],['Email',item.email],['Terdaftar',date(item.created_at)],['Peran',item.role]]
    .map(([key,value])=>'<dt>'+key+'</dt><dd>'+esc(value)+'</dd>').join('')}</dl>`:
    remove?`<p>Resep <b>${esc(item.title)}</b> akan dihapus dari katalog. Tindakan ini tidak dapat dibatalkan.</p>`:editor(item);
  modal.innerHTML=`<div class="row"><h2 id="modal-title">${heading}</h2>${control('close','Tutup','data-close')}</div>
    <form>${preview&&!person?'<p class="notice">Ini pratinjau. Perubahan tidak bisa disimpan.</p>':''}${content}
    <p class="error" role="alert"></p><footer><button type="button" data-close>${person?'Tutup':'Batal'}</button>
    ${person?'':`<button type="submit" class="primary ${remove?'danger':''}" ${preview?'disabled':''}>${remove?'Hapus':'Simpan'}</button>`}</footer></form>`;
  const form=modal.querySelector('form');
  form.onsubmit=async event=>{
    event.preventDefault();
    if (person || preview || busy) return;
    const fields=Object.fromEntries(new FormData(form));
    if(!remove){
      const lines=value=>value.split('\n').filter(s=>s.trim());
      const groups={};
      const invalid=Object.keys(fields).filter(k=>k.startsWith('group_')).some(k=>lines(fields[k]).some(line=>line.split('|').length>4));
      if(invalid || lines(fields.substitutions).some(line=>line.split('|').length!==2)){
        form.querySelector('.error').textContent='Periksa jumlah kolom bahan dan pemisah | pada alternatif.';
        return;
      }
      fields.substitutions=lines(fields.substitutions).map(line=>{
        const [ingredient,options]=line.split('|');
        return {ingredient,alternatives:options.split(',')};
      });
      for(const key of Object.keys(fields).filter(k=>k.startsWith('group_'))){
        groups[key.slice(6)]=lines(fields[key]).map(line=>{
          const [name,quantity,unit,notes]=line.split('|').map(s=>s.trim());
          return {name,quantity:quantity?.replace(',','.')||null,unit:unit||null,notes:notes||null};
        });
        delete fields[key];
      }
      fields.ingredient_groups=groups;
    }
    busy=true;
    modal.setAttribute('aria-busy','true');
    modal.querySelectorAll('button').forEach(el=>el.disabled=true);
    let saved=false;
    try {
      await request('admin_api',{...fields,id,action:remove?'delete':'save'});
      saved=true;
    } catch {
      form.querySelector('.error').textContent='Permintaan gagal. Periksa data dan koneksi.';
    } finally {
      busy=false;
      modal.removeAttribute('aria-busy');
      modal.querySelectorAll('button').forEach(el=>el.disabled=false);
    }
    if (saved) {
      await closeModal();
      await load();
      if ($('#message')) $('#message').textContent=remove?'Resep dihapus.':'Resep disimpan.';
    }
  };
  modal.showModal();
  modal.scrollTop=0;
}

portal.addEventListener('click',event=>{
  const target=event.target;
  if (target.closest('.skip')) {
    event.preventDefault();
    $('#content').focus();
  }
  if (!target.closest('details') && $('details')) $('details').open=false;
  const button=target.closest('button');
  if (!button || busy || !data) return;
  if (button.id==='refresh') return load();
  if (button.id==='add') return showModal('add',0);
  if (button.dataset.page) {
    page+=Number(button.dataset.page);
    results();
    $('.scroll').focus({preventScroll:true});
  }
  for (const key of ['edit','delete','user']) {
    if (button.dataset[key]) showModal(key,button.dataset[key]);
  }
});
document.addEventListener('keydown',event=>{
  if (event.key!=='Escape' || $('dialog')?.open) return;
  if (document.body.classList.contains('drawer')) $('#shade').click();
  if ($('details')?.open) {
    $('details').open=false;
    $('summary').focus();
  }
});
mobile.addEventListener('change',resize);
window.addEventListener('hashchange',async()=>{
  if (!data) return;
  await closeModal();
  render();
  window.scrollTo(0,0);
});
if (!preview) {
  window.addEventListener('pagehide',()=>{data=null;portal.replaceChildren();});
  window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
}
load();
