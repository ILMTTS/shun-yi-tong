import {lotus, stamp, icon as I, longArrow as arr} from './icons.mjs';

export function render(catalog, write, has, base="", {profile='template'}={}) {
const {brand:B,faith:[F],categories:C,products:P,intentions:M,services:S,guides:G,slides:H,examples:E=[],occasions:O=[]}=catalog;
const showcase=profile==='pages';
const txt=(v='')=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const map=(a,cb)=>a.map(cb).join('');
const get=(a,id)=>a.find(x=>x.id===id);
const allIds=[...C,...P,...M,...S,...G,...E,...O].map(x=>x.id);
const assetIds=[...P.flatMap(p=>p.images.map(i=>i[0])),...S.map(s=>s.image),...C.map(c=>c.image),...H.map(s=>s.image)];
if(assetIds.some(a=>!/^[a-z0-9-]+$/.test(a))||H.some(slide=>!/^\/(?:[a-z0-9-]+\/)*$/.test(slide.to)))throw Error('Invalid media name or link');
if(!/^\d{8,15}$/.test(B.whatsapp)||!allIds.every(id=>/^[a-z0-9-]+$/.test(id)))throw Error('Check entry IDs and WhatsApp number');
for (const group of [P,C,M,S,G,E,O])if(new Set(group.map(x=>x.id)).size!==group.length)throw Error('Duplicate ID');
for(let p of P)if(!get(C,p.category)||!p.meaning.every(x=>get(M,x))||!p.images.length)throw Error('Invalid product '+p.id);
for(const e of E)if(!get(O,e.occasion)||e.products.length!==2||e.products.some(id=>!get(P,id)))throw Error('Invalid pairing '+e.id);
if(base&&!/^https:\/\/[a-z0-9.-]+(?:\/[a-z0-9_.-]+)*$/i.test(base))throw Error('Set SITE_URL to the HTTPS site address without a trailing slash.');
const prefix=base?new URL(base).pathname.replace(/\/$/,''):'';
const siteDescription=B.description;
const faithPath='/tianpeng/';
const faithName=txt(F.name);
const brand=txt(B.name),whatsapp='https://wa.me/'+B.whatsapp;
const emailLink=`<a class="email-link" href="mailto:${txt(B.email)}" translate="no">${txt(B.email)}</a>`;
const wa=(msg='你好，想向順願閣查詢產品系列及祈福服務。')=>whatsapp+(showcase&&!msg.includes('（')?'':'?text='+encodeURIComponent(msg));
const savedLabel=showcase?'收藏清單':'結緣清單';
const savedIcon=showcase?'bookmark':'bag';
const waAttrs=msg=>`href="${wa(msg)}" target="_blank" rel="noopener noreferrer"`;
const contactButton=(msg,label='WhatsApp 查詢',cls='btn-solid')=>`<a class="btn ${cls}" ${waAttrs(msg)}>${I('contact')}<span>${label}</span></a>`;
const button=(href,label,cls='btn-solid')=>`<a href="${txt(href)}" class="btn ${cls}">${txt(label)}${arr}</a>`;
const textLink=(href,label)=>`<a href="${txt(href)}" class="text-link"><span>${txt(label)}</span>${arr}</a>`;
const secTitle=(en,cn,style='')=>`<div class="section-title ${style}"><p class="micro" lang="en">${txt(en)}</p><h2>${txt(cn)}</h2></div>`;
const tag=(en)=>`<div class="kicker" lang="en"><i></i>${txt(en)}</div>`;
const productUrl=p=>'/products/'+p.id+'/';
const listingName=name=>name.replace(/\s*[（(][^（）()]*?(?:\d\s*(?:mm|cm|g)|[各多]種尺寸|隨型)[^（）()]*[）)]$/iu,'').replace(/\s+\d+(?:\.\d+)?\s*(?:mm|cm|g)$/iu,'');
const catUrl=c=>'/collection/'+c.id+'/';
const serviceUrl=s=>'/services/'+s.id+'/';
const ritualArt=s=>`<img class="ritual-art" src="/assets/icons/${s.id}.svg" alt="" width="480" height="290" loading="lazy">`;
const stars=`<img class="star-map" src="/assets/icons/northern-dipper.svg" alt="" width="560" height="560">`;
const constellation=`<svg class="constellation" viewBox="0 0 84 48" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 35 19 23 31 22 45 16 70 5 78 23 55 32 45 16"/>${[[5,35],[19,23],[31,22],[45,16],[70,5],[78,23],[55,32]].map(([cx,cy],i)=>`<circle cx="${cx}" cy="${cy}" r="${i===0||i===4?3.6:2.65}" stroke="none" fill="currentColor"/>`).join('')}</svg>`;
const exampleUrl=e=>'/examples/#'+e.id;
const galleryNames=new Set(['hands','incense','garnet']);
const isArt=p=>p.sample ?? (p.category!=='bracelet');
const shopLink=(active,href,title,cls='')=>`<a href="${href}"${active===href?' aria-current="page"':''}${href.startsWith('/collection/')?' data-category-path="'+href+'"':''} class="${cls}">${title}</a>`;
const photoFile=(name,width)=>`/assets/photos/${name}-${width}.webp`;
const uploads=new Map(P.filter(p=>p.images[0][0]==='new-'+p.id&&p.photoWidths?.length).map(p=>[p.images[0][0],p.photoWidths]));
const imageSizes=name=>uploads.get(name)||[560,name==='hands'?1120:960,...(!name.endsWith('-close')&&!galleryNames.has(name)&&has(photoFile(name,1440))?[1440]:[])];
const pending='/assets/icons/product-pending.svg';
const covers=new Map();
for(const p of P){
 const path='/assets/processed/'+p.id+'__001.webp';
 if(p.code&&has(path))covers.set(p.id,path);
}
const hasCover=p=>covers.has(p.id);
const previewImage=p=>p.code?(covers.get(p.id)||pending):photoFile(p.images[0][0],imageSizes(p.images[0][0])[0]);
const artwork=(p,priority=false,detail=false)=>hasCover(p)
 ?`<span class="product-artwork ready" data-product-photo="${txt(p.code)}"><img src="${covers.get(p.id)}" alt="${txt(p.name)}" loading="${priority?'eager':'lazy'}" decoding="async"></span>`
 :`<span class="product-artwork" data-product-photo="${txt(p.code)}"><img class="pending-art" src="${pending}" width="600" height="440" loading="lazy" alt=""><span class="pending-caption">相片準備中</span>${detail?`<small translate="no">${txt(p.code)}</small>`:''}</span>`;
function photo(name,alt,sizes='(max-width: 700px) 94vw, 34vw',cls='',high=false){
 const sizesList=imageSizes(name);
 for(const width of sizesList)if(!has(photoFile(name,width)))throw Error('Missing image '+name+' '+width)
 return `<img class="${cls}" src="${photoFile(name,sizesList[0])}" srcset="${map(sizesList,w=>photoFile(name,w)+' '+w+'w, ').slice(0,-2)}" sizes="${sizes}" alt="${txt(alt)}" loading="${high?'eager':'lazy'}" decoding="async" ${high?'fetchpriority="high"':''}>`;
}
function logo(active){
 return `<a class="wordmark" href="/" aria-label="${brand} ${txt(B.english)} 首頁"${active==='/'?' aria-current="page"':''}>${lotus}<span><span class="zh">${brand}</span><span class="en" lang="en">${txt(B.english)}</span></span></a>`;
}
const departments=[['/collection/','產品系列'],['/services/','祈福服務'],[faithPath,faithName]];
const secondary=[['/about/','關於順願閣'],['/guide/','結緣指南']];
const navigation=[['/','首頁'],...departments,['/examples/','配搭範例'],...secondary];
const languageSwitch='<button type="button" class="tools language-switch interactive" data-language-switch aria-label="選擇語言" aria-haspopup="dialog" aria-controls="languages"><img src="/assets/icons/flag-hk.svg" alt="" width="24" height="18"><span>繁體中文</span></button>';
function header(active){
 return `<a class="skip" href="#main">跳至主要內容</a>
 <header class="mast"><div class="topline shell">
 <button type="button" class="tools menu-open interactive" data-open="menu" aria-label="開啟選單" aria-haspopup="dialog">${I('menu')}</button>
 ${logo(active)}
 <nav class="top-nav department-nav" aria-label="主選單">${map(departments,([href,title])=>shopLink(active,href,title))}</nav>
 <div class="actions">
 <nav class="top-nav" aria-label="認識順願閣">${map(secondary,([href,title])=>shopLink(active,href,title))}</nav>
 ${languageSwitch}
 <button type="button" class="tools interactive" data-open="search" aria-label="搜尋選物及服務" aria-haspopup="dialog">${I('search')}</button>
 <button type="button" class="tools interactive" data-open="bag" aria-label="${savedLabel}" aria-haspopup="dialog">${I(savedIcon)}<span class="num" data-count hidden>0</span></button>
 <button type="button" class="tools interactive" data-open="cart" aria-label="購物車" aria-haspopup="dialog">${I('cart')}<span class="num" id="cart-count" hidden>0</span></button>
 <a href="/members/" class="tools member-link" data-member-link aria-label="會員中心"${active==='/members/'?' aria-current="page"':''}>${I('user')}<span class="member-indicator" hidden></span></a></div>
 </div></header>
 <noscript><nav class="simple-nav">${map(navigation,([href,title])=>shopLink(active,href,title))}<a href="/contact/">聯絡我們</a></nav></noscript>`;
}
const clipTrigger=text=>`<button class="play-film interactive" type="button" data-open="film" aria-haspopup="dialog"><span class="play-ring">${I('play')}</span><span>${text}</span></button>`;
const sideContact=()=>`<div class="contact-card">
 <p class="contact-email"><span class="micro">聯絡電郵</span>${emailLink}</p>
 <p class="contact-number"><span class="micro" lang="en">WhatsApp</span><strong>${txt(B.phoneLabel)}</strong></p>
 ${contactButton(undefined,'開啟 WhatsApp')}
 <button class="copy-btn interactive" type="button" data-copy="${txt(B.phoneLabel)}">${I('copy')}複製電話號碼</button>
 <div class="contact-qr"><div class="qr-frame"><img src="/assets/icons/whatsapp-qr.png" width="186" height="186" alt="以 WhatsApp 掃描二維碼聯絡順願閣"></div>
 <p>亦可用手機掃描二維碼${showcase?'':'<br>訊息可在送出前更改。'}</p></div>
 </div>`;
const closeBtn=(label='關閉')=>`<button type="button" class="tools close" data-close aria-label="${label}">${I('close')}</button>`;
const drawer=(id,title,content,cls='')=>`<dialog id="${id}" class="drawer ${cls}" aria-labelledby="${id}-title"><div class="dialog-body"><div class="dialog-title"><h2 id="${id}-title"${id==='menu'?' tabindex="-1" autofocus':''}>${id==='menu'?lotus:''}${title}</h2>${id==='menu'?languageSwitch:''}${closeBtn()}</div>${content}</div></dialog>`;
const memberGate=prefix=>`<div id="${prefix}-gate" class="cart-gate" hidden><p id="${prefix}-gate-message">請先註冊或登入會員，再加入購物車。</p><div><a id="${prefix}-register" class="btn btn-solid" href="/members/?mode=register">建立會員</a><a id="${prefix}-signin" class="btn btn-border" href="/members/?mode=signin">登入</a></div></div>`;
const cartDrawer=()=>drawer('cart','購物車',`<div class="cart-content">
 ${memberGate('cart')}
 <p id="cart-status" role="status"></p><ul id="cart-items" class="cart-items"></ul>
 <div id="cart-summary" hidden><p class="cart-total"><span>商品小計（參考）</span><strong id="cart-amount" translate="no"></strong></p>
 <form id="cart-checkout" method="dialog" novalidate><h3>結帳聯絡資料</h3>
 <label for="cart-contact">電郵或電話（必填）</label><input id="cart-contact" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="254" required aria-describedby="cart-error">
 <p id="cart-error" class="cart-error" role="alert"></p><button type="submit" class="btn btn-solid">${I('contact')}<span>前往 WhatsApp 確認訂單</span></button>
 <p class="cart-note">聯絡資料會連同購物車清單交由 WhatsApp 轉交店方。店方確認供應、總額及付款方式後才安排付款。</p></form></div>
 <template id="cart-row-template"><li class="cart-row"><div class="cart-item-info"><a></a><small class="cart-variant"></small></div><strong class="cart-row-price" translate="no"></strong>
 <div class="cart-quantity"><button type="button" class="tools" data-cart-step="-1" aria-label="減少數量">${I('minus')}</button><span class="cart-units"></span><button type="button" class="tools" data-cart-step="1" aria-label="增加數量">${I('plus')}</button></div>
 <button type="button" class="tools cart-remove" data-cart-step="0" aria-label="移除商品">${I('remove')}</button></li></template></div>`);
const budgetFilter=id=>`<label class="budget"><span>HK$</span><select id="${id}" aria-label="HK$"><option value="">全部</option><option value="0:299">0 – 299</option><option value="300:599">300 – 599</option><option value="600:999">600 – 999</option><option value="1000:1999">1,000 – 1,999</option><option value="2000:">2,000 +</option></select></label>`;
const searchPrompt=`<div class="search-entry">${I('search')}<input type="search" id="keyword" enterkeyhint="search" maxlength="60" placeholder="搜尋水晶、編繩或服務" autocomplete="off" aria-label="輸入搜尋字詞"></div>
 <div class="search-filters">
 <label><span>分類</span><select id="search-type"><option value="">所有分類</option><option value="products">產品系列</option>${map(C,c=>`<option value="${c.id}">${txt(c.name)}</option>`)}<option value="services">祈福服務</option><option value="faith">本閣信仰</option><option value="examples">產品配搭</option><option value="guides">結緣指南</option></select></label>
 <label><span>寓意</span><select id="search-wish"><option value="">全部</option>${map(M,m=>`<option value="${m.id}">${txt(m.name)}</option>`)}</select></label>
 ${budgetFilter('search-price')}
 <button type="button" class="text-link" id="search-reset" hidden>清除篩選</button></div>
 <div class="suggestion"><span>常用搜尋</span>${map([F.name,'金髮晶','月光石','開光'],x=>`<button type="button" data-query="${txt(x)}">${txt(x)}</button>`)}</div>
 <div id="search-results" aria-live="polite"></div>`;
function dialogs(active,film,path){
 const menuGroup=(href,title,items,url,icon)=>`<div class="menu-department">
  ${shopLink(path,href,title+arr)}
  <div class="menu-sub">${map(items,item=>shopLink(path,url(item),I(icon(item))+'<span>'+txt(item.name)+'</span>'))}</div>
 </div>`;
 return `${drawer('menu','選單',`<nav class="mobile-nav" aria-label="手機選單">
 ${menuGroup('/collection/','產品系列',C,catUrl,c=>({bracelet:'bracelet',chips:'crystals',cord:'cord'})[c.id]||'bracelet')}
 ${menuGroup('/services/','祈福服務',S,serviceUrl,s=>s.id==='consecration'?'censer':s.icon)}
 ${map([[faithPath,faithName],['/examples/','配搭範例'],...secondary,['/','首頁']],([href,title])=>shopLink(active,href,title+I('next')))}</nav>
 <div class="menu-actions dark">
  ${shopLink(active,'/members/',I('user')+'<span>會員中心</span>'+arr)}
  ${shopLink(active,'/contact/',I('chat')+'<span>聯絡我們</span>'+arr)}
 </div>`)}
 ${drawer('search','搜尋',searchPrompt,'search-window')}
 ${drawer('bag',savedLabel,`<div id="bag-items"></div>
 ${showcase?'<div class="bag-foot" hidden><p>收藏留在這部裝置，方便日後重看。</p><button class="copy-btn" type="button" data-close>繼續瀏覽</button></div>':`
 <div class="bag-foot" hidden><p>我們會按清單逐一回覆款式、實物相及結緣價。開啟 WhatsApp 後，可先修改訊息再送出。</p>
 <a class="btn btn-solid" id="bag-wa" ${waAttrs()}>${I('contact')}WhatsApp 查詢清單</a>
 <button class="copy-btn" type="button" data-close>繼續選物</button></div>`}`)}
 ${cartDrawer()}
 ${film?`<dialog id="film" class="cinema" aria-label="順願閣一念隨身短片"><div class="film-inner">${closeBtn('關閉短片')}
 <video controls playsinline preload="none" poster="/assets/media/yat-nim-poster.webp" aria-label="一念隨身，十五秒短片"><source data-src="/assets/media/yat-nim.mp4" type="video/mp4"><track kind="captions" src="/assets/media/yat-nim.vtt" srclang="zh-Hant" label="繁體中文"><track kind="captions" src="/assets/media/yat-nim-en.vtt" srclang="en" label="English"></video>
 </div></dialog>`:''}
 <div class="toast" role="status" aria-live="polite"></div>`
}
function footer(){
 return `<footer class="foot"><div class="shell">
 <div class="foot-top"><div class="foot-brand">${logo()}<p>一念清淨，萬事順遂。</p></div>
 <div><h2><a href="/collection/">產品系列</a></h2>${map(C,c=>`<a href="${catUrl(c)}">${txt(c.name)}</a>`)}<a href="/examples/">配搭範例</a></div>
 <div><h2><a href="/services/">祈福服務</a></h2>${map(S,t=>`<a href="${serviceUrl(t)}">${txt(t.name)}</a>`)}<a href="/examples/#ritual-scenes">祈福範例</a></div>
 <div><h2>認識順願閣</h2><a href="${faithPath}">${faithName}</a><a href="/about/">品牌故事</a><a href="/guide/">結緣指南</a><a href="/members/">會員中心</a></div>
 <div class="foot-contact"><h2>${showcase?'品牌聯絡':'查詢及預約'}</h2><a href="/contact/">聯絡我們</a><p class="foot-number">${txt(B.phoneLabel)}</p>${emailLink}</div></div>
 <div class="foot-bottom">${showcase?'<p class="showcase-note">每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p>':''}<small>${txt(B.caution)}</small>
 <div class="legal"><span>© ${new Date().getFullYear()} ${brand} <span lang="en">Shun Yuen Kok</span></span><a href="/privacy/">私隱政策</a><a href="/guide/#${showcase?'safety':'orders'}">結緣須知</a><a class="up" href="#top" aria-label="回到頁首">${I('up')}</a></div></div></div></footer>`
}
const urls=[];
function page(path,title,active,inner,{description=siteDescription,film=false,kind='',image='',json=null,noindex=false,home=false}={}){
 const titleLine=title?title+' ︱ '+B.name:B.name+' ︱ 天蓬元帥庇佑・水晶手鏈、碎石與瓶飾、手繩與腳鏈與祈福服務';
 const share=base+(image?photoFile(image,imageSizes(image)[1]||imageSizes(image)[0]):'/assets/photos/share.jpg');
 const html=`<!doctype html>
<html lang="zh-Hant-HK">
<head>
 <meta charset="utf-8">
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <title>${txt(titleLine)}</title>
 <meta name="theme-color" content="${home?'#10201b':'#faf8f2'}">
 <meta name="description" content="${txt(description)}">
 ${showcase?`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self' https://api.coinbase.com https://api.frankfurter.dev; form-action 'none'; base-uri 'none'; object-src 'none'">`:''}
 ${noindex?'<meta name="robots" content="noindex">':''}
 <meta property="og:title" content="${txt(titleLine)}">
 <meta property="og:description" content="${txt(description)}">
 <meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:locale" content="zh_HK">
 <meta property="og:image" content="${share}">
 ${base&&!noindex?`<link rel="canonical" href="${base+path}"><meta property="og:url" content="${base+path}">`:''}
 <link rel="icon" type="image/svg+xml" href="/assets/icons/lotus.svg">
 <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/touch.png">
 <link rel="preload" href="/assets/fonts/ming.woff2?v=530" as="font" type="font/woff2" crossorigin>
 <link rel="stylesheet" href="/assets/css/site.css?v=534-email">
 ${path==='/members/'?'<link rel="stylesheet" href="/assets/css/members.css?v=14">':''}
 <script src="/assets/scripts/load.js?v=14"></script>
 <script src="/assets/scripts/english.js?v=530" defer></script>
 <script src="/assets/scripts/translations.js?v=530" defer></script>
 <script src="/assets/scripts/store-words.js?v=534-email" defer></script>
 <script src="/assets/scripts/photo-map.js?v=527" defer></script>
 <script src="/assets/scripts/store-photos.js?v=528" defer></script>
 <script src="/assets/scripts/language.js?v=529" defer></script>
 <script src="/assets/scripts/fx.js?v=513" defer></script>
 <script src="/assets/scripts/members.js?v=15" defer></script>
 <script src="/assets/scripts/site.js?v=532-style" defer></script>
 <script src="/assets/scripts/cart.js?v=2" defer></script>
 ${path==='/members/'?'<script src="/assets/scripts/member-page.js?v=15" defer></script>':''}
 ${json?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...json}).replaceAll('<','\\u003c')}</script>`:''}
</head>
<body class="${home?'home':'inner'} ${kind}" id="top" data-page="${path==='404.html'?'':path}" data-phone="${txt(B.whatsapp)}" data-site-path="${prefix}" data-profile="${showcase?'pages':'template'}">
${header(active)}
<nav class="contact-shortcut" aria-label="快捷聯絡"><a class="contact-link" href="${whatsapp}" aria-label="用 WhatsApp 聯絡${brand}">${I('contact')}</a></nav>
<main id="main" tabindex="-1">${inner}</main>
${footer()}
${dialogs(active,film,path)}
<dialog id="languages" translate="no" aria-labelledby="language-title"><div class="language-body">
 <div class="dialog-title"><h2 id="language-title">選擇語言</h2>${closeBtn()}</div>
 <div class="language-options"></div>
</div></dialog>
</body>
</html>`;
 if(!noindex)urls.push(path);
 const resolved=prefix?html
   .replace(/(\b(?:href|src|poster|data-src)=")\/(?!\/)/g,'$1'+prefix+'/')
   .replace(/\bsrcset="([^"]+)"/g,(_,set)=>'srcset="'+set.replace(/(^|,\s*)\/(?!\/)/g,'$1'+prefix+'/')+'"'):html;
 write(path==='404.html'?path:path.substring(1)+'index.html',resolved.replace(/[ \t]+$/gm,''))
}
function priceText(p,low=p.low,high=p.high) {
 if(!['TWD','HKD'].includes(p.currency)||!Number.isFinite(low)||!Number.isFinite(high)||low<0||high<low)throw Error('Invalid price '+p.id);
 const hkd=n=>(n/(p.currency==='TWD'?4.2233:1)).toLocaleString('en-HK',{maximumFractionDigits:0});
 const a=hkd(low),b=hkd(high);
 return `<span class="price"><span translate="no" data-money="${low}" data-upper="${high}" data-currency="${p.currency}">HK$${a}${a===b?'':'–'+b}</span></span>`;
}
const fxNote='<small class="fx-note" translate="no" data-fx-info>離線參考匯率 · Frankfurter · 2026-12-23</small>';
const variantList=p=>p.variants?.length>1||p.variants?.[0]?.title?`<details class="variant-list" open><summary>規格及售價</summary><dl>${map(p.variants,(v,i)=>`<div><dt>${txt(v.title||String(i+1))}</dt><dd>${priceText(p,v.price,v.price)}</dd></div>`)}</dl></details>`:'';
function purchase(p){
 return `<div class="product-purchase interactive" id="purchase" data-product="${p.id}" data-variant="${txt(p.variants[0].title)}">
 ${p.variants.length>1?`<label for="cart-select">選擇規格</label><select id="cart-select" required><option value="">請選擇規格</option>${map(p.variants,(v,i)=>`<option value="${i}" data-variant="${txt(v.title)}">${txt(v.title||String(i+1))}</option>`)}</select>`:''}
 <button type="button" class="btn btn-solid" id="cart-add">${I('cart')}<span>加入購物車</span></button>
 <div aria-live="polite">${memberGate('purchase')}<p id="cart-product-status"></p></div></div>`;
}
function card(p,priority=false){
 const c=get(C,p.category),href=productUrl(p);
 return `<article class="piece" data-id="${p.id}" data-category="${p.category}" data-prices="${p.variants.map(v=>v.price).join(',')}" data-keywords="${txt([p.code,p.name,p.english,p.materials,p.materialsEnglish,p.size,...p.variants.map(v=>v.title)].join(' '))}" data-meanings="${p.meaning.join(' ')}">
 <div class="piece-picture">
 <a href="${href}" tabindex="-1" aria-hidden="true">${artwork(p,priority)}</a></div>
 <div class="piece-text"><span class="piece-meta">${txt(c.name)}<i></i>${txt(get(M,p.meaning[0]).name)}</span>
 <h3><a href="${href}" data-full-title="${txt(p.name)}">${txt(listingName(p.name))}</a>${I('out')}</h3>
 ${priceText(p)}</div>
 </article>`;
}
const crumb=(arr,last)=>`<nav aria-label="麵包屑" class="crumb shell"><a href="/">首頁</a>${map(arr,([url,name])=>`${I('next')}<a href="${url}">${txt(name)}</a>`)}${I('next')}<span aria-current="page">${txt(last)}</span></nav>`;
const guides=showcase?G.filter(g=>!['orders','changes'].includes(g.id)):G;
const faq=(list=guides)=>`<div class="faq-list">${map(list,k=>`<details class="fold" id="${k.id}"><summary>${txt(k.name)}${I('plus')}</summary><div>${map(k.text,t=>`<p>${txt(t)}</p>`)}${k.id==='tianpeng-blessing'?textLink(faithPath,'認識天蓬元帥'):''}</div></details>`)}</div>`;
const contactStrip=(heading='想先聊聊你的心願？',detail='告訴我們你感興趣的款式或服務，讓我們為你介紹。')=>showcase?'':`<section class="inquiry-band">
 <div class="shell"><div><h2>${heading}</h2><p>${detail}</p></div>${contactButton(undefined,'WhatsApp 聯絡我們','btn-gold')}</div></section>`;
const intro=(eyebrow,title,description)=>`<section class="intro shell">${tag(eyebrow)}<h1>${txt(title)}</h1><p>${txt(description)}</p></section>`;

const heroSlide=(slide,i)=>{
 const id=slide.image;
 const wide=map([1440,2060,2560],w=>`/assets/photos/panorama-${id}-${w}.webp ${w}w, `).slice(0,-2);
 const tall=map([740,1140],w=>`/assets/photos/portrait-${id}-${w}.webp ${w}w, `).slice(0,-2);
 const handle=i===0?'h1':'h2';
 return `<article class="hero-slide ${i===0?'is-current':''}" data-slide="${i}" aria-label="第 ${i+1} 張，共 ${H.length} 張" ${i===0?'':'aria-hidden="true" inert'}>
 <picture class="hero-art"><source media="(max-width: 550px), (max-width: 760px) and (orientation: portrait)" srcset="${tall}" sizes="100vw">
 <img src="/assets/photos/panorama-${id}-1440.webp" srcset="${wide}" sizes="100vw" alt="${txt(slide.alt)}" decoding="async" ${i===0?'fetchpriority="high" loading="eager"':'fetchpriority="low" loading="lazy"'}></picture>
 <div class="hero-shell shell">
 <div class="hero-copy"><p class="hero-sign"><i></i><span>${txt(slide.series)}</span><span lang="en">${txt(slide.english)}</span></p>
 <${handle} class="hero-title"><span>${txt(slide.headline[0])}</span><span>${txt(slide.headline[1])}${stamp}</span></${handle}>
 <p class="hero-desc">${txt(slide.line)}</p>
 ${slide.cta?.trim()?`<div class="hero-ctas">${button(slide.to==='/collection/'?'#catalog':slide.to,slide.cta,'btn-gold')}</div>`:''}</div>
 </div></article>`;
}
const carousel=H.length===1?`<section class="hero" aria-label="順願閣精選系列">${heroSlide(H[0],0)}</section>`:`<section class="hero" data-interval="5000" aria-label="順願閣精選系列" aria-describedby="hero-instructions" aria-roledescription="輪播" aria-keyshortcuts="ArrowLeft ArrowRight Space" tabindex="0">
 ${map(H,heroSlide)}
 <p class="sr" id="hero-instructions">拖曳主圖或用左右方向鍵切換系列。輕觸主圖或按空白鍵可暫停或繼續輪播。</p>
 <p class="sr" aria-live="polite" id="slide-status"></p></section>`;
const faithNote=(message=F.summary)=>`<a class="faith-note" href="${faithPath}">${constellation}<span>${txt(message)}</span>${I('next')}</a>`;
const seriesTiles=(compact=false)=>`<nav class="collection-choices" aria-label="選擇系列">${map(C,c=>`
 <a href="${catUrl(c)}" data-series="${c.id}" data-series-name="${txt(c.name)}" class="series-choice">
  <span class="choice-art"><img src="/assets/media/${c.image}.webp" width="1100" height="660" alt="" loading="lazy" decoding="async"></span>
  <span class="choice-caption"><span class="choice-name">${txt(c.name)}</span>${compact?'':`<small>${P.filter(p=>p.category===c.id).length} 款</small>`}</span>
  ${compact?'':arr}
 </a>`)}</nav>`;
const byCover=(a,b)=>Number(hasCover(b))-Number(hasCover(a));
const byFeatured=(a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured));
const allPieces=[...P].sort((a,b)=>byCover(a,b)||byFeatured(a,b));
const categoryPicks=C.map(c=>allPieces.find(p=>p.category===c.id)).filter(Boolean);
const homePicks=[...new Set([...categoryPicks,...allPieces])].sort(byCover).slice(0,3);
function catalogueResults(list,collapsed=false){
 return `<div id="series-results" class="catalog-results"${collapsed?' hidden':''}>
  <div class="catalog-tools"><h2>按寓意選物</h2><div class="catalog-fields interactive">${budgetFilter('catalog-price')}<label class="catalog-search interactive">${I('search')}<input type="search" maxlength="80" data-catalog-search aria-label="輸入品名、石材或編號" placeholder="輸入品名、石材或編號"></label></div></div>
 <div class="filterbar interactive"><div class="filters" aria-label="按心願篩選" role="group"><span class="filter-label">${I('tune')}寓意</span>
 <button type="button" data-filter="" aria-pressed="true">全部</button>${map(M,m=>`<button type="button" data-filter="${m.id}" aria-pressed="false">${txt(m.name)}</button>`)}</div><span class="result-count" aria-live="polite">共 ${list.length} 款</span></div>
  ${fxNote}
  <div class="piece-grid">${map(list,(p,i)=>card(p,i<3))}</div>
  <div class="catalog-next interactive"><button class="btn btn-border" data-catalog-more type="button" hidden><span>顯示更多</span> <small translate="no"></small> ${I('down')}</button></div>
 <div class="empty" hidden><p>這個分類暫時沒有符合心願的選物。</p><button type="button" class="text-link" data-reset>清除篩選 ${arr}</button></div>
  <p class="ref-note">每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p></div>`;
}
const wishLinks=`<nav class="wish-row" aria-label="按心願選物">${map(M,m=>`<a href="/collection/?wish=${m.id}" data-wish-link="${txt(m.name)}">${I(m.icon)}<span>${txt(m.name)}</span></a>`)}</nav>`;
const categoryTiles=`<section class="shell collection-block section" id="catalog" aria-label="產品系列">
 <div class="section-head"><h2>產品系列</h2>${textLink('/collection/','查看全部商品')}</div>
 ${seriesTiles(true)}${wishLinks}
 <div class="home-picks"><div class="piece-grid">${map(homePicks,p=>card(p))}</div>${fxNote}
 <p class="catalogue-more">${button('/collection/','查看全部商品','btn-border')}</p></div>
 </section>`;
const homeServices=`<section class="home-service dark" id="rituals" aria-label="祈福服務"><div class="home-service-image">${photo('incense','木桌上的銅香爐升起一縷輕煙','(max-width: 740px) 100vw, 49vw')}</div>
 <div class="home-service-info section">${secTitle('Rituals & Blessings','祈福服務')}
 <p>為隨身物、新居、親友或愛寵，選一份合適的祝福。</p>
 <div class="service-menu">${map(S,s=>`<a href="${serviceUrl(s)}"><span class="index">${I(s.id==='consecration'?'censer':s.icon)}</span><span>${txt(s.name)}</span><small>${txt(s.focus)}</small>${arr}</a>`)}</div>
 ${textLink('/services/',showcase?'了解服務與準備事項':'了解服務與預約安排')}</div></section>`;
const homeStory=`<section class="home-story"><div class="shell story-inner"><div>${tag('Our Faith')}
 <h2>天蓬元帥的庇佑</h2><p>${txt(F.home)}</p>${textLink(faithPath,'認識天蓬元帥')}</div>
 <div class="story-image">${photo('hands','手心捧著三條紅、金手鏈','(max-width: 760px) 94vw, 49vw')}${clipTrigger('一念・隨身　00:15')}</div></div></section>`;
const stylingNote='<p class="styling-note">配搭圖僅供參考，實物色澤和比例或有不同。</p>';
function stylingPhoto(p){
 const file='/assets/media/styling-'+p.id+'.webp';
 return has(file)?file:previewImage(p);
}
function pairingCard(example,preview=false){
 const pieces=example.products.map(id=>get(P,id));
 const category=get(O,example.occasion);
 const photos=`<div class="pair-images">${map(pieces,p=>`<img src="${stylingPhoto(p)}" alt="${txt(p.name)}" width="640" height="800" loading="lazy" decoding="async">`)}</div>`;
 if(preview)return `<article class="pair-card">
 <a class="pair-link" href="${exampleUrl(example)}">
 ${photos}
 <div class="pair-caption"><p class="occasion-label">${txt(category.name)}</p><h3>${txt(example.name)}${arr}</h3>
 <p class="pair-short">${txt(example.short)}</p></div></a></article>`;
 return `<article class="pair-card" id="${example.id}" data-occasion="${category.id}">
 ${photos}
 <div class="pair-content"><p class="occasion-label">${txt(category.name)}</p>
 <h3>${txt(example.name)}</h3>
 <p class="pair-short">${txt(example.short)}</p>
 <p class="pair-detail">${txt(example.detail)}</p><ul class="pair-pieces" aria-label="配搭選物">${map(pieces,p=>`<li><a href="${productUrl(p)}">${txt(p.name)}${I('next')}</a></li>`)}</ul>
 </div></article>`;
}
const homeExamples=E.length?`<section class="home-examples" aria-labelledby="home-example-heading"><div class="shell section">
 <div class="section-head"><div class="section-title"><p class="micro" lang="en">Pairing Notes</p><h2 id="home-example-heading">產品配搭</h2></div>${textLink('/examples/','看全部配搭')}</div>
 ${stylingNote}
 <div class="pair-grid pair-preview">${map(O.map(o=>E.find(e=>e.occasion===o.id)).filter(Boolean),e=>pairingCard(e,true))}</div>
 </div></section>`:'';
const kindness=get(G,'karma-and-kindness');
const practiceNote=`<section class="shell practice-note" id="${kindness.id}" aria-labelledby="practice-title">
 <div>${tag('Everyday Kindness')}<h2 id="practice-title">${txt(kindness.name)}</h2></div>
 <div>${map(kindness.text,t=>`<p class="prose">${txt(t)}</p>`)}</div></section>`;
const homeQuestions=`<section class="shell section faq-home"><div>${secTitle('First Visit','初次結緣') }${textLink('/guide/','閱讀結緣指南')}</div>${faq(['blessing-and-ritual','karma-and-kindness',showcase?'layering':'orders','size','amulet','safety'].map(id=>get(G,id)).filter(Boolean))}</section>`;
page('/','','/',carousel+categoryTiles+homeExamples+homeServices+homeStory+homeQuestions+contactStrip(),{film:true,home:true,json:{'@type':'Organization',name:B.name,alternateName:B.english,telephone:'+'+B.whatsapp,email:B.email,description:siteDescription,...(base?{url:base+'/'}:{})}});
const categoryTabs=(cur)=>`<nav class="tabs" aria-label="選物種類">
 ${shopLink(cur,'/collection/','產品總覽') }${map(C,c=>shopLink(cur,catUrl(c),txt(c.name)))}</nav>`;
for(const c of [null,...C]){
 const path=c?catUrl(c):'/collection/',here=c?.name||'產品系列';
 const list=c?allPieces.filter(p=>p.category===c.id):allPieces;
 const desc=c?.intro||'按心願或材質尋找喜歡的款式。';
 page(path,here,'/collection/',
 crumb(c?[['/collection/','產品系列']]:[],here)+intro(c?.english||'Collections',here,desc)+
 `<section id="catalog" class="shell catalogue"${c?'':' data-series-browser'}>${c?categoryTabs(path):seriesTiles()}
 ${c?faithNote():''}
 ${catalogueResults(list)}
 ${c?'':faithNote()}
 <p class="catalogue-more">${textLink('/examples/','按場合看配搭範例')}</p>
 </section>`+contactStrip('想看看實物細節？','告訴我們款式名稱，先了解實物顏色、大小及結緣價。'),
 {kind:'browse',description:desc});
}
const similar=(p)=>[...P.filter(q=>q.id!==p.id&&q.category===p.category),...P.filter(q=>q.category!==p.category&&q.meaning.includes(p.meaning[0]))].sort(byCover).slice(0,3);
function productPage(p){
 const c=get(C,p.category),path=productUrl(p);
 const msg=`你好，想查詢順願閣「${p.name}」（${p.code}）的規格、實物相及供應，謝謝。`;
 const appearances=E.filter(e=>e.products.includes(p.id));
 const itemBody=`<section class="product-shell shell"><div class="gallery" data-product-gallery="${txt(p.code)}" data-item-name="${txt(p.name)}">
 ${artwork(p,true,true)}<template><button class="large-image js-zoom" type="button" aria-label="放大${txt(p.name)}圖片" aria-haspopup="dialog"><img class="main-photo" alt="${txt(p.name)}"><span class="zoom-icon interactive">${I('zoom')}</span></button>
 <div class="thumbs interactive" role="group" aria-label="產品相片"></div></template>


 </div>
 <div class="product-summary">${tag(c.english+'  /  '+p.code)}<h1>${txt(p.name)}</h1>
 <p class="product-en" lang="en">${txt(p.english)}</p>
 <div class="ask-line">${priceText(p)}<a href="/guide/#${txt(c.guide)}">${I('guide')}${txt(c.guideText)}</a></div>${fxNote}${variantList(p)}${purchase(p)}
 <div class="meanings">${map(p.meaning,id=>`<a href="/collection/?wish=${id}" data-wish-link="${txt(get(M,id).name)}">${I(get(M,id).icon)}${txt(get(M,id).name)}</a>`)}</div>
 <p class="prose">${txt(p.description)}</p>
 <a href="${faithPath}" class="product-blessing">${constellation}<span><strong>${faithName}的庇佑與力量</strong><span>${txt(p.blessing||c.blessing)}</span></span>${I('next')}</a>
 <dl class="facts">${map(p.facts,([name,val])=>`<div><dt>${txt(name)}</dt><dd>${txt(val)}</dd></div>`)}</dl>
 <div class="prod-buy">${contactButton(msg,'按編號查詢')}<button type="button" class="btn btn-border interactive" data-add="${p.id}" data-item-name="${txt(p.name)}" aria-pressed="false">${I(savedIcon)+I('tick')}<span data-add-label>${showcase?'加入收藏':'加入清單'}</span></button></div>
 <p class="fineprint">每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p>
 ${faq([{id:'piece-care',name:c.id==='fragrance'?'使用及保存':'佩戴及保養',text:[p.care]},get(G,c.id==='amulet'?'amulet-symbols':'blessing-and-ritual'),kindness,...(!showcase?[{id:'arrangement',name:'結緣及交收安排',text:get(G,'orders').text}]:[])])}
 ${appearances.length?`<div class="paired-with"><h2>這款的配搭範例</h2>${map(appearances,e=>textLink(exampleUrl(e),e.name))}</div>`:''}
 </div></section>
 <dialog class="lightbox" id="zoom" aria-label="${txt(p.name)}大圖"><div class="zoom-inner">${closeBtn('關閉大圖')}<img alt="${txt(p.images[0][1])}"><div class="zoom-controls"><button class="circle" data-cycle="-1" type="button" aria-label="上一張圖片">${I('left')}</button><span id="image-count"></span><button class="circle" data-cycle="1" type="button" aria-label="下一張圖片">${I('arrow')}</button></div></div></dialog>
 <section class="section shell related">${secTitle('You May Also Like','也許你會喜歡')}<div class="piece-grid">${map(similar(p),q=>card(q))}</div></section>`;
 page(path,p.name,'/collection/',crumb([['/collection/','產品系列'],[catUrl(c),c.name]],p.name)+itemBody,{description:p.description+F.summary,image:'',kind:'product-page'});
}
P.forEach(productPage);

const exampleCaseLinks=S.flatMap(s=>(s.examples||[]).map((c,i)=>`<article class="example-service">
 <span class="motif">${I(s.icon)}</span><p>${txt(s.name)}</p><h3>${txt(c.name)}</h3><p>${txt(c.situation)}</p>
 ${textLink(serviceUrl(s)+'#ritual-example-'+(i+1),'看流程範例')}</article>`));
page('/examples/','配搭範例','/examples/',
 crumb([],'配搭範例')+
 intro('Pairing Notes','配搭靈感','清晨出門、重逢送禮，從這些日常片刻，挑一份合心意的配搭。')+
 `<section class="shell example-catalogue" id="pairings" aria-labelledby="pairing-heading">
 <div class="section-head">${secTitle('Daily Life','生活配搭')}${exampleCaseLinks.length?textLink('#ritual-scenes','看祈福範例'):''}</div>
 <h2 class="sr" id="pairing-heading">按場合瀏覽配搭</h2>
 <div class="filterbar interactive"><div class="filters" role="group" aria-label="按場合篩選"><span class="filter-label">${I('tune')}場合</span><button type="button" data-occasion-filter="" aria-pressed="true">全部</button>
 ${map(O,o=>`<button type="button" data-occasion-filter="${o.id}" aria-pressed="false">${txt(o.name)}</button>`)}</div><span class="result-count" data-pair-count aria-live="polite">共 ${E.length} 組</span></div>
 ${stylingNote}
 <div class="pair-grid">${map(E,e=>pairingCard(e))}</div>
 <p class="ref-note">選物的寓意及用法按個人喜好與信仰選擇。</p></section>
 ${exampleCaseLinks.length?`<section class="process section" id="ritual-scenes"><div class="shell">${secTitle('Ritual in Daily Life','祈福情境範例')}<div class="example-service-grid">${exampleCaseLinks.join('')}</div></div></section>`:''}`,
 {description:'探索水晶手鏈、碎石與瓶飾、手繩與腳鏈的生活配搭，並閱讀開光、淨宅、安康祈福及寵物法事的情境範例。',kind:'examples-page'});

const servicesNav=`<div class="ritual-cards">${map(S,s=>`<article class="ritual-card">
 <a class="service-choice" href="${serviceUrl(s)}">
 <div class="ritual-img">${ritualArt(s)}</div>
 <div class="ritual-body">
 <p class="micro" lang="en">${txt(s.english)}</p><h2>${txt(s.name)}</h2>
 <p>${txt(s.short)}</p><span class="service-more">了解服務${arr}</span></div></a></article>`)}</div>`;
const serviceMenu=(active)=>`<nav class="ritual-tabs" aria-label="祈福服務分類">${map(S,s=>shopLink(active,serviceUrl(s),txt(s.name)))}</nav>`;
const serviceIntro=`<section class="ritual-heading">
 <div class="shell">${tag('Rituals & Blessings')}<h1>祈福服務</h1>
 <p>為珍藏的飾物、新居、親友或愛寵祈安，先了解各項儀式的意義與準備。</p>
 </div></section>`;
const ritualProcess=showcase?[
 ['說明心願','可以為一件珍藏的隨身物祈安，也可以在入伙時，為一家人送上一份祝願。'],
 ['了解習俗','了解儀式所用的物品，考慮家居環境和家人的意願。各家習俗也會影響儀式的安排。'],
 ['選擇合適方式','例如家中不宜燃香，可以先詢問無煙儀式的安排，或用一句祝禱表達心意。'],
]:[
 ['選擇服務','可先閱讀服務內容及準備事項。若未確定需要哪一項，歡迎直接聯絡。'],
 ['WhatsApp 查詢','告訴我們想了解的服務和大概時間。需要補充資料時，本店會逐一說明。'],
 ['確認安排','待本店回覆儀式方式、費用、日期及交收細節，再確認預約。'],
];
page('/services/','祈福服務','/services/',crumb([],'祈福服務')+
 serviceIntro+
 `<section class="shell section ritual-index" aria-label="祈福服務分類">${servicesNav}
 <div class="service-distinction">${constellation}<p><strong>想了解產品的庇佑？</strong>每件產品都蒙${faithName}庇佑，無須另行預約祈福服務。</p>${textLink(faithPath,'認識本閣信仰')}</div></section>
 <section class="process section"><div class="shell">${showcase?secTitle('Before a Ritual','認識儀式安排'):secTitle('How to Enquire','怎樣預約')}
 <ol>${map(ritualProcess,([label,detail])=>`<li><strong>${label}</strong><p>${detail}</p></li>`)}</ol>
 <div class="catalogue-more">${textLink('/examples/#ritual-scenes','瀏覽祈福情境範例')}</div>
 </div></section>`+practiceNote+contactStrip('想了解合適的祈福安排？','歡迎先問清楚時間、方式與費用。'),{kind:'services-page',image:'incense',description:'認識順願閣的物品開光、淨宅祈安、安康祈福及寵物法事，查看儀式內容、準備事項與具體情境。'});
for(const s of S){
 const msg='你好，'+s.ask;
 page(serviceUrl(s),s.name,'/services/',crumb([['/services/','祈福服務']],s.name)+`<section class="shell ritual-detail">
 <div class="ritual-panel dark"><div class="ritual-portrait">${ritualArt(s)}</div>
 <div class="ritual-panel-copy">${tag('Rituals & Blessings')}<p>${txt(s.context)}</p></div>${serviceMenu(serviceUrl(s))}</div>
 <div class="ritual-text">${tag(s.english)}<h1>${txt(s.name)}</h1><p class="lead">${txt(s.short)}</p><p class="prose">${txt(showcase?(s.overview||s.description):s.description)}</p>
 ${s.id==='consecration'?`<p class="ritual-connection"><a href="${faithPath}#products-and-rituals">產品的庇佑與物品開光有何分別？${I('next')}</a></p>`:''}
 <h2>${showcase?'儀式前可先了解':'查詢前可先準備'}</h2><ol>${map(showcase?(s.preparation||s.before):s.before,l=>`<li>${txt(l)}</li>`)}</ol>
 <div class="ritual-note"><p>${txt(showcase?(s.guidance||s.note):s.note)}</p></div>
 ${s.examples?.length>1?`<nav class="ritual-cases" aria-label="祈福情境範例">${map(s.examples,(c,i)=>textLink('#ritual-example-'+(i+1),c.name))}</nav>`:faq([kindness])}
 ${showcase?'':contactButton(msg,'WhatsApp 查詢預約')}</div></section>
 ${s.examples?.length?`<section class="process section ritual-examples"><div class="shell">
 ${secTitle('An Illustrative Scenario','情境範例')}
 ${map(s.examples,(c,i)=>`<article id="ritual-example-${i+1}" class="ritual-example"><h3>${txt(c.name)}</h3><p>${txt(c.situation)}</p><ol>${map(c.steps,step=>`<li>${txt(step)}</li>`)}</ol></article>`)}
 ${textLink('/examples/#ritual-scenes','看其他祈福範例')}</div></section>`:''}
 <section class="shell section other-services">${secTitle('Other Rituals','其他祈福服務')}
 <div>${map(S.filter(x=>x.id!==s.id),x=>`<a href="${serviceUrl(x)}"><span class="motif">${I(x.icon)}</span><span><strong>${txt(x.name)}</strong><small>${txt(x.short)}</small></span>${arr}</a>`)}</div></section>`,
 {description:showcase?s.overview:s.description,image:'incense',kind:'service-detail'});
}
const faithSources=['太上九天延祥滌厄四聖妙經','太上洞淵北帝天蓬護命消災神呪妙經'];
page(faithPath,F.name,faithPath,crumb([],F.name)+
 `<section class="faith-hero dark">
 <div class="shell faith-hero-inner"><div class="faith-heading">${tag('Our Faith')}
 <h1>${faithName}${stamp}</h1>
 <p class="faith-vow">${txt(F.caption)}</p>
 <p class="faith-intro">${txt(F.belief)}</p></div>
 <div class="faith-sky" aria-hidden="true">${stars}</div></div></section>
 <section class="shell section faith-reading" aria-labelledby="origin-title"><div class="faith-source">
 ${tag('Tradition')}<h2 id="origin-title">北極四聖之一</h2>
 <p class="prose">${txt(F.tradition)}</p>
 <details class="fold"><summary>道教典籍與參考資料${I('plus')}</summary>
 <div><p>道教文化中心資料庫收錄了兩篇經典介紹，分別記述北極四聖的名號，以及天蓬元帥護持眾生的信仰。</p>
 ${map(faithSources,t=>`<a class="faith-source-link" href="https://zh.daoinfo.org/wiki/${encodeURIComponent(t)}" target="_blank" rel="noopener noreferrer"><span>《${txt(t)}》</span>${I('out')}<span class="sr">於新分頁開啟</span></a>`)}</div></details></div>
 <div class="faith-daily">${tag('Shun Yuen Kok')}<h2>把祝願帶在身邊</h2>
 <p class="prose">${txt(F.story)}</p>${textLink('/about/','關於順願閣')}</div></section>
 <section class="faith-products" aria-labelledby="faith-collections"><div class="shell section">
 <div class="section-head"><div class="section-title"><p class="micro" lang="en">Blessings</p><h2 id="faith-collections">三個系列，一份庇佑</h2></div></div>
 <div class="faith-grid">${map(C,c=>`<a href="${catUrl(c)}" class="faith-piece"><span class="faith-series">${I(({bracelet:'bracelet',chips:'sun',cord:'bond'})[c.id])}</span>
 <div><h3>${txt(c.name)}${arr}</h3><p>${txt(c.blessing)}</p></div></a>`)}</div>
 </div></section>
 ${practiceNote}
 <section id="products-and-rituals" class="shell section faith-questions"><div>${secTitle('In Practice','庇佑與開光')}
 ${map(get(G,'blessing-and-ritual').text,t=>`<p>${txt(t)}</p>`)}
 ${textLink('/services/','了解祈福服務')}</div>
 <div>${faq(['amulet-symbols','safety'].map(id=>get(G,id)))}</div></section>`,
 {description:F.summary+'認識天蓬元帥的道教護法傳統，以及這份信仰在順願閣的意義。',image:'offering',kind:'faith-page',
 json:{'@type':'AboutPage',name:F.name+'與順願閣',inLanguage:'zh-Hant-HK',description:F.summary,...(base?{url:base+faithPath}:{})}});
page('/about/','關於順願閣','/about/',crumb([],'關於順願閣')+`<section class="shell about-lead">
 <div>${tag('Shun Yuen Kok')}<h1>關於${brand}</h1><p class="lead">一念清淨，萬事順遂。</p>
 <p class="prose">順願閣從一串手珠開始。雙手奉持的時候，最珍貴的，往往是心裏掛念着誰。有人把手珠當作遠行的祝福，有人想為每天留下一點喜歡的氣味，也有人用佛牌提醒自己，遇事先把心定下來。</p>
 <p class="prose">${txt(F.belief)}</p>
 <div class="about-links">${textLink(faithPath,'認識天蓬元帥')}${textLink('/collection/','探索產品系列')}</div></div><figure>${photo('offering','雙掌奉持三條手鏈','(max-width: 790px) 94vw, 48vw','',true)}<figcaption>一念・隨身 <span lang="en">YAT NIM</span></figcaption></figure></section>
 <section class="in-focus section"><div class="shell focus-grid"><div class="about-clip">
 <img src="/assets/media/yat-nim-poster.webp" alt="一念・隨身短片封面，香爐及三條手鏈" width="720" height="1280" loading="lazy">${clipTrigger('播放 15 秒短片')}</div>
 <div>${secTitle('YAT NIM / Film','一念・隨身')}<p>由香爐微煙，到金髮晶與黃水晶，再到雙手奉持。「一念・隨身」十五秒短片記錄了這一刻。</p>
 <details class="fold"><summary>短片文字紀錄${I('plus')}</summary><div><p>一念清淨，萬事順遂。黑石板上放着紅珠、金髮晶與黃水晶手鏈。鏡頭掠過晶珠裏的金絲、深色隔珠，最後停在捧着三串手鏈的雙手。</p><p>順願閣・一念隨身。師傅正式開光加持，現正結緣。WhatsApp ${txt(B.phoneLabel)}。</p></div></details>
 <a class="noscript-film text-link" href="/assets/media/yat-nim.mp4">開啟短片 ${arr}</a>
 </div></div></section>`+contactStrip(),{film:true,kind:'about-page'});
const guideTabs=`<nav class="guide-nav" aria-label="結緣指南章節">
 <a href="#tianpeng-blessing">天蓬元帥庇佑</a><a href="#blessing-and-ritual">庇佑與開光</a><a href="#karma-and-kindness">行善與積德</a><a href="#amulet-symbols">佛牌圖案</a>
 <a href="#size">量度手圍</a><a href="#care">水晶保養</a><a href="#fragrance">香水試香</a><a href="#amulet">佛牌供請</a><a href="#stone-variation">分辨晶珠紋理</a><a href="#layering">產品配搭</a>${showcase?'':'<a href="#orders">查詢及交收</a>'}<a href="#safety">祈福須知</a></nav>`;
page('/guide/','結緣指南','/guide/',crumb([],'結緣指南')+intro('The Guide','結緣指南','認識天蓬元帥的庇佑，了解產品挑選、日常保養與祈福儀式。')+
 `<section class="shell section guide-layout"><aside>${guideTabs}</aside><div>${faq()}</div></section>`+contactStrip('想請我們幫忙挑選？','告訴我們你的手圍、喜歡的香調，或想送出的祝願。'),{kind:'guide-page'});
page('/contact/','聯絡我們','/contact/',crumb([],'聯絡我們')+intro('Contact','聯絡我們','歡迎透過電郵或 WhatsApp 聯絡順願閣。')+
 `<section class="shell section direct-contact">${sideContact()}<div>${showcase?`<h2>認識順願閣</h2><p class="prose">對手鏈、香調或民俗有疑問？結緣指南整理了常見問題，你也可以將想了解的款式名稱或文章傳給我們。</p>
 <p class="catalogue-more">${textLink('/guide/','閱讀結緣指南')}${textLink('/examples/','看生活配搭')}</p>`:`<h2>查詢時可以告訴我們</h2>
 <dl><dt>產品查詢</dt><dd>告訴我們款式名稱，或從「結緣清單」一次查詢多款。若要挑選手鏈，可附上手圍。</dd>
 <dt>祈福預約</dt><dd>說明想了解的服務與大概日期。毋須在首次聯絡時傳送完整地址、身份資料或病歷。</dd>
 <dt>跟進安排</dt><dd>如已聯絡過，請回到原有 WhatsApp 對話補充資料，方便跟進。</dd></dl>
 ${textLink('/guide/','查看常見問題')}`}</div></section>`,{kind:'contact-page'});

const memberAccess=`<section class="shell member-access" id="member-access" hidden>
 <aside class="member-aside">
 <div>${lotus}<h2>本機會員</h2>
 <p>收藏與活動紀錄加密保存在此瀏覽器。換機前，記得先匯出加密備份。</p>
 ${textLink('/privacy/#member-privacy','會員資料與私隱')}</div></aside>
 <div class="member-form-panel">
 <div class="member-modes" role="group" aria-label="會員操作">
 <button type="button" data-member-mode="signin" aria-pressed="false">登入</button>
 <button type="button" data-member-mode="register" aria-pressed="false">建立會員</button>
 <button type="button" data-member-mode="restore" aria-pressed="false">匯入備份</button>
 </div>
 <form id="member-form" method="post" hidden>
 <div class="member-field" id="member-name-field"><label for="member-name">會員名稱</label>
 <input id="member-name" type="text" autocomplete="username" minlength="2" maxlength="32" autocapitalize="off" spellcheck="false">
 <small id="member-name-help" hidden>2 至 32 個字，建議用暱稱。</small></div>
 <div class="member-field" id="member-backup-field" hidden><label for="member-file">加密備份檔</label>
 <input id="member-file" type="file" accept=".json,application/json" aria-describedby="member-file-help">
 <small id="member-file-help">相同會員的活動及收藏會合併。請用匯出備份時的密碼。</small></div>
 <div class="member-field"><label for="member-password" id="member-password-label">密碼</label>
 <input id="member-password" type="password" autocomplete="current-password" maxlength="128" required>
 <small id="member-password-help" hidden>至少 12 個字元。密碼無法重設，請妥善保管。</small></div>
 <div class="member-field" id="member-confirm-field" hidden><label for="member-confirm-password">再輸入一次密碼</label>
 <input id="member-confirm-password" type="password" autocomplete="new-password" maxlength="128"></div>
 <div class="member-choices" id="member-create-options" hidden>
 <label><input type="checkbox" id="member-optin"><span>啟用網站活動紀錄<small>包括瀏覽、收藏、篩選及聯絡點擊。可隨時暫停及清除。</small></span></label>
 <label id="member-import-option" hidden><input type="checkbox" id="member-import-guest"><span>複製此瀏覽器的訪客收藏</span></label>
 </div>
 <button type="submit" class="btn btn-solid" id="member-submit">登入</button>
 <p class="member-message" id="member-form-message" role="status"></p>
 <p class="member-form-note">${I('lock')}<span>僅限此瀏覽器使用。登入有效期為 8 小時。</span></p>
 </form>
 </div></section>`;
const memberDashboard=`<section class="shell member-dashboard" id="member-dashboard" hidden>
 <div class="member-overview">
 <div class="member-title"><span class="motif">${I('user')}</span><div><p>本機會員</p><h2 id="member-display-name" tabindex="-1"></h2></div></div>
 <div class="member-overview-actions"><button class="btn btn-border" type="button" data-open="bag">${I(savedIcon)}${savedLabel}<span id="member-saved-total"></span></button>
 <button class="btn btn-border" id="member-signout" type="button">登出</button></div></div>
 <section class="member-recent" id="member-recent" hidden>
 <h2>最近看過</h2><div id="member-recent-items"></div>
 <template id="member-product-template">${map(P,p=>`<a data-recent-id="${p.id}" href="${productUrl(p)}"><img width="50" height="50" alt="" src="${previewImage(p)}" loading="lazy"><span>${txt(p.name)}</span></a>`)}</template></section>
 <div class="member-columns">
 <section class="member-timeline" aria-labelledby="member-activity-heading">
 <div class="member-timeline-head">
 <div><p class="micro" lang="en">Activity</p><h2 id="member-activity-heading">活動紀錄</h2></div>
 <div class="member-activity-filter"><label class="sr" for="member-filter">篩選活動類別</label><select id="member-filter">
 <option value="">所有活動</option><option value="browse">瀏覽及搜尋</option><option value="select">系列及篩選</option>
 <option value="favorites">收藏</option><option value="media">相片及短片</option><option value="contact">聯絡</option><option value="account">登入及登出</option>
 </select></div></div>
 <p class="member-count" id="member-history-summary" aria-live="polite"></p>
 <div id="member-history"></div>
 <template id="member-remove-template"><button type="button" class="tools member-remove">${I('remove')}</button></template>
 <button class="btn btn-border" id="member-more" type="button" hidden>顯示較早紀錄</button></section>
 <aside class="member-settings" aria-labelledby="member-settings-heading">
 <h2 id="member-settings-heading">紀錄設定</h2>
 <label class="member-record-toggle"><input type="checkbox" id="member-recording"><span>記錄網站活動</span></label>
 <p id="member-record-state">已暫停</p>
 <button id="member-options" type="button" aria-controls="member-option-panel" aria-expanded="false">備份及管理${I('plus')}</button>
 <div id="member-option-panel">
 <p class="member-settings-note">保留最近 2,000 筆，隨時可暫停。搜尋字詞及 WhatsApp 對話不會記錄。</p>
 <div class="member-settings-actions">
 <button class="text-link" id="member-download" type="button">${I('download')}下載活動紀錄 CSV</button>
 <button class="text-link" id="member-export" type="button">${I('lock')}匯出加密備份</button>
 </div>
 <p class="member-settings-note">CSV 可直接閱讀。換機請用加密備份，在新裝置選「匯入備份」。</p>
 <details class="fold member-manage"><summary>管理會員資料${I('plus')}</summary>
 <div><button class="text-link" id="member-clear" type="button">清除活動紀錄</button>
 <button class="text-link member-destructive" id="member-delete" type="button">刪除本機會員</button></div></details></div>
 <p class="member-message" id="member-panel-message" role="status"></p></aside>
 </div></section>`;
const memberConfirm=`<dialog class="member-confirm" id="member-confirm" aria-labelledby="member-confirm-title" aria-describedby="member-confirm-copy">
 <form method="dialog"><h2 id="member-confirm-title"></h2><p id="member-confirm-copy"></p>
 <div><button class="btn btn-border" value="cancel" autofocus>取消</button>
 <button class="btn btn-solid member-confirm-action" value="confirm" id="member-confirm-go">確認</button></div></form></dialog>`;
page('/members/','會員中心','/members/',crumb([],'會員中心')+
 intro('Members','會員中心','重訪心儀選物，整理收藏與活動紀錄。')+
 `<p class="shell member-start-status" id="member-start-status" role="status">正在開啟本機會員中心…</p>
 <noscript><p class="shell member-start-status">請啟用 JavaScript，以使用本機會員及活動紀錄。</p></noscript>`+
 memberAccess+memberDashboard+memberConfirm,{kind:'member-page',noindex:true,
 description:'順願閣本機會員中心。查看或匯出在這部裝置的活動紀錄及收藏。'});

page('/privacy/','私隱政策','',crumb([],'私隱政策')+intro('Privacy','私隱政策','這一頁說明順願閣網站如何處理'+savedLabel+'及聯絡資料。')+
 `<section class="shell section policy"><div>
 <h2>網站瀏覽與${savedLabel}</h2><p>網站可直接瀏覽。${savedLabel}存放於你正在使用的瀏覽器，可逐件移除，或清除瀏覽器的網站資料。</p>
 <p>瀏覽器會記住你選擇的顯示語言。你可隨時在頁頂更改，或清除瀏覽器的網站資料以重設。</p>
 <h2>匯率</h2><p>瀏覽產品價格時，瀏覽器會向 Coinbase 或 Frankfurter 查詢參考匯率，並在本機保存最近報價。服務商會收到連線的 IP 地址，查詢不會傳送會員或收藏資料。</p>
 <h2 id="member-privacy">本機會員及活動紀錄</h2><p>會員使用自選暱稱及密碼。啟用活動紀錄後，網站會保存最近 2,000 筆操作及時間，包括登入與登出、瀏覽頁面、切換系列、篩選、收藏、使用搜尋及開啟結果、查看相片及短片、閱讀指南，以及點擊聯絡連結。搜尋字詞、表格輸入內容及 WhatsApp 對話不會加入紀錄。</p>
 <p>會員資料由你的瀏覽器加密保存，沒有雲端同步，店方亦沒有會員紀錄後台。登入金鑰暫存於目前分頁，登入有效期為 8 小時。請使用獨立密碼，在共用裝置用畢後登出。密碼無法重設。</p>
 <p>在會員中心可暫停、逐筆刪除或清空紀錄，也可刪除整個會員。清除瀏覽器網站資料或關閉私人瀏覽環境，可能會失去本機會員。會員收藏與訪客收藏分開保存，複製訪客收藏後，原有訪客清單仍會保留。</p>
 <p>下載的 CSV 包含可直接閱讀的活動資料，請小心保管。換瀏覽器或裝置前，可先匯出加密備份，再用原密碼匯入。匯入相同會員的備份會合併收藏及紀錄，包括之前刪除而仍在備份中的項目。刪除本機會員不會移除你另行下載的檔案。</p>
 <h2>WhatsApp 聯絡</h2><p>在聯絡頁選擇「開啟 WhatsApp」可發送訊息。順願閣會用你主動提供的聯絡資料回覆查詢。請勿提供病歷、身份證明或其他無關的個人資料。</p>
 <h2>購物車及結帳</h2><p>購物車隨本機會員資料加密保存。選擇前往 WhatsApp 確認訂單時，會把購物車清單及你填寫的電郵或電話交由 WhatsApp 處理。網站不會儲存這些聯絡資料，也不會收取款項。請勿填寫信用卡資料。</p>
 <p>WhatsApp 依其<a href="https://www.whatsapp.com/legal/privacy-policy" rel="noopener">私隱政策</a>處理資料。${showcase?'網站由 GitHub Pages 託管，可查閱<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub 私隱聲明</a>。':'託管平台可能會處理網站運作與安全所需的記錄。'}</p>
 <h2>查閱及更正資料</h2><p>如對資料用途有疑問，或希望查閱、更正曾提供予本店的資料，可使用以下聯絡方式提出。</p>
 ${button('/contact/','聯絡順願閣')}</div></section>`,{kind:'policy-page'});
page('404.html','找不到頁面','',`<section class="shell missing"><div>${lotus}${tag('404')}<h1>找不到這一頁</h1><p>連結可能已更改。你可以返回首頁，或瀏覽產品系列。</p><div>${button('/','返回首頁')}${button('/collection/','產品系列','btn-border')}</div></div></section>`,{noindex:true,kind:'not-found'});
const searchIndex=[
 {id:'tianpeng',title:F.name,type:'本閣信仰',to:faithPath,short:F.summary,img:'/assets/icons/northern-dipper.svg',terms:[F.tradition,F.belief,'天蓬 天篷 天蓬元帅 北極四聖 護法神 天蓬大元帥 保佑 庇佑 加持 由來 信仰 Tianpeng']},
 ...mapItems(P,p=>({id:p.id,category:p.category,wishes:p.meaning,type:get(C,p.category).name,title:p.name,listingTitle:listingName(p.name),to:productUrl(p),short:p.short,art:isArt(p),img:previewImage(p),currency:p.currency,variants:p.variants,terms:[p.english,p.materialsEnglish,p.code,p.blessing,'天蓬元帥庇佑 產品系列',...p.facts.flat(), ...p.meaning.map(id=>get(M,id).name),get(C,p.category).english,p.category==='bracelet'?'手串 開光加持 水晶手鍊':'' , p.category==='fragrance'?'香氛 淡香精 香味':'' ]})),
 ...mapItems(S,s=>({id:s.id,title:s.name,type:'祈福服務',to:serviceUrl(s),short:s.short,img:'/assets/icons/'+s.id+'.svg',terms:[s.english,s.focus,s.context,showcase?(s.overview||s.short):s.description,...(s.keywords||[])]})),
 ...mapItems(E,e=>({id:e.id,title:e.name,type:'配搭範例',to:exampleUrl(e),short:e.short,img:stylingPhoto(get(P,e.products[0])),terms:[get(O,e.occasion).name,e.detail,...e.products.map(id=>get(P,id).name)]})),
 ...S.flatMap(s=>(s.examples||[]).map((c,i)=>({id:s.id+'-case-'+(i+1),title:c.name,type:'祈福情境',to:serviceUrl(s)+'#ritual-example-'+(i+1),short:c.situation,img:'/assets/icons/'+s.id+'.svg',terms:[s.name,s.english,...c.steps]}))),
 ...mapItems(guides,g=>({id:g.id,title:g.name,type:'結緣指南',to:'/guide/#'+g.id,short:g.text[0],terms:g===kindness?[...g.text,'行善與積德 做好事 靈驗 不灵 业障 kindness good deeds']:g.text}))
];
function mapItems(list,fn){return list.map(fn)}
write('assets/search-index.json',JSON.stringify(searchIndex));
write('robots.txt','User-agent: *\nAllow: /\n'+(base?'Sitemap: '+base+'/sitemap.xml\n':''));
if(base)write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+map(urls,u=>'<url><loc>'+base+u+'</loc></url>')+'</urlset>\n');
write('assets/icons/lotus.svg',lotus.replace('class="emblem"','xmlns="http://www.w3.org/2000/svg"').replaceAll('currentColor','#bd9153').replace('viewBox="0 0 68 66"','viewBox="-8 -9 84 84"') .replace(' <path',' <rect width="84" height="84" x="-8" y="-9" rx="15" fill="#18120e" stroke="none"/><path'));
return urls;
}
