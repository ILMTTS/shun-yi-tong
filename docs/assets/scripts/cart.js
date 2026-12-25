(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const dialog = byId('cart');
  if (!dialog) return;
  const member = window.shunyiMember, fx = window.ShopFX;
  const {loadIndex,sitePath,notify,openModal} = window.shunyiStore;
  const gate = byId('cart-gate'), list = byId('cart-items'), badge = byId('cart-count');
  const summary = byId('cart-summary'), status = byId('cart-status'), form = byId('cart-checkout');
  const contact = byId('cart-contact'), error = byId('cart-error');
  const emailCheck = document.createElement('input');
  emailCheck.type = 'email';
  const purchase = byId('purchase'), add = byId('cart-add'), purchaseDialog = byId('purchase-dialog');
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

  const access = byId('cart-member');
  let fromPurchase = false;
  const accountForm = window.shunyiMemberForm('cart-member', () => {
    if (!access.open) return;
    access.close();
    if (fromPurchase) addProduct();
    else openModal(dialog.id);
  });

  for (const button of document.querySelectorAll('[data-cart-mode]')) {
    button.addEventListener('click', () => {
      if (accountForm.busy) return;
      fromPurchase = button.closest('dialog') === purchaseDialog;
      accountForm.changeMode(button.dataset.cartMode);
      for (const tab of access.querySelectorAll('[data-member-mode]')) {
        tab.autofocus = tab.dataset.memberMode === button.dataset.cartMode;
      }
      openModal(access.id);
      access.scrollTop = 0;
    });
  }
  access.addEventListener('close', () => {
    if (access.open) return;
    accountForm.reset();
    fromPurchase = false;
  });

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

  // Keep cart storage keys unchanged. Only format the selected option for display.
  function describe({product,option}) {
    const title=product?.title || '此規格已下架';
    if(!option)return {title,parts:product?['此規格已下架']:[]};
    // A single-size product has an empty option and may use its code as the short description.
    const fixed=product.short?.toLowerCase()===product.id?'':product.short;
    const value=option.title || fixed || '';
    const name=product.listingTitle || title;
    const wrist=value.match(/^(?:手圍)?([\d.]+)(?:cm)?-([\d.]+)cm(?:[\s/-]+(.+))?$/i);
    if(wrist)return {title:name,parts:['手圍',wrist[1]+'–'+wrist[2]+' cm',wrist[3]].filter(Boolean)};
    const bead=value.match(/^(?:珠子\s*)?((?:≈ )?[\d.]+\+?)\s*mm(?:\s*直徑)?$/i);
    if(bead){
      // Keep non-size qualifiers, e.g. 爆藍光, that distinguish similar pieces.
      const display=title.replace(/\s*[（(]([^()（）]*?)\s*[\d.]+\s*mm[）)]$/i,(_,detail)=>detail?'（'+detail+'）':'');
      return {title:display===title?name:display,parts:['珠徑',bead[1]+' mm']};
    }
    if(['大紅','暗紅','黑'].includes(value))return {title:name,parts:['顏色',value]};
    if(value)return {title:name,parts:['規格',value]};
    return {title,parts:['單一規格']};
  }

  function line(row) {
    const li = itemTemplate.content.firstElementChild.cloneNode(true);
    li.dataset.line = key(row);
    const name = li.querySelector('a'), option = li.querySelector('.cart-variant');
    const {title,parts}=describe(row);
    name.textContent=title;
    if(row.product){
      const {product,option}=row;
      name.dataset.fullTitle=product.fullTitle||product.title;
      const selection=option?.sku || (product.variants.length>1 && option?.title);
      name.href=sitePath(product.to+(selection?'?variant='+encodeURIComponent(selection):''));
      const photo=li.querySelector('.cart-photo');
      photo.src=window.shopCover?.(option?.sku||product.photo)||sitePath(product.img);
      photo.hidden=false;
    }
    for(const part of parts){
      const text=document.createElement('span');
      text.textContent=part;
      if(option.childNodes.length)option.append(' ');
      option.append(text);
    }
    option.hidden=!parts.length;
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
    if (purchaseDialog) {
      if (profile && purchaseDialog.open) purchaseDialog.close();
      if (profile) add.removeAttribute('aria-haspopup');
      else add.setAttribute('aria-haspopup','dialog');
    }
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
    // Honour saved links to another item of the same size without adding a second bead.
    const restored = requested && options.find(option => {
      if(option.dataset.sku===requested || option.dataset.variant===requested)return true;
      if(!option.dataset.alternates)return false;
      const match=JSON.parse(option.dataset.alternates).find(v=>v.sku===requested);
      if(!match)return false;
      Object.assign(option.dataset,match);
      option.value=match.sku;
      option.nextElementSibling.src=sitePath('/assets/beads/'+match.sku+'.webp');
      return true;
    });
    if (restored) restored.checked = true;
    if (options.length) {
      const productPrices = document.querySelectorAll('.ask-line [data-money], #cart-add [data-money]');
      const saleLabel = document.querySelector('.ask-line .sale-badge');
      const contactLink = document.querySelector('[data-variant-contact]');
      const titles = [...byId('variant-title').children];
      function updateContact(){
        if(!contactLink)return;
        const option=selected();
        const selection=titles[options.indexOf(option)].textContent.trim();
        const name=document.querySelector('.gallery').dataset.itemName;
        const url=new URL(contactLink.href);
        url.searchParams.set('text','你好，想查詢「'+name+'」（'+selection+'）的規格、實物相及供應，謝謝。');
        contactLink.href=url.href;
      }
      window.addEventListener('shunyi:language',updateContact);
      const updateSelection = () => {
        const option = selected();
        titles.forEach((title,i) => { title.hidden = options[i] !== option; });
        updateContact();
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
          for(const el of document.querySelectorAll('[data-current-size]'))el.textContent=size;
          document.dispatchEvent(new CustomEvent('shunyi:variant',{detail:{sku,code}}));
        }
      };
      purchase.querySelector('.variant-options').addEventListener('change',()=>{
        const choice=selected();
        const variant=choice?.dataset.sku||choice?.dataset.variant;
        if(variant){
          const url=new URL(location.href);
          url.searchParams.set('variant',variant);
          url.searchParams.delete('photo');
          try { history.replaceState(history.state,'',url); } catch {}
        }
        updateSelection();
      });
      window.addEventListener('pageshow',updateSelection);
      updateSelection();
    }
    add.addEventListener('click', addProduct);
  }

  async function addProduct() {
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
        openModal(purchaseDialog.id);
        return;
      }
      await member.changeCart(id,variant,1);
      notify('已加入購物車');
    } catch (err) { feedback.textContent = err.code ? err.message : '未能更新購物車，請再試一次。'; }
    finally {
      busy = false;
      if (feedback.textContent) feedback.scrollIntoView({block:'center',behavior:'instant'});
    }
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
    const lines = currentRows.map(row => {
      const {title,parts}=describe(row);
      return title+' / '+parts.join(' ')+
      ' × '+row.quantity+((row.option.sale??row.product.sale)?'（聖誕禮遇）':'')+' HKD '+linePrice(row);
    });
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
