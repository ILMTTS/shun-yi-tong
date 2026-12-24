(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('cart');
  if (!dialog) return;
  const member = window.shunyiMember, fx = window.ShopFX;
  const {loadIndex,sitePath,notify} = window.shunyiStore;
  const gate = byId('cart-gate'), list = byId('cart-items'), badge = byId('cart-count');
  const summary = byId('cart-summary'), status = byId('cart-status'), form = byId('cart-checkout');
  const contact = byId('cart-contact'), error = byId('cart-error');
  const emailCheck = document.createElement('input');
  emailCheck.type = 'email';
  const purchase = byId('purchase'), add = byId('cart-add');
  const options = [...(purchase?.querySelectorAll('input[name="variant"]') || [])];
  const selected = () => options.find(option => option.checked);
  const itemTemplate = byId('cart-row-template');
  let catalog, pending, busy = false, account, currentRows = [];

  function products() {
    if (!pending) pending = loadIndex().then(records => {
      catalog = new Map();
      for(const product of records.filter(r => r.category && r.variants?.length)){
        if(product.variants[0].sku){
          for(const option of product.variants)catalog.set(option.sku,{product,option});
        }else catalog.set(product.id,{product});
      }
    }).finally(() => { pending = null; });
    return pending;
  }

  function showPurchaseGate() {
    const variant = selected()?.value || '0';
    for (const link of [byId('purchase-register'),byId('purchase-signin')]) {
      const url = new URL(link.href);
      url.searchParams.set('item',purchase.dataset.product);
      url.searchParams.set('variant',variant);
      link.href = url.href;
    }
    byId('purchase-gate').hidden = false;
  }

  function clearContact() {
    form.reset();
    error.textContent = '';
    contact.removeAttribute('aria-invalid');
  }

  const key = ({id,variant}) => id+':'+variant;
  const linePrice = row => fx.unitPrice(row.option.price,row.product.currency,row.option.sale??row.product.sale)*row.quantity;
  const subtotal = () => currentRows.reduce((sum,row) => row.option ? sum+linePrice(row) : sum,0);
  function prices() {
    if (!dialog.open) return;
    for (const [i,row] of currentRows.entries()) {
      list.children[i].querySelector('.cart-row-price').textContent = row.option ? fx.format(linePrice(row)) : '';
    }
    byId('cart-amount').textContent = fx.format(subtotal());
  }

  function line(row) {
    const li = itemTemplate.content.firstElementChild.cloneNode(true);
    li.dataset.line = key(row);
    const name = li.querySelector('a'), option = li.querySelector('.cart-variant');
    name.textContent = row.product?.title || row.id.toUpperCase();
    if (row.product) name.href = sitePath(row.product.to+(row.option?.sku?'?variant='+row.option.sku:''));
    option.textContent = row.option ? [row.option.title,row.option.code].filter(Boolean).join(' · ') : '此規格已下架';
    option.hidden = !option.textContent;
    if (row.option && (row.option.sale??row.product.sale)) {
      const label=document.createElement('span');
      label.className='sale-badge';
      label.textContent='聖誕禮遇';
      option.after(label);
    }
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
    if (purchase && profile) byId('purchase-gate').hidden = true;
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
      const {product,option}=catalog.get(row.id)||{};
      return {...row,product,option:option?(row.variant===''?option:undefined):product?.variants.find(v=>v.title===row.variant)};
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

  dialog.addEventListener('close', clearContact);
  document.addEventListener('shunyi:dialogchange', () => { if (dialog.open) render(); });
  window.addEventListener('shunyi:memberchange', render);
  window.addEventListener('shopfx:update', prices);
  window.addEventListener('shunyi:language', prices);
  member.ready.then(render);

  if (add) {
    const requested = new URL(location.href).searchParams.get('variant');
    const restored = options.find(option => option.value === requested);
    if (restored) restored.checked = true;
    if (options.length) {
      const productPrices = document.querySelectorAll('.ask-line [data-money], #cart-add [data-money]');
      const saleLabel = document.querySelector('.ask-line .sale-badge');
      const contactLink = document.querySelector('[data-variant-contact]');
      let lastContactCode;
      function updateContact(){
        const code=selected()?.dataset.code;
        if(!contactLink||!code)return;
        const url=new URL(contactLink.href);
        const originalCode=contactLink.dataset.contactCode;
        const message=url.searchParams.get('text');
        const next=message?.replace(/\b[A-Z]{2}-[A-Z0-9]+\b/g,value=>value===originalCode||value===lastContactCode?code:value);
        if(next&&next!==message){
          url.searchParams.set('text',next);
          contactLink.href=url.href;
        }
        lastContactCode=code;
      }
      window.addEventListener('shunyi:language',updateContact);
      const titles = [...byId('variant-title').children];
      const updateSelection = () => {
        const option = selected();
        titles.forEach((title,i) => { title.hidden = options[i] !== option; });
        const {sku,code,size,sale}=option.dataset;
        for (const price of productPrices) {
          if(sku){
            if(price.matches('del'))price.hidden=sale!=='1';
            else price.toggleAttribute('data-sale',sale==='1');
          }
          price.dataset.money = option.dataset.price;
          fx.render(price);
        }
        if(sku){
          if(saleLabel)saleLabel.hidden=sale!=='1';
          for(const el of document.querySelectorAll('[data-current-code]'))el.textContent=code;
          for(const el of document.querySelectorAll('[data-current-size]'))el.textContent=size;
          updateContact();
          document.dispatchEvent(new CustomEvent('shunyi:variant',{detail:{sku,code}}));
        }
        if (!byId('purchase-gate').hidden) showPurchaseGate();
      };
      purchase.querySelector('.variant-options').addEventListener('change',()=>{
        const sku=selected()?.dataset.sku;
        if(sku){
          const url=new URL(location.href);
          url.searchParams.set('variant',sku);
          url.searchParams.delete('photo');
          try { history.replaceState(history.state,'',url); } catch {}
        }
        updateSelection();
      });
      window.addEventListener('pageshow',updateSelection);
      updateSelection();
    }
    add.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      const option=selected();
      const id=option?.dataset.sku||purchase.dataset.product, variant=option?.dataset.variant??purchase.dataset.variant;
      const feedback = byId('cart-product-status');
      feedback.textContent = '';
      try {
        await member.ready;
        if (!member.supported) { feedback.textContent = '請在支援本機會員的瀏覽器開啟此網站。'; return; }
        if (!member.snapshot()) {
          showPurchaseGate();
          if (getComputedStyle(add.parentElement).position === 'fixed') {
            byId('purchase-gate').scrollIntoView({block:'center',behavior:'instant'});
            byId('purchase-register').focus({preventScroll:true});
          }
          return;
        }
        await member.changeCart(id,variant,1);
        notify('已加入購物車');
      } catch (err) { feedback.textContent = err.code ? err.message : '未能更新購物車，請再試一次。'; }
      finally {
        busy = false;
        if (feedback.textContent) feedback.scrollIntoView({block:'center',behavior:'instant'});
      }
    });
  }

  function reject(message) {
    error.textContent = message;
    contact.setAttribute('aria-invalid','true');
    contact.focus();
  }
  contact.addEventListener('input', () => {
    error.textContent = '';
    contact.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!member.snapshot() || busy || !currentRows.length || currentRows.some(r => !r.option)) return;
    const value = contact.value.trim();
    if (!value) return reject('請輸入電郵或電話。');
    const isEmail = value.includes('@');
    if (isEmail) {
      emailCheck.value = value;
      const valid = emailCheck.validity.valid && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      emailCheck.value = '';
      if (!valid) return reject('請輸入有效的電郵地址。');
    } else if (value.length > 28 || !/^\+?[0-9(). -]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g,''))) {
      return reject('請輸入有效的聯絡電話。');
    }
    const lines = currentRows.map(row => row.id.toUpperCase()+(row.option.title?' / '+row.option.title:'')+
      ' × '+row.quantity+((row.option.sale??row.product.sale)?'（聖誕禮遇）':'')+' HKD '+linePrice(row));
    const message = ['你好，我想確認這張訂單。',...lines,'商品小計（參考） HKD '+subtotal(),
      '首單免運費，請幫我核對是否首次訂購。',
      (isEmail?'聯絡電郵 ':'聯絡電話 ')+value].join('\n');
    const link = document.createElement('a');
    link.href = 'https://wa.me/'+document.body.dataset.phone+'?text='+encodeURIComponent(message);
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    link.click();
    clearContact();
    status.textContent = '請在 WhatsApp 送出訂單資料，店方會確認付款安排。';
  });
})();
