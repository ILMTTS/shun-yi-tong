// The map is produced locally from edited files. Never guess a missing cover.
(() => {
  'use strict';
  const root=new URL(document.body.dataset.relative||document.body.dataset.sitePath+'/',location.href);
  const photoURL=slot=>new URL('assets/processed/'+slot.toLowerCase()+'.webp?v=20261227-detail-1183',root).href;
  const fullURL=slot=>new URL('assets/hd/'+slot.toLowerCase()+'.webp?v=20261227-detail-1183',root).href;
  const map=new Map();
  for(const [key,slots] of Object.entries(window.shopPhotos||{})){
    if(!/^[A-Z]{2}-[A-Z0-9]+$/.test(key)||!Array.isArray(slots))continue;
    const valid=slots.filter(s=>typeof s==='string' && s.startsWith(key+'__') && /^\d{3}$/.test(s.slice(key.length+2)) && !s.endsWith('000'));
    if(valid.length)map.set(key,[...new Set(valid)].sort());
  }
  function cover(id){
    const key=String(id).toUpperCase(),first=key+'__001';
    return map.get(key)?.includes(first)?photoURL(first):'';
  }
  window.shopCover=cover;
  for(const item of document.querySelectorAll('[data-product-photo]')){
    if(item.closest('.gallery'))continue;
    const url=cover(item.dataset.productPhoto);
    if(!url)continue;
    if(item.classList.contains('ready')&&item.querySelector('img')?.src===url)continue;
    const img=new Image();
    img.alt=''; img.loading='lazy'; img.decoding='async';
    const original=[...item.childNodes];
    img.addEventListener('error',()=>{item.replaceChildren(...original);item.classList.remove('ready')});
    item.classList.add('ready');
    item.replaceChildren(img);img.src=url;
  }
  for(const item of document.querySelector('#member-product-template')?.content.querySelectorAll('[data-recent-id]')||[]){
    const url=cover(item.dataset.recentId);
    if(url)item.querySelector('img').src=url;
  }
  const conserve=navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType);
  const warmed=new Set();
  function warm(slot,priority){
    if(!slot || warmed.has(slot))return;
    warmed.add(slot);
    const img=new Image();
    img.fetchPriority=priority;
    img.src=fullURL(slot);
  }
  function anticipate(event){
    const link=event.target.closest?.('a[href*="/products/"]');
    if(!link || conserve)return;
    const url=new URL(link.href);
    const id=url.searchParams.get('variant') || link.querySelector('[data-product-photo]')?.dataset.productPhoto || url.pathname.split('/').filter(Boolean).pop();
    warm(map.get(id.toUpperCase())?.[0],'high');
  }
  for(const type of ['pointerover','pointerdown','focusin'])document.addEventListener(type,anticipate);
  const gallery=document.querySelector('[data-product-gallery]');
  if(!gallery)return;
  const first=gallery.querySelector('.product-artwork');
  const variantGallery=gallery.hasAttribute('data-variant-gallery');
  if(!variantGallery&&!map.has(gallery.dataset.productGallery))return;
  const content=gallery.querySelector('template').content.cloneNode(true);
  const main=content.querySelector('.main-photo'),thumbs=content.querySelector('.thumbs');
  const controls=content.querySelector('.gallery-controls');
  const large=content.querySelector('.large-image');
  const fallback=document.createElement('span');
  fallback.className='product-artwork';fallback.hidden=true;
  const pending=new Image();
  pending.className='pending-art';pending.alt='';pending.loading='lazy';
  pending.src=new URL('assets/icons/product-pending.svg',root).href;
  const caption=document.createElement('span');
  caption.className='pending-caption';caption.textContent='相片準備中';
  fallback.append(pending,caption);
  first.replaceWith(fallback,content);
  main.fetchPriority='high';
  window.shopGalleryPhotos=key=>{
    gallery.dataset.productGallery=key;
    const slots=map.get(key)||[];
    if(!conserve)for(const slot of slots.slice(1))warm(slot,'low');
    const fragment=document.createDocumentFragment(),buttons=[];
    if(slots.length&&!cover(key)){
      const marker=document.createElement('span');
      marker.className='no-cover';
      marker.textContent='01 · ';
      marker.append(caption.cloneNode(true));
      fragment.append(marker);
    }
    for(const slot of slots){
      const n=Number(slot.slice(-3)),thumb=document.createElement('button'),img=new Image();
      thumb.type='button';thumb.dataset.photo=slot;thumb.dataset.order=n;
      thumb.setAttribute('aria-label','第 '+n+' 張');
      thumb.setAttribute('aria-pressed',String(slot===slots[0]));
      thumb.dataset.full=fullURL(slot);
      img.src=photoURL(slot);img.alt='';
      thumb.append(img);fragment.append(thumb);buttons.push(thumb);
    }
    thumbs.replaceChildren(fragment);
    large.hidden=controls.hidden=!slots.length;
    fallback.hidden=Boolean(slots.length);
    return buttons;
  };
  window.shopGalleryPhotos(gallery.dataset.productGallery);
})();
