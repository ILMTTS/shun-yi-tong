import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const script=readFileSync(new URL('../shunyi-source/static/assets/scripts/load.js',import.meta.url),'utf8');
function load(languages,{language,query='',saved,legacy,blocked=false,seen=false}={}){
  const window={};
  const values={'shunyi.language.v1':legacy,'shunyi.language.v2':saved};
  const classes=new Set();
  runInNewContext(script,{
    navigator:{languages,language}, window, URL, performance:{},
    location:{href:'https://example.org/'+query},
    localStorage:{getItem(key){if(blocked)throw new Error('Storage disabled');return values[key]??null;}},
    sessionStorage:{getItem(){return seen?'1':null;}},
    document:{documentElement:{classList:classes},addEventListener(){}}
  });
  const {initial,showWelcome}=window.shunyiLanguage;
  assert.equal(classes.has('translating'),initial!=='zh'||showWelcome);
  return window.shunyiLanguage;
}
const open=(tags,options)=>load(tags,options).initial;

test('offer a choice once per tab until the visitor saves a preference',()=>{
  assert.equal(load(['zh-HK']).showWelcome,true);
  assert.equal(load(['en'],{legacy:'zh'}).showWelcome,true);
  assert.equal(load(['zh-CN'],{seen:true}).showWelcome,false);
  assert.equal(load(['zh-HK'],{query:'?lang=en'}).showWelcome,false);
  assert.equal(load(['en'],{saved:'zh'}).showWelcome,false);
});

test('language and script take priority over the phone region',()=>{
  for(const [tag,expected] of [
    ['zh-HK','zh'],['zh-TW','zh'],['zh-MO','zh'],['zh','zh'],['yue-HK','zh'],
    ['zh-CN','zh-CN'],['zh-SG','zh-CN'],['zh_MY','zh-CN'],['zh-Hans-HK','zh-CN'],
    ['zh-Hant-CN','zh'],['zh-Hans','zh-CN'],['en-HK','en'],['en','en']
  ])assert.equal(open([tag]),expected,tag);
});

test('first supported preference wins, with a fallback for limited browser settings',()=>{
  assert.equal(open(['ja-JP','en-GB','zh-CN']),'en');
  assert.equal(open(['bad tag','fr','zh-SG','en']),'zh-CN');
  assert.equal(open(['ja-JP']),'zh');
  assert.equal(open([],{language:'zh-CN'}),'zh-CN');
  assert.equal(open(undefined,{language:'en-US',blocked:true}),'en');
  assert.equal(open([]),'zh');
});

test('explicit links and manual choices override detection, including other picker languages',()=>{
  assert.equal(open(['en-US'],{saved:'zh'}),'zh');
  assert.equal(open(['zh-CN'],{saved:'ja'}),'ja');
  assert.equal(open(['zh-HK'],{query:'?lang=zh-CN',saved:'en'}),'zh-CN');
  assert.equal(open(['en-US'],{query:'?lang=invalid',saved:'invalid'}),'en');
});

test('v1 saved the old default automatically, other legacy languages were deliberate',()=>{
  assert.equal(open(['en-US'],{legacy:'zh'}),'en');
  assert.equal(open(['zh-TW'],{legacy:'zh-CN'}),'zh-CN');
  assert.equal(open(['zh-CN'],{legacy:'en',saved:'zh'}),'zh');
});
