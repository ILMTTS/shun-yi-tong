import {lotus, stamp, icon as I, longArrow as arr} from './icons.mjs';

export function render(catalog, write, has, base="", {profile='template'}={}) {
const {brand:B,faith:[F],categories:C,products:P,intentions:M,services:S,guides:G,slides:H,examples:E=[],occasions:O=[]}=catalog;
const showcase=profile==='pages';
const christmasIds=new Set(catalog.christmasIds||[]);
const onSale=p=>christmasIds.has(p.id);
const salePath='/christmas/';
const auctionPath='/auction/';
const saleBadge='<span class="sale-badge">聖誕禮遇</span>';
const saleRibbon='<span class="sale-badge sale-ribbon"><span>聖誕禮遇</span></span>';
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
const wa=(msg='你好，想查詢產品系列及祈福服務。')=>whatsapp+(showcase&&!msg.includes('（')?'':'?text='+encodeURIComponent(msg));
const savedLabel=showcase?'收藏清單':'結緣清單';
const savedIcon=showcase?'favourite':'bag';
const quickSave=p=>showcase?`<button type="button" class="tools heart-toggle interactive" data-add="${p.id}" data-item-name="${txt(p.name)}" aria-label="加入${savedLabel}，${txt(p.name)}" aria-pressed="false">${I(savedIcon)}</button>`:'';
const waAttrs=msg=>`href="${wa(msg)}" target="_blank" rel="noopener noreferrer"`;
const contactButton=(msg,label='WhatsApp 查詢',cls='btn-solid')=>`<a class="btn ${cls}" ${waAttrs(msg)}>${I('contact')}<span>${label}</span></a>`;
const button=(href,label,cls='btn-solid')=>`<a href="${txt(href)}" class="btn ${cls}">${txt(label)}${arr}</a>`;
const textLink=(href,label)=>`<a href="${txt(href)}" class="text-link"><span>${txt(label)}</span>${arr}</a>`;
const secTitle=(en,cn,style='')=>`<div class="section-title ${style}"><p class="micro" lang="en">${txt(en)}</p><h2>${txt(cn)}</h2></div>`;
const tag=(en)=>`<div class="kicker" lang="en">${txt(en)}</div>`;
const productUrl=p=>'/products/'+p.id+'/';
const listingName=name=>name.replace(/\s*[（(][^（）()]*?(?:\d\s*(?:mm|cm|g)|[各多]種尺寸|隨型)[^（）()]*[）)]$/iu,'').replace(/\s+\d+(?:\.\d+)?\s*(?:mm|cm|g)$/iu,'');
// A grade, pattern, material or design qualifier remains part of the product name.
const diameterSuffix=/\s*[（(]\s*\d+(?:[.,]\d+)?\+?\s*mm\s*[）)]$|\s+\d+(?:[.,]\d+)?\+?\s*mm$/i;
const baseName=name=>name.replace(diameterSuffix,'').trim();
const groupName=p=>baseName(p.name).replace(/手串$/,'');
const groupable=p=>p.category==='bracelet'&&p.code&&p.variants.length===1&&p.variants[0].title===''&&!p.sample&&
 /^(?:(?:珠子|珠徑|原礦)\s*)?(?:約\s*)?\d+(?:[.,]\d+)?\s*\+?\s*(?:mm\s*(?:直徑)?|（官網未列單位）)$/i.test(p.size.trim());
const sourceById=new Map(P.map(p=>[p.id,p]));
const variantSize=p=>{
 const m=p.size.match(/(\d+(?:[.,]\d+)?)\s*(\+?)\s*mm/i);
 return m?(p.size.includes('約')?'≈ ':'')+m[1].replace(',','.')+m[2]+' mm':p.size.match(/\d+(?:[.,]\d+)?/)?.[0]||p.size;
};
const buckets=new Map();
for(const p of P.filter(groupable)){
 const key=JSON.stringify([groupName(p),baseName(p.english),p.category,p.materials,p.currency]);
 const bucket=buckets.get(key)||[];
 bucket.push(p);
 buckets.set(key,bucket);
}
const groupById=new Map(), groups=[];
for(const members of buckets.values()){
 if(members.length<2)continue;
 const first=members[0];
 const sorted=[...members].sort((a,b)=>parseFloat(variantSize(a).replace(/^≈ /,''))-parseFloat(variantSize(b).replace(/^≈ /,''))||
   a.id.localeCompare(b.id));
 const nameSource=members.find(p=>baseName(p.name).endsWith('手串'))||first;
 const g={...first,name:baseName(nameSource.name),english:baseName(nameSource.english),originalName:nameSource.name,
   featured:members.some(p=>p.featured),meaning:[...new Set(members.flatMap(p=>p.meaning))],
   variants:sorted.map(p=>({title:variantSize(p),price:p.variants[0].price,sku:p.id,code:p.code,sale:onSale(p)})),
   members};
 for(const p of members)groupById.set(p.id,g);
 groups.push(g);
}
const products=P.flatMap(p=>{
 const group=groupById.get(p.id);
 return group?(group.id===p.id?[group]:[]):[p];
});
const effective=(amount,currency,sale)=>{
 const original=Math.round(amount/(currency==='TWD'?4.2233:1));
 return sale?Math.round(original*9/10):original;
};
function preferred(p,options=p.variants){
 return options.reduce((best,v)=>effective(v.price,p.currency,v.sale??onSale(p))<effective(best.price,p.currency,best.sale??onSale(p))||
   (effective(v.price,p.currency,v.sale??onSale(p))===effective(best.price,p.currency,best.sale??onSale(p))&&v.price<best.price)?v:best);
}
const hasSale=p=>p.members?p.variants.some(v=>v.sale):onSale(p);
const catalogueOptions=(p,saleOnly)=>saleOnly&&p.members?p.variants.filter(v=>v.sale):p.variants;
const optionUrl=(p,v)=>productUrl(p)+(p.members&&v?'?variant='+v.sku:'');
const displaySource=(p,v)=>v?.sku?sourceById.get(v.sku):p;
const catUrl=c=>'/collection/'+c.id+'/';
const serviceUrl=s=>'/services/'+s.id+'/';
const isProtection=s=>s.group==='protection';
const mainRituals=S.filter(s=>!isProtection(s)), protectionRituals=S.filter(isProtection);
const ritualGroup=(content,id)=>content?`<details class="ritual-group"${id?` id="${txt(id)}"`: ''}><summary>${I('shield')}<span>驅邪服務</span><span class="disclosure-icon" aria-hidden="true"></span></summary>${content}</details>`:'';
const groupedRituals=(list,renderList,groupId)=>{
 const main=list.filter(s=>!isProtection(s)), protection=list.filter(isProtection);
 return renderList(main)+(protection.length?ritualGroup(renderList(protection),groupId):'');
};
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
 if(p.code&&has(path))covers.set(p.id,path+'?v=20261227-detail-1425');
}
const hasCover=p=>covers.has(p.id);
const previewImage=p=>p.code?(covers.get(p.id)||pending):photoFile(p.images[0][0],imageSizes(p.images[0][0])[0]);
const artwork=(p,priority=false,detail=false)=>hasCover(p)
 ?`<span class="product-artwork ready" data-product-photo="${txt(p.code)}"><img src="${detail?'/assets/hd/'+p.id+'__001.webp?v=20261227-detail-1425':covers.get(p.id)}" alt="${txt(p.name)}" loading="${priority?'eager':'lazy'}" decoding="async"></span>`
 :`<span class="product-artwork" data-product-photo="${txt(p.code)}"><img class="pending-art" src="${pending}" width="600" height="440" loading="lazy" alt=""><span class="pending-caption">相片準備中</span></span>`;
function photo(name,alt,sizes='(max-width: 700px) 94vw, 34vw',cls='',high=false){
 const sizesList=imageSizes(name);
 for(const width of sizesList)if(!has(photoFile(name,width)))throw Error('Missing image '+name+' '+width)
 return `<img class="${cls}" src="${photoFile(name,sizesList[0])}" srcset="${map(sizesList,w=>photoFile(name,w)+' '+w+'w, ').slice(0,-2)}" sizes="${sizes}" alt="${txt(alt)}" loading="${high?'eager':'lazy'}" decoding="async" ${high?'fetchpriority="high"':''}>`;
}
function logo(active){
 return `<a class="wordmark" href="/" aria-label="${brand} ${txt(B.english)} 首頁"${active==='/'?' aria-current="page"':''}>${lotus}<span><span class="zh">${brand}</span><span class="en" lang="en">${txt(B.english)}</span></span></a>`;
}
const essentialsPath='/essentials/';
const essentialsName='自家品牌';
const departments=[['/collection/','產品系列'],[essentialsPath,essentialsName],[auctionPath,'拍賣'],['/services/','祈福服務'],[faithPath,faithName]];
const secondary=[['/about/','關於順願閣'],['/guide/','結緣指南']];
const navigation=[['/','首頁'],...departments,['/examples/','配搭範例'],...secondary];
const languageSwitch='<button type="button" class="tools language-switch interactive" data-language-switch aria-label="選擇語言" aria-haspopup="dialog" aria-controls="languages"><img src="/assets/icons/flag-hk.svg" alt="" width="24" height="18"><span>繁體中文</span></button>';
const snowflake=`<svg class="snowflake" aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" stroke="currentColor" fill="none" stroke-linecap="round" stroke-width="1.45">${map([0,60,120,180,240,300],angle=>`<path transform="rotate(${angle} 16 16)" d="M16 1v15m-4-12 4 4 4-4m-7.5 7 3.5 1.8 3.5-1.8"/>`)}</svg>`;
const offerText='<span class="offer-copy"><strong>精選商品 9 折</strong><i aria-hidden="true"></i><span>首單免運費</span></span>';
const offerPeriod='<span class="offer-period">優惠期至 <time datetime="01-05">1月5日</time> 止</span>';
const christmasBanner=path=>`<a class="christmas-banner" href="${path===salePath?'#catalog':salePath}" data-compact>

 <span class="offer-message"><span class="offer-title">聖誕禮遇</span>${offerText}</span>
 <span class="offer-action">${offerPeriod}<span class="offer-cta"><span>選購優惠</span>${arr}</span></span>
</a>`;
function header(active,path){
 return `<a class="skip" href="#main">跳至主要內容</a>
 ${christmasIds.size && active==='/collection/' ? christmasBanner(path) : ''}
 <header class="mast"><div class="topline shell">
 <button type="button" class="tools menu-open interactive" data-open="menu" aria-label="開啟選單" aria-haspopup="dialog">${I('menu')}<span>選單</span></button>
 ${logo(active)}
 <nav class="top-nav department-nav" aria-label="主選單">${map(departments,([href,title])=>shopLink(active,href,title))}</nav>
 <div class="actions">
 <nav class="top-nav" aria-label="認識順願閣">${map(secondary,([href,title])=>shopLink(active,href,title))}</nav>
 ${languageSwitch}
 <button type="button" class="tools interactive" data-open="search" aria-label="搜尋選物及服務" aria-haspopup="dialog">${I('search')}</button>
 <button type="button" class="tools interactive" data-open="bag" aria-label="${savedLabel}" aria-haspopup="dialog">${I(savedIcon)}<span class="num" data-count hidden>0</span></button>
 <button type="button" class="tools interactive" data-open="cart" aria-label="購物車" aria-haspopup="dialog">${I('cart')}<span class="num" id="cart-count" hidden>0</span></button>
 <div class="account-control">
  <a href="/members/" class="tools member-link" data-member-link aria-label="會員中心"${active==='/members/'?' aria-current="page"':''}>${I('user')}</a>
  <button type="button" class="tools member-link signed-in" id="account-toggle" aria-label="會員中心，已登入" aria-describedby="member-prefix" aria-controls="account-options" aria-expanded="false" hidden><bdi class="member-prefix" id="member-prefix" translate="no"></bdi></button>
  <div class="account-options" id="account-options" hidden>
   <button type="button" data-account="switch">切換帳戶</button>
   <a href="/members/"${active==='/members/'?' aria-current="page"':''}>會員中心</a>
   <button type="button" data-account="logout">登出</button>
  </div>
 </div></div>
 </div></header>
 <noscript><nav class="simple-nav">${map(navigation,([href,title])=>shopLink(active,href,title))}<a href="/contact/">聯絡我們</a></nav></noscript>`;
}
const sideContact=()=>`<div class="contact-card">
 <p class="contact-email"><span class="micro">聯絡電郵</span>${emailLink}</p>
 <p class="contact-number"><span class="micro" lang="en">WhatsApp</span><strong>${txt(B.phoneLabel)}</strong></p>
 ${contactButton(undefined,'開啟 WhatsApp')}
 <a href="${whatsapp}" class="btn btn-border review-write" id="write-review" data-open="review-form" aria-haspopup="dialog" aria-controls="review-form">${I('write')}<span>寫評價</span></a>
 <button class="copy-btn interactive" type="button" data-copy="${txt(B.phoneLabel)}">${I('copy')}複製電話號碼</button>
 <div class="contact-qr"><div class="qr-frame"><img src="/assets/icons/whatsapp-qr.png" width="186" height="186" alt="以 WhatsApp 掃描二維碼聯絡順願閣"></div>
 <p>亦可用手機掃描二維碼${showcase?'':'<br>訊息可在送出前更改。'}</p></div>
 </div>`;
const closeBtn=(label='關閉')=>`<button type="button" class="tools close" data-close aria-label="${label}">${I('close')}</button>`;
const drawer=(id,title,content,cls='')=>`<dialog id="${id}" class="drawer ${cls}" aria-labelledby="${id}-title"><div class="dialog-body"><div class="dialog-title"><h2 id="${id}-title"${id==='menu'?' tabindex="-1" autofocus':''}>${id==='menu'?lotus:''}${title}</h2>${id==='menu'?languageSwitch:''}${closeBtn()}</div>${content}</div></dialog>`;
function memberFields(prefix){
 const popup=prefix==='cart-member';
 return `<div class="${popup?'dialog-title':'member-heading'}">
 <div class="member-modes" role="group" aria-label="會員操作">
 <button type="button" data-member-mode="signin" aria-pressed="false">登入</button>
 <button type="button" data-member-mode="register" aria-pressed="false">建立會員</button>
 </div>
 ${popup?closeBtn():''}</div>
 <form id="${prefix}-form" method="${popup?'dialog':'post'}" hidden>
 <div class="member-field" id="${prefix}-name-field"><label for="${prefix}-name">會員名稱</label>
 <input id="${prefix}-name" type="text" autocomplete="username" minlength="2" maxlength="32" autocapitalize="off" spellcheck="false" required>
 <small id="${prefix}-name-help" hidden>2 至 32 個字，建議用暱稱。</small></div>
 <div class="member-field"><label for="${prefix}-password" id="${prefix}-password-label">密碼</label>
 <input id="${prefix}-password" type="password" autocomplete="current-password" maxlength="128" required>
 <small id="${prefix}-password-help" hidden>至少 12 個字元。密碼無法重設，請妥善保管。</small></div>
 <div class="member-field" id="${prefix}-confirm-field" hidden><label for="${prefix}-confirm-password">再輸入一次密碼</label>
 <input id="${prefix}-confirm-password" type="password" autocomplete="new-password" maxlength="128"></div>
 <div class="member-choices" id="${prefix}-create-options" hidden>
 <label id="${prefix}-import-option" hidden><input type="checkbox" id="${prefix}-import-guest"><span>複製此瀏覽器的訪客收藏</span></label>
 </div>
 <button type="submit" class="btn btn-solid" id="${prefix}-submit">登入</button>
 <p class="member-message" id="${prefix}-form-message" role="status"></p>
 </form>`;
}
const memberAccess=`<section class="shell member-access" id="member-access" hidden>
 <div class="member-form-panel">${memberFields('member')}</div></section>`;
const memberDialog=`<dialog id="cart-member" aria-label="會員操作">
 <div class="dialog-body">${memberFields('cart-member')}
 </div></dialog>`;
const memberGate=prefix=>`<div id="${prefix}-gate" class="cart-gate"${prefix==='cart'?' hidden':''}><p id="${prefix}-gate-message">請先註冊或登入會員，再加入購物車。</p><div><button type="button" id="${prefix}-register" class="btn btn-solid" data-cart-mode="register" aria-haspopup="dialog" aria-controls="cart-member">建立會員</button><button type="button" id="${prefix}-signin" class="btn btn-border" data-cart-mode="signin" aria-haspopup="dialog" aria-controls="cart-member">登入</button></div></div>`;
const givingNote=`<p class="giving-note">*5% 撥作派飯、捐米及流浪動物糧<button type="button" class="interactive" data-open="partners" aria-controls="partners" aria-haspopup="dialog" aria-label="合作機構" title="合作機構">${I('info')}</button></p>`;
const partnerPosts=[
 ['1276716584569824','璟希食品捐贈貓罐頭及乾糧'],
 ['1330401389201343','Try Try 提供寵物用品'],
 ['1349464060628409','cdf Beauty 捐出咖啡包換購收益'],
 ['1452739926967488','C & D 以營運收益支持動物救援']
];
const cartDrawer=()=>drawer('cart','購物車',`<div class="cart-content">
 ${memberGate('cart')}
 <p id="cart-status" role="status"></p><ul id="cart-items" class="cart-items"></ul>
 <div id="cart-summary" hidden><p class="cart-total"><span>商品小計（參考）</span><strong id="cart-amount" translate="no"></strong></p>
 <p class="shipping-note">首單免運費，店方會在 WhatsApp 確認首單資格。</p>
 ${givingNote}
 <form id="cart-checkout" method="dialog" novalidate><h3>結帳聯絡資料</h3>
 <label for="cart-contact">電郵或電話（必填）</label><input id="cart-contact" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="254" required aria-describedby="cart-error">
 <p id="cart-error" class="cart-error" role="alert"></p><button type="submit" class="btn btn-solid">${I('contact')}<span>前往 WhatsApp 確認訂單</span></button>
 <p class="cart-note">聯絡資料會連同購物車清單交由 WhatsApp 轉交店方。店方確認供應、總額及付款方式後才安排付款。</p></form></div>
 <template id="cart-row-template"><li class="cart-row"><img class="cart-photo" alt="" width="72" height="72" hidden><div class="cart-item-info"><a></a><small class="cart-variant"></small></div>
 <div class="cart-actions"><div class="cart-quantity"><button type="button" class="tools" data-cart-step="-1" aria-label="減少數量">${I('minus')}</button><span class="cart-units"></span><button type="button" class="tools" data-cart-step="1" aria-label="增加數量">${I('plus')}</button></div><strong class="cart-row-price" translate="no"></strong></div>
 <button type="button" class="tools cart-remove" data-cart-step="0" aria-label="移除商品">${I('remove')}</button></li></template></div>`);
const budgetFilter=id=>`<label class="budget"><span>HKD</span><select id="${id}" aria-label="HKD"><option value="">全部</option><option value="0:299">0 – 299</option><option value="300:599">300 – 599</option><option value="600:999">600 – 999</option><option value="1000:1999">1,000 – 1,999</option><option value="2000:">2,000 +</option></select></label>`;
const searchPrompt=`<div class="search-entry">${I('search')}<input type="search" id="keyword" enterkeyhint="search" maxlength="60" placeholder="搜尋水晶、編繩或服務" autocomplete="off" aria-label="輸入搜尋字詞"></div>
 <div class="search-filters">
 <label><span>分類</span><select id="search-type"><option value="">所有分類</option><option value="products">產品系列</option>${map(C,c=>`<option value="${c.id}">${txt(c.name)}</option>`)}<option value="services">祈福服務</option><option value="faith">本閣信仰</option><option value="examples">產品配搭</option><option value="guides">結緣指南</option></select></label>
 <label><span>寓意</span><select id="search-wish"><option value="">全部</option>${map(M,m=>`<option value="${m.id}">${txt(m.name)}</option>`)}</select></label>
 ${budgetFilter('search-price')}
 <button type="button" class="text-link" id="search-reset" hidden>清除篩選</button></div>
 <div class="suggestion"><span>常用搜尋</span>${map([F.name,'金髮晶','月光石','開光'],x=>`<button type="button" data-query="${txt(x)}">${txt(x)}</button>`)}</div>
 <div id="search-results" aria-live="polite"></div>`;
function dialogs(active,path){
 const menuLinks=(items,url,icon)=>`<div class="menu-sub">${map(items,item=>shopLink(path,url(item),I(icon(item))+'<span>'+txt(item.name)+'</span>'))}</div>`;
 const serviceIcon=s=>s.id==='consecration'?'censer':s.icon;
 const menuGroup=(href,title,items,url,icon)=>`<div class="menu-department">
  ${shopLink(path,href,title+arr)}
  ${menuLinks(items,url,icon)}
 </div>`;
 return `${drawer('menu','選單',`<div class="menu-photo" aria-hidden="true"><img alt="" loading="lazy" src="/assets/photos/portrait-mist-1140.webp"><span lang="en" translate="no">Shun Yuen Kok</span></div>
 <nav class="mobile-nav" aria-label="選單">
 ${menuGroup('/collection/','產品系列',C,catUrl,c=>({bracelet:'bracelet',chips:'crystals',cord:'cord'})[c.id]||'bracelet')}
 ${menuGroup('/services/','祈福服務',mainRituals,serviceUrl,serviceIcon)}
 ${protectionRituals.length?menuGroup('/services/#protection','驅邪服務',protectionRituals,serviceUrl,serviceIcon):''}
 ${map([[essentialsPath,essentialsName],[auctionPath,'拍賣'],[faithPath,faithName],['/examples/','配搭範例'],...secondary,['/','首頁']],([href,title])=>shopLink(active,href,title+I('next')))}</nav>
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
 ${memberDialog}
 <dialog id="partners" aria-labelledby="partners-title" aria-describedby="partners-status">
  <div class="dialog-body">
   <div class="dialog-title"><h2 id="partners-title">合作機構</h2>${closeBtn()}</div>
   <p id="partners-status"><strong translate="no">5%</strong> <span>用於派飯、捐米及為流浪貓狗添糧。</span></p>
   <section class="partner">
    <h3>大埔人大埔貓</h3>
    <small lang="en" translate="no">Tai Po People Tai Po Cat Limited</small>
    <p>為獲救的貓咪募集罐頭、乾糧和貓砂。</p>
   </section>
   <section class="partner">
    <h3>毛孩寶寶日記</h3>
    <small lang="en" translate="no">Fluffy’s Diary Limited</small>
    <p>收容流浪貓狗，安排診治、絕育及接種疫苗。</p>
   </section>
   <details class="fold">
    <summary><span>其他商戶如何支持大埔人大埔貓</span>${I('plus')}</summary>
    <ul>${map(partnerPosts,([id,label])=>`<li><a href="https://www.facebook.com/TPPTPC/posts/${id}/" target="_blank" rel="noopener noreferrer"><span>${txt(label)}</span>${I('out')}</a></li>`)}</ul>
   </details>
  </div>
 </dialog>

 <div class="toast" role="status" aria-live="polite"></div>`
}
function footer(){
 return `<footer class="foot"><div class="shell">
 <div class="signature" aria-hidden="true" translate="no"><span>Shun</span><span>Yuen</span><span>Kok</span></div>
 <div class="foot-top"><div class="foot-brand">${logo()}<p>一念清淨，萬事順遂。</p></div>
 <div><h2><a href="/collection/">產品系列</a></h2><a href="${essentialsPath}">${essentialsName}</a>${map(C,c=>`<a href="${catUrl(c)}">${txt(c.name)}</a>`)}<a href="/examples/">配搭範例</a><a href="${auctionPath}">拍賣</a></div>
 <div><h2><a href="/services/">祈福服務</a></h2>${groupedRituals(S,items=>map(items,t=>`<a href="${serviceUrl(t)}">${txt(t.name)}</a>`))}<a href="/examples/#ritual-scenes">祈福範例</a></div>
 <div><h2>認識順願閣</h2><a href="${faithPath}">${faithName}</a><a href="/about/">品牌故事</a><a href="/guide/">結緣指南</a><a href="/members/">會員中心</a></div>
 <div class="foot-contact"><h2>${showcase?'品牌聯絡':'查詢及預約'}</h2><a href="/contact/">聯絡我們</a><p class="foot-number">${txt(B.phoneLabel)}</p>${emailLink}</div></div>
 <div class="foot-bottom">${showcase?'<p class="showcase-note">每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p>':''}<small>${txt(B.caution)}</small>
 <div class="legal"><span>© ${new Date().getFullYear()} ${brand} <span lang="en">Shun Yuen Kok</span></span><a href="/privacy/">私隱政策</a><a href="/guide/#${showcase?'safety':'orders'}">結緣須知</a><a class="up" href="#top" aria-label="回到頁首">${I('up')}</a></div></div></div></footer>`
}
const urls=[];
function page(path,title,active,inner,{description=siteDescription,kind='',image='',json=null,noindex=false,canonical=path,home=false}={}){
 const titleLine=title?title+' ︱ '+B.name:B.name+' ︱ 天蓬元帥庇佑・水晶手鏈、碎石與瓶飾、手繩與腳鏈與祈福服務';
 const share=base+(image?photoFile(image,imageSizes(image)[1]||imageSizes(image)[0]):'/assets/photos/share.jpg');
 const hdCover=inner.match(/<img src="([^"]*\/assets\/hd\/[^"]+)"/)?.[1];
 const html=`<!doctype html>
<html lang="zh-Hant-HK">
<head>
 <meta charset="utf-8">${hdCover?`
 <link rel="preload" as="image" fetchpriority="high" href="${hdCover}">`:''}
 <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
 <title>${txt(titleLine)}</title>
 <meta name="theme-color" content="${home?'#10201b':'#faf6f3'}">
 <meta name="description" content="${txt(description)}">
 ${showcase?`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self' https://api.coinbase.com https://api.frankfurter.dev; form-action 'none'; base-uri 'none'; object-src 'none'">`:''}
 ${noindex?'<meta name="robots" content="noindex">':''}
 <meta property="og:title" content="${txt(titleLine)}">
 <meta property="og:description" content="${txt(description)}">
 <meta property="og:type" content="website"><meta property="og:site_name" content="${brand}"><meta property="og:locale" content="zh_HK">
 <meta property="og:image" content="${share}">
 ${base&&(!noindex||canonical!==path)?`<link rel="canonical" href="${base+canonical}"><meta property="og:url" content="${base+canonical}">`:''}
 <link rel="icon" type="image/svg+xml" href="/assets/icons/lotus.svg">
 <link rel="apple-touch-icon" sizes="180x180" href="/assets/icons/touch.png">
 <link rel="preload" href="/assets/fonts/ming.woff2?v=608-giving" as="font" type="font/woff2" crossorigin>
 <link rel="stylesheet" href="/assets/css/site.css?v=608-giving">${kind==='product-page'?'\n <link rel="stylesheet" href="/assets/css/product.css?v=607-layout">':''}${home&&H[0]?.image==='mist'?'\n <link rel="stylesheet" href="/assets/css/mist-cover.css?v=608">':''}
 <link rel="stylesheet" href="/assets/css/members.css?v=583-cart">${home||path==='/contact/'?'\n <link rel="stylesheet" href="/assets/css/reviews.css?v=607-layout">':''}
 ${path==='/members/'||kind==='product-page'?'<link rel="stylesheet" href="/assets/css/procurement.css?v=2">':''}${path==='/members/'?'\n <link rel="stylesheet" href="/assets/css/member-centre.css?v=593">':''}
 ${path===essentialsPath?'<link rel="stylesheet" href="/assets/css/essentials.css?v=607-layout">':''}<link rel="stylesheet" href="/assets/css/atelier.css?v=608">
 <script src="/assets/scripts/load.js?v=15"></script>${home?'\n <script src="/assets/scripts/home-picks.js?v=595" defer></script>':''}
 <script src="/assets/scripts/english.js?v=609-giving" defer></script>
 <script src="/assets/scripts/translations.js?v=609-giving" defer></script>
 <script src="/assets/scripts/store-words.js?v=608-giving" defer></script>${home||path==='/contact/'?'\n <script src="/assets/scripts/reviews.js?v=603" defer></script>':''}
 <script src="/assets/scripts/photo-map.js?v=538-photos" defer></script>
 <script src="/assets/scripts/store-photos.js?v=20261227-detail-1425" defer></script>
 <script src="/assets/scripts/language.js?v=608" defer></script>
 <script src="/assets/scripts/fx.js?v=576-price" defer></script>
 <script src="/assets/scripts/member-access.js?v=2" defer></script>
 <script src="/assets/scripts/members.js?v=${path==='/members/'?'593':'19'}" defer></script>
 <script src="/assets/scripts/product-groups.js?v=1" defer></script>
 <script src="/assets/scripts/site.js?v=20261227-detail-1425-auction" defer></script>
 <script src="/assets/scripts/member-form.js?v=583-cart" defer></script>
 <script src="/assets/scripts/cart.js?v=596-cart" defer></script>
 ${path==='/members/'?'<script src="/assets/scripts/member-page.js?v=593" defer></script>':''}
 <script src="/assets/scripts/atelier.js?v=608" defer></script>
 ${json?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org',...json}).replaceAll('<','\\u003c')}</script>`:''}
</head>
<body class="${home?'home':'inner'} ${kind}" id="top" data-page="${path==='404.html'?'':path}" data-phone="${txt(B.whatsapp)}" data-site-path="${prefix}" data-profile="${showcase?'pages':'template'}">
${header(active,path)}
<nav class="contact-shortcut" aria-label="快捷聯絡"><a class="contact-link" href="${whatsapp}" aria-label="用 WhatsApp 聯絡${brand}">${I('contact')}</a></nav>
<main id="main" tabindex="-1">${inner}</main>
${footer()}
${dialogs(active,path)}${path==='/contact/'?reviewDialog:''}
<dialog id="languages" translate="no" aria-labelledby="language-title"><div class="language-body">
 <div class="dialog-title"><h2 id="language-title">選擇語言</h2>${closeBtn()}</div>
 <div class="language-options"></div>
</div></dialog>
<dialog id="language-welcome" translate="no" aria-labelledby="welcome-title" aria-describedby="welcome-note">
 <div class="welcome-layout">
  <form class="welcome-content">
   <h2 id="welcome-title"></h2>
   <p id="welcome-note"></p>
   <label for="welcome-language"></label>
   <div class="welcome-field"><select id="welcome-language"></select>${I('next')}</div>
   <button type="submit" class="btn btn-solid"><span></span>${arr}</button>
  </form>
  ${closeBtn()}
 </div>
</dialog>
</body>
</html>`;
 if(!noindex)urls.push(path);
 const resolved=prefix?html
   .replace(/(\b(?:href|src|poster|data-src)=")\/(?!\/)/g,'$1'+prefix+'/')
   .replace(/\bsrcset="([^"]+)"/g,(_,set)=>'srcset="'+set.replace(/(^|,\s*)\/(?!\/)/g,'$1'+prefix+'/')+'"'):html;
 write(path==='404.html'?path:path.substring(1)+'index.html',resolved.replace(/[ \t]+$/gm,''))
}
function priceText(p,amount=p.low,live=false,placement='detail',sale=onSale(p),switchable=false) {
 if(!['TWD','HKD'].includes(p.currency)||!Number.isFinite(amount)||amount<0)throw Error('Invalid price '+p.id);
 const original=Math.round(amount/(p.currency==='TWD'?4.2233:1));
 const money=`translate="no" data-money="${amount}" data-currency="${p.currency}"`;
 const current=sale?Math.round(original*9/10):original;
 const previous=(sale||switchable)&&placement!=='button'?`<del ${money}${sale?'':' hidden'}>HKD ${original.toLocaleString('en-HK')}</del>`:'';
 let badge='';
 if(placement==='card'&&sale)badge=saleRibbon;
 if(placement==='detail'&&(sale||switchable))badge=sale?saleBadge:saleBadge.replace('class=', 'hidden class=');
 return `<span class="price"${live?' aria-live="polite" aria-atomic="true"':''}><span ${money}${sale?' data-sale':''}>HKD ${current.toLocaleString('en-HK')}</span>${previous}${badge}</span>`;
}
const colours=new Map([['大紅','red'],['暗紅','burgundy'],['黑','black']]);
const wristSize=/^(?:手圍)?(\d+(?:\.\d+)?)(?:cm)?-(\d+(?:\.\d+)?)cm(?:[\s/-]+(.+))?$/i;
const beadSize=title=>parseFloat(title.replace(/^≈ /,'').replace(',','.'));
// A size has one visible bead. A direct product link still selects its exact item.
function sizeChoices(p,option){
 if(!p.members)return p.variants;
 return [...Map.groupBy(p.variants,v=>v.title).values()].map(group=>
   group.includes(option)?option:preferred(p,group));
}
function variantOptions(p,option,variants){
 const sku=Boolean(p.members);
 const wrist=p.variants.every(v=>wristSize.test(v.title));
 const colour=p.variants.every(v=>colours.has(v.title));
 const bead=sku||p.variants.every(v=>/^\d+(?:\.\d+)?\s*mm$/i.test(v.title));
 const heading=bead?'珠徑':wrist?'手圍':colour?'顏色':'選擇規格';
 // Keep the catalogue index for cart links even if display order changes.
 const choices=variants.map((v,index)=>{
   const size=wrist&&v.title.match(wristSize);
   const measure=bead?beadSize(v.title):size?Number(size[1]):index;
   const name=size?`<span translate="no">${size[1]}–${size[2]} cm</span>${size[3]?` <span>${txt(size[3])}</span>`:''}`:txt(v.title);
   return {v,index,size,measure,name};
 }).sort((a,b)=>a.measure-b.measure);
 const low=choices[0].measure,range=choices.at(-1).measure-low;
 const labels=map(choices,({v,name})=>`<span${bead?' translate="no"':''}${v===option?'':' hidden'}>${name}</span>`);
 return `<fieldset class="variant-options"><legend><span>${heading}</span><strong id="variant-title" aria-hidden="true">${labels}</strong></legend>
 <div class="sku-choices">${map(choices,({v,index,measure,size})=>{
   const diameter=bead&&range?Math.round(13+10*(measure-low)/range):18;
   const path='/assets/beads/'+(v.sku||p.id)+'.webp';
   const tone=colours.get(v.title)||(size?.[3]==='紅虎眼'?'burgundy':'jade');
   const src=bead&&has(path)?path:'/assets/icons/bead-'+tone+'.svg';
   const attrs=sku?` data-sku="${v.sku}" data-code="${txt(v.code)}" data-sale="${Number(v.sale)}" data-size="${txt(sourceById.get(v.sku).size)}"`:'';
   const other=sku?p.variants.filter(item=>item!==v&&item.title===v.title).map(item=>({
     sku:item.sku,code:item.code,price:item.price,sale:Number(item.sale),size:sourceById.get(item.sku).size
   })):[];
   const alternates=other.length?` data-alternates="${txt(JSON.stringify(other))}"`:'';
   return `<label class="variant-choice sku-choice">
    <input type="radio" name="variant" value="${v.sku||index}" aria-label="${txt(v.title)}"${attrs}${alternates} data-variant="${sku?'':txt(v.title)}" data-price="${v.price}" autocomplete="off"${v===option?' checked':''}>
    <img src="${src}" width="${diameter}" height="${diameter}" alt="">
   </label>`;
 })}</div></fieldset>`;
}
function purchase(p,option){
 const multiple=p.variants.length>1;
 const variants=sizeChoices(p,option);
 const fallback=multiple?`<noscript>${map(variants,v=>`<p>${v.sku?`<a href="${productUrl(sourceById.get(v.sku))}">${txt(v.title)}</a>`:txt(v.title)} · ${priceText(p,v.price,false,'detail',v.sale)}</p>`)}</noscript>`:'';
 return `<div class="product-purchase interactive" id="purchase" data-product="${p.id}"${multiple?'':` data-variant="${txt(p.variants[0].title)}"`}>
 ${multiple?variantOptions(p,option,variants):''}
 <div class="purchase-bar"><button type="button" class="btn btn-solid" id="cart-add">${I('cart')}${priceText(p,option.price,false,'button',option.sale)}<span class="purchase-label">加入購物車</span></button></div>
 <p id="cart-product-status" role="status"></p></div>${fallback}`;
}
function card(p,priority=false,saleOnly=false){
 const c=get(C,p.category),opts=catalogueOptions(p,saleOnly),choice=preferred(p,opts);
 const href=optionUrl(p,saleOnly?choice:null), photo=displaySource(p,choice);
 // The lowest-priced variant can be full price even when another size is on offer.
 const otherOffer=choice.sale===false&&hasSale(p)?saleRibbon:'';
 const keywords=[p.code,p.name,p.english,p.materials,p.materialsEnglish,p.size,...opts.flatMap(v=>[v.sku,v.code,v.title])];
 return `<article class="piece" data-id="${p.id}" data-category="${p.category}" data-prices="${opts.map(v=>v.price).join(',')}" data-sales="${opts.map(v=>Number(v.sale??onSale(p))).join(',')}" data-promotion="${Number(hasSale(p))}" data-keywords="${txt(keywords.join(' '))}" data-meanings="${p.meaning.join(' ')}">
 <div class="piece-picture">
 <a href="${href}" tabindex="-1" aria-hidden="true">${artwork(photo,priority)}</a>${quickSave(p)}</div>
 <div class="piece-text"><span class="piece-meta">${txt(c.name)}<i></i>${txt(get(M,p.meaning[0]).name)}${otherOffer}</span>
 <h3><a href="${href}" data-full-title="${txt(p.originalName||p.name)}">${txt(listingName(p.name))}</a></h3>
 ${priceText(p,choice.price,false,'card',choice.sale)}</div>
 </article>`;
}
const crumb=(arr,last)=>`<nav aria-label="麵包屑" class="crumb shell"><a href="/">首頁</a>${map(arr,([url,name])=>`${I('next')}<a href="${url}">${txt(name)}</a>`)}${I('next')}<span aria-current="page">${txt(last)}</span></nav>`;
const guides=showcase?G.filter(g=>!['orders','changes'].includes(g.id)):G;
const faqRows=list=>map(list,k=>`<details class="fold" id="${k.id}"><summary>${txt(k.name)}${I('plus')}</summary><div>${map(k.text,t=>`<p>${txt(t)}</p>`)}${k.id==='tianpeng-blessing'?textLink(faithPath,'認識天蓬元帥'):''}</div></details>`);
const faq=(list=guides)=>`<div class="faq-list">${faqRows(list)}</div>`;
const contactStrip=(heading='想先聊聊你的心願？',detail='告訴我們你感興趣的款式或服務，讓我們為你介紹。')=>showcase?'':`<section class="inquiry-band">
 <div class="shell"><div><h2>${heading}</h2><p>${detail}</p></div>${contactButton(undefined,'WhatsApp 聯絡我們','btn-gold')}</div></section>`;
const intro=(eyebrow,title,description)=>`<section class="intro shell">${tag(eyebrow)}<h1>${txt(title)}</h1><p>${txt(description)}</p></section>`;

const heroSlide=(slide,i)=>{
 const id=slide.image;
 const wide=map([1440,2060,2560],w=>`/assets/photos/panorama-${id}-${w}.webp ${w}w, `).slice(0,-2);
 const tall=map([740,1140],w=>`/assets/photos/portrait-${id}-${w}.webp ${w}w, `).slice(0,-2);
 const handle=i===0?'h1':'h2';
 const minimal=H.length===1&&id==='mist'&&!slide.cta?.trim();
 const actions=slide.cta?.trim()
  ? `<div class="hero-ctas">${button(slide.to==='/collection/'?'#catalog':slide.to,slide.cta,'btn-gold')}</div>`
  : i===0&&id==='mist' ? `<div class="mist-links">
   <a href="/collection/bracelet/">選購水晶手鏈</a>
   <a href="/services/">了解祈福服務</a>
  </div>` : '';
 return `<article class="hero-slide ${i===0?'is-current':''}" data-slide="${i}" aria-label="第 ${i+1} 張，共 ${H.length} 張" ${i===0?'':'aria-hidden="true" inert'}>
 <picture class="hero-art"><source media="${minimal?'(min-width: 761px), (orientation: portrait)':'(max-width: 550px), (max-width: 760px) and (orientation: portrait)'}" srcset="${tall}" sizes="${minimal?'(min-width:761px) 50vw, 100vw':'100vw'}">
 <img src="/assets/photos/panorama-${id}-1440.webp" srcset="${wide}" sizes="100vw" alt="${txt(slide.alt)}" decoding="async" ${i===0?'fetchpriority="high" loading="eager"':'fetchpriority="low" loading="lazy"'}></picture>
 ${minimal?'<div class="crystal-plate"><img alt="" src="/assets/media/rutile.webp" srcset="/assets/media/rutile-small.webp 800w, /assets/media/rutile.webp 1536w" sizes="(max-width:760px) 100vw, 52vw" decoding="async" fetchpriority="high"></div>':''}
 <div class="hero-shell shell">
 <div class="hero-copy">${minimal?'':`<p class="hero-sign"><i></i><span>${txt(slide.series)}</span><span lang="en">${txt(slide.english)}</span></p>`}
 <${handle} class="hero-title"><span>${txt(slide.headline[0])}</span> <span>${txt(slide.headline[1])}${minimal?'':stamp}</span></${handle}>
 ${minimal?'':`<p class="hero-desc">${txt(slide.line)}</p>`}
 ${actions}
 ${minimal?`<div class="folio" aria-hidden="true" translate="no"><span>YAT NIM</span><i></i><span>HONG KONG</span></div>
 <a class="cover-down" href="#catalog" aria-label="產品系列"><i></i></a>`:''}</div>
 </div></article>`;
}
const carousel=H.length===1?`<section class="hero" aria-label="順願閣精選系列">${heroSlide(H[0],0)}</section>`:`<section class="hero" data-interval="5000" aria-label="順願閣精選系列" aria-describedby="hero-instructions" aria-roledescription="輪播" aria-keyshortcuts="ArrowLeft ArrowRight Space" tabindex="0">
 ${map(H,heroSlide)}
 <p class="sr" id="hero-instructions">拖曳主圖或用左右方向鍵切換系列。輕觸主圖或按空白鍵可暫停或繼續輪播。</p>
 <p class="sr" aria-live="polite" id="slide-status"></p></section>`;
const faithNote=(message=F.summary)=>`<a class="faith-note" href="${faithPath}">${constellation}<span>${txt(message)}</span>${I('next')}</a>`;
const byCover=(a,b)=>Number(hasCover(displaySource(b,preferred(b))))-Number(hasCover(displaySource(a,preferred(a))));
const byFeatured=(a,b)=>Number(Boolean(b.featured))-Number(Boolean(a.featured));
const allPieces=[...products].sort((a,b)=>byCover(a,b)||byFeatured(a,b));
const christmasPicks=allPieces.filter(hasSale);
const categoryPicks=C.map(c=>christmasPicks.find(p=>p.category===c.id)||allPieces.find(p=>p.category===c.id)).filter(Boolean);
const productsPerRow=3;
const homePicks=[...new Set([...categoryPicks,...allPieces])].sort(byCover).slice(0,productsPerRow);
const mobilePicks=allPieces.filter(p=>hasCover(displaySource(p,preferred(p))));
const seriesFilter=`<select id="catalog-series" aria-label="分類"><option value="">所有分類</option>${map(C,c=>`<option value="${c.id}">${txt(c.name)}</option>`)}</select>`;
function catalogueResults(list,overview,saleOnly=false){
 return `<div id="series-results" class="catalog-results">
  <div class="catalog-tools">${overview?'':'<h2>按寓意選物</h2>'}<div class="catalog-fields interactive">
   <label class="catalog-search interactive">${I('search')}<input type="search" maxlength="80" data-catalog-search aria-label="輸入品名或石材" placeholder="輸入品名或石材"></label>
   ${overview?seriesFilter:''}${budgetFilter('catalog-price')}
  </div></div>
 <div class="filterbar interactive"><div class="filters" aria-label="按心願篩選" role="group"><span class="filter-label">${I('tune')}寓意</span>
 <button type="button" data-filter="" aria-pressed="true">全部</button>${map(M,m=>`<button type="button" data-filter="${m.id}" aria-pressed="false">${txt(m.name)}</button>`)}</div><span class="result-count" aria-live="polite">共 ${list.length} 款</span></div>
  <div class="piece-grid">${map(list,(p,i)=>card(p,i<productsPerRow,saleOnly))}</div>
  <div class="catalog-next interactive"><button class="btn btn-plain" data-catalog-more type="button" hidden><span>顯示更多</span> <small translate="no"></small> ${I('down')}</button></div>
 <div class="empty" hidden><p>這個分類暫時沒有符合心願的選物。</p><button type="button" class="text-link" data-reset>清除篩選 ${arr}</button></div>
  <p class="ref-note">每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p></div>`;
}
const wishLinks=`<nav class="wish-row" aria-label="按心願選物">${map(M,m=>`<a href="/collection/?wish=${m.id}" data-wish-link="${txt(m.name)}">${I(m.icon)}<span>${txt(m.name)}</span></a>`)}</nav>`;
const catalogueDoors=`<nav class="series-index" aria-label="選物種類">
 ${map(C,(c,i)=>`<a href="${catUrl(c)}"><span class="series-image"><img src="/assets/media/series-${c.id}.webp" alt="" width="1100" height="660" loading="lazy" decoding="async"></span>
 <span class="series-name"><small translate="no">0${i+1}</small><span>${txt(c.name)}</span>${arr}</span></a>`)}</nav>`;
const categoryTiles=`<section class="shell collection-block section" id="catalog" aria-label="產品系列">
 <div class="section-head"><h2>產品系列</h2><span class="index-label" lang="en" translate="no">Collections</span></div>
 ${catalogueDoors}
 ${wishLinks}
 <div class="home-picks"><div class="piece-grid">${map(homePicks,p=>card(p))}</div>
 <div class="piece-grid mobile-picks"></div>
 <noscript><div class="piece-grid mobile-picks">${map(mobilePicks.slice(0,4),p=>card(p))}</div></noscript>
 <template id="mobile-pool">${map(mobilePicks,p=>card(p))}</template>
 <p class="catalogue-more">${button('/collection/','查看全部商品','btn-plain')}</p></div>
 </section>`;
const homeServices=`<section class="home-service dark" id="rituals" aria-label="祈福服務"><div class="home-service-image">${photo('incense','木桌上的銅香爐升起一縷輕煙','(max-width: 740px) 100vw, 49vw')}</div>
 <div class="home-service-info section">${secTitle('Rituals & Blessings','祈福服務')}
 <p>為隨身物、新居、親友或愛寵，選一份合適的祝福。</p>
 <div class="service-menu">${groupedRituals(S,items=>map(items,s=>`<a href="${serviceUrl(s)}"${isProtection(s)?' class="service-with-hint"':''}><span class="index">${I(s.id==='consecration'?'censer':s.icon)}</span><span>${txt(s.name)}</span><small>${txt(isProtection(s)?s.short:s.focus)}</small>${arr}</a>`))}</div>
 ${textLink('/services/',showcase?'了解服務與準備事項':'了解服務與預約安排')}</div></section>`;
const homeStory=`<section class="home-story"><div class="shell story-inner"><div>${tag('Our Faith')}
 <h2>天蓬元帥的庇佑</h2><p>${txt(F.home)}</p>${textLink(faithPath,'認識天蓬元帥')}</div>
 <div class="story-image">${photo('hands','手心捧著三條紅、金手鏈','(max-width: 760px) 94vw, 49vw')}</div></div></section>`;
const stylingNote='<p class="styling-note">配搭圖僅供參考，實物色澤和比例或有不同。</p>';
function stylingPhoto(p){
 const file='/assets/media/styling-'+p.id+'.webp';
 return has(file)?file:previewImage(p);
}
function pairingCard(example,preview=false){
 const pieces=example.products.map(id=>get(P,id));
 const category=get(O,example.occasion);
 const photos=`<div class="pair-images">${map(pieces,p=>`<img src="${stylingPhoto(p)}" alt="${txt(p.name)}" width="640" height="800" loading="lazy" decoding="async">`)}</div>`;
 if(preview){
 const portrait='/assets/media/look-'+example.id+'.webp';
 return `<article class="pair-card">
 <a class="pair-link" href="${exampleUrl(example)}">
 ${has(portrait)?`<img class="pair-portrait" src="${portrait}" alt="" width="1024" height="1280" loading="lazy" decoding="async">`:photos}
 <div class="pair-caption"><p class="occasion-label">${txt(category.name)}</p><h3>${txt(example.name)}${arr}</h3>
 <p class="pair-short">${txt(example.short)}</p></div></a></article>`;
 }
 return `<article class="pair-card" id="${example.id}" data-occasion="${category.id}">
 ${photos}
 <div class="pair-content"><p class="occasion-label">${txt(category.name)}</p>
 <h3>${txt(example.name)}</h3>
 <p class="pair-short">${txt(example.short)}</p>
 <p class="pair-detail">${txt(example.detail)}</p><ul class="pair-pieces" aria-label="配搭選物">${map(pieces,p=>`<li><a href="${productUrl(p)}">${txt(p.name)}${I('next')}</a></li>`)}</ul>
 </div></article>`;
}
const showExamples=!catalog.reviews?.length;
const reviews=(showExamples?catalog.reviewExamples:catalog.reviews)||[];
function reviewScore(value){
 if(value==null)return '';
 if(!Number.isInteger(value)||value<1||value>5)throw Error('Invalid review rating');
 return `<span class="review-score" role="img" aria-label="${value} / 5" translate="no">${map([1,2,3,4,5],n=>I('star',n<=value?'star-filled':'star-outline'))}</span>`;
}
const reviewDialog=`
<dialog id="review-form" aria-label="寫評價">
 <form method="dialog" autocomplete="off">
  ${closeBtn()}
  <fieldset>
   <legend>評分</legend>
   <div class="review-stars">${map([1,2,3,4,5],rating=>`<label><input type="radio" name="rating" value="${rating}" aria-label="${rating} / 5" required>${I('star')}</label>`)}</div>
  </fieldset>
  <div class="review-field"><label for="review-text">留言</label><span id="review-length" translate="no">0 / 300</span></div>
  <textarea id="review-text" rows="4" maxlength="300" required aria-describedby="review-length" dir="auto"></textarea>
  <label class="review-consent"><input type="checkbox" id="review-share"><span>同意店方審閱後匿名刊登我的評分和留言</span></label>
  <button type="submit" class="btn btn-solid">${I('contact')}<span>前往 WhatsApp</span></button>
  <p>請在 WhatsApp 對話中確認並送出。</p>
 </form>
</dialog>`;
const homeReviews=reviews.length?`<section class="shell home-reviews" id="reviews" aria-label="客戶評價" data-nosnippet>
 <div class="review-title">客戶評價</div>
 <div class="review-inner">
  <div class="review-rail" id="review-rail" tabindex="0" role="group" aria-label="客戶評價">
   ${map(reviews,({text,rating,alias,exampleRating})=>{
    if(typeof text!=='string'||!text.trim()||(showExamples?rating!=null:exampleRating!=null))throw Error('Invalid review');
    return `<figure class="review-entry">
     <figcaption>${alias?`<span translate="no">${txt(alias)}</span>`:'<span>匿名</span>'}${reviewScore(showExamples?exampleRating:rating)}</figcaption>
     <span class="review-mark" aria-hidden="true">“</span>
     <blockquote lang="yue-Hant-HK" translate="no"><p dir="auto">${txt(text)}</p></blockquote>
    </figure>`;
   })}
  </div>
  ${showExamples?'<div class="review-note">留言與星級僅供示例</div>':''}
 </div>
</section>`:'';
const homeExamples=E.length?`<section class="home-examples" aria-labelledby="home-example-heading"><div class="shell">
 <div class="section-head"><div class="section-title"><p class="micro" lang="en">Pairing Notes</p><h2 id="home-example-heading">產品配搭</h2></div>${textLink('/examples/','看全部配搭')}</div>
 ${stylingNote}</div>
 <div class="shell pair-grid pair-preview">${map(O.map(o=>E.find(e=>e.occasion===o.id)).filter(Boolean),e=>pairingCard(e,true))}</div>
 </section>`:'';
const kindness=get(G,'karma-and-kindness');
const practiceNote=`<section class="shell practice-note" id="${kindness.id}" aria-labelledby="practice-title">
 <div>${tag('Everyday Kindness')}<h2 id="practice-title">${txt(kindness.name)}</h2></div>
 <div>${map(kindness.text,t=>`<p class="prose">${txt(t)}</p>`)}</div></section>`;
const homeQuestions=`<section class="shell section faq-home"><div>${secTitle('First Visit','初次結緣') }${textLink('/guide/','閱讀結緣指南')}</div>${faq(['blessing-and-ritual','karma-and-kindness',showcase?'layering':'orders','size','amulet','safety'].map(id=>get(G,id)).filter(Boolean))}</section>`;
page('/','','/',carousel+(christmasIds.size?christmasBanner('/'):'')+categoryTiles+homeReviews+homeServices+homeExamples+homeStory+homeQuestions+contactStrip(),{home:true,json:{'@type':'Organization',name:B.name,alternateName:B.english,telephone:'+'+B.whatsapp,email:B.email,description:siteDescription,...(base?{url:base+'/'}:{})}});
if(christmasPicks.length){
 page(salePath,'聖誕禮遇','/collection/',
  crumb([['/collection/','產品系列']],'聖誕禮遇')+
  `<section id="catalog" class="shell catalogue" data-series-browser>
   <div class="sale-heading"><h1>${snowflake}<span>聖誕禮遇</span></h1>${textLink('/collection/','查看全部商品')}</div>
   ${catalogueResults(christmasPicks,true,true)}
  </section>`,{kind:'browse christmas',description:'精選商品 9 折 · 首單免運費'});
}
const categoryTabs=(cur)=>`<nav class="tabs" aria-label="選物種類">
 ${shopLink(cur,'/collection/','產品總覽') }${map(C,c=>shopLink(cur,catUrl(c),txt(c.name)))}</nav>`;
for(const c of [null,...C]){
 const path=c?catUrl(c):'/collection/',here=c?.name||'產品系列';
 const list=c?allPieces.filter(p=>p.category===c.id):allPieces;
 const desc=c?.intro||'按心願或材質尋找喜歡的款式。';
 page(path,here,'/collection/',
 crumb(c?[['/collection/','產品系列']]:[],here)+intro(c?.english||'Collections',here,desc)+
 `<section id="catalog" class="shell catalogue"${c?'':' data-series-browser'}>${c?categoryTabs(path):`<noscript>${categoryTabs(path)}</noscript>`}
 ${c?faithNote():''}
 ${catalogueResults(list,!c)}
 ${c?'':faithNote()}
 <p class="catalogue-more">${textLink('/examples/','按場合看配搭範例')}</p>
 </section>`+contactStrip('想看看實物細節？','告訴我們款式名稱，先了解實物顏色、大小及結緣價。'),
 {kind:'browse',description:desc});
}
const similar=(p)=>[...products.filter(q=>q.id!==p.id&&q.category===p.category),...products.filter(q=>q.category!==p.category&&q.meaning.includes(p.meaning[0]))].sort(byCover).slice(0,productsPerRow);
const photoStep=(by,cls)=>`<button type="button" class="${cls}" data-photo-step="${by}" aria-label="${by<0?'上一張圖片':'下一張圖片'}">${I(by<0?'previous':'next')}</button>`;
function productPage(p,alias){
 const c=get(C,p.category),canonical=productUrl(p),path=alias?productUrl(alias):canonical;
 const option=(alias&&p.variants.find(v=>v.sku===alias.id))||preferred(p);
 const item=displaySource(p,option);
 const msg=`你好，想查詢「${p.name}」的規格、實物相及供應，謝謝。`;
 const appearances=E.filter(e=>e.products.some(id=>p.id===id||groupById.get(id)===p));
 const itemBody=`<section class="product-shell shell"><div class="gallery" data-product-gallery="${txt(item.code)}" data-item-name="${txt(p.name)}"${p.members?' data-variant-gallery':''}>
 ${artwork(item,true,true)}<template><button class="large-image js-zoom" type="button" aria-label="放大${txt(p.name)}圖片" aria-haspopup="dialog"><img class="main-photo" alt="${txt(p.name)}"><span class="zoom-icon interactive">${I('zoom')}</span></button>
 <div class="gallery-controls" role="group" aria-label="產品相片">${photoStep(-1,'gallery-step')}
 <div class="thumbs interactive"></div>${photoStep(1,'gallery-step')}</div></template>
 ${quickSave(p)}
 </div>
 <div class="product-summary">
 <nav aria-label="麵包屑" class="crumb"><a href="/">首頁</a>${I('next')}<a href="/collection/">產品系列</a>${I('next')}<a href="${catUrl(c)}">${txt(c.name)}</a></nav>
 <h1 data-full-title="${txt(p.originalName||p.name)}">${txt(p.name)}</h1>
 <p class="product-en" lang="en">${txt(p.english)}</p>
 ${p.variants.length===1&&p.size&&!p.name.includes(p.size)?`<p class="product-size">${txt(p.size)}</p>`:''}
 <div class="ask-line">${priceText(p,option.price,p.variants.length>1,'detail',option.sale,Boolean(p.members))}<a href="/guide/#${txt(c.guide)}">${I('guide')}${txt(c.guideText)}</a></div>
 ${p.members?'':`<p class="prose">${txt(p.description)}</p>`}
 ${purchase(p,option)}
 ${p.members?`<p class="prose">${txt(p.description)}</p>`:''}
 <div class="prod-buy"><a data-variant-contact href="${whatsapp}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer">${I('contact')}<span>WhatsApp 查詢</span></a>${showcase?'':`<button type="button" class="btn btn-border interactive" data-add="${p.id}" data-item-name="${txt(p.name)}" aria-pressed="false">${I(savedIcon)}${I('tick')}<span data-add-label>加入清單</span></button>`}</div>
 ${givingNote}
 <div class="faq-list">
 <details class="fold" id="piece-details"><summary>詳細資料${I('plus')}</summary><div>
 <dl class="facts">${map(item.facts.filter(([name])=>name!=='款式編號'),([name,val])=>`<div><dt>${txt(name)}</dt><dd${name==='規格'?' data-current-size':''}>${txt(val)}</dd></div>`)}</dl>
 <div class="meanings">${map(p.meaning,id=>`<a href="/collection/?wish=${id}" data-wish-link="${txt(get(M,id).name)}">${I(get(M,id).icon)}${txt(get(M,id).name)}</a>`)}</div>
 <p class="fineprint"><span>部分圖片為合成示意，實物的色澤、排列及比例或有不同。</span><br>每款飾物的寓意源自文化習俗，實際色澤、尺寸及供應請先查詢。</p>
 </div></details>
 ${faqRows([{id:'piece-care',name:c.id==='fragrance'?'使用及保存':'佩戴及保養',text:[p.care]},get(G,c.id==='amulet'?'amulet-symbols':'blessing-and-ritual'),kindness,...(!showcase?[{id:'arrangement',name:'結緣及交收安排',text:get(G,'orders').text}]:[])])}
 </div>
 <a href="${faithPath}" class="product-blessing">${constellation}<span><strong>${faithName}的庇佑與力量</strong><span>${txt(p.blessing||c.blessing)}</span></span>${I('next')}</a>
 ${appearances.length?`<div class="paired-with"><h2>這款的配搭範例</h2>${map(appearances,e=>textLink(exampleUrl(e),e.name))}</div>`:''}
 </div></section>
 <dialog id="purchase-dialog" aria-labelledby="purchase-title" aria-describedby="purchase-gate-message">
  <div class="dialog-body">
   <div class="dialog-title"><h2 id="purchase-title">加入購物車</h2>${closeBtn()}</div>
   ${memberGate('purchase')}
  </div>
 </dialog>
 <dialog class="lightbox" id="zoom" aria-label="${txt(p.name)}大圖"><div class="zoom-inner">
 <button type="button" class="zoom-frame" aria-pressed="false" aria-label="放大${txt(p.name)}圖片"><img draggable="false" alt="${txt(p.name)}"></button>
 <div class="zoom-controls" role="group" aria-label="產品相片">${photoStep(-1,'zoom-step')}${closeBtn('關閉大圖')}${photoStep(1,'zoom-step')}</div>
 <span class="sr" id="image-count" aria-live="polite"></span></div></dialog>
 <section class="section shell related">${secTitle('You May Also Like','也許你會喜歡')}<div class="piece-grid">${map(similar(p),q=>card(q))}</div></section>`;
 page(path,p.name,'/collection/',itemBody,{description:p.description+F.summary,image:'',kind:'product-page',noindex:Boolean(alias),canonical});
}
for(const p of products){
 productPage(p);
 for(const alias of p.members||[])if(alias.id!==p.id)productPage(p,alias);
}

const exampleCaseLinks=items=>items.flatMap(s=>(s.examples||[]).map((c,i)=>`<article class="example-service">
 <span class="motif">${I(s.icon)}</span><p>${txt(s.name)}</p><h3>${txt(c.name)}</h3><p>${txt(c.situation)}</p>
 ${textLink(serviceUrl(s)+'#ritual-example-'+(i+1),'看流程範例')}</article>`));
const ritualExamples=groupedRituals(S,items=>{
 const links=exampleCaseLinks(items);
 return links.length?`<div class="example-service-grid">${links.join('')}</div>`:'';
});
page('/examples/','配搭範例','/examples/',
 crumb([],'配搭範例')+
 intro('Pairing Notes','配搭靈感','清晨出門、重逢送禮，從這些日常片刻，挑一份合心意的配搭。')+
 `<section class="shell example-catalogue" id="pairings" aria-labelledby="pairing-heading">
 <div class="section-head">${secTitle('Daily Life','生活配搭')}${ritualExamples?textLink('#ritual-scenes','看祈福範例'):''}</div>
 <h2 class="sr" id="pairing-heading">按場合瀏覽配搭</h2>
 <div class="filterbar interactive"><div class="filters" role="group" aria-label="按場合篩選"><span class="filter-label">${I('tune')}場合</span><button type="button" data-occasion-filter="" aria-pressed="true">全部</button>
 ${map(O,o=>`<button type="button" data-occasion-filter="${o.id}" aria-pressed="false">${txt(o.name)}</button>`)}</div><span class="result-count" data-pair-count aria-live="polite">共 ${E.length} 組</span></div>
 ${stylingNote}
 <div class="pair-grid">${map(E,e=>pairingCard(e))}</div>
 <p class="ref-note">選物的寓意及用法按個人喜好與信仰選擇。</p></section>
 ${ritualExamples?`<section class="process section" id="ritual-scenes"><div class="shell">${secTitle('Ritual in Daily Life','祈福情境範例')}${ritualExamples}</div></section>`:''}`,
 {description:'探索水晶手鏈、碎石與瓶飾、手繩與腳鏈的生活配搭，並閱讀順願閣的祈福情境範例。',kind:'examples-page'});

const servicesNav=groupedRituals(S,items=>`<div class="ritual-cards">${map(items,s=>`<article class="ritual-card">
 <a class="service-choice" href="${serviceUrl(s)}">
 <div class="ritual-img">${ritualArt(s)}</div>
 <div class="ritual-body">
 <p class="micro" lang="en">${txt(s.english)}</p><h2>${txt(s.name)}</h2>
 <p${isProtection(s)?' class="ritual-summary"':''}>${txt(s.short)}</p><span class="service-more">了解服務${arr}</span></div></a></article>`)}</div>`,'protection');
const serviceMenu=(active)=>`<nav class="ritual-tabs" aria-label="祈福服務分類">${groupedRituals(S,items=>map(items,s=>shopLink(active,serviceUrl(s),txt(s.name))))}</nav>`;
const serviceIntro=`<section class="ritual-heading">
 <div class="shell">${tag('Rituals & Blessings')}<h1>祈福服務</h1>
 <p>為珍藏的飾物、新居、親友或愛寵祈安，先了解各項儀式的意義與準備。</p>
 ${photo('incense','','(max-width:760px) 100vw, 50vw','chapter-photo',true)}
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
 </div></section>`+practiceNote+contactStrip('想了解合適的祈福安排？','歡迎先問清楚時間、方式與費用。'),{kind:'services-page',image:'incense',description:'認識順願閣的物品開光、淨宅祈安、安康祈福、寵物法事、驅邪化煞、驅邪鎮宅及驅邪收驚，查看儀式內容、準備事項與具體情境。'});
for(const s of S){
 const msg='你好，'+s.ask;
 page(serviceUrl(s),s.name,'/services/',crumb([['/services/','祈福服務']],s.name)+`<section class="shell ritual-detail">
 <div class="ritual-panel dark"><div class="ritual-portrait">${ritualArt(s)}</div>
 <div class="ritual-panel-copy">${tag('Rituals & Blessings')}<p>${txt(s.context)}</p></div>${serviceMenu(serviceUrl(s))}</div>
 <div class="ritual-text">${tag(s.english)}<h1>${txt(s.name)}</h1><p class="lead${isProtection(s)?' ritual-summary':''}">${txt(s.short)}</p><p class="prose">${txt(showcase?(s.overview||s.description):s.description)}</p>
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
 ${groupedRituals(S.filter(x=>x.id!==s.id),items=>`<div class="ritual-links">${map(items,x=>`<a href="${serviceUrl(x)}"><span class="motif">${I(x.icon)}</span><span><strong>${txt(x.name)}</strong><small${isProtection(x)?' class="ritual-summary"':''}>${txt(x.short)}</small></span>${arr}</a>`)}</div>`)}</section>`,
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
 <div class="faith-grid">${map(C,c=>`<a href="${catUrl(c)}" class="faith-piece"><span class="faith-series"><img src="/assets/media/series-${c.id}.webp" alt="" loading="lazy"></span>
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
 <div class="about-links">${textLink(faithPath,'認識天蓬元帥')}${textLink('/collection/','探索產品系列')}</div></div><figure>${photo('offering','雙掌奉持三條手鏈','(max-width: 790px) 94vw, 48vw','',true)}<figcaption>一念・隨身 <span lang="en">YAT NIM</span></figcaption></figure></section>`+contactStrip(),{kind:'about-page'});
const guideTabs=`<nav class="guide-nav" aria-label="結緣指南章節">
 <a href="#tianpeng-blessing">天蓬元帥庇佑</a><a href="#blessing-and-ritual">庇佑與開光</a><a href="#karma-and-kindness">行善與積德</a><a href="#amulet-symbols">佛牌圖案</a>
 <a href="#size">量度手圍</a><a href="#care">水晶保養</a><a href="#fragrance">香水試香</a><a href="#amulet">佛牌供請</a><a href="#stone-variation">分辨晶珠紋理</a><a href="#layering">產品配搭</a>${showcase?'':'<a href="#orders">查詢及交收</a>'}<a href="#safety">祈福須知</a></nav>`;
page('/guide/','結緣指南','/guide/',crumb([],'結緣指南')+intro('The Guide','結緣指南','認識天蓬元帥的庇佑，了解產品挑選、日常保養與祈福儀式。')+
 `<section class="shell section guide-layout"><aside>${guideTabs}</aside><div>${faq()}</div></section>`+contactStrip('想請我們幫忙挑選？','告訴我們你的手圍、喜歡的香調，或想送出的祝願。'),{kind:'guide-page'});
page(auctionPath,'拍賣',auctionPath,
 crumb([],'拍賣')+intro('Auction','拍賣','在這裡查看順願閣的拍品、開拍時間及競投安排。')+
 `<section class="shell section auction-section" aria-labelledby="auction-lots">
  <div class="auction-still">${photo('altar','','(max-width:760px) 100vw, 50vw','',true)}</div>
  <div class="auction-notice">
   <p class="micro" lang="en">Auction lots</p>
   <h2 id="auction-lots">目前沒有開放競投的拍品</h2>
   <p>拍品上架後，會在這裡公布起拍價、截標時間及出價方式。</p>
   ${contactButton('你好，想查詢順願閣拍賣安排（拍賣專頁）。','WhatsApp 查詢拍賣','btn-border')}
  </div>
 </section>`,{kind:'auction-page',description:'查看順願閣拍品、起拍價及競投安排，或透過 WhatsApp 查詢拍賣。'});
page('/contact/','聯絡我們','/contact/',crumb([],'聯絡我們')+intro('Contact','聯絡我們','歡迎透過電郵或 WhatsApp 聯絡順願閣。')+
 `<section class="shell section direct-contact">${sideContact()}<div>${showcase?`<h2>認識順願閣</h2><p class="prose">對手鏈、香調或民俗有疑問？結緣指南整理了常見問題，你也可以將想了解的款式名稱或文章傳給我們。</p>
 <p class="catalogue-more">${textLink('/guide/','閱讀結緣指南')}${textLink('/examples/','看生活配搭')}</p>`:`<h2>查詢時可以告訴我們</h2>
 <dl><dt>產品查詢</dt><dd>告訴我們款式名稱，或從「結緣清單」一次查詢多款。若要挑選手鏈，可附上手圍。</dd>
 <dt>祈福預約</dt><dd>說明想了解的服務與大概日期。毋須在首次聯絡時傳送完整地址、身份資料或病歷。</dd>
 <dt>跟進安排</dt><dd>如已聯絡過，請回到原有 WhatsApp 對話補充資料，方便跟進。</dd></dl>
 ${textLink('/guide/','查看常見問題')}`}</div></section>`,{kind:'contact-page'});

const memberDashboard=`<section class="shell member-dashboard" id="member-dashboard" hidden>
 <div class="member-overview">
 <div class="member-title"><span class="motif">${I('user')}</span><div><p id="member-role">本機會員</p><h2 id="member-display-name" tabindex="-1"></h2></div></div>
 <div class="member-overview-actions"><button class="btn btn-border" type="button" data-open="bag">${I(savedIcon)}${savedLabel}<span id="member-saved-total"></span></button>
 <button class="btn btn-border" id="member-signout" type="button">登出</button></div></div>
 <div id="member-tools" hidden>
  <div class="member-tabs" role="tablist" aria-label="管理員後台">
   <button type="button" role="tab" id="supply-tab" aria-selected="true" aria-controls="member-supply" translate="no">淘寶採購</button>
   <button type="button" role="tab" id="activity-tab" aria-selected="false" aria-controls="member-activity" tabindex="-1">活動紀錄</button>
  </div>
  <div role="tabpanel" id="member-supply" aria-labelledby="supply-tab"></div>
  <div role="tabpanel" id="member-activity" aria-labelledby="activity-tab" hidden><div id="member-admin" hidden></div></div>
 </div></section>`;
page('/members/','會員中心','/members/','<h1 class="member-heading-title">會員中心</h1>'+
 `<p class="shell member-start-status" id="member-start-status" role="status">正在開啟本機會員中心…</p>
 <noscript><p class="shell member-start-status">請啟用 JavaScript，以使用會員中心。</p></noscript>`+
 memberAccess+memberDashboard,{kind:'member-page',noindex:true,
 description:'重訪心儀選物，整理收藏清單。'});

page('/privacy/','私隱政策','',crumb([],'私隱政策')+intro('Privacy','私隱政策','這一頁說明順願閣網站如何處理'+savedLabel+'及聯絡資料。')+
 `<section class="shell section policy"><div>
 <h2>網站瀏覽與${savedLabel}</h2><p>網站可直接瀏覽。${savedLabel}存放於你正在使用的瀏覽器，可逐件移除，或清除瀏覽器的網站資料。</p>
 <p>瀏覽器會記住你選擇的顯示語言。你可隨時在頁頂更改，或清除瀏覽器的網站資料以重設。</p>
 <h2>匯率</h2><p>瀏覽產品價格時，瀏覽器會向 Coinbase 或 Frankfurter 查詢參考匯率，並在本機保存最近報價。服務商會收到連線的 IP 地址，查詢不會傳送會員或收藏資料。</p>
 <h2 id="member-privacy">會員資料</h2><p>會員使用自選暱稱及密碼。收藏和購物車加密保存在目前的瀏覽器，不會自動同步至其他裝置。</p>
 <p>一般會員不會再記錄新的網站活動。舊有紀錄仍保存在原本的瀏覽器，管理員無法透過後台查閱其他會員的資料。</p>
 <p>清除網站資料會移除本機會員及收藏。密碼無法重設，在共用裝置用畢後請登出。</p>
 <h2>WhatsApp 聯絡</h2><p>在聯絡頁選擇「開啟 WhatsApp」可發送訊息。順願閣會用你主動提供的聯絡資料回覆查詢。請勿提供病歷、身份證明或其他無關的個人資料。</p>
 <h2>購物車及結帳</h2><p>購物車隨本機會員資料加密保存。選擇前往 WhatsApp 確認訂單時，會把購物車清單及你填寫的電郵或電話交由 WhatsApp 處理。網站不會儲存這些聯絡資料，也不會收取款項。請勿填寫信用卡資料。</p>
 <p>WhatsApp 依其<a href="https://www.whatsapp.com/legal/privacy-policy" rel="noopener">私隱政策</a>處理資料。${showcase?'網站由 GitHub Pages 託管，可查閱<a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener">GitHub 私隱聲明</a>。':'託管平台可能會處理網站運作與安全所需的記錄。'}</p>
 <h2>查閱及更正資料</h2><p>如對資料用途有疑問，或希望查閱、更正曾提供予本店的資料，可使用以下聯絡方式提出。</p>
 ${button('/contact/','聯絡順願閣')}</div></section>`,{kind:'policy-page'});
const essentials=[
 ['oils','Essential Oils','精油','想挑一款喜歡的香氣？歡迎查詢可選香調、容量及使用方法。','M51 19h26v24H51z M54 43v10c-11 4-17 11-17 20v26a8 8 0 0 0 8 8h38a8 8 0 0 0 8-8V73c0-9-6-16-17-20V43 M37 73h54 M37 95h54 M64 78c-7 7-7 12 0 12s7-5 0-12z'],
 ['soaps','Bar Soaps','香皂','為日常洗沐挑一塊香皂。可先了解香味、成分及重量。','M24 77V64c0-10 17-18 40-18s40 8 40 18v13c0 11-17 19-40 19s-40-8-40-19z M24 64c0 10 17 18 40 18s40-8 40-18 M50 63c7-5 21-5 28 0 M91 30a6 6 0 1 0 0-12 6 6 0 0 0 0 12z M72 39a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'],
 ['sets','Gift Sets','禮盒套裝','想送禮或一起選購精油和香皂？歡迎查詢可選搭配及套裝內容。','M28 44h72v16H28z M34 60v44h60V60 M64 44v60 M64 44c-22 0-31-5-29-14 3-12 23-6 29 14z M64 44c22 0 31-5 29-14-3-12-23-6-29 14z']
];
page(essentialsPath,essentialsName,essentialsPath,`<section class="essentials-hero">
 <div class="shell"><p class="micro" lang="en">SHUN YUEN KOK · ESSENTIALS</p><h1>順願閣自家品牌</h1><p>從日常洗沐到送禮，選一款自己喜歡的香氣。探索順願閣的精油、香皂與禮盒套裝。</p></div>
 </section><section class="shell essentials-shop" aria-labelledby="essentials-title">
 <h2 id="essentials-title">選購系列</h2>
 <div class="essentials-grid">${map(essentials,([id,en,name,copy,art])=>`<article class="essentials-card" id="${id}">
 <div class="essentials-art"><svg aria-hidden="true" viewBox="0 0 128 128" width="128" height="128" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="64" cy="64" r="62" opacity=".28"/><path d="${art}"/></svg></div>
 <div class="essentials-copy"><p class="micro" lang="en">${en}</p><h3>${name}</h3><p>${copy}</p>
 ${contactButton('你好，我想查詢順願閣自家品牌（'+name+'）的款式、價錢及供應。','查詢'+name,'btn-border')}</div>
 </article>`)}</div>
 <p class="essentials-note">選好想了解的系列後，可透過 WhatsApp 確認款式、售價、供應及送貨安排。</p>
 </section>`,{description:'選購順願閣自家品牌精油、香皂及禮盒套裝，透過 WhatsApp 查詢款式、售價及供應。',kind:'essentials-page'});

page('404.html','找不到頁面','',`<section class="shell missing"><div>${lotus}${tag('404')}<h1>找不到這一頁</h1><p>連結可能已更改。你可以返回首頁，或瀏覽產品系列。</p><div>${button('/','返回首頁')}${button('/collection/','產品系列','btn-border')}</div></div></section>`,{noindex:true,kind:'not-found'});
const searchIndex=[
 {id:'auction',title:'拍賣',type:'拍賣',to:auctionPath,short:'查看拍品及競投安排。',terms:['拍賣 拍卖 競投 出價 Auction bid']},
 {id:'tianpeng',title:F.name,type:'本閣信仰',to:faithPath,short:F.summary,img:'/assets/icons/northern-dipper.svg',terms:[F.tradition,F.belief,'天蓬 天篷 天蓬元帅 北極四聖 護法神 天蓬大元帥 保佑 庇佑 加持 由來 信仰 Tianpeng']},
 ...mapItems(products,p=>{
   const choice=preferred(p),photo=displaySource(p,choice);
   return {id:p.id,category:p.category,wishes:p.meaning,type:get(C,p.category).name,title:p.name,
     fullTitle:p.originalName,listingTitle:listingName(p.name),to:productUrl(p),short:p.members?p.materials:p.short,
     art:isArt(p),img:previewImage(photo),photo:photo.id,currency:p.currency,variants:p.variants,
     sale:p.members?undefined:onSale(p)||undefined,
     terms:[...(hasSale(p)?['聖誕 圣诞 Christmas 9折 九折']:[]),p.english,p.materialsEnglish,p.code,p.blessing,
       '天蓬元帥庇佑 產品系列',...p.facts.flat(),...(p.members||[]).flatMap(v=>[v.id,v.code,v.name,v.english,v.size]),
       ...p.meaning.map(id=>get(M,id).name),get(C,p.category).english,p.category==='bracelet'?'手串 開光加持 水晶手鍊':'' ,
       p.category==='fragrance'?'香氛 淡香精 香味':'' ]};
 }),
 ...mapItems(S,s=>({id:s.id,title:s.name,type:'祈福服務',group:s.group,to:serviceUrl(s),short:s.short,img:'/assets/icons/'+s.id+'.svg',terms:[s.english,s.focus,s.context,...(isProtection(s)?['驅邪服務']:[]),showcase?(s.overview||s.short):s.description,...(s.keywords||[])]})),
 ...mapItems(E,e=>({id:e.id,title:e.name,type:'配搭範例',to:exampleUrl(e),short:e.short,img:stylingPhoto(get(P,e.products[0])),terms:[get(O,e.occasion).name,e.detail,...e.products.map(id=>get(P,id).name)]})),
 ...S.flatMap(s=>(s.examples||[]).map((c,i)=>({id:s.id+'-case-'+(i+1),title:c.name,type:'祈福情境',group:s.group,to:serviceUrl(s)+'#ritual-example-'+(i+1),short:c.situation,img:'/assets/icons/'+s.id+'.svg',terms:[s.name,s.english,...c.steps]}))),
 ...mapItems(guides,g=>({id:g.id,title:g.name,type:'結緣指南',to:'/guide/#'+g.id,short:g.text[0],terms:g===kindness?[...g.text,'行善與積德 做好事 靈驗 不灵 业障 kindness good deeds']:g.text}))
];
function mapItems(list,fn){return list.map(fn)}
write('assets/search-index.json',JSON.stringify(searchIndex));
write('assets/scripts/product-groups.js','window.shopProductGroups='+JSON.stringify(
 Object.fromEntries(groups.flatMap(g=>g.members.map(p=>[p.id,g.id]))))+';');
write('robots.txt','User-agent: *\nAllow: /\n'+(base?'Sitemap: '+base+'/sitemap.xml\n':''));
if(base)write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+map(urls,u=>'<url><loc>'+base+u+'</loc></url>')+'</urlset>\n');
write('assets/icons/lotus.svg',lotus.replace('class="emblem"','xmlns="http://www.w3.org/2000/svg"').replaceAll('currentColor','#bd9153').replace('viewBox="0 0 68 66"','viewBox="-8 -9 84 84"') .replace(' <path',' <rect width="84" height="84" x="-8" y="-9" rx="15" fill="#18120e" stroke="none"/><path'));
return urls;
}
