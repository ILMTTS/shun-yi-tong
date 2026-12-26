import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render} from '../shunyi-source/render.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const catalog=JSON.parse(read('shunyi-source/catalog.json'));
const home=read('docs/index.html');
const section=html=>html.match(/<section class="shell home-reviews"[^]*?<\/section>/)?.[0];
function build(reviews,reviewExamples=[]){
  let result;
  render({...catalog,reviews,reviewExamples},(name,body)=>{if(name==='index.html')result=body},()=>true,'https://ilmtts.github.io/shun-yi-tong',{profile:'pages'});
  return section(result);
}

test('homepage reviews sit between the product link and pairings without extra headings',()=>{
  const start=home.indexOf('id="reviews"');
  assert.ok(start>home.indexOf('class="catalogue-more"')&&start<home.indexOf('class="home-examples"'));
  const html=section(home);
  assert.doesNotMatch(html,/<h[1-6]\b|class="micro"|class="section-head"|<button|<a |review-source|review-controls|review-pager|寫評價|未經獨立核實/);
  assert.doesNotMatch(home,/id="review-form"/);
  assert.match(html,/class="review-title">客戶評價</);
  if(catalog.reviews.length)assert.doesNotMatch(html,/review-note|評價示例|僅供示例/);
  const rows=catalog.reviews.length?catalog.reviews:catalog.reviewExamples;
  assert.equal(html,build(catalog.reviews,catalog.reviewExamples));
  assert.equal((html.match(/<blockquote/g)||[]).length,rows.length);
  assert.equal((html.match(/class="review-score"/g)||[]).length,rows.filter(r=>r.rating||r.exampleRating).length);
  assert.doesNotMatch(home,/aggregateRating|reviewRating/);
  assert.doesNotMatch(read('docs/collection/index.html'),/review-form|scripts\/reviews\.js|css\/reviews\.css/);
  for(const path of ['css/reviews.css','scripts/reviews.js'])assert.equal(read('docs/assets/'+path),read('shunyi-source/static/assets/'+path));
});

test('a rating only appears when provided, and a review is rendered as plain text',()=>{
  const html=build([{text:'<strong>A & B</strong>'},{text:'OK',rating:4}]);
  assert.match(html,/&lt;strong&gt;A &amp; B&lt;\/strong&gt;/);
  assert.equal(html.match(/class="review-score"/g).length,1);
  assert.match(html,/aria-label="4 \/ 5"/);
  assert.equal(html.match(/class="ico star-filled"/g).length,4);
  assert.equal(html.match(/class="ico star-outline"/g).length,1);
  assert.throws(()=>build([{text:'bad',rating:6}]),/Invalid review/);
  assert.throws(()=>build([{text:'  '}]),/Invalid review/);
  assert.doesNotMatch(build([{text:'one'}]),/review-pager/);
  assert.equal(build([]),undefined);
});

test('examples share one label outside the carousel and only customer ratings appear once a review is published',()=>{
  const examples=[{text:'Demo A',exampleRating:4},{text:'Demo B',exampleRating:5}];
  const preview=build([],examples);
  assert.equal(preview.match(/class="review-note"/g).length,1);
  assert.match(preview,/<div class="review-title">客戶評價<\/div>\s*<div class="review-inner"/);
  const entries=[...preview.matchAll(/<figure class="review-entry">([\s\S]*?)<\/figure>/g)];
  assert.equal(entries.length,examples.length);
  for(const [i,[,entry]] of entries.entries()){
    assert.doesNotMatch(entry,/review-note|review-example|留言及評分均為範例|（化名）/);
    assert.equal((entry.match(/class="ico star-filled"/g)||[]).length,examples[i].exampleRating);
    assert.equal((entry.match(/class="ico star-(?:filled|outline)"/g)||[]).length,5);
  }
  const published=build([{text:'Customer',rating:2}],examples);
  assert.match(published,/aria-label="2 \/ 5"/);
  assert.match(published,/class="review-title">客戶評價</);
  assert.doesNotMatch(published,/Demo|review-note|評價示例/);
  assert.throws(()=>build(examples),/Invalid review/);
  assert.throws(()=>build([],[{text:'Wrong field',rating:4}]),/Invalid review/);
});

test('names appear without suffixes, unnamed entries say anonymous and neither is rendered as markup',()=>{
  const html=build([{alias:'陳小姐',text:'OK'},{text:'Hello'},{alias:'<em>A</em>',text:'Test'}]);
  assert.match(html,/陳小姐<\/span><\/figcaption>/);
  assert.match(html,/<figcaption><span>匿名<\/span>/);
  assert.match(html,/&lt;em&gt;A&lt;\/em&gt;/);
});

test('contact page accepts a review with no default stars or publication permission',()=>{
  const contact=read('docs/contact/index.html');
  assert.match(contact,/data-open="review-form"/);
  const dialog=contact.match(/<dialog id="review-form"[^]*?<\/dialog>/)[0];
  assert.match(dialog,/method="dialog"/);
  assert.deepEqual([...dialog.matchAll(/name="rating" value="(\d)"/g)].map(m=>m[1]),['1','2','3','4','5']);
  assert.match(dialog,/<textarea [^>]*required/);
  assert.match(dialog,/type="checkbox" id="review-share"/);
  assert.doesNotMatch(dialog,/\bchecked\b/);
  assert.doesNotMatch(read('docs/assets/scripts/reviews.js'),/localStorage|sessionStorage|innerHTML/);
});
