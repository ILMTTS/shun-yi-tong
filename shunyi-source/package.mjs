import {readFileSync as read,writeFileSync as write,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const src=dirname(fileURLToPath(import.meta.url)), root=resolve(src,'..'), web=join(root,'shun-yi-tong');
const fflate=[join(root,'node_modules','fflate'),join(root,'.shunyi-build','tools','node_modules','fflate')].find(existsSync);
if(!fflate)throw Error('Install fflate with npm install before packaging.');
const zip=await import(pathToFileURL(join(fflate,'esm','index.mjs')));
const text=name=>read(join(src,name),'utf8');
const pages=readdirSync(web,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(web.length+1).replaceAll('\\','/'));
if(pages.some(p=>!/(^_headers$|^robots\.txt$|^sitemap\.xml$|\.html$|^assets\/(?:photos|css|scripts|icons|fonts|media)\/[^/]+$|^assets\/search-index\.json$)/.test(p)||p.includes('.netlify'))) throw Error('Unexpected private asset');
const publish=Object.fromEntries(pages.map(f=>[f,read(join(web,f))]));
// Use smaller copies of the two original photographs only in downloads.
const originals={
  'panorama-altar-2560.webp':'7b12163ce4fe3ed7926d49c14fb3f7d9a7d993d761469e0cefb5e17ed4eae23a',
  'altar-1440.webp':'9681cd082b0f3e8410878d5bacd4ec17e0aaf82bccee9a3716da8ed0ef24af9c'
};
for(const [name,digest] of Object.entries(originals)){
  const key='assets/photos/'+name;
  if(publish[key]&&createHash('sha256').update(publish[key]).digest('hex')===digest)
    publish[key]=read(join(src,'export-photos',name));
}
// The downloadable site and editor use fixed-weight subsets to fit the 10 MB cap.
const variableFonts={
  'ming.woff2':'b2852e8290b99e9f234c44eee329dffa5732287e4105ee1ab99acaddfaec7e60',
  'ming-sc.woff2':'01e249c8af405fd2fc13b3cd1f1484c47452925142f43ca6ad372bb8e314c322'
};
for(const [name,digest] of Object.entries(variableFonts)){
  const key='assets/fonts/'+name;
  if(!publish[key]||createHash('sha256').update(publish[key]).digest('hex')!==digest)continue;
  publish[key]=read(join(src,'export-fonts',name));
  const css='assets/css/site.css';
  publish[css]=Buffer.from(publish[css].toString().split('\n').map(line=>
    line.startsWith('@font-face')&&line.includes('/'+name+'?') ? line.replace('font-weight:350 800','font-weight:450') : line
  ).join('\n'));
}
const packed=zip.zipSync(publish,{level:6});
if(packed.length>=10_000_000)throw Error('ZIP must be less than 10 MB. Reduce media size before exporting.');
write(join(root,'shun-yi-tong.zip'),packed);
console.log('Website archive:',packed.length,'bytes');
const archive=Object.fromEntries(Object.entries(publish).filter(([k])=>!k.endsWith('.html')&&!['robots.txt','sitemap.xml','assets/search-index.json','assets/icons/lotus.svg'].includes(k)).map(([k,v])=>[k,v.toString('base64')]));
const seed={catalog:JSON.parse(text('catalog.json')),photos:{},pagesUrl:process.env.SITE_PAGES_URL||'https://ilmtts.github.io/shun-yi-tong'};
const icons=text('icons.mjs').replaceAll('export const','const');
const render=text('render.mjs').replace(/^import .*$/m,'').replace('export function render','function render');
const js=`/*! ${read(join(fflate,'LICENSE'),'utf8')} */\n`+read(join(fflate,'umd','index.js'),'utf8')+'\n;{\n'+icons+'\nconst I=icon,arr=longArrow;\n'+render+'\n;'+text('editor-client.js')+'\n}';
const html=text('editor-shell.html')
 .replace('__SEED__',()=>JSON.stringify(seed).replaceAll('<','\\u003c'))
 .replace('__FILES__',()=>JSON.stringify(archive))
 .replace('__SCRIPTS__',()=>js.replaceAll('</script','<\\/script'));
write(join(root,'順願閣-編輯器.html'),html,'utf8');
console.log('ZIP:',pages.length,'public files, editor embeds',Object.keys(archive).length,'static assets.');
