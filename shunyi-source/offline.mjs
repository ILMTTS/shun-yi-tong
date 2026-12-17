/* These duplicate files are for local use only. The published folder stays separate. */
import {readdirSync as list, readFileSync as read, writeFileSync as write, mkdirSync as mkdir, cpSync as copy} from 'node:fs';
import {dirname, resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'), web=join(root,'shun-yi-tong'), local=join(root,'shunyi-preview');
mkdir(local,{recursive:true});
copy(join(web,'assets'),join(local,'assets'),{recursive:true});
const file=(name,data)=>{const dest=join(local,name);mkdir(dirname(dest),{recursive:true});write(dest,data,'utf8')};
const readText=name=>read(join(web,name),'utf8');
const resources=JSON.parse(readText('assets/search-index.json'));
let js=readText('assets/scripts/site.js')
 .replace('const sitePath = url => document.body.dataset.sitePath + url;',`function sitePath(url){
   const path = document.body.dataset.relative + url.slice(1);
   if(url.startsWith('/assets/')) return path;
   return path.replace(/(\\/)(?=[?#]|$)/,'$1index.html');
 }`)
 .replace('let indexData, loading, timer;',`let indexData=${JSON.stringify(resources)}, loading, timer;`)
 .replace("a.href=url.pathname+url.search;", "a.href=url.href;")
 .replace("if(url.href!==location.href)history.pushState({},'',url);", "if(url.href!==location.href){try{history.pushState({},'',url)}catch{}}");
file('assets/scripts/site.js',js);
const localCss=readText('assets/css/site.css').replace(/url\('\.\.\/(fonts\/[^']+\.woff2)'\)/g,(_m,f)=>"url('data:font/woff2;base64,"+read(join(web,'assets',f)).toString('base64')+"')");
file('assets/css/site.css',localCss);
const pages=list(web,{recursive:true}).filter(name=>name.endsWith('.html'));
for (const filename of pages){
 const prefix='../'.repeat(filename.split(/[\/\\]/g).length-1)||'./';
 let page=readText(filename).replace(/<link rel="preload" [^>]*>/g,'')
   .replace(/href="\/(?!assets\/)([^"?#]*)([?#][^"]*)?"/g,(all,slug,post='')=>'href="'+prefix+slug+'index.html'+post+'"')
   .replaceAll('/assets/',prefix+'assets/')
   .replace('<body class=', '<body data-relative="'+prefix+'" class=')
   .replace(/<track (.*?)>/g,()=>'<track kind="captions" src="data:text/vtt;base64,'+read(join(web,'assets/media/yat-nim.vtt')).toString('base64')+'" srclang="zh-Hant" label="繁體中文">');
 file(filename,page);
}
console.log('Local preview created', pages.length, 'pages.');
