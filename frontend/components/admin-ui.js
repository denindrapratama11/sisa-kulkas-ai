// Same 24px outline convention as Home.
const paths = {
  dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  resep:'M12 6Q8 3 2 5v15q6-2 10 1 4-3 10-1V5q-6-2-10 1v15M6 9h2m-2 4h2m8-4h2m-2 4h2',
  pengguna:'M15 21v-2q0-5-6-5t-6 5v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M16 4q6 3 0 7m1 4q5 0 5 6',
  statistik:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  monitoring:'M2 12h5l3-9 4 18 3-9h5',
  scan:'M3 8V4q0-1 1-1h4m8 0h4q1 0 1 1v4M3 16v4q0 1 1 1h4m8 0h4q1 0 1-1v-4M2 12h20',
  logout:'M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5',
  menu:'M3 6h18M3 12h18M3 18h18', panel:'M3 4h18v16H3zM9 4v16',
  right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',down:'M5 9l7 7 7-7',
  close:'M6 6l12 12M6 18 18 6',add:'M12 4v16M4 12h16',
  edit:'m15 5 4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-9 4v7m4-7v7',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6',
  eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  refresh:'M20 10A8 8 0 1 0 20 15M20 4v6h-6',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2'
};
paths.hide=paths.eye+'M3 3l18 18';
export const icon = key=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[key]}"/></svg>`;
export const esc = value=>String(value ?? '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const pages = {dashboard:'Dashboard',resep:'Kelola Resep',pengguna:'Kelola Pengguna',statistik:'Statistik',monitoring:'Monitoring AI'};
export const number = n=>Number.isFinite(n) ? n.toLocaleString('id-ID') : '—';
export const photo = r=>r.photo
  ? `<img class="thumb" src="${esc(r.photo)}" width="48" height="48" alt="">`
  : `<span class="thumb">${icon('resep')}</span>`;

const sprig = `<svg class="sprig" viewBox="0 0 300 160" aria-hidden="true">
  <g stroke="currentColor" stroke-width="1.5" fill="none">
    <path d="M5 170Q140 145 267 25M68 154Q93 82 85 46M140 121Q199 122 238 106"/>
    <g fill="currentColor" fill-opacity=".15">
      <path d="M80 114Q19 90 37 20Q100 58 80 114ZM90 88Q65 39 115 3Q136 54 90 88ZM77 130Q125 56 168 68Q144 123 77 130Z"/>
      <path d="M171 99Q143 23 199 4Q219 51 171 99ZM199 81Q213 11 287 11Q273 59 199 81ZM198 80Q259 48 299 81Q264 114 198 80Z"/>
      <path d="M160 120Q213 90 272 96Q231 138 160 120ZM123 130Q182 113 221 161Q152 169 123 130Z"/>
    </g>
    <path d="M80 114 37 20M90 88 115 3M77 130 168 68M171 99 199 4M198 80 299 81M123 130 221 161"/>
  </g></svg>`;

export function frame(preview,name) {
  const exit = preview ? 'login.html' : '/backend/logout.php';
  const logout = `<a href="${exit}" aria-label="Keluar" data-tip="Keluar">${icon('logout')}<span>Keluar</span></a>`;
  return `<a class="skip" href="#content">Langsung ke konten</a>
    <aside id="sidebar">
      <button id="dismiss" aria-label="Tutup navigasi">${icon('close')}</button>
      <div class="identity"><span class="brand"><img src="../../public/images/72619e8f-eb41-4385-a17c-1d376648737d.png" width="2172" height="724" alt="Sisa Kulkas"></span><small>Admin Portal</small></div>
      <nav aria-label="Navigasi admin">
        ${Object.entries(pages).map(([id,label])=>`<a href="#${id}" aria-label="${label}" data-tip="${label}">${icon(id)}<span>${label}</span></a>`).join('')}
      </nav>
      <div class="bottom">${sprig}${logout}</div>
    </aside>
    <button id="shade" aria-label="Tutup menu" tabindex="-1"></button>
    <div class="workspace">
      <header>
        <button id="collapse" aria-controls="sidebar" aria-label="Ubah lebar menu">${icon('panel')}</button>
        <div class="crumb"><a href="#dashboard">Admin Portal</a>${icon('right')}<span></span></div>
        <details><summary aria-label="Menu profil"><b class="avatar">${name ? esc(name.trim().slice(0,1).toUpperCase()) : icon('pengguna')}</b>
          <span>${preview?'Pratinjau':esc(name||'Administrator')}<small>${preview?'Hanya baca':'Administrator'}</small></span>${icon('down')}</summary>
          <div class="dropdown">${preview?'<a href="login.html">Masuk sebagai admin</a>':''}${logout}</div>
        </details>
      </header>
      <main id="content" tabindex="-1">
        <div class="heading"><h1></h1><div id="actions"></div></div>
        ${preview?'<p class="notice">Pratinjau katalog publik. Perubahan tidak akan disimpan.</p>':''}
        <p id="message" role="status"></p>
        <div id="view"></div>
      </main>
    </div>
    <dialog aria-labelledby="modal-title"></dialog>`;
}

export function welcome() {
  return `<section class="welcome"><h2>Selamat Datang, Admin!</h2>
    <p>Kelola resep Nusantara dan pantau layanan Sisa Kulkas AI.</p>
    <div class="plating" aria-hidden="true">${sprig}<i class="soup"></i><i class="chicken"></i>
      <svg class="garnish" viewBox="0 0 100 90">
        <path fill="#a8c964" d="M53 55Q4 55 9 7Q58 14 53 55"/>
        <path fill="#d3e5a6" d="M59 50Q55 13 97 13Q95 43 59 50"/>
        <path fill="none" stroke="#527936" stroke-width="2" d="M19 18Q47 35 56 62M56 60Q59 37 86 22"/>
      </svg>
    </div></section>`;
}

export function metrics(values) {
  return '<div class="metrics">'+values.map(([key,title,value,note],i)=>`
    <section class="panel metric" style="--order:${i}">
      <div class="metric-label">${icon(key)}${title}</div>
      <strong ${Number.isFinite(value)?'data-count="'+value+'"':key==='monitoring'?'data-status="'+esc(value)+'"':''}>${typeof value==='string'?esc(value):number(value)}</strong>
      <p>${note}</p>
    </section>`).join('')+'</div>';
}

export function distribution(recipes) {
  if (!recipes.length) return '<p class="empty">Belum ada kategori untuk ditampilkan.</p>';
  const counts = new Map();
  for (const recipe of recipes) {
    const name = recipe.category || 'Tanpa kategori';
    counts.set(name,(counts.get(name)||0)+1);
  }
  const colors=['#305a2b','#8ca952','#edb457','#c66a42','#79ac9b','#7887a6'];
  let start=0;
  const rows = [...counts].sort((a,b)=>b[1]-a[1]).map(([name,n],i)=>{
    const length=n/recipes.length*100;
    const gap=counts.size>1?Math.min(length*.1,.7):0;
    const segment=`<circle data-slice="${i}" cx="60" cy="60" r="49" fill="none" stroke="${colors[i%colors.length]}" stroke-width="17" pathLength="100" stroke-dasharray="${length-gap} 100" stroke-dashoffset="-${start}"/>`;
    start+=length;
    return {segment,item:`<li><button type="button" data-slice="${i}" data-part="${number(n)} dari ${number(recipes.length)}" data-percent="${number(Math.round(length*10)/10)}%" aria-pressed="false"><i style="background:${colors[i%colors.length]}"></i><span>${esc(name)}</span><b>${number(n)}</b></button></li>`};
  });
  return `<div class="distribution"><div class="ring">
    <svg aria-hidden="true" viewBox="0 0 120 120">${rows.map(row=>row.segment).join('')}</svg>
    <strong><span>${number(recipes.length)}</span><small>Resep</small></strong></div>
    <ul>${rows.map(row=>row.item).join('')}</ul></div>`;
}
