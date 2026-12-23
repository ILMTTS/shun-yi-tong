import {readFileSync as read,writeFileSync as write,readdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const src=dirname(fileURLToPath(import.meta.url)), root=resolve(src,'..'), web=join(root,'shun-yi-tong');
const fflate=[join(root,'node_modules','fflate'),join(root,'.shunyi-build','tools','node_modules','fflate')].find(existsSync);
if(!fflate)throw Error('Install fflate with npm install before packaging.');
const zip=await import(pathToFileURL(join(fflate,'esm','index.mjs')));
const text=name=>read(join(src,name),'utf8');
const catalog=JSON.parse(text('catalog.json'));
const products=new Set(catalog.products.map(p=>p.id));
const categories=new Set(catalog.categories.map(c=>c.id));
const keepFile=path=>{
  // A previous build can leave sample photos and superseded detail pages on disk.
  if(path.startsWith('assets/photos/'))return /^assets\/photos\/(?:(?:altar|hands|incense|offering|panorama-altar|portrait-altar)-\d+\.webp|share\.jpg)$/.test(path);
  if(path.startsWith('assets/processed/')){
    const slot=path.match(/^assets\/processed\/([a-z0-9-]+)__\d{3}\.webp$/);
    return !!slot && products.has(slot[1]);
  }
  if(path.startsWith('products/'))return products.has(path.split('/')[1])&&path.endsWith('/index.html');
  if(path.startsWith('collection/')&&path!=='collection/index.html')return categories.has(path.split('/')[1])&&path.endsWith('/index.html');
  return !path.startsWith('catalog/');
};
const pages=readdirSync(web,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).slice(web.length+1).replaceAll('\\','/')).filter(keepFile);
if(pages.some(p=>!/(^_headers$|^robots\.txt$|^sitemap\.xml$|\.html$|^assets\/(?:photos|processed|css|scripts|icons|fonts|media)\/[^/]+$|^assets\/search-index\.json$)/.test(p)||p.includes('.netlify'))) throw Error('Unexpected private asset');
for(const id of products)if(!pages.includes('products/'+id+'/index.html'))throw Error('Rebuild the site first. Missing '+id);
if(!pages.includes('assets/icons/product-pending.svg'))throw Error('Missing product-pending.svg');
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
// Use the compact font subsets only when the source files match.
const variableFonts={
  'ming.woff2':'7932ec681d191142088056480d61d388b066defe74cfb43c68c38edefebce80c',
  'ming-sc.woff2':'d6b15cfcac256b0841f282bac844210d7f77332f9e90c1228fc07be78a2cd4d2'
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
write(join(root,'shun-yi-tong.zip'),packed);
console.log('Website archive:',packed.length,'bytes');
const archive=Object.fromEntries(Object.entries(publish).filter(([k])=>!k.endsWith('.html')&&!['robots.txt','sitemap.xml','assets/search-index.json','assets/icons/lotus.svg'].includes(k)).map(([k,v])=>[k,v.toString('base64')]));
const seed={catalog,pagesUrl:process.env.SITE_PAGES_URL||'https://ilmtts.github.io/shun-yi-tong'};
const icons=text('icons.mjs').replaceAll('export const','const');
const render=text('render.mjs').replace(/^import .*$/m,'').replace('export function render','function render');
const js=`/*! ${read(join(fflate,'LICENSE'),'utf8')} */\n`+read(join(fflate,'umd','index.js'),'utf8')+'\n;{\n'+icons+'\nconst I=icon,arr=longArrow;\n'+render+'\n;'+text('editor-client.js')+'\n}';
const html=text('editor-shell.html')
 .replace('__SEED__',()=>JSON.stringify(seed).replaceAll('<','\\u003c'))
 .replace('__FILES__',()=>JSON.stringify(archive))
 .replace('__SCRIPTS__',()=>js.replaceAll('</script','<\\/script'));
write(join(root,'順願閣-編輯器.html'),html,'utf8');
console.log('ZIP:',pages.length,'public files, editor embeds',Object.keys(archive).length,'static assets.');
