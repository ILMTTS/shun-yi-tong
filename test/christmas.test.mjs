import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const {products,categories,christmasIds}=JSON.parse(read('shunyi-source/catalog.json'));
const selected=new Set(christmasIds);
const index=new Map(JSON.parse(read('docs/assets/search-index.json')).filter(row=>row.category).map(row=>[row.id,row]));
const window={};
runInNewContext(read('docs/assets/scripts/fx.js'),{window,document:{readyState:'loading',addEventListener(){},documentElement:{lang:'zh-Hant-HK'}}});
const fx=window.ShopFX;

test('Christmas collection groups cards while keeping discounts on the original SKU selection',()=>{
  assert.equal(selected.size,Math.round(products.length*.30));
  assert.equal(christmasIds.length,selected.size);
  const salePage=read('docs/christmas/index.html');
  const cards=html=>[...html.matchAll(/<article class="piece" data-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  const saleCards=cards(salePage);
  const eligible=row=>row.sale||row.variants.some(v=>v.sale);
  assert.deepEqual(saleCards.map(([,id])=>id).sort(),[...index.values()].filter(eligible).map(r=>r.id).sort());
  for(const [,id,card] of saleCards){
    const row=index.get(id);
    assert.match(card,/class="sale-badge sale-ribbon"/);
    if(row.variants[0].sku){
      const sku=card.match(/\?variant=([a-z0-9-]+)/)[1];
      assert.ok(row.variants.find(v=>v.sku===sku)?.sale,sku);
    }
  }
  const collection=read('docs/collection/index.html');
  const all=cards(collection);
  assert.equal(all.length,index.size);
  for(const [,id,card] of all){
    assert.equal(card.includes('class="sale-badge sale-ribbon"><span>聖誕禮遇</span>'),Boolean(eligible(index.get(id))),id);
    const price=card.slice(card.indexOf('<span class="price"'));
    assert.equal(price.includes('sale-ribbon'),price.includes(' data-sale>'),id);
    assert.doesNotMatch(card.split('<div class="piece-text">')[0],/sale-ribbon/);
  }
  assert.doesNotMatch(collection,/sale-pennant/);
  assert.doesNotMatch(salePage,/sale-pennant/);
  assert.doesNotMatch(salePage,/christmas-lettering\.svg/);
  assert.match(read('docs/index.html'),/class="christmas-banner" href="[^"]*\/christmas\/"/);
  assert.match(salePage,/首單免運費/);
});

test('all Christmas banners use the compact layout and link to the correct destination',()=>{
  const collections=['collection/index.html',...categories.map(c=>'collection/'+c.id+'/index.html')];
  for(const page of ['index.html','products/fc-1346/index.html',...collections,'christmas/index.html']){
    const landing=page==='christmas/index.html';
    const banner=read('docs/'+page).match(/<a class="christmas-banner"[\s\S]*?<\/a>/)?.[0];
    assert.ok(banner,page);
    assert.match(banner,landing?/href="#catalog"/:/href="[^"]*\/christmas\/"/,page);
    assert.match(banner,/ data-compact>/,page);
    assert.doesNotMatch(banner,/christmas-lettering\.svg/,page);
    assert.match(banner,/優惠期至 <time datetime="01-05">1月5日<\/time> 止/,page);
    assert.match(banner,/精選商品 9 折[\s\S]*首單免運費/,page);
  }
});

test('sale prices round 90% of the posted HKD price and match the selected variant',()=>{
  for(const row of index.values()){
    const original=v=>Math.round(v/(row.currency==='TWD'?4.2233:1));
    const expected=v=>(v.sale??row.sale)?Math.round(original(v.price)*.9):original(v.price);
    const lowest=[...row.variants].sort((a,b)=>expected(a)-expected(b)||a.price-b.price)[0];
    const html=read('docs/products/'+row.id+'/index.html');
    const price=html.match(/<div class="ask-line">(.+?)<a href/)[1];
    const sale=Boolean(lowest.sale??row.sale);
    assert.equal(price.includes('data-sale'),sale,row.id);
    assert.equal(price.includes('<span class="sale-badge">聖誕禮遇</span>'),sale,row.id);
    assert.equal(price.match(/>HKD\u00a0([^<]+)/)[1],expected(lowest).toLocaleString('en-HK'),row.id);
    for(const v of row.variants){
      assert.equal(fx.unitPrice(v.price,row.currency,v.sale??row.sale),expected(v),row.id);
    }
  }
});

test('sale rounding works on both sides of the half-dollar boundary',()=>{
  assert.equal(fx.unitPrice(106,'HKD',true),95);
  assert.equal(fx.unitPrice(105,'HKD',true),95);
  assert.equal(fx.unitPrice(104,'HKD',true),94);
  assert.equal(fx.unitPrice(106,'HKD'),106);
});
