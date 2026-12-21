'use strict';

const openAuth = (() => {
  const modal = document.querySelector('#auth-modal');
  const close = modal.querySelector('.auth-close');
  const shell = modal.querySelector('#auth-shell');
  const root = shell.attachShadow({mode:'open'});
  const pane = document.createElement('div');
  pane.className = 'auth-pane';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '../assets/css/auth.css';
  const ready = new Promise(resolve=>{ css.onload = resolve; css.onerror = resolve; });
  root.append(css,pane);

  const views = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let opener, controller, outside;
  const labels = {login:'Masuk',register:'Daftar',forgot_password:'Lupa Kata Sandi'};
  const mouse = matchMedia('(hover:hover) and (pointer:fine)');
  function centerPhoto() {
    root.querySelector('.photo')?.style.removeProperty('--origin');
  }
  modal.addEventListener('pointermove',event=>{
    if (event.pointerType !== 'mouse' || !mouse.matches || reducedMotion.matches) return;
    const photo = root.querySelector('.photo');
    if (!photo || !photo.clientWidth) return;
    const rect = modal.getBoundingClientRect();
    const x = 65 - 30*(event.clientX-rect.left)/rect.width;
    const y = 62 - 24*(event.clientY-rect.top)/rect.height;
    photo.style.setProperty('--origin',x+'% '+y+'%');
  });
  modal.addEventListener('pointerleave',centerPhoto);

  async function template(mode) {
    if (!views.has(mode)) {
      const response = await fetch(mode+'.html');
      if (!response.ok) throw new Error('Form unavailable');
      const page = new DOMParser().parseFromString(await response.text(),'text/html');
      const form = page.querySelector('form#'+mode);
      if (!form) throw new Error('Form unavailable');
      if (!root.querySelector('.photo')) pane.before(page.querySelector('.photo'));
      views.set(mode,form);
    }
    return views.get(mode).cloneNode(true);
  }

  function fitViewport() {
    const view = window.visualViewport;
    if (!view) return;
    modal.style.setProperty('--visible-height',view.height*.9+'px');
    modal.style.setProperty('--viewport-top',view.offsetTop+'px');
    modal.style.setProperty('--viewport-bottom',innerHeight-view.height-view.offsetTop+'px');
    const field = root.activeElement;
    if (field?.matches('input')) field.scrollIntoView({block:'nearest',behavior:'instant'});
  }

  async function show(mode, intent) {
    controller?.abort();
    controller = new AbortController();
    const {signal} = controller;
    let form;
    try {
      [form] = await Promise.all([template(mode),ready]);
    } catch {
      if (signal.aborted) return;
    }
    if (signal.aborted) return;
    const previous = pane.querySelector('form:not(.outgoing)');
    pane.replaceChildren();
    modal.setAttribute('aria-label',labels[mode]);
    if (form) {
      if (mode==='login' && intent) form.querySelector('.intro').textContent=intent.message;
      pane.append(form);
      bindAuthForm(form,(url,account)=>{
        if (mode==='register') show('login',intent);
        else if (intent && account) return intent.onLogin(account);
        else location.assign(url);
      },signal);
      for (const link of form.querySelectorAll('a[href]')) {
        const next = link.getAttribute('href').replace(/\.html$/,'');
        if (!Object.hasOwn(labels,next)) continue;
        link.onclick = event=>{
          event.preventDefault();
          if (!form.hasAttribute('aria-busy')) show(next,intent);
        };
      }
    } else {
      pane.innerHTML = '<p role="alert" style="padding:50px 24px">Formulir gagal dimuat. Tutup dan coba lagi.</p>';
    }
    pane.scrollTop = 0;
    if (!modal.open) {
      document.body.style.setProperty('--auth-gutter',innerWidth-document.documentElement.clientWidth+'px');
      fitViewport();
      modal.showModal();
    } else {
      close.focus({preventScroll:true});
      if (previous && form && !reducedMotion.matches) {
        form.classList.add('swapped');
        const direction = mode==='login' ? -1 : 1;
        const options = {duration:300,easing:'cubic-bezier(.23,1,.32,1)'};
        previous.inert = true;
        previous.classList.add('outgoing');
        pane.append(previous);
        previous.animate([{opacity:1},{opacity:0,transform:'translateX('+(-direction*12)+'px)'}],
          {...options,duration:155,fill:'forwards'}).onfinish = ()=>previous.remove();
        form.animate([{opacity:0,transform:'translateX('+(direction*14)+'px)'},{opacity:1,transform:'none'}],
          {...options,delay:65,fill:'backwards'});
      }
    }
    window.visualViewport?.addEventListener('resize',fitViewport,{signal});
    window.visualViewport?.addEventListener('scroll',fitViewport,{signal});
  }

  async function dismiss() {
    if (modal.classList.contains('closing')) return;
    controller?.abort();
    modal.classList.add('closing');
    await Promise.allSettled(modal.getAnimations().map(animation=>animation.finished));
    modal.close();
    centerPhoto();
    document.body.style.removeProperty('--auth-gutter');
    modal.classList.remove('closing');
    pane.replaceChildren();
    sessionStorage.removeItem('homePanel');
    opener?.focus({preventScroll:true});
  }
  close.onclick = dismiss;
  modal.oncancel = event=>{ event.preventDefault(); dismiss(); };
  modal.onpointerdown = event=>{ outside = event.target===modal; };
  modal.onclick = event=>{ if (outside && event.target===modal) dismiss(); };
  modal.onkeydown = event=>{
    if (event.key!=='Tab') return;
    const items = [close,...pane.querySelectorAll('form:not([inert]) :is(a[href],input:enabled,button:enabled)')];
    const current = root.activeElement || document.activeElement;
    if (event.shiftKey && current===close || !event.shiftKey && current===items.at(-1)) {
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : close).focus();
    }
  };
  return (mode,intent)=>{
    opener = document.activeElement;
    show(mode,intent);
  };
})();
