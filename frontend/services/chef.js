'use strict';
(()=>{
  const root=document.querySelector('#chef');
  const avatar=`<svg class="chef-face" aria-hidden="true" viewBox="0 0 120 116" stroke="#23451c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="60" cy="104" rx="36" ry="5" fill="#dce9cf" stroke="none"/>
    <path d="M29 68H15q-8 12 16 14M91 68h14q8 12-16 14" fill="#e3a442"/>
    <path d="M24 52h72v23q0 26-36 26T24 75Z" fill="#84ad55"/>
    <path d="M31 55h61v18q0 21-31 21T31 73Z" fill="#b8db87" stroke="none"/>
    <path d="M26 56V43C4 36 19 8 39 18C46-1 77-1 82 18C103 8 116 38 94 43V56Z" fill="white"/>
    <path d="M27 48h66M42 47l-3-11M78 47l3-11" fill="none"/>
    <path d="M60 41Q44 41 46 28Q60 28 60 41ZM60 39Q59 21 75 21Q75 36 60 39" stroke-width="2" fill="#83b348"/>
    <path d="M44 67v5m32-5v5" stroke-width="5"/>
    <path d="M53 76q7 10 14 0" fill="none"/>
    <path d="M37 78h6m34 0h6" stroke="#ef9967" stroke-width="5"/>
  </svg>`;
  const glyph=d=>`<svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${d}"/></svg>`;
  const launcher=document.querySelector('#ask-chef');
  launcher.innerHTML=avatar;
  launcher.setAttribute('aria-haspopup','dialog');
  const popup=document.createElement('dialog');
  popup.id='chef-popup';
  popup.setAttribute('aria-label','Chef SikulKas AI');
  popup.innerHTML='<button type="button" aria-label="Tutup Chef AI" id="chef-dismiss">×</button>';
  document.body.append(popup);
  const close=()=>popup.close();
  popup.firstChild.onclick=close;
  popup.onclick=e=>{if(e.target===popup) close();};
  const key='sisa:chef-position';
  let position,drag,skipClick=false;
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(saved)&&saved.length===2&&saved.every(Number.isFinite)) position=saved;
  }catch{}
  const clamp=n=>Math.min(1,Math.max(0,n));
  function bounds(){
    const nav=document.querySelector('aside nav');
    const bottom=nav && getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;
    return [Math.max(1,innerWidth-launcher.offsetWidth-16),Math.max(1,bottom-launcher.offsetHeight-16)];
  }
  function place(){
    if(!position || !launcher.offsetWidth) return;
    const [w,h]=bounds();
    launcher.style.inset=(8+h*clamp(position[1]))+'px auto auto '+(8+w*clamp(position[0]))+'px';
  }
  launcher.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    skipClick=false;
    const box=launcher.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.left,top:box.top};
    launcher.setPointerCapture(e.pointerId);
  };
  launcher.onpointermove=e=>{
    if(!drag || e.pointerId!==drag.id) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!skipClick && Math.hypot(dx,dy)<6) return;
    skipClick=true;
    const [w,h]=bounds();
    position=[clamp((drag.left+dx-8)/w),clamp((drag.top+dy-8)/h)];
    place();
  };
  launcher.onlostpointercapture=()=>{
    drag=null;
    if(skipClick) try{localStorage.setItem(key,JSON.stringify(position));}catch{}
  };
  window.addEventListener('resize',place);
  new ResizeObserver(place).observe(launcher);
  function openPopup(){
    const rect=launcher.getBoundingClientRect();
    popup.classList.toggle('left-side',rect.left<innerWidth/2);
    popup.classList.toggle('top-side',rect.top<innerHeight/2);
    popup.showModal();
  }
  if(!root){
    launcher.onclick=e=>{
      if(skipClick && e.detail) return;
      if(!popup.querySelector('iframe')){
        const frame=document.createElement('iframe');
        frame.title='Chef SikulKas AI';
        frame.id='chef-frame';
        frame.src='recipes.html#chef';
        popup.append(frame);
      }
      openPopup();
    };
    return;
  }
  if(window.frameElement?.id==='chef-frame'){
    document.body.classList.add('chef-embedded');
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape' && !document.querySelector('dialog[open]')) window.frameElement.closest('dialog').close();
    });
  }
  const prompts=[
    ['Masak dari Sisa Bahan','Manfaatkan isi kulkasmu','Aku punya telur dan tahu. Bisa dimasak jadi apa?', 'M3 12h18q-1 8-9 8t-9-8M9 22h6M12 12Q11 3 20 3q0 8-8 8Q3 11 4 5q7 0 8 6'],
    ['Menu Hemat Hari Ini','Ide lezat untuk bujet terbatas','Apa ide menu hemat untuk dua orang hari ini?', 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12q0 2 2 2h15V8M21 12h-5a2 2 0 0 0 0 4h5Z'],
    ['Resep Praktis','Siap dalam 15 menit','Apa resep praktis yang bisa kubuat dalam 15 menit?', 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 0v4m6 2 2-2m-8 4v4l3 1'],
    ['Tips Memasak','Trik kecil untuk hasil lebih enak','Bagaimana cara menumis sayur agar tetap renyah?', 'M9 18h6c0-4 4-4 4-9a7 7 0 0 0-14 0c0 5 4 5 4 9ZM10 22h4M12 18v-6l3-3m-3 3L9 9']
  ];
  root.innerHTML=`
    <div class="chef-bar">${avatar}<div><b>Chef SikulKas AI</b><p>Asisten memasak pribadimu</p></div>
      <button id="chef-new">${glyph('M12 5v14M5 12h14')} Chat Baru</button></div>
    <div class="chef-scroll">
      <div class="chef-start">
        ${avatar}
        <h1>Mau Masak Apa Hari Ini?</h1>
        <p>Ceritakan bahan yang kamu punya. Yuk, kita temukan ide masakan yang cocok untukmu!</p>
        <div class="chef-ideas">${prompts.map(([title,desc,,path],i)=>`
          <button type="button" style="--i:${i}"><i>${glyph(path)}</i><span>${title}<small>${desc}</small></span>${glyph('M6 18 18 6M6 6h12v12')}</button>`).join('')}</div>
      </div>
      <div class="chef-log" role="log" aria-label="Percakapan" hidden></div>
    </div>
    <div class="chef-compose">
    <div id="chef-stock" hidden><span></span><button type="button" id="chef-edit">Ubah bahan</button><button type="button" id="chef-clear">Lepas bahan</button></div>
    <form id="chef-form">
      <textarea rows="1" aria-label="Pesan untuk Chef" placeholder="Tanyakan apa saja tentang masakan..."></textarea>
      <button aria-label="Kirim pesan" disabled>${glyph('M12 20V4m-7 7 7-7 7 7')}</button>
    </form></div>`;
  const form=$('#chef-form'), input=form.querySelector('textarea'), send=form.querySelector('button');
  const welcome=$('.chef-start'), log=$('.chef-log'), scroll=$('.chef-scroll');
  let pending=null;
  const history=[];
  let memory=null;
  let stock=[];
  function resize(){
    input.style.height='auto';
    input.style.height=input.scrollHeight+'px';
    send.disabled=!!pending || !input.value.trim();
  }
  input.oninput=resize;
  input.onkeydown=e=>{
    if(e.key==='Enter' && !e.shiftKey && !e.isComposing){
      e.preventDefault();
      if(!send.disabled) form.requestSubmit();
    }
  };
  root.querySelectorAll('.chef-ideas button').forEach((button,i)=>button.onclick=()=>{
    input.value=i===0 && stock.length?'Aku punya '+stock.join(', ')+'. Bisa dimasak jadi apa?':prompts[i][2];
    resize();
    input.focus();
  });
  function resetContext(items=[]){
    if(pending){
      pending.abort();
      log.lastElementChild?.remove();
    }
    log.querySelectorAll('.chef-retry').forEach(button=>button.remove());
    history.length=0;
    memory=null;
    pending=null;
    stock=items;
    $('#chef-stock').hidden=!stock.length;
    $('#chef-stock span').textContent=stock.join(', ');
  }
  const home=root.parentElement;
  popup.onclose=()=>{
    if(popup.open) return;
    root.hidden=location.hash!=='#chef';
    home.prepend(root);
    viewport();
  };
  window.addEventListener('hashchange',()=>{if(popup.open) close();});
  popup.addEventListener('click',e=>{
    if(e.target.closest('[data-detail]')){
      close();
      if(recipePage.open) showRecipe(find(e.target.closest('[data-detail]').dataset.detail),recipePage.origin);
    }
  });
  launcher.onclick=e=>{
    if(skipClick && e.detail) return;
    if(!user) return panel('login');
    popup.append(root);
    root.hidden=false;
    openPopup();
    viewport();
    if($('#scanner').hidden || !ingredients.size || busy ||
        (stock.length===ingredients.size && stock.every(item=>ingredients.has(item)))) return;
    resetContext([...ingredients]);
    input.value='Dari bahan ini bisa masak apa?';
    resize();
    form.requestSubmit();
  };
  $('#chef-edit').onclick=()=>{
    if(popup.open) close();
    panel('scan');
    $('#ingredients').scrollIntoView({block:'center'});
  };
  $('#chef-clear').onclick=()=>{
    resetContext();
    resize();
    input.focus();
  };
  $('#chef-new').onclick=()=>{
    resetContext();
    log.replaceChildren();
    log.hidden=true;
    welcome.hidden=false;
    scroll.scrollTop=0;
    input.value='';
    resize();
    input.focus();
  };
  function bubble(mine){
    const row=document.createElement('div');
    row.className=mine?'chef-row mine':'chef-row';
    row.innerHTML=(mine?'':avatar)+'<div class="chef-text"></div>';
    log.append(row);
    return row.lastElementChild;
  }
  function stamp(node){
    const time=document.createElement('time');
    time.dateTime=new Date().toISOString();
    time.textContent=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
    node.append(time);
  }
  function format(node,text){
    let list;
    for(const line of text.trim().split(/\r?\n/)){
      if(!line.trim()){ list=null; continue; }
      const bullet=line.match(/^\s*(\d+[.)]|[-•*])\s+/);
      const kind=bullet && (/^\d/.test(bullet[1])?'ol':'ul');
      if(!kind) list=null;
      else if(list?.localName!==kind) list=node.appendChild(document.createElement(kind));
      const block=document.createElement(kind?'li':/^#{1,6} /.test(line)?'h3':'p');
      block.innerHTML=escapeHTML(line.replace(/^#{1,6} |^\s*(?:\d+[.)]|[-•*])\s+/,''))
        .replace(/\*\*([^*]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
      (list||node).append(block);
    }
  }
  function recommendations(node,items){
    if(!Array.isArray(items)) return;
    for(const item of items){
      const recipe=find(String(item?.id??item));
      if(!recipe) continue;
      const id=escapeHTML(recipe.id);
      const available=new Set(stock.map(ingredientKey));
      const tags=recipe.ingredient_tags||[];
      const have=tags.filter(t=>available.has(ingredientKey(t)));
      const need=tags.filter(t=>!available.has(ingredientKey(t)));
      node.insertAdjacentHTML('beforeend',`<div class="chef-recipe">
        <img src="${image(recipe)}" alt=""><div><b>${escapeHTML(recipe.title)}</b>
        <p>${stock.length?'Tersedia: '+escapeHTML(have.join(', ')||'belum cocok'):escapeHTML(recipe.main_ingredients.join(', '))} · ${escapeHTML(recipe.prep_time_minutes)} menit</p>
        ${stock.length?'<p>'+escapeHTML(need.length?'Perlu disiapkan: '+need.join(', '):'Cek bumbu di detail resep.')+'</p>':''}
        <button data-detail="${id}">Lihat Resep</button>
        <button class="heart" data-save="${id}" aria-label="Favoritkan ${escapeHTML(recipe.title)}" aria-pressed="${saved.has(String(recipe.id))}"><i>${icon('heart')}</i></button></div></div>`);
    }
  }
  async function readReply(response,node,request){
    if(!response.headers.get('content-type')?.includes('application/x-ndjson')){
      return response.json().catch(()=>null);
    }
    const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
    let partial='', reply='';
    const text=document.createElement('p');
    try {
      while(true){
        const {done,value}=await reader.read();
        if(done || pending!==request) break;
        const lines=(partial+value).split('\n');
        partial=lines.pop();
        const follow=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<60;
        for(const line of lines){
          if(!line) continue;
          const event=JSON.parse(line);
          if(event.done || event.success===false) return {...event,reply};
          if(event.delta){
            if(!reply) node.replaceChildren(text);
            reply+=event.delta;
            text.append(event.delta);
          }
        }
        if(follow) scroll.scrollTop=scroll.scrollHeight;
      }
      throw new Error('Jawaban terputus. Silakan coba lagi.');
    }finally{reader.releaseLock();}
  }
  async function ask(message){
    const request=new AbortController();
    pending=request;
    resize();
    const node=bubble(false);
    node.innerHTML='<span class="chef-dots" role="status" aria-label="Chef sedang menyiapkan jawaban"><i></i><i></i><i></i></span>';
    scroll.scrollTop=scroll.scrollHeight;
    const timer=setTimeout(()=>request.abort(),30000);
    try{
      const response=await sessionPost('/backend/chat_api.php',{
        method:'POST',signal:request.signal,headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({message,ingredients:stock,history,memory,stream:true})
      });
      const result=await readReply(response,node,request);
      if(pending!==request) return;
      if(!response.ok || !result?.success || typeof result.reply!=='string' || !result.reply.trim()){
        throw new Error(response.status===401?'Sesi berakhir. Masuk kembali untuk melanjutkan.':
          response.status===429?'Terlalu banyak pesan. Tunggu satu menit sebelum mencoba lagi.':
          response.status===422?'Pesan terlalu panjang atau tidak valid. Coba ringkas pertanyaanmu.':
          result?.message || 'Chef belum bisa menjawab. Coba lagi sebentar.');
      }
      memory=result.memory??null;
      history.push({role:'user',content:[...message].slice(0,1000).join('')},
        {role:'assistant',content:[...result.reply].slice(0,1200).join('')});
      if(history.length>6) history.splice(0,2);
      const follow=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<60;
      node.replaceChildren();
      if(result.source==='catalog'){
        const label=document.createElement('small');
        label.textContent='Referensi Sisa Kulkas';
        node.append(label);
      }
      format(node,result.reply);
      recommendations(node,result.recommended_recipes??result.recipes);
      const copy=document.createElement('button');
      copy.className='chef-copy';
      copy.innerHTML=glyph('M9 9h12v12H9ZM5 15H3V3h12v2')+'Salin';
      copy.onclick=async()=>{
        const initial=copy.innerHTML;
        copy.disabled=true;
        try{await navigator.clipboard.writeText(result.reply);copy.textContent='Tersalin';}
        catch{copy.textContent='Gagal menyalin';}
        setTimeout(()=>{copy.innerHTML=initial;copy.disabled=false;},1800);
      };
      node.append(copy);
      stamp(node);
      if(follow && !root.hidden) node.scrollIntoView({block:node.offsetHeight>scroll.clientHeight?'start':'nearest'});
    }catch(error){
      if(pending!==request) return;
      node.textContent=!navigator.onLine?'Koneksi terputus. Periksa internetmu.':error.name==='AbortError'?'Waktu tunggu habis.':error instanceof TypeError?'Layanan Chef tidak dapat dihubungi.':error.message;
      const retry=document.createElement('button');
      retry.textContent='Coba Lagi';
      retry.className='chef-retry';
      retry.onclick=()=>{node.parentElement.remove();ask(message);};
      node.append(retry);
    }finally{
      clearTimeout(timer);
      if(pending===request){pending=null;resize();}
    }
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const message=input.value.trim();
    if(!message || pending) return;
    log.querySelectorAll('.chef-retry').forEach(button=>button.remove());
    welcome.hidden=true;
    log.hidden=false;
    const node=bubble(true);
    node.textContent=stock.length && !history.length ? stock.join(', ')+'. '+message : message;
    stamp(node);
    input.value='';
    ask(message);
  };
  function viewport(){
    if(root.hidden) return;
    const view=window.visualViewport;
    if(popup.open && view){
      popup.style.height=Math.min(610,view.height-32)+'px';
      popup.style.top=(view.offsetTop+(popup.classList.contains('top-side')?16:Math.max(16,view.height-626)))+'px';
      popup.style.bottom='auto';
    }
    root.style.setProperty('--view-height',(view?.height||innerHeight)+'px');
    root.style.setProperty('--nav-height',$('nav').offsetHeight+'px');
    root.classList.toggle('typing',innerHeight-view?.height>140 && document.activeElement===input);
    if(root.classList.contains('typing')) window.scrollTo(0,0);
    resize();
  }
  window.visualViewport?.addEventListener('resize',viewport);
  window.visualViewport?.addEventListener('scroll',()=>{if(popup.open) viewport();});
  window.addEventListener('resize',viewport);
  new MutationObserver(viewport).observe(root,{attributes:true,attributeFilter:['hidden']});
  viewport();
})();
