(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('cart');
  if (!dialog) return;
  const member = window.shunyiMember, fx = window.ShopFX;
  const {loadIndex,sitePath,openModal} = window.shunyiStore;
  const gate = byId('cart-gate'), list = byId('cart-items'), badge = byId('cart-count');
  const summary = byId('cart-summary'), status = byId('cart-status'), form = byId('cart-checkout');
  const email = byId('cart-email'), phone = byId('cart-phone'), error = byId('cart-error');
  const purchase = byId('purchase'), select = byId('cart-select'), add = byId('cart-add');
  const itemTemplate = byId('cart-row-template');
  let catalog, pending, busy = false, account, currentRows = [];

  function products() {
    if (!pending) pending = loadIndex().then(records => {
      catalog = new Map(records.filter(r => r.category && r.variants?.length).map(r => [r.id,r]));
    }).finally(() => { pending = null; });
    return pending;
  }

  function setGate(item,variant) {
    for (const link of [byId('cart-register'),byId('cart-signin')]) {
      const url = new URL(link.href);
      for (const key of ['item','variant']) url.searchParams.delete(key);
      if (item) {
        url.searchParams.set('item',item);
        if (variant !== '') url.searchParams.set('variant',variant);
      }
      link.href = url.href;
    }
  }

  function clearContact() {
    form.reset();
    error.textContent = '';
    for (const field of [email,phone]) field.removeAttribute('aria-invalid');
  }

  const key = ({id,variant}) => id+':'+variant;
  const unit = row => Math.round(fx.hkd(row.option.price,row.product.currency));
  const amount = value => fx.format(value,value);
  const subtotal = () => currentRows.reduce((sum,row) => row.option ? sum+unit(row)*row.quantity : sum,0);
  function prices() {
    if (!dialog.open) return;
    for (const [i,row] of currentRows.entries()) {
      list.children[i].querySelector('.cart-row-price').textContent = row.option ? amount(unit(row)*row.quantity) : '';
    }
    byId('cart-amount').textContent = amount(subtotal());
  }

  function line(row) {
    const li = itemTemplate.content.firstElementChild.cloneNode(true);
    li.dataset.line = key(row);
    const name = li.querySelector('a'), option = li.querySelector('.cart-variant');
    name.textContent = row.product?.title || row.id.toUpperCase();
    if (row.product) name.href = sitePath(row.product.to);
    option.textContent = row.option ? row.option.title : '此規格已下架';
    option.hidden = !option.textContent;
    li.querySelector('.cart-units').textContent = String(row.quantity);
    for (const control of li.querySelectorAll('[data-cart-step]')) {
      const step = Number(control.dataset.cartStep);
      control.disabled = step !== 0 && (!row.option || (step === 1 && row.quantity === 99));
      control.addEventListener('click', () => change(row,step));
    }
    return li;
  }

  function render() {
    const profile = member.snapshot();
    if (account !== profile?.name) { account = profile?.name; clearContact(); }
    const rows = profile?.cart || [];
    const count = rows.reduce((sum,row) => sum+row.quantity,0);
    badge.textContent = String(count);
    badge.hidden = !count;
    if (!dialog.open) return;
    const focused = document.activeElement;
    const focusedRow = focused?.closest('.cart-row');
    const focusIndex = focusedRow ? [...list.children].indexOf(focusedRow) : -1;
    gate.hidden = Boolean(profile);
    byId('cart-gate-message').textContent = member.supported ? '請先註冊或登入會員，再加入購物車。' : '請在支援本機會員的瀏覽器開啟此網站。';
    byId('cart-register').hidden = byId('cart-signin').hidden = !member.supported;
    summary.hidden = !catalog || !rows.length;
    status.textContent = profile && !rows.length ? '購物車尚未有商品。' : '';
    currentRows = catalog ? rows.map(row => {
      const product = catalog.get(row.id);
      return {...row,product,option:product?.variants.find(v => v.title === row.variant)};
    }) : [];
    list.replaceChildren(...currentRows.map(line));
    form.hidden = currentRows.some(row => !row.option);
    if (form.hidden) status.textContent = '請先移除已下架的規格。';
    prices();
    if (!rows.length) clearContact();
    if (focusedRow) {
      const next = [...list.children].find(li => li.dataset.line === focusedRow.dataset.line) || list.children[Math.min(focusIndex,list.children.length-1)];
      const controls = [...(next?.querySelectorAll('button:enabled') || [])];
      const control = focused.matches('a') ? next?.querySelector('a[href]') : controls.find(b => b.dataset.cartStep === focused.dataset.cartStep) || controls[0];
      (control || dialog.querySelector('[data-close]')).focus({preventScroll:true});
    }
    if (rows.length && !catalog) {
      status.textContent = '正在載入…';
      products().then(render,() => { status.textContent = '暫時未能載入，請重新開啟購物車。'; });
    }
  }

  async function change(row,delta) {
    if (busy) return;
    busy = true;
    try { await member.changeCart(row.id,row.variant,delta); }
    catch (err) { status.textContent = err.code ? err.message : '未能更新購物車，請再試一次。'; }
    finally { busy = false; }
  }

  dialog.addEventListener('close', () => { clearContact(); setGate(); });
  document.addEventListener('shunyi:dialogchange', () => { if (dialog.open) render(); });
  window.addEventListener('shunyi:memberchange', render);
  window.addEventListener('shopfx:update', prices);
  window.addEventListener('shunyi:language', prices);
  member.ready.then(render);

  if (add) {
    const requested = new URL(location.href).searchParams.get('variant');
    if (select && requested !== null && [...select.options].some(o => o.value === requested)) select.value = requested;
    add.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      const id = purchase.dataset.product, choice = select ? select.value : '0';
      const feedback = byId('cart-product-status');
      feedback.textContent = '';
      try {
        await member.ready;
        if (!member.snapshot()) { setGate(id,choice); openModal('cart'); return; }
        if (choice === '') { select.reportValidity(); return; }
        await member.changeCart(id,select ? select.selectedOptions[0].dataset.variant : purchase.dataset.variant,1);
        openModal('cart');
      } catch (err) { feedback.textContent = err.code ? err.message : '未能更新購物車，請再試一次。'; }
      finally { busy = false; }
    });
  }

  function reject(field,message) {
    error.textContent = message;
    field.setAttribute('aria-invalid','true');
    field.focus();
  }
  for (const field of [email,phone]) field.addEventListener('input', () => {
    error.textContent = '';
    for (const contact of [email,phone]) contact.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!member.snapshot() || busy || !currentRows.length || currentRows.some(r => !r.option)) return;
    const contactEmail = email.value.trim(), contactPhone = phone.value.trim();
    if (!contactEmail && !contactPhone) return reject(email,'請填寫電郵或電話，至少一項。');
    if (contactEmail && (email.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail))) return reject(email,'請輸入有效的電郵地址。');
    if (contactPhone && (!/^\+?[0-9(). -]+$/.test(contactPhone) || !/^\d{7,15}$/.test(contactPhone.replace(/\D/g,'')))) return reject(phone,'請輸入有效的聯絡電話。');
    const lines = currentRows.map(row => row.id.toUpperCase()+(row.option.title?' / '+row.option.title:'')+' × '+row.quantity);
    const message = ['順願閣你好，我想確認這張訂單。',...lines,'商品小計（參考） HK$'+subtotal(),
      contactEmail?'聯絡電郵 '+contactEmail:'',contactPhone?'聯絡電話 '+contactPhone:''].filter(Boolean).join('\n');
    const link = document.createElement('a');
    link.href = 'https://wa.me/'+document.body.dataset.phone+'?text='+encodeURIComponent(message);
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    link.click();
    clearContact();
    status.textContent = '請在 WhatsApp 送出訂單資料，店方會確認付款安排。';
  });
})();
