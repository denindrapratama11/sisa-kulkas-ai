'use strict';

const standaloneAuth = document.querySelector('form#login,form#register,form#forgot_password');
if (standaloneAuth) {
  if (standaloneAuth.id === 'forgot_password') {
    window.addEventListener('hashchange', () => {
      if (/^#reset=[0-9a-f]{64}$/.test(location.hash)) location.reload();
    });
  }
  window.addEventListener('pagereveal',event=>{
    if (event.viewTransition) document.body.classList.add('switching');
  });
  bindAuthForm(standaloneAuth,url=>location.assign(url));
}

function bindAuthForm(form,navigate,signal) {
  const registering = form.id === 'register';
  const recovering = form.id === 'forgot_password';
  const email = form.elements.email;
  const password = form.querySelector('#password');
  const remember = form.elements.remember;
  const statusLine = form.querySelector('#status');
  const submit = form.querySelector('.primary');
  const emailKey = 'sisa:remembered-email';
  const resetToken = recovering && /^#reset=[0-9a-f]{64}$/.test(location.hash)
    ? location.hash.slice(7) : '';
  if (resetToken) history.replaceState(null,'',location.pathname);
  if (recovering && !resetToken) {
    form.querySelector('.intro').textContent='Masukkan email untuk menerima tautan pemulihan.';
    password.disabled=true;
    password.required=false;
    password.closest('.field').style.display='none';
    submit.textContent='Kirim Tautan Pemulihan';
  }

  if (remember) {
    try {
      const stored = localStorage.getItem(emailKey);
      if (stored && !email.value) email.value = stored;
      remember.checked = !!stored;
    } catch { /* Storage can be unavailable in private mode. */ }
    remember.addEventListener('change',()=>{
      if (!remember.checked) {
        try { localStorage.removeItem(emailKey); } catch { /* Optional storage */ }
      }
    });
  }

  form.querySelectorAll('.eye').forEach(button=>{
    const input = form.querySelector('#'+button.getAttribute('aria-controls'));
    const label = input.labels[0].textContent.toLowerCase();
    button.addEventListener('click',()=>{
      const reveal = input.type === 'password';
      input.type = reveal ? 'text' : 'password';
      button.classList.toggle('visible',reveal);
      button.setAttribute('aria-label',(reveal ? 'Sembunyikan ' : 'Tampilkan ')+label);
    });
  });

  form.querySelector('.google')?.addEventListener('click',()=>{
    form.querySelector('#google-note').textContent =
      'Google belum tersedia. Gunakan email.';
  });

  function hint(input,message,info=false) {
    const line = form.querySelector('#'+input.id+'-hint');
    line.textContent = message;
    line.classList.toggle('info',info);
    if (message && !info) input.setAttribute('aria-invalid','true');
    else input.removeAttribute('aria-invalid');
  }

  function validate(input) {
    let message = '';
    switch (input.id) {
      case 'name':
        if (!input.value.trim()) message = 'Masukkan nama lengkap Anda.';
        break;
      case 'email':
        if (!input.value) message = 'Masukkan email Anda.';
        else if (input.validity.typeMismatch || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value))
          message = 'Contoh email: nama@email.com';
        break;
      case 'password':
        if (!input.value) message = 'Masukkan kata sandi Anda.';
        else if ((registering || recovering) && input.value.length < 6) message = 'Gunakan minimal 6 karakter.';
        break;
      case 'confirm':
        if (!input.value) message = 'Ulangi kata sandi Anda.';
        else if (input.value !== password.value) message = 'Kedua kata sandi belum sama.';
        break;
      case 'terms':
        if (!input.checked) message = 'Centang persetujuan untuk lanjut.';
    }
    hint(input,message);
    return !message;
  }

  form.noValidate = true;
  const fields = [...form.querySelectorAll('input[required]')];
  for (const input of fields) {
    input.addEventListener('input',()=>{
      statusLine.textContent = '';
      if (input.hasAttribute('aria-invalid')) validate(input);
      else hint(input,'');
      if (registering && input === password && form.elements.confirm.value)
        validate(form.elements.confirm);
    });
  }

  let account;
  async function send(data) {
    if (resetToken) data.set('token',resetToken);
    const response=await sessionPost(form.action,{signal,body:data,headers:{Accept:'application/json'}});
    const result=await response.json();
    if (!response.ok || result.success!==true) {
      statusLine.textContent=result.message || 'Permintaan gagal. Silakan coba lagi.';
      return;
    }
    if (recovering) {
      form.reset();
      statusLine.classList.add('success');
      statusLine.textContent=result.message;
      return;
    }
    if (registering) return 'login.html';
    try {
      if (remember.checked) localStorage.setItem(emailKey,data.get('email'));
      else localStorage.removeItem(emailKey);
    } catch { /* An optional preference must not block login. */ }
    account=result.user;
    return result.redirect || 'recipes.html';
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (submit.disabled) return;
    statusLine.textContent = '';
    statusLine.classList.remove('success');
    const errors = fields.filter(input=>!validate(input));
    if (errors.length) return errors[0].focus();

    const data = new FormData(form);
    if (registering) data.set('name',data.get('name').trim());
    const label = submit.textContent;
    submit.disabled = true;
    submit.textContent = registering ? 'Mendaftarkan akun…' : recovering ? (resetToken?'Menyimpan…':'Mengirim…') : 'Sedang masuk…';
    form.setAttribute('aria-busy','true');
    try {
      const destination = await send(data);
      if (destination && !signal?.aborted) {
        if (form.id==='login') {
          // Avoid capturing an auth dialog or private view across a session boundary.
          const rule=document.createElement('style');
          rule.textContent='@view-transition { navigation: none }';
          document.head.appendChild(rule);
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        }
        if (signal?.aborted) return;
        if (account) window.accountUpdates?.postMessage('changed');
        await navigate(destination,account);
      }
    } catch {
      statusLine.textContent = 'Layanan akun belum dapat dihubungi. Silakan coba lagi.';
    } finally {
      submit.disabled = false;
      submit.textContent = label;
      form.removeAttribute('aria-busy');
    }
  });
}
