import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');

test('the mist cover has just the headline and two plain links',()=>{
  const hero=read('docs/index.html').match(/<section class="hero"[^]*?<\/section>/)?.[0];
  assert.ok(hero);
  assert.doesNotMatch(hero,/hero-sign|hero-desc|<svg|<hr\b/);
  const links=hero.match(/<\/h1>\s*<div class="mist-links">([^]*?)<\/div>/)?.[1];
  assert.ok(links);
  assert.deepEqual(links.trim().split(/(?<=>)\s+(?=<)/),[
    '<a href="/shun-yi-tong/collection/bracelet/">選購水晶手鏈</a>',
    '<a href="/shun-yi-tong/services/">了解祈福服務</a>'
  ]);
  for(const asset of ['css/mist-cover.css','scripts/store-words.js']){
    assert.equal(read('docs/assets/'+asset),read('shunyi-source/static/assets/'+asset));
  }
});
