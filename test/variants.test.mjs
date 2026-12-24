import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render} from '../shunyi-source/render.mjs';

const catalog=JSON.parse(readFileSync(new URL('../shunyi-source/catalog.json',import.meta.url),'utf8'));
const pageFor=p=>'products/'+p.id+'/index.html';
const price=html=>Number(html.match(/class="ask-line"[^\n]+?data-money="([\d.]+)"/)?.[1]);
const radios=html=>[...html.matchAll(/<input type="radio" name="variant"[^>]*>/g)].map(match=>match[0]);

test('every product starts at the minimum price and its options retain their order and prices',()=>{
  for(const p of catalog.products){
    const html=readFileSync(new URL('../docs/'+pageFor(p),import.meta.url),'utf8');
    const minimum=Math.min(...p.variants.map(v=>v.price));
    assert.equal(price(html),minimum,p.id);
    assert.doesNotMatch(html,/cart-select|variant-list|data-upper=/,p.id);
    const inputs=radios(html);
    if(p.variants.length===1){
      assert.equal(inputs.length,0,p.id);
      continue;
    }
    assert.equal(inputs.length,p.variants.length,p.id);
    const first=p.variants.findIndex(v=>v.price===minimum);
    for(const [i,v] of p.variants.entries()){
      assert.ok(inputs[i].includes('value="'+i+'"'),p.id);
      assert.ok(inputs[i].includes('data-price="'+v.price+'"'),p.id);
      assert.equal(inputs[i].includes(' checked'),i===first,p.id);
    }
  }
});

test('a cheaper option later in the list is selected without changing the cart indices',()=>{
  const data=structuredClone(catalog);
  const p=data.products.find(item=>item.variants.length>1 && item.low<item.high);
  p.variants.sort((a,b)=>b.price-a.price);
  let html;
  render(data,(name,content)=>{if(name===pageFor(p))html=content},()=>true);
  assert.equal(price(html),p.low);
  const inputs=radios(html);
  assert.doesNotMatch(inputs[0],/ checked/);
  assert.match(inputs.find(input=>input.includes(' checked')),new RegExp('data-price="'+p.low+'"'));
});
