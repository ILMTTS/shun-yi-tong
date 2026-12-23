'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const fmt=n=>n.toLocaleString('en-US');
const norm=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[鍊链練]/g,'鏈').replace(/手镯/g,'手鐲').replace(/\s+/g,'');
const local=p=>'images/'+p[0].slice(0,2)+'/'+p[0]+'.jpg';
const cost=(x,n)=>(x.ccy==='TWD'?'NT$':'HK$')+fmt(n);
const isCourse=x=>x.group==='香水體驗';
const source=(url,text,cls='')=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" class="'+cls+'">'+text+'</a>';
let store='',group='',rows=[],limit=0,current=null,page=0,opened=false;
const grid=$('grid'),dialog=$('viewer');
if(typeof CATALOG==='undefined'){$('loading').textContent='資料暫時未載入，請重新整理。';throw new Error('Catalog data unavailable')}
const byKey=new Map(CATALOG.map(x=>[x.key,x]));
const stores=['楓燧堂','玄之水晶','日月居','咕咕好運'];
const groups=['手鏈','手串','手鐲','水晶','佛牌','精油','香水體驗'];
for(const x of CATALOG){
 x.terms=norm([x.name,x.key,x.store,x.group,x.sub,x.size,x.note,...x.vs.map(a=>a[0])].join(' '));
 x.offered=Math.min(...x.vs.filter(v=>v[3]).map(v=>v[1]));
 x.event=isCourse(x);
}
function price(x){
 if(x.event)return x.key==='FC-0024'?'HK$760／兩位起':'HK$798／位';
 return cost(x,x.low)+(x.high!==x.low?' 起':'')+(x.was?'<del class="old">'+cost(x,x.was)+'</del>':'');
}
function tabs(id,list,all,selected,action){
 const t=$(id);t.innerHTML='';
 for(const a of ['',...list]){
  const btn=document.createElement('button');btn.textContent=a||all;
  btn.setAttribute('aria-pressed',String(selected===a));btn.onclick=()=>{action(a);filter();};t.append(btn);
 }
}
function sync(){
 tabs('stores',stores,'全部店舖',store,v=>store=v);
 tabs('groups',groups,'全部商品',group,v=>group=v);
}
function append(){
 const start=limit;limit=Math.min(limit+36,rows.length);
 let markup='';
 for(let i=start;i<limit;i++){
  const x=rows[i];
  const tag=x.status==='可選購'?'':'<span class="stock">'+esc(x.status)+'</span>';
  markup+='<button class="card" data-key="'+esc(x.key)+'" aria-label="'+esc(x.store+' '+x.name+' 查看詳情')+'"><span class="photo"><img '+(i>=8?'loading="lazy" ':'')+'decoding="async" src="'+local(x.photos[0])+'" data-remote="'+esc(x.img||x.photos[0][1])+'" width="180" height="180" alt="'+esc(x.name)+'">'+tag+(x.photos.length>1?'<span class="count">'+x.photos.length+' 張</span>':'')+'</span><span class="info"><span class="from"><span>'+esc(x.store)+'</span><span>'+esc(x.group)+'</span></span><strong>'+esc(x.name)+'</strong><span class="price">'+price(x)+'</span></span></button>';
 }
 grid.insertAdjacentHTML('beforeend',markup);
 $('more').hidden=limit>=rows.length;
 $('more').textContent='載入更多（'+fmt(limit)+' / '+fmt(rows.length)+'）';
}
function filter(){
 sync();
 const text=$('search').value.trim().split(/\s+/).map(norm).filter(Boolean),stock=$('stock').value,sort=$('sort').value;
 const perfume=group==='香水體驗'||(!group&&text.some(v=>v.includes('香水')||v.includes('調香')));
 rows=CATALOG.filter(x=>(!store||x.store===store)&&(!group||group===x.group)&&(perfume||!x.event)&&(!stock||(stock==='in'?x.status!=='已售罄':stock===x.status))&&text.every(t=>x.terms.includes(t)));
 const key=x=>stock==='in'?x.offered:x.low;
 if(sort==='asc'||sort==='desc')rows.sort((a,b)=>a.ccy.localeCompare(b.ccy)||(key(a)-key(b))*(sort==='asc'?1:-1));
 else if(sort==='pics')rows.sort((a,b)=>b.photos.length-a.photos.length);
 else if(!store){
  const bins=stores.map(s=>rows.filter(x=>x.store===s)), mix=[];
  for(let i=0;mix.length<rows.length;i++)for(const b of bins)if(b[i])mix.push(b[i]);rows=mix;
 }
 $('loading').hidden=true;
 $('result').innerHTML='<b>'+fmt(rows.length)+'</b> '+(perfume?'項結果':'款商品')+'　'+(store||'四間店舖');
 const note=perfume?'四店未見獨立零售香水。以下調香工作坊按活動收費，另列於商品總數之外。':group==='精油'?'包括精油單品及附送精油的套裝，套裝以整套標價。':(!store&&['asc','desc'].includes(sort))?'港幣及新台幣分開排序，未作匯率換算。':'';
 $('note').hidden=!note;$('note').textContent=note;
 limit=0;grid.innerHTML=rows.length?'':'<p class="empty">未有符合條件的商品。請試試其他關鍵字或清除篩選。</p>';append();
}
function changePhoto(index){
 if(!current)return;const pics=current.photos;
 page=(index+pics.length)%pics.length;
 const p=pics[page],el=$('mainImage');
 el.dataset.remote=p[1];el.src=local(p);el.alt=current.name+' 第 '+(page+1)+' 張';
 $('imageNumber').textContent=(page+1)+' / '+pics.length;
 $('original').href=p[1];
 for(const [i,b] of [...$('thumbs').children].entries())b.setAttribute('aria-pressed',String(i===page));
 const b=$('thumbs').children[page];if(b)$('thumbs').scrollLeft=b.offsetLeft-$('thumbs').offsetLeft-80;
}
function show(x){
 current=x;const many=x.photos.length>1;
 const avail=x.offered<Infinity&&x.low<x.offered&&!x.event?'<p class="extras">可選規格由 '+cost(x,x.offered)+' 起</p>':'';
 const alt=x.event?'工作坊收費':cost(x,x.low)+(x.high>x.low?' 至 '+cost(x,x.high):'')+(x.was?'<del class="old">'+cost(x,x.was)+'</del>':'');
 const tr=x.vs.map(v=>'<tr><td>'+(v[4]!=null&&many?'<button style="text-align:left;text-decoration:underline;text-underline-offset:4px" data-pic="'+v[4]+'">'+esc(v[0]||'查看相片')+'</button>':esc(v[0]||x.size||'單一規格'))+'</td><td>'+cost(x,v[1])+(v[2]?'<br><del class="meta">'+cost(x,v[2])+'</del>':'')+'</td><td class="'+(v[3]?'':'out')+'">'+(v[3]?(x.event?'可報名':'可選購'):'已售罄')+'</td></tr>').join('');
 $('content').innerHTML='<div><div class="stage" id="stage"><img id="mainImage" alt="">'+(many?'<button class="arrow prev" aria-label="上一張" data-shift="-1">‹</button><button class="arrow next" aria-label="下一張" data-shift="1">›</button>':'')+'</div><div class="thumbs" id="thumbs">'+(many?x.photos.map((p,i)=>'<button data-pic="'+i+'" aria-label="第 '+(i+1)+' 張"><img src="'+local(p)+'" data-remote="'+esc(p[1])+'" alt=""></button>').join(''):'')+'</div><div class="photofoot"><span id="imageNumber"></span><a id="original" target="_blank" rel="noopener noreferrer">查看官網大圖</a></div></div><div class="details"><div class="from"><span>'+esc(x.store)+'</span><span>'+esc(x.key)+'</span></div><h2 id="productTitle">'+esc(x.name)+'</h2><div class="meta">'+esc(x.sub)+'　'+esc(x.status)+'</div><div class="price">'+alt+'</div>'+avail+'<p class="extras">'+esc(x.note)+'</p><table class="specs"><thead><tr><th>'+esc(x.op||'規格')+'</th><th>'+(x.event?'收費':'售價')+'</th><th>狀態</th></tr></thead><tbody>'+tr+'</tbody></table>'+source(x.url,x.event?'查看原店活動':'前往原店商品頁','source')+'</div>';
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;document.body.classList.add('lock');changePhoto(0);
 let start=null;
 $('stage').ontouchstart=e=>{start=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null};
 $('stage').ontouchend=e=>{if(!start)return;const a=e.changedTouches[0],dx=a.clientX-start[0];if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(a.clientY-start[1]))changePhoto(page+(dx<0?1:-1));start=null};
}
function address(){
 const x=byKey.get(location.hash.slice(1));if(x)show(x);
 else{if(dialog.open)dialog.close();document.body.classList.remove('lock');current=null;opened=false;}
}
function closeViewer(){
 if(opened)history.back();else{history.replaceState(null,'',location.pathname+location.search);address()}
}
grid.onclick=e=>{const btn=e.target.closest('[data-key]');if(btn){opened=true;history.pushState(null,'','#'+btn.dataset.key);address()}};
$('close').onclick=closeViewer;dialog.oncancel=e=>{e.preventDefault();closeViewer()};
dialog.onclick=e=>{const btn=e.target.closest('button');if(btn?.dataset.pic!=null)changePhoto(Number(btn.dataset.pic));if(btn?.dataset.shift)changePhoto(page+Number(btn.dataset.shift));if(e.target===dialog)closeViewer()};
window.addEventListener('popstate',address);window.addEventListener('hashchange',()=>{if((current?.key||'')!==location.hash.slice(1))address()});
window.addEventListener('keydown',e=>{if(dialog.open&&['ArrowLeft','ArrowRight'].includes(e.key))changePhoto(page+(e.key==='ArrowLeft'?-1:1))});
document.addEventListener('error',e=>{const t=e.target;if(t.tagName==='IMG'&&t.dataset.remote){const url=t.dataset.remote;delete t.dataset.remote;t.src=url}},true);
$('more').onclick=append;$('search').oninput=filter;$('stock').onchange=filter;$('sort').onchange=filter;
$('clear').onclick=()=>{store=group=$('stock').value=$('sort').value=$('search').value='';filter()};
$('top').onclick=()=>window.scrollTo(0,0);window.addEventListener('scroll',()=>{$('top').hidden=window.scrollY<700},{passive:true});
filter();address();
