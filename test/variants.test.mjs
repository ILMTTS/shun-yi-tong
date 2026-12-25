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
    assert.ok(prompt.includes('id="purchase-'+action+'"'));
    assert.ok(prompt.includes('/members/?mode='+action));
  }
  assert.doesNotMatch(page.replace(prompt,''),/id="purchase-gate"/);
  assert.match(page,/id="cart-gate" class="cart-gate" hidden/);
});

test('product pages keep the gallery heart and only show codes for ambiguous size buttons',()=>{
  for(const row of index){
    const html=detail(row.id);
    assert.doesNotMatch(html,/variant-view|data-add-label/,row.id);
    assert.match(html,/class="gallery"[^]*?class="tools heart-toggle interactive"/,row.id);
    assert.match(html,/class="prod-buy"><a data-variant-contact[^\n]+?<\/a><\/div>/,row.id);
    if(!row.variants[0].sku)continue;
    const labels=[...html.matchAll(/<label class="variant-choice sku-choice">([\s\S]*?)<\/label>/g)];
    assert.equal(labels.length,row.variants.length,row.id);
    for(const [i,v] of row.variants.entries()){
      const label=labels[i][1];
      assert.doesNotMatch(label,/<img/,v.sku);
      assert.ok(label.includes('aria-label="'+v.title+' · '+v.code+'"'),v.sku);
      assert.ok(label.includes('<span translate="no">'+v.title+'</span>'),v.sku);
      assert.equal(label.includes('<small translate="no">'+v.code+'</small>'),row.variants.some(other=>other!==v&&other.title===v.title),v.sku);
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
      assert.equal(inputs.length,row.variants.length,row.id);
      assert.match(html,new RegExp('data-product-gallery="'+first.code+'"'));
      for(const [i,v] of row.variants.entries()){
        const p=raw.get(v.sku);
        covered.push(v.sku);
        assert.equal(row.currency,p.currency,v.sku);
        assert.equal(v.price,p.variants[0].price,v.sku);
        assert.equal(v.code,p.code,v.sku);
        assert.equal(v.sale,catalog.christmasIds.includes(v.sku),v.sku);
        assert.ok(existsSync(new URL('../docs/assets/hd/'+v.sku+'__001.webp',import.meta.url)),v.sku);
        assert.match(inputs[i],new RegExp('value="'+v.sku+'"[^>]*data-price="'+v.price+'"'));
        assert.equal(inputs[i].includes(' checked'),v===first,v.sku);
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
        assert.ok(inputs[i].includes('value="'+i+'"'),row.id);
        assert.ok(inputs[i].includes('data-price="'+v.price+'"'),row.id);
        assert.equal(inputs[i].includes(' checked'),v===first,row.id);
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
  assert.doesNotMatch(inputs[0],/ checked/);
  assert.match(inputs.find(input=>input.includes(' checked')),new RegExp('data-price="'+p.low+'"'));
});
