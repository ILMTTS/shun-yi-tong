import {readFileSync as read,writeFileSync as write,readdirSync,existsSync} from 'node:fs';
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
write(join(root,'順意堂-編輯器.html'),html,'utf8');
console.log('ZIP:',pages.length,'public files, editor embeds',Object.keys(archive).length,'static assets.');
