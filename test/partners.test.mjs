import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../docs/'+file,import.meta.url),'utf8');
const product=read('products/fc-0096/index.html');
const dialog=html=>html.match(/<dialog id="partners"[^]*?<\/dialog>/)?.[0];

test('product and cart share the partner dialog and its four optional examples',()=>{
  assert.equal(product.match(/data-open="partners"/g).length,2);
  const content=dialog(product);
  assert.equal(content,dialog(read('index.html')));
  assert.equal(product.match(/class="giving-note">\*5%/g).length,2);
  assert.match(content,/5%[\s\S]*大埔人大埔貓[\s\S]*毛孩寶寶日記/);
  const examples=content.match(/<details class="fold">([^]*?)<\/details>/)[1];
  const links=[...examples.matchAll(/<a href="https:\/\/www\.facebook\.com\/TPPTPC\/posts\/(\d+)\/" target="_blank" rel="noopener noreferrer">/g)];
  assert.equal(new Set(links.map(link=>link[1])).size,4);
});

test('each storefront language covers all new partner descriptions and link labels',()=>{
  const window={};
  runInNewContext(read('assets/scripts/store-words.js'),{window});
  const labels=[...dialog(product).matchAll(/<(?:h3|span|p)>([^<]+)</g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert.equal(labels.length,10);
  for(const [code,words] of Object.entries(window.storeWords)){
    for(const label of labels) assert.ok(words[label],code+' '+label);
  }
});
