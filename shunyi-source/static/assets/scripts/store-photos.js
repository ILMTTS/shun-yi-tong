// The map is produced locally from edited files. Never guess a missing cover.
(() => {
  'use strict';
  const root=new URL(document.body.dataset.relative||document.body.dataset.sitePath+'/',location.href);
  const photoURL=slot=>new URL('assets/processed/'+slot.toLowerCase()+'.webp',root).href;
  const map=new Map();
  const mensWristSlots=new Set(['FC-0909','FC-0964','FC-0993','FC-1180','FC-1194','FC-1223'].map(key=>key+'__004'));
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
  const gallery=document.querySelector('[data-product-gallery]');
  if(!gallery)return;
  const key=gallery.dataset.productGallery, slots=map.get(key);
  if(!slots?.length)return;
  const content=gallery.querySelector('template').content.cloneNode(true);
  const main=content.querySelector('.main-photo'),thumbs=content.querySelector('.thumbs');
  const first=gallery.querySelector('.product-artwork');
  for(const slot of slots){
    const n=Number(slot.slice(-3)),thumb=document.createElement('button'),img=new Image();
    thumb.type='button';thumb.dataset.photo=slot;thumb.dataset.order=n;
    const mensWrist=mensWristSlots.has(slot);
    thumb.setAttribute('aria-label',mensWrist?'男士佩戴示意':'第 '+n+' 張');
    thumb.setAttribute('aria-pressed',String(slot===slots[0]));
    const order=document.createElement('span');order.textContent=mensWrist?'男士佩戴':n;
    img.src=photoURL(slot);img.srcset=img.src+' 1x';img.alt=gallery.dataset.itemName+(mensWrist?'・男士佩戴示意':'');
    thumb.append(img,order);thumbs.append(thumb);
  }
  main.src=photoURL(slots[0]);
  main.addEventListener('error',()=>{gallery.replaceChildren(first)});
  if(!cover(key)){
    const marker=document.createElement('span');
    marker.className='no-cover';
    marker.textContent='01 · ';
    marker.append(first.querySelector('.pending-caption').cloneNode(true));
    thumbs.prepend(marker);
  }
  gallery.replaceChildren(content);
})();
