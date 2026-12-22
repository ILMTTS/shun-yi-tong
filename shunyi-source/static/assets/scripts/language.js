/* Keep the catalogue, filters and activity records in their original language.
   Translate only the view, including content created after page load. */
(() => {
  'use strict';
  const words = window.shunyiEnglish;
  const {key, initial} = window.shunyiLanguage;
  const root = document.documentElement;
  const buttons = document.querySelectorAll('[data-language-switch]');
  const base = new URL(document.body.dataset.relative || document.body.dataset.sitePath+'/', location.href);
  const title = document.title;
  const locale = document.querySelector('[property="og:locale"]');
  const videos = document.querySelectorAll('video');
  const meta = [...document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[property="og:site_name"]')];
  const messages = [...document.querySelectorAll('a[href^="https://wa.me/"][href*="?text="]:not(#bag-wa)')].map(a=>[a,a.href]);
  const blessing='我們相信，順意堂每一件產品，都承載天蓬元帥賦予的庇佑與力量。';
  let en=false, stored=false;

  function english(value) {
    if (!value || !/[一-鿿。]/.test(value)) return value;
    if (Object.hasOwn(words,value)) return words[value];
    if (value.endsWith(blessing)) return english(value.slice(0,-blessing.length).trim())+' '+words[blessing];
    if (value.endsWith(' ︱ 順意堂')) return english(value.split(' ︱ ')[0])+' | Shun Yi Tong';
    if (value.includes(' · ')) return value.split(' · ').map(english).join(' · ');
    const plural=(n,one,many=one+'s')=>n+' '+(n==='1'?one:many);
    let m;
    if ((m=value.match(/^共 (\d+) (款|組|筆活動|筆符合條件)$/))) {
      const [,n,unit]=m;
      if(unit==='筆活動')return plural(n,'activity','activities');
      return plural(n,unit==='組'?'pairing':unit==='款'?'piece':'match',unit==='筆符合條件'?'matches':undefined);
    }
    if ((m=value.match(/^找到 (\d+) 個結果$/))) return plural(m[1],'result');
    if ((m=value.match(/^(\d+) 款$/))) return plural(m[1],'piece');
    if ((m=value.match(/^(收藏清單|結緣清單)，共 (\d+) 款$/))) return english(m[1])+', '+plural(m[2],'piece');
    if ((m=value.match(/^(加入|從)(收藏清單|結緣清單)(?:移除)?，(.+)$/))) {
      const list=m[2]==='收藏清單'?'favourites':'my list';
      return m[1]==='加入'?'Add '+english(m[3])+' to '+list:'Remove '+english(m[3])+' from '+list;
    }
    if ((m=value.match(/^已(加入|從)(收藏清單|結緣清單)(?:移除)?(，暫時只在本頁保留)?$/))) {
      return (m[1]==='加入'?'Added to ':'Removed from ')+(m[2]==='收藏清單'?'favourites':'my list')+(m[3]?'. Saved only on this page.':'');
    }
    if ((m=value.match(/^從清單移除(.+)$/))) return 'Remove '+english(m[1])+' from list';
    if ((m=value.match(/^(款式示意，)?放大(.+)圖片$/))) return 'Enlarge '+english(m[2])+(m[1]?' design preview':' photo');
    if ((m=value.match(/^(.+)大圖$/))) return 'Enlarged view of '+english(m[1]);
    if ((m=value.match(/^第 (\d+) 個系列，(.+)$/))) return 'Slide '+m[1]+', '+english(m[2]);
    if ((m=value.match(/^第 (\d+) 張$/))) return 'Photo '+m[1];
    if ((m=value.match(/^(展開|收起)(.+)$/))) return english(m[1])+' '+english(m[2]);
    if ((m=value.match(/^刪除 (\S+) (.+) 的紀錄$/))) return 'Delete '+english(m[2])+' at '+m[1];
    if ((m=value.match(/^(\d\d:\d\d)　(.+)$/))) return m[1]+' '+english(m[2]);
    if ((m=value.match(/^(.+)（長按或選取以複製）$/))) return m[1]+' (press and hold or select to copy)';
    return value;
  }
  const t = s=>en?english(s):s;
  const originals=new WeakMap();
  const attrs=['aria-label','aria-roledescription','alt','placeholder','title'];
  const ignore='script,style,svg,noscript,textarea,.wordmark .zh,#member-display-name,[translate="no"],[data-language-switch]';
  function source(node,attr='') {
    const current=attr?node.getAttribute(attr):node.data;
    const entry=originals.get(node)?.get(attr);
    return entry && entry.output===current ? entry.input : current;
  }
  function update(node,attr='') {
    const input=source(node,attr);
    if(!input)return;
    const output=en?input.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,v,b)=>{
      if(v==='加入收藏' && node.parentElement?.classList.contains('member-event-type'))return 'Saved a favourite';
      if(v==='私隱政策' && node.parentElement?.hostname==='www.whatsapp.com')return 'privacy policy';
      return a+english(v)+b;
    }):input;
    if(output===(attr?node.getAttribute(attr):node.data))return;
    if(!originals.has(node)) originals.set(node,new Map());
    originals.get(node).set(attr,{input,output});
    if(attr)node.setAttribute(attr,output);
    else node.data=output;
  }
  // Update actual URLs so copy, long press and new tabs also carry the language.
  function localizeLink(a) {
    if(!a.hasAttribute('href') || a.hasAttribute('download') || a.getAttribute('href').startsWith('#'))return;
    if(a.protocol!==base.protocol || a.origin!==base.origin || !a.pathname.startsWith(base.pathname) ||
       !/(?:\/|\/index\.html)$/.test(a.pathname))return;
    const url=new URL(a.href);
    const lang=en?'en':'zh';
    if(url.searchParams.get('lang')===lang)return;
    url.searchParams.set('lang',lang);
    a.href=url.href;
  }
  function visit(node) {
    if(node.nodeType===Node.TEXT_NODE) {
      if(!node.parentElement?.closest(ignore))update(node);
      return;
    }
    if(node.nodeType!==Node.ELEMENT_NODE || node.closest(ignore))return;
    if(node instanceof HTMLAnchorElement)localizeLink(node);
    for(const attr of attrs) if(node.hasAttribute(attr))update(node,attr);
    node.childNodes.forEach(visit);
  }
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      if(change.type==='childList')change.addedNodes.forEach(node=>{
        if(en)visit(node);
        else if(node.nodeType===Node.ELEMENT_NODE){
          if(node instanceof HTMLAnchorElement)localizeLink(node);
          node.querySelectorAll('a[href]').forEach(localizeLink);
        }
      });
      else if(change.type==='attributes'){
        if(!change.target.closest(ignore))update(change.target,change.attributeName);
      } else visit(change.target);
    }
  });
  function captions(video) {
    for(const track of video.textTracks)track.mode=en&&track.language==='en'?'showing':'disabled';
  }
  function select(lang,save=true) {
    en=lang==='en';
    if(save) {
      try {
        if(localStorage.getItem(key)!==lang)localStorage.setItem(key,lang);
        stored=true;
      } catch {stored=false;}
    }
    observer.disconnect();
    root.lang=en?'en':'zh-Hant-HK';
    for(const button of buttons){
      button.textContent=en?'中文':button.closest('#menu')?'English':'EN';
      button.lang=en?'zh-Hant-HK':'en';
      button.title=en?'繁體中文':'English';
      button.setAttribute('aria-label',en?'切換至繁體中文':'EN – Switch to English');
    }
    document.title=t(title);
    if(locale)locale.content=en?'en_HK':'zh_HK';
    meta.forEach(el=>update(el,'content'));
    visit(document.body);
    for(const [link,original] of messages) {
      const url=new URL(original);
      if(en)url.searchParams.set('text',t(url.searchParams.get('text')));
      link.href=en?url.href:original;
    }
    videos.forEach(captions);
    root.classList.remove('translating');
    observer.observe(document.body,en?{subtree:true,childList:true,characterData:true,attributeFilter:attrs}:{subtree:true,childList:true});
    window.dispatchEvent(new Event('shunyi:language'));
  }
  function originalText(el){
    return [...el.childNodes].map(n=>n.nodeType===Node.TEXT_NODE?source(n):originalText(n)).join('').trim();
  }
  window.shunyiI18n={t,english,originalText,source,title};
  function syncAddress(lang) {
    const url=new URL(location.href);
    if(url.searchParams.get('lang')===lang)return;
    url.searchParams.set('lang',lang);
    try{history.replaceState(history.state,'',url);}catch{/* file previews may restrict changes to the address */}
  }
  select(initial);
  if(new URL(location.href).searchParams.has('lang'))syncAddress(initial);
  buttons.forEach(button=>button.addEventListener('click',()=>{
    const lang=en?'zh':'en';
    syncAddress(lang);
    select(lang);
  }));
  window.addEventListener('popstate',()=>syncAddress(en?'en':'zh'));
  window.addEventListener('pageshow',event=>{
    if(!event.persisted || !stored)return;
    try{
      const lang=localStorage.getItem(key);
      if(lang && (lang==='en')!==en){
        syncAddress(lang);
        select(lang,false);
      }
    }catch{}
  });
})();
