/* 順願閣 — local guest favourites and, on request, private member activity. */
(() => {
  'use strict';
  const $ = (selector, el=document) => el.querySelector(selector);
  const $$ = (selector, el=document) => [...el.querySelectorAll(selector)];
  const phone = document.body.dataset.phone;
  const target = message => 'https://wa.me/' + phone + '?text=' + encodeURIComponent(message);
  const showcase = document.body.dataset.profile === 'pages';
  const savedLabel = showcase ? '收藏清單' : '結緣清單';
  const sitePath = url => document.body.dataset.sitePath + url;
  const member = window.shunyiMember;
  const route = document.body.dataset.page;
  const {t,english,originalText,source,title:pageTitle} = window.shunyiI18n;
  const title = route==='/' ? '順願閣首頁' : pageTitle.split('︱')[0].trim();
  const track = (...args) => member?.record(...args);
  const create = (tag, cls='', text='') => {
    const e = document.createElement(tag);
    if(cls) e.className = cls;
    if(text) e.textContent = text;
    return e;
  };
  const form = $('#keyword');
  const bag = $('#bag');
  const search = $('#search');
  const searchType = $('#search-type'), searchWish = $('#search-wish'), searchReset = $('#search-reset');
  const toast = $('.toast');
  const storageKey = showcase ? 'shunyi.showcase.saved.v1' : 'shunyi.saved.v1';
  const validId = x => typeof x === 'string' && /^[a-z0-9-]{1,70}$/.test(x);
  let indexData, loading, timer;
  const productGroups=window.shopProductGroups||{};
  const productGroup=id=>Object.hasOwn(productGroups,id)?productGroups[id]:id;
  const groupIds=()=>new Set([...saved].map(productGroup));
  const savedVariants=id=>[...saved].filter(code=>productGroup(code)===id);
  function readSaved() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(data) ? data.filter(validId).slice(0,100) : []);
    } catch { return new Set() }
  }
  const saveButtons = $$('[data-add]');
  let saved = new Set(), owner = null, ready = false;
  function notify(text) {
    clearTimeout(timer);
    toast.textContent = text;
    toast.classList.add('show');
    timer = setTimeout(() => toast.classList.remove('show'),2550);
  }
  function updateSaved() {
    const groups=groupIds();
    $$('[data-count]').forEach(e=>{
      e.textContent=String(groups.size);
      e.hidden=!groups.size;
      e.parentElement.setAttribute('aria-label',savedLabel+'，共 ' + groups.size +' 款');
    });
    saveButtons.forEach(b=>{
      const on=groups.has(b.dataset.add);
      if(b.getAttribute('aria-pressed')===String(on))return;
      b.setAttribute('aria-pressed',String(on));
      const name=b.dataset.itemName;
      const text=$('[data-add-label]',b);
      if(text) text.textContent=showcase?(on?'已收藏':'加入收藏'):(on?'已加入清單':'加入清單');
      else b.setAttribute('aria-label',(on?'從'+savedLabel+'移除，':'加入'+savedLabel+'，')+name);
    });
  }
  function store() {
    if (owner) return false;
    updateSaved();
    try { localStorage.setItem(storageKey,JSON.stringify([...saved]));return true }
    catch { return false }
  }
  const account = $('.account-control');
  const guestLink = $('[data-member-link]',account);
  const toggle = $('#account-toggle',account);
  const options = $('#account-options',account);
  const prefix = $('#member-prefix',account);
  function showOptions(open) {
    options.hidden = !open;
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.addEventListener('click',()=>showOptions(options.hidden));
  account.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !options.hidden) {
      event.preventDefault();
      showOptions(false);
      toggle.focus();
    } else if (!toggle.hidden && ['ArrowDown','ArrowUp'].includes(event.key)) {
      event.preventDefault();
      showOptions(true);
      const items = $$('a,button',options);
      const i = items.indexOf(document.activeElement);
      const down = event.key==='ArrowDown';
      items[i<0 ? (down?0:items.length-1) : (i+(down?1:-1)+items.length)%items.length].focus();
    }
  });
  function dismissOutside(event) {
    if (!options.hidden && !account.contains(event.target)) showOptions(false);
  }
  document.addEventListener('click',dismissOutside);
  document.addEventListener('focusin',dismissOutside);
  window.addEventListener('pagehide',()=>showOptions(false));
  options.addEventListener('click',async event=>{
    const action = event.target.closest('[data-account]')?.dataset.account;
    showOptions(false);
    if (!action || toggle.disabled) return;
    toggle.disabled = true;
    try {
      await member.signOut();
      if (action==='switch') {
        const url = new URL(guestLink.href);
        url.searchParams.set('mode','signin');
        location.assign(url.href);
      } else {
        guestLink.focus({preventScroll:true});
        notify('已登出本機會員。');
      }
    } catch (error) {
      notify(error.message);
    } finally {
      toggle.disabled = false;
    }
  });
  function refreshSaved() {
    const profile = member?.snapshot();
    const nextOwner = profile?.name || null;
    const next = profile ? new Set(profile.favorites) : readSaved();
    const changed = nextOwner!==owner || next.size!==saved.size || [...next].some(id=>!saved.has(id));
    owner = nextOwner;
    saved = next;
    guestLink.hidden = Boolean(owner);
    toggle.hidden = !owner;
    prefix.textContent = owner ? Array.from(owner.toUpperCase()).slice(0,3).join('') : '';
    if (!owner) showOptions(false);
    updateSaved();
    if(changed && bag.open) renderBag();
    else if(changed) $('#bag-items').replaceChildren();
    if(changed && !bag.open && $('#bag-wa')) $('#bag-wa').href=target('');
  }
  window.addEventListener('storage',e=>{
    if(!owner && (e.key===storageKey || e.key===null))refreshSaved();
  });
  window.addEventListener('shunyi:memberchange',refreshSaved);
  window.addEventListener('shunyi:activityerror',()=>notify('未能儲存這次活動，請檢查瀏覽器的儲存空間。'));
  function logVisit(){
    if(!route || route==='/members/')return;
    const target = document.getElementById(location.hash.slice(1));
    const detail = target?.matches('.pair-card, .ritual-example, .faq-list details') ? target : null;
    const heading=detail?.querySelector('h3,summary');
    const subject=heading?originalText(heading):title;
    track('visit',subject,route+(detail?'#'+detail.id:''));
  }
  Promise.resolve(member?.ready).then(()=>{
    ready=true;
    refreshSaved();
    logVisit();
  });
  async function loadIndex() {
    if (indexData) return indexData;
    if (!loading) loading = fetch(sitePath('/assets/search-index.json?v=auction-1'))
      .then(r=>{ if(!r.ok)throw Error('Unavailable');return r.json() })
      .then(records=>{
        indexData=records;
        const allowed=new Set(records.filter(x=>x.to.startsWith('/products/')).flatMap(r=>[r.id,...(r.variants||[]).map(v=>v.sku).filter(Boolean)]));
        const kept=new Set([...saved].filter(id=>allowed.has(id)));
        if(kept.size!==saved.size){
          if(owner)member.pruneSaved(allowed).catch(()=>notify('未能更新清單。'));
          else{saved=kept;store()}
        }
        return records;
      })
      .catch(err=>{loading=undefined;throw err});
    return loading;
  }

  window.shunyiStore = {loadIndex,sitePath,notify,productGroup,openModal};

  // Dialogs use native focus management, keyboard escape and focus return.
  const dialogs=$$('dialog');
  function openModal(id) {
    const d=document.getElementById(id);
    if(!d?.showModal || d.open) return;
    // Keep the checkout underneath the partner list. Closing the cart clears its contact field.
    if(id!=='partners')dialogs.forEach(o=>{if(o.open)o.close()});
    d.showModal();
    document.body.classList.add('is-modal');
    document.dispatchEvent(new Event('shunyi:dialogchange'));
    if(id==='menu')track('menu',title);
    if(id==='search') {track('search','');form.focus({preventScroll:true});renderSearch()}
    if(id==='bag') {
      track('collection',groupIds().size+' 款', '/members/');
      renderBag();
    }
    if(id==='film') {
      const v=$('video',d), src=$('source',v);
      if(!src.getAttribute('src')){src.src=src.dataset.src;v.load()}
      v.play().catch(()=>{ /* Native controls remain available */ });
    }
  }
  for(const d of dialogs) {
    d.addEventListener('click',e=>{
      if(e.target===d || e.target.closest('[data-close]'))d.close('cancel');
    });
    d.addEventListener('close',()=>{
      if(!dialogs.some(o=>o.open))document.body.classList.remove('is-modal');
      document.dispatchEvent(new Event('shunyi:dialogchange'));
      const video=$('video',d);
      if(video){video.pause();video.currentTime=0}
    });
  }
  $$('[data-open]').forEach(b=>b.addEventListener('click',e=>{
    if(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if(!document.getElementById(b.dataset.open)?.showModal) return;
    e.preventDefault();
    openModal(b.dataset.open);
  }));
  $$('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
    const text=b.dataset.copy;
    if(b.dataset.busy)return;
    b.dataset.busy="1";
    const original=[...b.childNodes];
    try {await navigator.clipboard.writeText(text);b.textContent='電話號碼已複製';track('copy','順願閣','/contact/')}
    catch {b.textContent=text+'（長按或選取以複製）';const r=document.createRange();r.selectNodeContents(b);window.getSelection()?.removeAllRanges();window.getSelection()?.addRange(r)}
    setTimeout(()=>{b.replaceChildren(...original);delete b.dataset.busy},3200);
  }));

  async function removeSaved(id,title){
    const ids=savedVariants(id);
    if(owner){
      for(const code of ids)await member.toggleSaved(code,title,true);
    }else{
      ids.forEach(code=>saved.delete(code));
      store();
    }
  }

  function result(r, removable=false, variant=null){
    const row=create('div','result');
    const a=create('a','result-link');
    const to=r.to+(variant?.sku?'?variant='+variant.sku:'');
    a.href=sitePath(to);
    if(!removable)a.addEventListener('click',()=>track('result',r.title,r.to));
    if(r.img){const img=create('img');img.loading='lazy';img.alt='';img.src=window.shopCover?.(variant?.sku||r.photo||r.id)||sitePath(r.img);img.width=65;img.height=70;a.append(img)}
    const text=create('span');
    const name=create('strong','',r.listingTitle||r.title);
    if(r.listingTitle)name.dataset.fullTitle=r.fullTitle||r.title;
    text.append(name,create('small','',r.category?r.type:r.type===resultGroup(r)?r.short:r.type+' · '+r.short));
    if(r.variants?.length) {
      const price=create('span');
      price.setAttribute('translate','no');
      const fx=window.ShopFX;
      const choice=variant||r.variants.reduce((best,v)=>{
        const amount=v=>fx.unitPrice(v.price,r.currency,v.sale??r.sale);
        return amount(v)<amount(best)||(amount(v)===amount(best)&&v.price<best.price)?v:best;
      });
      Object.assign(price.dataset,{currency:r.currency,money:choice.price});
      const prices=create('small','result-price');
      prices.append(price);
      if(choice.sale??r.sale){
        const original=create('del');
        Object.assign(original.dataset,price.dataset);
        original.setAttribute('translate','no');
        price.dataset.sale='';
        prices.append(original,create('span','sale-badge','聖誕禮遇'));
      }
      window.ShopFX.render(prices);
      text.append(prices);
    }
    a.append(text);
    row.append(a);
    if(removable) {
      const remove=create('button','tools');
      remove.type='button';
      remove.setAttribute('aria-label','從清單移除'+r.title);
      remove.append($('.close svg',bag).cloneNode(true));
      remove.addEventListener('click',async()=>{
        const position=$$('.result',bag).indexOf(row);
        try { await removeSaved(r.id,r.title); }
        catch { notify('移除失敗，請再試一次。');return }
        await renderBag();
        const buttons=$$('.result button',bag);
        (buttons[Math.min(position,buttons.length-1)]||$('.nothing a',bag)||$('.close',bag)).focus({preventScroll:true});
      });
      row.append(remove);
    }
    return row;
  }
  function notice(title,desc,label,url) {
    const d=create('div','nothing');
    const a=create('a','btn btn-solid',label);
    a.href=sitePath(url);
    d.append(create('strong','',title),create('p','',desc),a);
    return d;
  }
  function serviceError(box){
    box.replaceChildren(notice('暫時未能載入','請檢查網絡後再試，或先聯絡我們。','聯絡順願閣','/contact/'));
  }
  saveButtons.forEach(b=>b.addEventListener('click',async()=>{
    const id=b.dataset.add;
    if(!validId(id) || b.dataset.busy)return;
    if(!ready)await member?.ready;
    if(owner){
      b.dataset.busy='1';
      try {
        if(savedVariants(id).length)await removeSaved(id,b.dataset.itemName);
        else await member.toggleSaved(id,b.dataset.itemName);
      } catch (error) {
        notify(error.code==='limit'?error.message:'未能更新會員清單，請再試一次。');
      } finally {delete b.dataset.busy}
      return;
    }
    const ids=savedVariants(id);
    if(ids.length)ids.forEach(code=>saved.delete(code));else saved.add(id);
    if(!store())notify('未能儲存這次活動，請檢查瀏覽器的儲存空間。');
  }));
  async function renderBag() {
    const box=$('#bag-items'), foot=$('.bag-foot',bag);
    foot.hidden=true;
    if(!ready)await member?.ready;
    if(!indexData && saved.size) box.textContent='正在載入清單…';
    let selected=[];
    try{
      if(saved.size) {
        const records=await loadIndex();
        selected=[...groupIds()].map(id=>records.find(x=>x.id===id)).filter(Boolean);
      }
    }catch {serviceError(box);return}
    if(!selected.length) {
      if(!showcase)$('#bag-wa').href=target('');
      const empty=notice('清單還是空的',showcase?'按產品圖片右上角的心形，便可在這裡查看收藏。':'在心儀選物上按一下袋子圖示，便可放進清單，一併查詢。','瀏覽結緣選物','/collection/');
      empty.prepend($('[data-open="bag"] svg').cloneNode(true));
      box.replaceChildren(empty);
      return;
    }
    box.replaceChildren(...selected.map(r=>result(r,true)));
    if(!showcase){
      const list=selected.map((r,i)=>(i+1)+'. '+t(r.type)+' ｜ '+t(r.title)).join('\n');
      $('#bag-wa').href=target(t('你好，我想了解以下選物的結緣價、實物相及供應情況。')+'\n\n'+list+'\n\n'+t('謝謝。'));
    }
    foot.hidden=false;
  }

  const clean = value=>value.normalize('NFKC').toLowerCase().replace(/[·・\s\-，。、《》]/g,'');
  const categoryNames = {
    '香水':['perfume','perfumes','fragrance','scent'],
    '佛牌':['amulet','Buddhist amulet','pendant'],
    '水晶手鏈':['crystal','crystal bracelet','bracelet','bracelets'],
  };
  const types = r=>[r.type,t(r.type),english(r.type),...(categoryNames[r.type]||[])];
  const syn = text=>text.replace(/超渡/g,'超度').replace(/宠/g,'寵').replace(/猫/g,'貓').replace(/爱/g,'愛').replace(/离/g,'離').replace(/链|鍊/g,'鏈').replace(/发/g,'髮').replace(/开/g,'開').replace(/护/g,'護').replace(/黄/g,'黃').replace(/静/g,'靜').replace(/驱/g,'驅').replace(/镇/g,'鎮').replace(/惊/g,'驚').replace(/阴/g,'陰').replace(/铺|鋪/g,'舖').replace(/转/g,'轉').replace(/运/g,'運').replace(/梦/g,'夢').replace(/宁/g,'寧').replace(/恶/g,'惡').replace(/缠/g,'纏').replace(/净/g,'淨').replace(/缘/g,'緣').replace(/疗/g,'療').replace(/医/g,'醫').replace(/帅/g,'帥').replace(/天篷/g,'天蓬').replace(/钱包|購物車/g,'清單');
  function resultGroup(record) {
    if(record.to.startsWith('/products/'))return '產品系列';
    if(record.to.startsWith('/services/'))return '祈福服務';
    if(record.to.startsWith('/tianpeng/'))return '本閣信仰';
    if(record.to==='/auction/')return '拍賣';
    if(record.to.startsWith('/examples/'))return '產品配搭';
    return '結緣指南';
  }
  const searchPrice=$('#search-price');
  function withinBudget(range,price,currency,sale) {
    const [min,max]=range.split(':');
    const value=window.ShopFX.unitPrice(price,currency,sale);
    return value>=Number(min) && (!max || value<Number(max)+1);
  }
  const scopePaths = {products:'/products/',services:'/services/',faith:'/tianpeng/',examples:'/examples/',guides:'/guide/'};
  async function renderSearch() {
    const box=$('#search-results');
    let list;
    if(!indexData)box.textContent='正在載入…';
    try{list=await loadIndex()}catch{serviceError(box);return}
    const type=searchType.value,wish=searchWish.value,range=searchPrice.value,filtered=Boolean(type||wish||range);
    searchReset.hidden=!filtered;
    if(filtered)list=list.filter(r=>(!type||(scopePaths[type]?r.to.startsWith(scopePaths[type]):r.category===type))&&(!wish||r.wishes?.includes(wish))&&
      (!range||r.variants?.some(v=>withinBudget(range,v.price,r.currency,v.sale??r.sale))));
    const query=form.value.trim();
    const requestedSku=clean(query);
    const hit=r=>r.variants?.find(v=>v.sku&&clean(v.sku)===requestedSku);
    const searchResult=r=>result(r,false,hit(r));
    const words=query.split(/\s+/).map(w=>syn(clean(w))).filter(Boolean);
    let matches=[];
    if(!words.length) matches=filtered?list:list.filter(x=>x.type==='祈福服務'||['fc-0089','fc-0935','fc-0951','tianpeng'].includes(x.id))
      .sort((a,b)=>Number(a.id==='tianpeng')-Number(b.id==='tianpeng'));
    else {
      matches=list.filter(r=>{
        const terms=[r.title,r.short,...r.terms].flatMap(v=>[v,t(v),english(v)]);
        const full=syn(clean([r.id,...types(r),...terms].join(' ')));
        return words.every(w=>full.includes(w));
      });
      const score = item => {
        const exactType=types(item).some(v=>syn(clean(v))===words.join(''));
        const names=[item.title,t(item.title),english(item.title)].map(v=>syn(clean(v)));
        const inName=names.some(v=>v.includes(words[0]));
        const direct=names.includes(words.join(''));
        return (direct?10:0)+(exactType?6:0)+(inName?4:0)+(item.to.startsWith('/guide/')?0:2);
      };
      matches.sort((a,b)=>score(b)-score(a));
    }
    if(!matches.length){
      box.replaceChildren(notice('未找到相關結果',filtered?'請調整搜尋字詞或清除篩選。':'可以試試「月光石」、「黃水晶」或「入伙」。','瀏覽配搭範例','/examples/'));
      return;
    }
    const groups=new Map();
    for(const match of matches){
      const label=resultGroup(match);
      if(!groups.has(label))groups.set(label,[]);
      groups.get(label).push(match);
    }
    const content=document.createDocumentFragment();
    if(words.length||filtered)content.append(create('p','search-total','找到 '+matches.length+' 個結果'));
    for(const [label,items] of groups){
      const group=create('section','search-section');
      const head=create('h3','results-group',label);
      head.append(create('span','',String(items.length)));
      group.append(head);
      // Leave explicit search hits directly accessible. Fold the browsing list.
      const protection=words.length?[]:items.filter(r=>r.group==='protection');
      if(protection.length){
        const details=create('details','ritual-group');
        const summary=create('summary');
        summary.append(create('span','','驅邪服務'));
        details.append(summary,...protection.map(searchResult));
        group.append(...items.filter(r=>r.group!=='protection').map(searchResult),details);
      }else group.append(...items.map(searchResult));
      content.append(group);
    }
    box.replaceChildren(content);
  }
  form.addEventListener('input',renderSearch);
  searchType.addEventListener('change',()=>{
    searchPrice.disabled=searchWish.disabled=Boolean(scopePaths[searchType.value]&&searchType.value!=='products');
    if(searchWish.disabled)searchPrice.value=searchWish.value='';
    renderSearch();
  });
  searchWish.addEventListener('change',renderSearch);
  searchPrice.addEventListener('change',renderSearch);
  window.addEventListener('shopfx:update',()=>{if(search.open && searchPrice.value)renderSearch()});
  searchReset.addEventListener('click',()=>{
    searchPrice.value=searchType.value=searchWish.value='';
    searchPrice.disabled=searchWish.disabled=false;
    form.focus();
    renderSearch();
  });
  form.addEventListener('keydown',e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){e.preventDefault();search.close()}
    if(e.key==='Enter')$('#search-results .result-link')?.click();
  });
  $$('[data-query]').forEach(b=>b.addEventListener('click',()=>{form.value=t(b.dataset.query);form.focus();renderSearch()}));

  const catalog=$('#catalog');
  const wishRow=$('.wish-row, .catalog-results .filters');
  function showWishEdges(){
    wishRow.classList.toggle('wish-before',wishRow.scrollLeft>1);
    wishRow.classList.toggle('wish-after',wishRow.scrollLeft+wishRow.clientWidth<wishRow.scrollWidth-1);
  }
  // Reveal deep-linked and restored wishes without scrolling the page vertically.
  function layoutWishes(){
    const selected=$('[aria-pressed="true"]',wishRow);
    if(selected && wishRow.scrollWidth>wishRow.clientWidth){
      const row=wishRow.getBoundingClientRect(), item=selected.getBoundingClientRect();
      if(item.left<row.left+22 || item.right>row.right-22)
        wishRow.scrollLeft+=item.left-row.left+(item.width-row.width)/2;
    }
    showWishEdges();
  }
  if(wishRow){
    wishRow.addEventListener('scroll',showWishEdges,{passive:true});
    if(window.ResizeObserver)new ResizeObserver(layoutWishes).observe(wishRow);
    window.addEventListener('shunyi:language',layoutWishes);
    document.fonts.ready.then(layoutWishes);
  }
  if(catalog && $('#series-results',catalog)) {
    const pieces=$$('.piece',catalog), filters=$$('[data-filter]',catalog);
    const resultPanel=$('#series-results',catalog), series=$('#catalog-series',catalog);
    const categoryLinks=$$('.tabs a',catalog);
    const input=$('[data-catalog-search]',catalog),more=$('[data-catalog-more]',catalog);
    const budget=$('#catalog-price',catalog);
    const prices=pieces.map(el=>({currency:$('[data-money]',el).dataset.currency,
      sales:el.dataset.sales.split(',').map(x=>x==='1'),amounts:el.dataset.prices.split(',')}));
    budget.value=history.state?.budget||'';
    const batch=24;
    let limit=Math.max(batch,Number(history.state?.limit)||batch);
    input.value=history.state?.keyword||'';
    const keywords=pieces.map((p,i)=>syn(clean(p.dataset.keywords+' '+(window.storeWords?.['zh-CN']?.[$('h3 a',p).dataset.fullTitle]||'')+
      (p.dataset.promotion==='1'?' 聖誕 圣诞 Christmas 9折 九折':''))));
    function applyFilters(url) {
      const terms=input.value.trim().split(/\s+/).filter(Boolean).map(x=>syn(clean(x)));
      if(series){
        series.value=url.searchParams.get('series')||'';
        if(series.selectedIndex<0)series.value='';
      }
      const selected=filters.find(b=>b.dataset.filter===url.searchParams.get('wish'))||filters[0];
      const active=selected.dataset.filter;
      if(selected.getAttribute('aria-pressed')!=='true'){
        filters.forEach(b=>b.setAttribute('aria-pressed',String(b===selected)));
        layoutWishes();
      }
      let length=0;
      pieces.forEach((piece,i)=>{
        const show=terms.every(term=>keywords[i].includes(term))&&(!series?.value||piece.dataset.category===series.value)&&
          (!active||piece.dataset.meanings.split(' ').includes(active))&&
          (!budget.value||prices[i].amounts.some((n,j)=>withinBudget(budget.value,n,prices[i].currency,prices[i].sales[j])));
        piece.hidden=!show||length>=limit;
        if(show)length++;
      });
      $('.result-count',resultPanel).textContent='共 '+length+' 款';
      $('.empty',resultPanel).hidden=length!==0;
      more.hidden=length<=limit;
      $('small',more).textContent=Math.min(length,limit)+' / '+length;
      try{history.replaceState({limit,keyword:input.value,budget:budget.value},'',location.href)}catch{}
      categoryLinks.forEach(a=>{
        const linkUrl=new URL(a.href);
        if(active)linkUrl.searchParams.set('wish',active);else linkUrl.searchParams.delete('wish');
        a.href=linkUrl.href;
      });
    }
    function updateFilter(key,value){
      limit=batch;
      const url=new URL(location.href);
      if(value)url.searchParams.set(key,value);
      else {
        url.searchParams.delete(key);
        if(key==='reset'){url.searchParams.delete('series');url.searchParams.delete('wish');budget.value=input.value=''}
      }
      if(url.href!==location.href)history.pushState({},'',url);
      applyFilters(url);
    }
    const fromURL=()=>applyFilters(new URL(location.href));
    input.addEventListener('input',()=>{limit=batch;fromURL()});
    budget.addEventListener('change',()=>{limit=batch;fromURL()});
    window.addEventListener('shopfx:update',()=>{if(budget.value)fromURL()});
    more.addEventListener('click',()=>{limit+=batch;fromURL()});
    function filterPath(){
      // Use only IDs from the rendered filter controls.
      const params=new URLSearchParams();
      const wish=filters.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.filter;
      if(series?.value)params.set('series',series.value);
      if(wish)params.set('wish',wish);
      return route+(params.toString()?'?'+params:'');
    }
    fromURL();
    window.addEventListener('popstate',()=>{
      limit=history.state?.limit||batch;
      budget.value=history.state?.budget||'';
      input.value=history.state?.keyword||'';
      fromURL();
    });
    series?.addEventListener('change',()=>{
      updateFilter('series',series.value);
      track('series',originalText(series.selectedOptions[0]),filterPath());
    });
    [...filters,$('[data-reset]',catalog)].forEach(b=>b.addEventListener('click',()=>{
      updateFilter('reset' in b.dataset?'reset':'wish',b.dataset.filter||'');
      track('filter',b.dataset.filter?originalText(b):'全部心願',filterPath());
      if('reset' in b.dataset)(series||filters[0]).focus();
    }));
  }

  const pairings=$('#pairings');
  if(pairings){
    const cards=$$('[data-occasion]',pairings), filters=$$('[data-occasion-filter]',pairings);
    function filterOccasion(key){
      filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.occasionFilter===key)));
      cards.forEach(card=>card.hidden=Boolean(key&&card.dataset.occasion!==key));
      $('[data-pair-count]',pairings).textContent='共 '+cards.filter(card=>!card.hidden).length+' 組';
    }
    const occasion = new URL(location.href).searchParams.get('occasion');
    if(!location.hash && filters.some(b=>b.dataset.occasionFilter===occasion))filterOccasion(occasion);
    filters.forEach(b=>b.addEventListener('click',()=>{
      const key=b.dataset.occasionFilter;
      filterOccasion(key);
      track('pairing',originalText(b),route+(key?'?occasion='+key:''));
    }));
    window.addEventListener('hashchange',()=>{
      const card=document.getElementById(location.hash.slice(1));
      if(cards.includes(card)&&card.hidden){
        filterOccasion('');
        card.scrollIntoView();
      }
    });
  }

  const hero=$('.hero');
  if(hero){
    const banner=$('.christmas-banner');
    if(banner && window.ResizeObserver){
      new ResizeObserver(()=>{
        document.body.style.setProperty('--banner-height',banner.offsetHeight+'px');
      }).observe(banner);
    }
    // The masthead sits on the photograph until the reader starts scrolling.
    const mast=$('.mast');
    const tintMast=()=>mast.classList.toggle('is-raised',scrollY>32);
    tintMast();
    window.addEventListener('scroll',tintMast,{passive:true});
    window.addEventListener('pageshow',tintMast);
    const slides=$$('[data-slide]',hero);
    if(slides.length>1){
    const delay=Number(hero.dataset.interval);
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let active=0, rotationTimer, choice=null, over=false, inView=true, drag=null;
    const playing=()=>choice ?? !reduce.matches;
    function clearRotation(){
      clearTimeout(rotationTimer);
      rotationTimer=undefined;
    }
    const canRotate=()=>slides.length>1&&playing()&&!over&&!drag&&inView&&!document.hidden&&
      !document.activeElement?.closest('.hero-slide')&&!dialogs.some(d=>d.open);
    function schedule(){
      clearRotation();
      if(!canRotate())return;
      rotationTimer=setTimeout(()=>{
        const rect=hero.getBoundingClientRect();
        const shown=Math.min(innerHeight,rect.bottom)-Math.max(0,rect.top);
        if(canRotate()&&shown>=rect.height*.25)shift(1,false);
      },delay);
    }
    function toggleRotation(){
      choice=!playing();
      $('#slide-status').textContent=playing()?'已開啟自動輪播':'已暫停自動輪播';
      track('rotation',$('#slide-status').textContent);
      schedule();
    }
    function shift(by,manual=true) {
      const previous=active;
      active=(active+by+slides.length)%slides.length;
      slides.forEach((el,i)=>{
        el.classList.toggle('is-current',i===active);
        el.classList.toggle('is-leaving',!reduce.matches&&i===previous&&i!==active);
        el.setAttribute('aria-hidden',String(i!==active));
        el.inert=i!==active;
      });
      hero.dataset.active=String(active);
      if(manual){
        const series=originalText($('.hero-sign span',slides[active]));
        $('#slide-status').textContent='第 '+(active+1)+' 個系列，'+series;
        track('slide',series);
      }
      schedule();
    }
    hero.addEventListener('transitionend',e=>{
      if(e.propertyName==='opacity'&&e.target===slides[active]){
        $('.is-leaving',hero)?.classList.remove('is-leaving');
      }
    });
    hero.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
        e.preventDefault();
        hero.focus({preventScroll:true});
        shift(e.key==='ArrowRight'?1:-1);
      }else if(e.target===hero&&e.key===' '&&!e.repeat){
        e.preventDefault();
        toggleRotation();
      }
    });
    hero.addEventListener('dragstart',e=>e.preventDefault());
    hero.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||e.target.closest('a,button'))return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};
      hero.setPointerCapture(e.pointerId);
      schedule();
    });
    hero.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      drag.travel=Math.max(drag.travel,Math.abs(dx),Math.abs(dy));
      if(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)*1.28)return;
      if(!reduce.matches){
        const limit=Math.min(15,hero.clientWidth*.015);
        hero.classList.add('is-dragging');
        hero.style.setProperty('--drag-offset',Math.max(-limit,Math.min(limit,dx*.18))+'px');
      }
    });
    function finishDrag(e,commit){
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      const tap=Math.max(drag.travel,Math.abs(dx),Math.abs(dy))<8;
      drag=null;
      hero.classList.remove('is-dragging');
      hero.style.removeProperty('--drag-offset');
      if(commit&&Math.abs(dx)>46&&Math.abs(dx)>Math.abs(dy)*1.28)shift(dx<0?1:-1);
      else if(commit&&tap)toggleRotation();
      else schedule();
    }
    hero.addEventListener('pointerup',e=>finishDrag(e,true));
    hero.addEventListener('pointercancel',e=>finishDrag(e,false));
    hero.addEventListener('lostpointercapture',e=>finishDrag(e,false));
    hero.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){over=true;schedule()}});
    hero.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){over=false;schedule()}});
    hero.addEventListener('focusin',schedule);
    hero.addEventListener('focusout',()=>queueMicrotask(schedule));
    document.addEventListener('visibilitychange',schedule);
    document.addEventListener('shunyi:dialogchange',schedule);
    window.addEventListener('pagehide',clearRotation);
    window.addEventListener('pageshow',schedule);
    reduce.addEventListener('change',()=>{
      if(reduce.matches)$('.is-leaving',hero)?.classList.remove('is-leaving');
      choice=null;
      schedule();
    });
    if('IntersectionObserver' in window){
      const observer=new IntersectionObserver(([entry])=>{
        inView=entry.isIntersecting&&entry.intersectionRatio>=.25;
        schedule();
      },{threshold:.25});
      observer.observe(hero);
    }
    schedule();
    }
  }
  const gallery=$('.gallery');
  if(gallery?.querySelector('.main-photo')) {
    let thumbs=$$('[data-photo]',gallery);
    const main=$('.main-photo',gallery),zoom=$('#zoom'),big=$('img',zoom);
    const frame=$('.zoom-frame',zoom),openPhoto=$('.js-zoom',gallery);
    const steps=$$('[data-photo-step]',gallery);
    let selected=0, enlarged=false, x=0, y=0, drag=null, moved=false;
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    const wrap=i=>(i+thumbs.length)%thumbs.length;
    // Slide full-width panels so portrait and cropped studio shots travel the same distance.
    function slider(img){
      const box=img.parentElement;
      let track=null,active=0,dragging=false;
      function clear(){
        track?.remove();
        track=null;
        dragging=false;
        img.style.visibility='';
      }
      function ready(){
        if(track && !dragging && !box.classList.contains('photo-loading') && !track.getAnimations().length)clear();
      }
      function panel(index,position){
        const el=create('span','photo-slide'),thumb=thumbs[index];
        const copy=new Image();
        copy.alt='';
        copy.dataset.full=thumb.dataset.full;
        copy.src=img.dataset.full===thumb.dataset.full && img.complete && img.naturalWidth
          ?img.currentSrc:thumb.dataset.full;
        el.dataset.position=position;
        el.append(copy);
        el.style.left=position*100+'%';
        el.style.right=-position*100+'%';
        track.append(el);
      }
      function prepare(from,to,dir){
        if(!track){
          active=0;
          track=create('span','photo-slide');
          track.setAttribute('aria-hidden','true');
          box.append(track);
          panel(from,active);
          img.style.visibility='hidden';
        }
        const pos=active+dir;
        const neighbor=$('[data-position="'+pos+'"]',track);
        if(neighbor?.firstChild.dataset.full===thumbs[to].dataset.full)return;
        neighbor?.remove();
        panel(to,pos);
      }
      function move(offset,duration){
        if(!track)return;
        const before=duration?getComputedStyle(track).transform:null;
        track.getAnimations().forEach(a=>a.cancel());
        const transform='translate3d('+(-active*100+offset)+'%,0,0)';
        track.style.transform=transform;
        if(duration)track.animate([{transform:before},{transform}],{
          duration,easing:'cubic-bezier(.22,.65,.28,1)'
        }).onfinish=ready;
      }
      function follow(dir,dx,allowed){
        if(reduce.matches)return;
        dragging=true;
        if(allowed)prepare(selected,wrap(selected+dir),dir);
        else if(!track)prepare(selected,selected,0);
        const offset=dx/box.clientWidth*100;
        move(Math.max(-100,Math.min(100,allowed?offset:offset*.18)),false);
      }
      function settle(from,to,dir){
        dragging=false;
        if(reduce.matches){clear();return}
        if(dir)prepare(from,to,dir);
        active+=dir;
        move(0,dir?350:220);
      }
      return {clear,ready,follow,settle};
    }
    const primary=slider(main),viewer=slider(big);
    function requestHD(img,full,retry=false){
      const button=img.parentElement;
      if(!retry && img.dataset.full===full && !button.classList.contains('photo-failed'))return;
      img.dataset.full=full;
      const url=retry?full+'&retry='+Date.now():full;
      const label=button.dataset.label || button.getAttribute('aria-label');
      button.dataset.label=label;
      button.setAttribute('aria-label',label);
      button.classList.remove('photo-failed');
      button.classList.add('photo-loading');
      button.setAttribute('aria-busy','true');
      img.onload=()=>{
        if(img.currentSrc!==url)return;
        button.classList.remove('photo-loading');
        button.removeAttribute('aria-busy');
        (img===main?primary:viewer).ready();
      };
      img.onerror=()=>{
        if(img.src!==url || img.dataset.full!==full)return;
        if(!retry){requestHD(img,full,true);return}
        const lang=document.documentElement.lang;
        const prompt=lang.startsWith('zh')?(lang.includes('Hans')?'高清图加载失败，点按重试':'高清圖載入失敗，點按重試'):'HD image unavailable. Tap to retry';
        button.classList.remove('photo-loading');
        button.classList.add('photo-failed');
        (img===main?primary:viewer).clear();
        button.removeAttribute('aria-busy');
        button.dataset.retry=prompt;
        button.setAttribute('aria-label',prompt);
      };
      img.src=url;
    }
    function recover(img){
      if(!thumbs.length || !img.parentElement.classList.contains('photo-failed'))return false;
      requestHD(img,thumbs[selected].dataset.full,true);
      return true;
    }
    window.addEventListener('online',()=>{recover(main);if(zoom.open)recover(big)});
    const scale=1.75;
    function pan(dx,dy){
      const maxX=frame.clientWidth*(scale-1)/2,maxY=frame.clientHeight*(scale-1)/2;
      x=Math.max(-maxX,Math.min(maxX,dx));
      y=Math.max(-maxY,Math.min(maxY,dy));
      big.style.transform=enlarged?'translate('+x+'px,'+y+'px) scale('+scale+')':'';
    }
    function reset(){
      drag=null;enlarged=false;
      frame.setAttribute('aria-pressed','false');
      pan(0,0);
    }
    function focusPhoto(event,atPoint){
      if(recover(big))return;
      viewer.clear();
      if(enlarged){reset();return}
      const rect=frame.getBoundingClientRect();
      enlarged=true;
      frame.setAttribute('aria-pressed','true');
      pan(atPoint?(rect.left+rect.width/2-event.clientX)*scale:0,
          atPoint?(rect.top+rect.height/2-event.clientY)*scale:0);
    }
    let touchHandled=false;
    frame.addEventListener('click',e=>{
      if(e.detail && (touchHandled || moved))return;
      focusPhoto(e,!!e.detail);
    });
    frame.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      moved=false;touchHandled=false;
      drag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x,y};
      frame.setPointerCapture(e.pointerId);
    });
    frame.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const dx=e.clientX-drag.startX,dy=e.clientY-drag.startY;
      if(Math.hypot(dx,dy)>6)moved=true;
      if(enlarged && moved)pan(drag.x+dx,drag.y+dy);
    });
    frame.addEventListener('pointerup',e=>{
      if(drag?.id!==e.pointerId || e.pointerType!=='touch')return;
      touchHandled=true;
      if(!moved && Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<=6)focusPhoto(e,true);
    });
    frame.addEventListener('lostpointercapture',()=>{drag=null});
    zoom.addEventListener('close',()=>{reset();viewer.clear()});
    window.addEventListener('resize',()=>{if(enlarged)pan(x,y)});
    function change(by,absolute=false,log=true){
      if(!thumbs.length)return;
      reset();
      const from=selected;
      selected=wrap((absolute?0:selected)+by);
      if(log && selected!==from){
        const dir=absolute?Math.sign(selected-from):Math.sign(by);
        if(zoom.open){primary.clear();viewer.settle(from,selected,dir)}
        else primary.settle(from,selected,dir);
      }
      const thumb=thumbs[selected];
      const src=$('img',thumb);
      if(log)track(!absolute && by===0?'zoom':'photo',title+' · 第 '+thumb.dataset.order+' 張',route+'?photo='+thumb.dataset.order);
      const full=thumb.dataset.full || src.src;
      requestHD(main,full);
      main.alt=gallery.dataset.itemName || source(src,'alt');
      thumbs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
      steps.forEach(button=>{
        const edge=Number(button.dataset.photoStep)<0?selected===0:selected===thumbs.length-1;
        button.setAttribute('aria-disabled',String(edge));
      });
      if(zoom.open){
        requestHD(big,full);
        big.alt=main.alt;
        $('#image-count').textContent=(selected+1)+' / '+thumbs.length;
      }
    }
    $('.thumbs',gallery).addEventListener('click',event=>{
      const thumb=event.target.closest('[data-photo]');
      if(thumb)change(thumbs.indexOf(thumb),true);
    });
    // Only the thumbnail strip stops at the ends. The viewer wraps like keyboard and swipe navigation.
    const photoButtons=[...steps,...$$('[data-photo-step]',zoom)];
    for(const button of photoButtons){
      button.hidden=thumbs.length<2;
      button.addEventListener('click',()=>{
        if(button.getAttribute('aria-disabled')!=='true')change(Number(button.dataset.photoStep));
      });
    }
    const openGallery=()=>{if(thumbs.length&&!recover(main)){openModal('zoom');change(0)}};
    openPhoto.addEventListener('click',openGallery);
    zoom.addEventListener('keydown',e=>{
      if(enlarged && e.target===frame && e.key.startsWith('Arrow')){
        e.preventDefault();
        pan(x+({ArrowLeft:48,ArrowRight:-48}[e.key]||0),y+({ArrowUp:48,ArrowDown:-48}[e.key]||0));
      }else if(e.key==='ArrowRight')change(1);
      else if(e.key==='ArrowLeft')change(-1);
    });
    function swipe(root,slides){
      let start,swiping=false;
      const allowed=by=>root===zoom || !steps[0]?.offsetWidth || !!thumbs[selected+by];
      function cancel(){
        if(swiping)slides.settle(selected,selected,0);
        start=null;
        swiping=false;
      }
      root.addEventListener('touchstart',event=>{
        cancel();
        if(!enlarged && event.touches.length===1 && thumbs.length>1)start=event.touches[0];
      },{passive:true});
      root.addEventListener('touchcancel',cancel,{passive:true});
      root.addEventListener('touchmove',event=>{
        if(!start || enlarged)return;
        const dx=event.touches[0].clientX-start.clientX,dy=event.touches[0].clientY-start.clientY;
        if(!swiping && (Math.abs(dx)<8 || Math.abs(dx)<Math.abs(dy)*1.45))return;
        swiping=true;
        if(event.cancelable)event.preventDefault();
        const by=dx<0?1:-1;
        slides.follow(by,dx,allowed(by));
      },{passive:false});
      root.addEventListener('touchend',event=>{
        if(!start)return;
        const dx=event.changedTouches[0].clientX-start.clientX,dy=event.changedTouches[0].clientY-start.clientY;
        const by=dx<0?1:-1;
        if(!enlarged && Math.abs(dx)>52 && Math.abs(dx)>Math.abs(dy)*1.45 && allowed(by)){
          swiping=false;
          change(by);
        }
        cancel();
      },{passive:true});
    }
    swipe(zoom,viewer);
    swipe(gallery,primary);
    document.addEventListener('shunyi:variant',event=>{
      const code=event.detail.code;
      if(!code || gallery.dataset.productGallery===code)return;
      if(zoom.open)zoom.close();
      primary.clear();viewer.clear();
      thumbs=window.shopGalleryPhotos(code);
      photoButtons.forEach(button=>{button.hidden=thumbs.length<2});
      if(thumbs.length)change(0,true,false);
      else {
        main.onload=main.onerror=null;
        main.removeAttribute('src');
        delete main.dataset.full;
      }
    });
    const photo = Number(new URL(location.href).searchParams.get('photo'));
    const match=thumbs.findIndex(b=>Number(b.dataset.order)===photo);
    change(Math.max(0,match),true,false);
  }
  function revealHash() {
    if(location.hash.length<2)return;
    const el=document.getElementById(location.hash.slice(1));
    if(el?.matches('details')){
      el.open=true;
      requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:'instant'}));
    }
  }
  revealHash();
  window.addEventListener('hashchange',revealHash);
  $$('a[href*="#"]').forEach(a=>a.addEventListener('click',()=>{
    if(a.href===location.href)revealHash();
  }));
  window.addEventListener('pageshow',ev=>{
    if(ev.persisted){
      dialogs.forEach(d=>{if(d.open)d.close('cancel')});
      Promise.resolve(member?.flush()).then(()=>{refreshSaved();logVisit()});
    }
  });
  const film=$('#film video');
  if(film){
    film.addEventListener('play',()=>track('film','一念・隨身'));
    film.addEventListener('pause',()=>{if(!film.ended)track('pause','一念・隨身')});
    film.addEventListener('ended',()=>track('finish','一念・隨身'));
  }
  $$('.fold:not(.member-manage) summary').forEach(summary=>{
    summary.addEventListener('click',()=>{
      const detail=summary.parentElement;
      track(detail.open?'details':'faq',originalText(summary),route+(detail.id?'#'+detail.id:''));
    });
  });
  let navigating=false;
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a||e.defaultPrevented||a.hasAttribute('download'))return;
    const whatsapp=a.hostname==='wa.me';
    if(whatsapp && a.pathname==='/'+phone)track('contact',title);
    if(a.dataset.wishLink || a.classList.contains('pair-link')){
      const wish=new URL(a.href).searchParams.get('wish');
      if(a.dataset.wishLink && validId(wish))track('filter',a.dataset.wishLink,'/collection/?wish='+wish);
      if(a.classList.contains('pair-link')&&validId(a.hash.slice(1)))track('example',originalText($('h3',a)),'/examples/'+a.hash);
    }
    if(a.closest('.tabs'))track('series',originalText(a),a.dataset.categoryPath||'/collection/');
    if(a.hash && a.pathname===location.pathname && a.search===location.search){
      if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)a.closest('#menu[open]')?.close();
      if(a.hash==='#catalog'||a.hash==='#rituals')track('visit',a.hash==='#catalog'?'產品系列':'祈福服務',route+a.hash);
      const question=document.getElementById(a.hash.slice(1));
      if(question?.matches('.faq-list details'))track('faq',originalText($('summary',question)),route+a.hash);
      return;
    }
    const example = a.hash.match(/^#ritual-example-[1-9]\d?$/);
    if (example && a.origin===location.origin && a.pathname.includes('/services/')) {
      const service=a.pathname.match(/\/services\/[a-z0-9-]+(?=\/)/)?.[0];
      const heading=a.closest('.example-service')?.querySelector('h3');
      const subject=heading&&originalText(heading);
      if(service && subject)track('example',subject,service+'/'+example[0]);
    }
    // Finish queued local writes before the current document is destroyed.
    // Leave downloads, new tabs, modifiers and guests to native navigation.
    if(e.button!==0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey ||
       (a.target&&a.target!=='_self') || (!whatsapp&&a.origin!==location.origin) ||
       !['https:','http:','file:'].includes(a.protocol) || !member?.hasPending())return;
    e.preventDefault();
    if(navigating)return;
    navigating=true;
    const href=a.href;
    const proceed=()=>{
      if(!navigating)return;
      navigating=false;
      location.assign(href);
    };
    const timeout=setTimeout(proceed,1200);
    member.flush().finally(()=>{clearTimeout(timeout);proceed()});
  });
})();
