import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const {products,categories,christmasIds}=JSON.parse(read('shunyi-source/catalog.json'));
const selected=new Set(christmasIds);
const index=new Map(JSON.parse(read('docs/assets/search-index.json')).map(row=>[row.id,row]));
const window={};
runInNewContext(read('docs/assets/scripts/fx.js'),{window,document:{readyState:'loading',addEventListener(){},documentElement:{lang:'zh-Hant-HK'}}});
const fx=window.ShopFX;

test('Christmas collection includes the fixed 30% sample and matches search and checkout',()=>{
  assert.equal(selected.size,Math.round(products.length*.30));
  assert.equal(christmasIds.length,selected.size);
  const salePage=read('docs/christmas/index.html');
  const ids=[...salePage.matchAll(/<article class="piece" data-id="([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual(ids.sort(),[...selected].sort());
  assert.equal(ids.filter(id=>index.get(id)?.sale).length,selected.size);
  const collection=read('docs/collection/index.html');
  const cards=[...collection.matchAll(/<article class="piece" data-id="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length,products.length);
  for(const [,id,card] of cards){
    assert.equal(card.includes('class="sale-badge sale-ribbon"><span>聖誕禮遇</span>'),selected.has(id),id);
  }
  assert.equal((salePage.match(/class="sale-badge sale-ribbon"/g)||[]).length,selected.size);
  assert.doesNotMatch(collection,/sale-pennant/);
  assert.doesNotMatch(salePage,/sale-pennant/);
  assert.match(salePage,/christmas-lettering\.svg/);
  assert.match(read('docs/index.html'),/class="christmas-banner" href="[^"]*\/christmas\/"/);
  assert.match(salePage,/首單免運費/);
});

test('only the Christmas landing page uses the full banner',()=>{
  const collections=['collection/index.html',...categories.map(c=>'collection/'+c.id+'/index.html')];
  for(const page of ['index.html','products/fc-1346/index.html',...collections,'christmas/index.html']){
    const compact=page!=='christmas/index.html';
    const banner=read('docs/'+page).match(/<a class="christmas-banner"[\s\S]*?<\/a>/)?.[0];
    assert.ok(banner,page);
    assert.match(banner,compact?/href="[^"]*\/christmas\/"/:/href="#catalog"/,page);
    assert.equal(banner.includes('data-compact'),compact,page);
    assert.equal(banner.includes('christmas-lettering.svg'),!compact,page);
    assert.match(banner,/優惠期至 <time datetime="01-05">1月5日<\/time> 止/,page);
    assert.match(banner,/精選商品 9 折[\s\S]*首單免運費/,page);
  }
});

test('all sale variants round 90% of the posted HKD price to whole dollars',()=>{
  for(const p of products){
    const row=index.get(p.id),sale=selected.has(p.id);
    assert.equal(Boolean(row.sale),sale,p.id);
    assert.deepEqual(row.variants,p.variants,p.id);
    const html=read('docs/products/'+p.id+'/index.html');
    const price=html.match(/<div class="ask-line">(.+?)<a href/)[1];
    assert.equal(price.includes('data-sale'),sale,p.id);
    assert.equal(price.includes('<del '),sale,p.id);
    assert.equal(price.includes('<span class="sale-badge">聖誕禮遇</span>'),sale,p.id);
    assert.doesNotMatch(price,/聖誕 9 折/,p.id);
    const original=v=>Math.round(v/(p.currency==='TWD'?4.2233:1));
    const expected=v=>sale?Math.round(original(v)*.9):original(v);
    assert.equal(price.match(/>HKD\u00a0([^<]+)/)[1],expected(p.low).toLocaleString('en-HK'),p.id);
    for(const v of row.variants){
      const amount=fx.unitPrice(v.price,row.currency,row.sale);
      assert.equal(amount,expected(v.price),p.id);
      assert.equal(fx.format(amount),'HKD\u00a0'+expected(v.price).toLocaleString('en-HK'),p.id);
    }
  }
});

test('sale rounding works on both sides of the half-dollar boundary',()=>{
  assert.equal(fx.unitPrice(106,'HKD',true),95);
  assert.equal(fx.unitPrice(105,'HKD',true),95);
  assert.equal(fx.unitPrice(104,'HKD',true),94);
  assert.equal(fx.unitPrice(106,'HKD'),106);
});
