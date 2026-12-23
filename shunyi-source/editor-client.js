(() => {
  'use strict';
  const byId=id=>document.getElementById(id);
  const {catalog,pagesUrl}=JSON.parse(byId('seed').textContent);
  const template=JSON.parse(byId('static-archive').textContent);
  const topic=byId('topic'), entry=byId('entry'), form=byId('form');
  const msg=(text,error=false)=>{
    const el=byId('notice');
    el.textContent=text;el.toggleAttribute('data-error',error);
  };
  const bytes=b64=>Uint8Array.from(atob(b64),s=>s.charCodeAt(0));
  const make=(tag,text='',cls='')=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;return el};
  let dirty=false,busy=false;
  const changed=()=>{if(!dirty){dirty=true;msg('有未儲存的修改。請按「另存編輯檔」保留可繼續修改的版本。')}};
  const lock=on=>{busy=on;[byId('export'),byId('export-pages'),byId('save'),topic,entry,search].forEach(b=>b.disabled=on)};
  function field(wrap,caption,source,key,lines=1,max=360,placeholder=''){
    const label=make('label',caption);
    const input=make(lines===1?'input':'textarea');
    input.value=source[key]??'';
    input.maxLength=max;
    input.placeholder=placeholder;
    if(lines>1)input.rows=lines;
    input.addEventListener('input',()=>{source[key]=input.value;changed()});
    if(key==='name')input.addEventListener('change',()=>{
      const label=title(source,Number(entry.value));
      entry.options[entry.selectedIndex].textContent=label;
      form.querySelector('h1').textContent=label;
    });
    label.append(input);wrap.append(label);
  }
  function option(wrap,label,state,cb) {
    const box=make('input'), parent=make('label',label);
    box.type='checkbox';box.checked=!!state;
    box.addEventListener('change',()=>{cb(box);changed()});
    parent.prepend(box);wrap.append(parent);
  }
  const group=name=>{const holder=make('fieldset');holder.append(make('legend',name));form.append(holder);return holder};
  const row=()=>{const el=make('div','','row');form.append(el);return el};
  const title=(item,i)=>item.code?item.code+'　'+(item.name||'未命名'):(item.name||item.series||('第 '+(i+1)+' 項'));
  const search=byId('product-search');
  function listEntries(){
    const prior=entry.value;
    const q=search.value.trim().toLowerCase();
    entry.replaceChildren();
    (catalog[topic.value]||[]).forEach((item,i)=>{
      if(!q || [item.code,item.name,item.english,item.size,item.materials].join(' ').toLowerCase().includes(q)){
        entry.add(new Option(title(item,i),i));
        if(String(i)===prior)entry.value=prior;
      }
    });
    byId('results').textContent=entry.options.length+' 項';
    redraw();
  }
  function selectTopic(){
    search.value='';
    byId('product-search-label').hidden=topic.value!=='products';
    entry.replaceChildren();
    listEntries();
  }
  function picture(item){
    const holder=make('div','','photobox'),img=make('img'),info=make('div');
    img.src='data:image/svg+xml;base64,'+template['assets/icons/product-pending.svg'];
    img.alt='相片待回填';
    holder.append(img,info);
    info.append(make('strong','固定編號　'+item.code),
      make('p','修圖時保留檔名開頭的編號和圖序，例如 '+item.code+'__001.jpg。請用原圖包的「匯入修圖.cmd」回填。'),
      make('p','編輯器統一顯示預留圖，實際相片請查看回填結果。'));
    form.append(holder);
    field(form,'相片說明',item.images[0],1,1,140);
  }
  function priceRange(item){
    if(!['HKD','TWD'].includes(item.currency)||!item.variants?.length)return false;
    const values=item.variants.map(v=>v.price);
    if(values.some(v=>!Number.isFinite(v)||v<=0||!Number.isSafeInteger(Math.round(v*100))||Math.abs(v*100-Math.round(v*100))>1e-6))return false;
    item.low=Math.min(...values);item.high=Math.max(...values);
    return true;
  }
  function prices(item){
    const box=group('規格及原幣售價');
    box.className='variant-prices';
    const note=make('p'),range=make('output');
    note.textContent=(item.currency==='TWD'?'請填新台幣原價，網站會按匯率換算港幣。':'請填港幣售價。')+' 切換語言時，網站會同步換算第二種貨幣。';
    box.append(note);
    const show=()=>{
      const valid=priceRange(item);
      range.textContent=valid?'原幣售價　'+item.currency+' '+item.low.toLocaleString('zh-HK')+(item.low!==item.high?' – '+item.high.toLocaleString('zh-HK'):''):'請填妥每個售價，金額須大於零，可保留兩位小數。';
      range.classList.toggle('invalid',!valid);
    };
    item.variants.forEach((v,i)=>{
      const label=make('label',v.title||item.size||'單一規格');
      const input=make('input');
      input.type='number';input.min='0.01';input.step='0.01';input.required=true;
      input.inputMode='decimal';input.value=v.price??'';
      input.setAttribute('aria-label',item.code+' '+label.textContent+' '+item.currency);
      input.addEventListener('input',()=>{
        v.price=Number.isFinite(input.valueAsNumber)?input.valueAsNumber:null;
        changed();show();
      });
      label.append(input);box.append(label);
    });
    box.append(range);show();
  }
  function redraw(){
    if(!entry.options.length){form.replaceChildren(make('p','沒有符合的項目，請調整搜尋詞。'));return;}
    const pos=Number(entry.value||0);
    const item=catalog[topic.value][pos];
    const h=make('h1',title(item,pos));
    form.replaceChildren(h);
    if(topic.value==='products'){
      picture(item);
      const fields=row();
      field(fields,'款式名稱',item,'name',1,100);
      field(fields,'英文名稱',item,'english',1,160);
      prices(item);
      let opts=group('顯示位置');
      option(opts,'在系列內優先顯示',item.featured,input=>item.featured=input.checked);
      opts=group('對應心願');
      for(const m of catalog.intentions)option(opts,m.name,item.meaning.includes(m.id),b=>{
        if(b.checked)item.meaning.push(m.id);
        else if(item.meaning.length===1)b.checked=true;
        else item.meaning=item.meaning.filter(id=>id!==m.id);
      });
      field(form,'一行簡介',item,'short',1,160);
      field(form,'款式故事與寓意',item,'description',5,460);
      field(form,'這款產品的祝願',item,'blessing',2,90);
      item.facts?.filter(fact=>fact[0]!=='款式編號').forEach((fact,i)=>{
        const r=row();
        field(r,'規格名稱 '+(i+1),fact,0,1,30);field(r,'規格內容',fact,1,1,280);
      });
      field(form,'保養或使用方法',item,'care',4,340);
    } else if(topic.value==='services'){
      const r=row();field(r,'服務名稱',item,'name',1,12);field(r,'英文名稱',item,'english',1,50);
      const detail=row();field(detail,'首頁服務短標',item,'focus',1,6);field(detail,'服務插畫配文',item,'context',1,22);
      field(form,'一行簡介',item,'short',2,72);field(form,'內容',item,'description',5,400);
      item.before.forEach((x,i)=>field(form,'準備事項 '+(i+1),item.before,i,2,120));
      field(form,'須知',item,'note',4,300);field(form,'WhatsApp 預填查詢',item,'ask',2,160);
      if(item.overview){
        field(form,'展示版介紹',item,'overview',4,360);
        item.preparation.forEach((_,i)=>field(form,'展示版準備事項 '+(i+1),item.preparation,i,2,120));
        if(item.guidance)field(form,'展示版須知',item,'guidance',4,300);
      }
      item.examples?.forEach((scenario,i)=>{
        const el=group('祈福情境 '+(i+1));
        field(el,'情境名稱',scenario,'name',1,26);
        field(el,'情境簡介',scenario,'situation',2,120);
        scenario.steps.forEach((_,j)=>field(el,'步驟 '+(j+1),scenario.steps,j,3,160));
      });
    } else if(topic.value==='examples'){
      field(form,'配搭名稱',item,'name',1,24);
      field(form,'一行簡介',item,'short',2,72);
      field(form,'配搭說明',item,'detail',4,300);
      const category=make('label','場合');
      const select=make('select');
      for(const o of catalog.occasions)select.add(new Option(o.name,o.id));
      select.value=item.occasion;
      select.addEventListener('change',()=>{item.occasion=select.value;changed()});
      category.append(select);
      form.append(category);
      item.products.forEach((id,i)=>{
        const parent=make('label','配搭選物 '+(i+1));
        const list=make('select');
        for(const p of catalog.products)list.add(new Option(title(p,0),p.id));
        list.value=id;
        list.addEventListener('change',()=>{item.products[i]=list.value;changed()});
        parent.append(list);
        form.append(parent);
      });
    } else if(topic.value==='slides'){
      const r=row();field(r,'系列',item,'series',1,10);field(r,'英文',item,'english',1,20);
      const t=row();field(t,'主標題上句（建議四字）',item.headline,0,1,4);field(t,'主標題下句（建議四字）',item.headline,1,1,4);
      field(form,'副題',item,'line',2,34);field(form,'按鈕文字',item,'cta',1,8);
    } else if(topic.value==='categories'){
      const r=row();field(r,'分類名稱',item,'name',1,6);field(r,'英文名稱',item,'english',1,28);
      field(form,'簡介',item,'intro',4,140);
      field(form,'系列祝願',item,'blessing',3,100);
    } else if(topic.value==='faith'){
      field(form,'全線產品信念',item,'summary',2,84);
      field(form,'首頁信仰介紹',item,'home',4,160);
      field(form,'介紹頁祝願',item,'caption',2,60);
      field(form,'本閣信仰',item,'belief',3,180);
      field(form,'道教傳統',item,'tradition',5,280);
      field(form,'生活中的祝願',item,'story',5,280);
      form.append(make('p','個別款式的祝願可在「產品系列」修改，三個系列的祝願則在「分類簡介」。相關問答收錄於「結緣指南」。'));
    } else {
      field(form,'問題',item,'name',2,56);item.text.forEach((a,i)=>field(form,'答案 '+(i+1),item.text,i,4,300));
    }
  }
  function validate(){
    if(Object.values(catalog.faith[0]).some(value=>!value.trim()))throw Error('請填妥天蓬元帥介紹。');
    for(const item of [...catalog.products,...catalog.services,...catalog.guides,...catalog.categories,...(catalog.examples||[])]){
      if(!item.name.trim())throw Error('請填妥款式、服務、配搭、指南及分類名稱。');
    }
    for(const item of catalog.products)if(!priceRange(item))throw Error('請檢查 '+item.code+' 的售價，填寫大於零且最多兩位小數的金額。');
    if(catalog.examples?.some(e=>new Set(e.products).size!==2))throw Error('每組配搭請選擇兩款不同選物。');
    for(const item of catalog.slides)if(!item.headline.every(s=>s.trim()))throw Error('請填好首頁主題的標題。');
  }
  function download(file,name,type){
    const a=make('a');
    a.href=URL.createObjectURL(new Blob([file],{type}));
    a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000);
  }
  function save(){
    try{
      validate();
      const copy=document.documentElement.cloneNode(true);
      copy.querySelector('#seed').textContent=JSON.stringify({catalog,pagesUrl}).replaceAll('<','\\u003c');
      copy.querySelector('#form').replaceChildren();copy.querySelector('#entry').replaceChildren();
      copy.querySelector('#notice').textContent='已開啟本機編輯檔。完成後可另存版本或匯出網站。';
      download('<!doctype html>\n'+copy.outerHTML,'順願閣-編輯檔.html','text/html;charset=UTF-8');
      dirty=false;msg('已產生新的編輯檔。下次請開啟下載的新檔案繼續修改。');
    }catch(err){msg(err.message,true)}
  }
  function build(pages=false){
    lock(true);msg('正在把網站及所有相片、影片打包…');
    requestAnimationFrame(()=>setTimeout(()=>{
      try{
        validate();
        const source=template,out=Object.create(null);
        render(catalog,(path,data)=>{
          out[path]=fflate.strToU8(data);
        },name=>!!source[name.slice(1)],pages?pagesUrl:'',{profile:pages?'pages':'template'});
        for(const [k,v] of Object.entries(source)){
          if(k in out)continue;
          if(pages&&k==='_headers')continue;
          out[k]=bytes(v);
        }
        if(pages)out['.nojekyll']=new Uint8Array();
        const archive=fflate.zipSync(out,{level:6});
        download(archive,pages?'shun-yi-tong-pages.zip':'shun-yi-tong.zip','application/zip');
        msg('網站 ZIP 已產生，大小為 '+(archive.byteLength/1000000).toFixed(3)+' MB。'+(pages?'解壓後可把檔案放入 GitHub 項目的 docs 資料夾。':'解壓後可於本機的網頁伺服器預覽。')+(dirty?' 請記得另存編輯檔。':''));
      }catch(e){msg('未能匯出。'+e.message,true)}finally{lock(false)}
    },15));
  }
  search.addEventListener('input',listEntries);
  topic.addEventListener('change',selectTopic);entry.addEventListener('change',redraw);
  byId('save').addEventListener('click',save);
  byId('export').addEventListener('click',()=>build());
  byId('export-pages').addEventListener('click',()=>build(true));
  window.addEventListener('beforeunload',evt=>{if(dirty||busy){evt.preventDefault();evt.returnValue=''}});
  selectTopic();
})();
