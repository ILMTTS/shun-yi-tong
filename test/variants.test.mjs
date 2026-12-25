import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {render} from '../shunyi-source/render.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const catalog=JSON.parse(read('shunyi-source/catalog.json'));
const raw=new Map(catalog.products.map(p=>[p.id,p]));
const index=JSON.parse(read('docs/assets/search-index.json')).filter(p=>p.category);
const detail=id=>read('docs/products/'+id+'/index.html');
const price=html=>Number(html.match(/class="ask-line"[^\n]+?data-money="([\d.]+)"/)?.[1]);
const radios=html=>[...html.matchAll(/<input type="radio" name="variant"[^>]*>/g)].map(match=>match[0]);
const hkd=(amount,currency,sale)=>{
  const original=Math.round(amount/(currency==='TWD'?4.2233:1));
  return sale?Math.round(original*.9):original;
};

test('the membership prompt is a dismissible dialog outside the product controls',()=>{
  const page=detail('gg-c089');
  const prompt=page.match(/<dialog id="purchase-dialog"[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(prompt);
  assert.match(prompt,/aria-describedby="purchase-gate-message"/);
  assert.match(prompt,/data-close/);
  assert.match(prompt,/id="purchase-gate" class="cart-gate">/);
  for(const action of ['register','signin']){
    for(const prefix of ['purchase','cart']){
      const gate=prefix==='purchase'?prompt:page;
      assert.ok(gate.includes('<button type="button" id="'+prefix+'-'+action+'"'));
      assert.ok(gate.includes('data-cart-mode="'+action+'" aria-haspopup="dialog" aria-controls="cart-member"'));
    }
  }
  assert.doesNotMatch(page,/href="[^"]*members\/\?mode=/);
  for(const html of [page,read('docs/index.html'),read('docs/members/index.html')]){
    const modal=html.match(/<dialog id="cart-member"[\s\S]*?<\/dialog>/)?.[0];
    assert.ok(modal);
    assert.match(modal,/id="cart-member-form" method="dialog"/);
    for(const id of ['name','password','confirm-password','submit','form-message']){
      assert.ok(modal.includes('id="cart-member-'+id+'"'));
    }
    assert.match(modal,/data-close/);
    assert.match(html,/scripts\/member-form\.js[\s\S]*scripts\/cart\.js/);
  }
  assert.doesNotMatch(page.replace(prompt,''),/id="purchase-gate"/);
  assert.match(page,/id="cart-gate" class="cart-gate" hidden/);
});

test('only the selected specification is shown and customer-facing controls omit item codes',()=>{
  for(const row of index){
    const html=detail(row.id);
    assert.doesNotMatch(html,/variant-view|data-add-label/,row.id);
    assert.match(html,/class="gallery"[^]*?class="tools heart-toggle interactive"/,row.id);
    assert.match(html,/class="prod-buy"><a data-variant-contact[^\n]+?<\/a><\/div>/,row.id);
    assert.doesNotMatch(html,/data-current-code|按編號查詢|<dt>款式編號|data-contact-code/,row.id);
    const contact=html.match(/data-variant-contact href="([^"]+)"/)[1];
    assert.doesNotMatch(new URL(contact).searchParams.get('text'),/\b[A-Z]{2}-[A-Z0-9]+\b/,row.id);
    if(row.variants.length<2)continue;
    const labels=[...html.matchAll(/<label class="variant-choice sku-choice">([\s\S]*?)<\/label>/g)];
    const distinct=new Set(row.variants.map(v=>v.title));
    assert.equal(labels.length,distinct.size,row.id);
    assert.equal(new Set(labels.map(([,label])=>label.match(/aria-label="([^"]+)"/)[1])).size,labels.length,row.id);
    const legend=html.match(/id="variant-title"[^>]*>(.+?)<\/strong>/)[1];
    assert.doesNotMatch(legend,/\b[A-Z]{2}-[A-Z0-9]+\b/,row.id);
    assert.equal((legend.match(/ hidden/g)||[]).length,distinct.size-1,row.id);
    const wrist=html.includes('<legend><span>手圍</span>');
    let lastSize=0,lastWidth=0;
    for(const [,label] of labels){
      assert.equal(label.replace(/<[^>]+>/g,'').trim(),'',row.id);
      assert.doesNotMatch(label,/aria-label="[^"]*\b[A-Z]{2}-[A-Z0-9]+/,row.id);
      const [,src,width,height]=label.match(/<img src="\/shun-yi-tong\/([^"]+)" width="(\d+)" height="(\d+)"/);
      assert.equal(width,height,row.id);
      assert.ok(existsSync(new URL('../docs/'+src,import.meta.url)),src);
      const value=label.match(/value="([^"]+)"/)[1];
      const v=row.variants.find(v=>v.sku===value)||row.variants[Number(value)];
      assert.ok(label.includes('aria-label="'+v.title),value);
      if(v.sku)assert.equal(src,'assets/beads/'+v.sku+'.webp');
      const size=Number(v.title.match(/\d+(?:\.\d+)?/)?.[0]||0);
      assert.ok(size>=lastSize && Number(width)>=lastWidth,row.id);
      if(lastWidth&&(wrist||size===lastSize))assert.equal(Number(width),lastWidth,row.id);
      lastSize=size;lastWidth=Number(width);
    }
  }
});

test('each original SKU and option survives grouping, with its own photo, price and usable page',()=>{
  const covered=[];
  for(const row of index){
    const html=detail(row.id), inputs=radios(html);
    const sale=v=>v.sale??row.sale;
    const sorted=[...row.variants].sort((a,b)=>hkd(a.price,row.currency,sale(a))-hkd(b.price,row.currency,sale(b))||a.price-b.price);
    const first=sorted[0];
    assert.equal(price(html),first.price,row.id);
    assert.doesNotMatch(html,/cart-select|variant-list|data-upper=/,row.id);
    if(first.sku){
      const sizes=[...new Set(row.variants.map(v=>v.title))];
      assert.equal(inputs.length,sizes.length,row.id);
      for(const [i,title] of sizes.entries()){
        const best=sorted.find(v=>v.title===title);
        assert.ok(inputs[i].includes('value="'+best.sku+'"'),best.sku);
        assert.equal(inputs[i].includes(' checked'),best===first,best.sku);
      }
      assert.match(html,new RegExp('data-product-gallery="'+first.code+'"'));
      for(const v of row.variants){
        const p=raw.get(v.sku);
        covered.push(v.sku);
        assert.equal(row.currency,p.currency,v.sku);
        assert.equal(v.price,p.variants[0].price,v.sku);
        assert.equal(v.code,p.code,v.sku);
        assert.equal(v.sale,catalog.christmasIds.includes(v.sku),v.sku);
        assert.ok(existsSync(new URL('../docs/assets/hd/'+v.sku+'__001.webp',import.meta.url)),v.sku);
        const input=inputs[sizes.indexOf(v.title)];
        if(input.includes('value="'+v.sku+'"')){
          assert.ok(input.includes('data-price="'+v.price+'"'));
        }else{
          const others=JSON.parse(input.match(/data-alternates="([^"]+)"/)[1].replaceAll('&quot;','"'));
          assert.deepEqual(others.find(item=>item.sku===v.sku),{sku:v.sku,price:v.price,code:v.code,size:p.size,sale:Number(v.sale)});
        }
        if(v.sku!==row.id){
          const alias=detail(v.sku);
          assert.match(alias,/<meta name="robots" content="noindex">/);
          assert.match(alias,new RegExp('rel="canonical" href="[^"]*/products/'+row.id+'/'));
          assert.match(alias,new RegExp('data-product-gallery="'+v.code+'"'));
          assert.equal(price(alias),v.price,v.sku);
          assert.ok(radios(alias).some(input=>input.includes('value="'+v.sku+'"')&&input.includes(' checked')),v.sku);
        }
      }
    }else{
      covered.push(row.id);
      assert.deepEqual(row.variants,raw.get(row.id).variants,row.id);
      assert.equal(inputs.length,row.variants.length===1?0:row.variants.length,row.id);
      if(inputs.length)for(const [i,v] of row.variants.entries()){
        const input=inputs.find(el=>el.includes('value="'+i+'"'));
        assert.ok(input.includes('data-price="'+v.price+'"'),row.id);
        assert.ok(input.includes('data-variant="'+v.title+'"'),row.id);
        assert.equal(input.includes(' checked'),v===first,row.id);
      }
    }
  }
  assert.deepEqual(covered.sort(),[...raw.keys()].sort());
});

test('bracelet cards and search return one result per design while keeping look-alike grades distinct',()=>{
  const bracelet=read('docs/collection/bracelet/index.html');
  const expected={'南紅瑪瑙手串':7,'太陽石手串':4,'彩虹黃水晶手串':4};
  for(const [name,count] of Object.entries(expected)){
    const rows=index.filter(p=>p.title===name);
    assert.equal(rows.length,1,name);
    assert.equal(rows[0].variants.length,count,name);
    assert.equal((bracelet.match(new RegExp('data-id="'+rows[0].id+'"','g'))||[]).length,1,name);
    for(const v of rows[0].variants)assert.ok(rows[0].terms.includes(v.code),v.sku);
  }
  const hue=index.find(r=>r.title==='南紅瑪瑙手串');
  assert.equal(hue.variants.filter(v=>v.title==='7 mm').length,4);
  const shades=index.filter(r=>['紫水晶手串','彩虹紫水晶手串','烏拉圭紫水晶手串'].includes(r.title));
  assert.equal(shades.length,3);
  assert.equal(index.filter(r=>r.title.startsWith('紫鋰輝(設計款配珍珠)')).length,1);
});

test('a cheaper existing option later in the list is selected without changing its cart index',()=>{
  const data=structuredClone(catalog);
  const p=data.products.find(item=>item.variants.length>1 && item.low<item.high);
  p.variants.sort((a,b)=>b.price-a.price);
  let html;
  render(data,(name,content)=>{if(name==='products/'+p.id+'/index.html')html=content},()=>true);
  assert.equal(price(html),p.low);
  const inputs=radios(html);
  assert.doesNotMatch(inputs.find(el=>el.includes('value="0"')),/ checked/);
  assert.match(inputs.find(input=>input.includes(' checked')),new RegExp('data-price="'+p.low+'"'));
});
