/* Keep the catalogue, filters and activity records in their original language.
   Translate only the view, including content created after page load. */
(() => {
  'use strict';
  const words = window.shunyiEnglish;
  const {key, initial, languages, resolve, saved} = window.shunyiLanguage;
  const root = document.documentElement;
  const buttons = document.querySelectorAll('[data-language-switch]');
  const base = new URL(document.body.dataset.relative || document.body.dataset.sitePath+'/', location.href);
  const title = document.title;
  const locale = document.querySelector('[property="og:locale"]');
  const videos = document.querySelectorAll('video');
  const meta = [...document.querySelectorAll('meta[name="description"],meta[property="og:title"],meta[property="og:description"],meta[property="og:site_name"]')];
  const messages = [...document.querySelectorAll('a[href^="https://wa.me/"][href*="?text="]:not(#bag-wa)')].map(a=>[a,a.href]);
  const blessing='順願閣每件產品都承載天蓬元帥賦予的庇佑與力量。';
  const translations=window.shunyiTranslations;
  const positions=new Map(translations.keys.map((key,i)=>[key,i]));
  const picker=document.querySelector('#languages');
  const options=picker.querySelector('.language-options');
  const flag=code=>new URL('assets/icons/flag-'+code+'.svg',base).href;
  let current='zh', translated=false, preference=saved;
  const simplified={Results:'结果',Pieces:'款',Pairings:'组',Activities:'活动',Photo:'照片',Delete:'删除',Image:'图片',
    'Add to favourites':'加入收藏','Remove from favourites':'取消收藏','Add to my list':'加入清单','Remove from my list':'移出清单',
    'Added to favourites':'已加入收藏','Removed from favourites':'已取消收藏','Added to my list':'已加入清单','Removed from my list':'已移出清单',
    'Remove from list':'从清单移除','Saved only on this page.':'仅在本页保留','Saved a favourite':'已加入收藏','Enlarge image':'放大图片','Press and hold or select to copy':'长按或选取以复制'};
  const ui=key=>(current==='zh-CN'?simplified:translations[current+'-ui'])?.[key]||key;
  function t(value){
    if(current==='zh'||!value)return value;
    if(Object.hasOwn(window.storeWords?.[current]||{},value))return window.storeWords[current][value];
    if(current==='en')return english(value);
    if(positions.has(value))return translations[current][positions.get(value)];
    if(!/[一-鿿。]/.test(value))return value;
    if(value.endsWith(blessing))return t(value.slice(0,-blessing.length).trim())+' '+t(blessing);
    if(value.endsWith(' ︱ 順願閣'))return t(value.split(' ︱ ')[0])+' | '+t('順願閣');
    if(value.includes(' · '))return value.split(' · ').map(t).join(' · ');
    let m;
    if((m=value.match(/^共 (\d+) (款|組|筆活動|筆符合條件)$/))){
      const type={'款':'Pieces','組':'Pairings','筆活動':'Activities','筆符合條件':'Results'}[m[2]];
      return current==='zh-CN'?'共 '+m[1]+' '+ui(type):ui(type)+' · '+m[1];
    }
    if((m=value.match(/^找到 (\d+) 個結果$/)))return ui('Results')+' · '+m[1];
    if((m=value.match(/^(\d+) 款$/)))return ui('Pieces')+' · '+m[1];
    if((m=value.match(/^(收藏清單|結緣清單)，共 (\d+) 款$/)))return t(m[1])+' · '+m[2];
    if((m=value.match(/^(已)?(加入|從)(收藏清單|結緣清單)(?:移除)?(?:，(.*))?$/))){
      const add=m[2]==='加入';
      const verb=m[1]?(add?'Added to ':'Removed from '):(add?'Add to ':'Remove from ');
      return ui(verb+(m[3]==='收藏清單'?'favourites':'my list'))+(m[4]?' · '+(m[1]?ui('Saved only on this page.'):t(m[4])):'');
    }
    if((m=value.match(/^從清單移除(.+)$/)))return ui('Remove from list')+' · '+t(m[1]);
    if((m=value.match(/^(?:款式示意，)?放大(.+)圖片$/)))return ui('Enlarge image')+' · '+t(m[1]);
    if((m=value.match(/^(.+)大圖$/)))return ui('Image')+' · '+t(m[1]);
    if((m=value.match(/^第 (\d+) 個系列，(.+)$/)))return m[1]+' · '+t(m[2]);
    if((m=value.match(/^第 (\d+) 張$/)))return ui('Photo')+' '+m[1];
    if((m=value.match(/^(展開|收起)(.+)$/)))return t(m[1])+' '+t(m[2]);
    if((m=value.match(/^刪除 (\S+) (.+) 的紀錄$/)))return ui('Delete')+' · '+t(m[2])+' '+m[1];
    if((m=value.match(/^(\d\d:\d\d)　(.+)$/)))return m[1]+' '+t(m[2]);
    if((m=value.match(/^(.+)（長按或選取以複製）$/)))return m[1]+' ('+ui('Press and hold or select to copy')+')';
    return english(value);
  }

  function english(value) {
    if(Object.hasOwn(window.storeWords?.en||{},value))return window.storeWords.en[value];
    if (!value || !/[一-鿿。]/.test(value)) return value;
    if (Object.hasOwn(words,value)) return words[value];
    if (value.endsWith(blessing)) return english(value.slice(0,-blessing.length).trim())+' '+words[blessing];
    if (value.endsWith(' ︱ 順願閣')) return english(value.split(' ︱ ')[0])+' | Shun Yuen Kok';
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
    const output=translated?input.replace(/^(\s*)([\s\S]*?)(\s*)$/,(_,a,v,b)=>{
      if(v==='加入收藏' && node.parentElement?.classList.contains('member-event-type'))return ui('Saved a favourite');
      if(current==='en' && v==='私隱政策' && node.parentElement?.hostname==='www.whatsapp.com')return 'privacy policy';
      const full=node.parentElement?.dataset.fullTitle;
      if(!attr && full && full!==v && t(v)===v) {
        const translated=t(full);
        if(translated!==full)return a+translated.replace(/\s*[（(][^（）()]*[）)]$/u,'').replace(/\s+\d+(?:\.\d+)?\s*(?:mm|cm|g)$/iu,'')+b;
      }
      return a+t(v)+b;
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
    const lang=current;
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
        if(translated)visit(node);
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
  for(const [code,tag,region,name] of languages){
    const option=document.createElement('button');
    option.type='button';
    option.dataset.language=code;
    option.lang=tag;
    const img=new Image(28,21);
    img.src=flag(region);
    img.alt='';
    option.append(img,document.createTextNode(name));
    options.append(option);
  }
  for(const video of videos){
    const source=video.querySelector('track[srclang=en]');
    if(!source)continue;
    for(const [code,tag,,name] of languages){
      if(code==='zh'||code==='en')continue;
      const track=document.createElement('track');
      track.kind='captions';
      track.label=name;
      track.srclang=tag;
      track.src=window.shunyiCaptionData?.[code]||new URL('assets/media/yat-nim-'+code+'.vtt',base).href;
      video.append(track);
    }
  }
  function captions(video) {
    for(const track of video.textTracks)track.mode=translated&&track.language===root.lang?'showing':'disabled';
  }
  function select(lang,save=false) {
    current=lang;
    translated=current!=='zh';
    const [,tag,region,name,heading,og]=languages.find(item=>item[0]===lang);
    if(save) {
      try {
        if(localStorage.getItem(key)!==lang)localStorage.setItem(key,lang);
        preference=lang;
      } catch {}
    }
    observer.disconnect();
    root.lang=tag;
    for(const logo of document.querySelectorAll('.wordmark .zh')) {
      logo.textContent=lang==='zh-CN'?'顺愿阁':'順願閣';
    }
    for(const button of buttons){
      button.querySelector('img').src=flag(region);
      button.querySelector('span').textContent=name;
      button.dataset.code=lang==='zh'?'繁':lang==='zh-CN'?'简':lang.toUpperCase();
      button.title=heading;
      button.setAttribute('aria-label',heading+' · '+name);
    }
    picker.querySelector('h2').textContent=heading;
    picker.querySelector('[data-close]').setAttribute('aria-label',t('關閉'));
    for(const el of options.children)el.setAttribute('aria-pressed',String(el.dataset.language===lang));
    document.title=t(title);
    if(locale)locale.content=og;
    meta.forEach(el=>update(el,'content'));
    visit(document.body);
    for(const [link,original] of messages) {
      const url=new URL(original);
      if(translated)url.searchParams.set('text',t(url.searchParams.get('text')));
      link.href=translated?url.href:original;
    }
    videos.forEach(captions);
    root.classList.remove('translating');
    observer.observe(document.body,translated?{subtree:true,childList:true,characterData:true,attributeFilter:attrs}:{subtree:true,childList:true});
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
  function welcomeVisitor(){
    const dialog=document.getElementById('language-welcome');
    if(!dialog?.showModal)return;
    const field=dialog.querySelector('select');
    const text={
      zh:['歡迎來到順願閣','請選擇瀏覽語言，之後可在頁頂更改。','顯示語言','確認並進入','關閉'],
      'zh-CN':['欢迎来到顺愿阁','请选择浏览语言，之后可在页顶更改。','显示语言','确认并进入','关闭'],
      en:['Welcome to Shun Yuen Kok','Choose your preferred language. You can change it at the top of any page.','Language','Continue','Close']
    };
    for(const [code,tag,,name] of languages){
      if(!Object.hasOwn(text,code))continue;
      const option=new Option(name,code);
      option.lang=tag;
      field.add(option);
    }
    function preview(){
      const [title,note,label,action,close]=text[field.value];
      dialog.lang=field.selectedOptions[0].lang;
      dialog.querySelector('h2').textContent=title;
      dialog.querySelector('p').textContent=note;
      dialog.querySelector('label').textContent=label;
      dialog.querySelector('[type=submit] span').textContent=action;
      dialog.querySelector('[data-close]').setAttribute('aria-label',close);
    }
    field.value=initial;
    preview();
    field.addEventListener('change',preview);
    dialog.querySelector('form').addEventListener('submit',event=>{
      event.preventDefault();
      syncAddress(field.value);
      select(field.value,true);
      dialog.close();
    });
    // Leave the page and its navigation usable while a visitor chooses a language.
    dialog.show();
    const dismiss=()=>{if(dialog.open)dialog.close()};
    const onKey=event=>{if(event.key==='Escape')dismiss()};
    const onScroll=()=>{if(scrollY>90&&!dialog.contains(document.activeElement))dismiss()};
    document.addEventListener('keydown',onKey);
    window.addEventListener('scroll',onScroll,{passive:true});
    dialog.addEventListener('close',()=>{
      document.removeEventListener('keydown',onKey);
      window.removeEventListener('scroll',onScroll);
    },{once:true});
    try {sessionStorage.setItem(window.shunyiLanguage.welcomeKey,'1');} catch {}
  }
  select(initial);
  if(new URL(location.href).searchParams.has('lang'))syncAddress(initial);
  if(window.shunyiLanguage.showWelcome)welcomeVisitor();
  buttons.forEach(button=>button.addEventListener('click',()=>{
    document.getElementById('language-welcome')?.close();
    picker.showModal();
    document.body.classList.add('is-modal');
    document.dispatchEvent(new Event('shunyi:dialogchange'));
    options.querySelector('[aria-pressed=true]').focus();
  }));
  options.addEventListener('click',event=>{
    const option=event.target.closest('[data-language]');
    if(!option)return;
    const lang=option.dataset.language;
    syncAddress(lang);
    select(lang,true);
    picker.close();
  });
  window.addEventListener('popstate',()=>syncAddress(current));
  window.addEventListener('pageshow',event=>{
    if(!event.persisted)return;
    try{
      const lang=resolve(localStorage.getItem(key));
      if(lang && lang!==preference){
        preference=lang;
        syncAddress(lang);
        select(lang);
      }
    }catch{}
  });
})();
