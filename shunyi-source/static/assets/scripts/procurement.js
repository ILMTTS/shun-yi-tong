/* Loaded only for an authenticated administrator on the dashboard and product pages. */
const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};
const root = document.body.dataset.sitePath;
const pageLink = (path, label) => {
  const link = el('a','text-link',label);
  const url = new URL(root + path, location.href);
  const lang = new URL(location.href).searchParams.get('lang');
  if (lang) url.searchParams.set('lang',lang);
  link.href = url.href;
  return link;
};
function outbound(url, label, primary = false) {
  const link = el('a', primary ? 'btn btn-solid' : 'text-link', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer sponsored';
  link.referrerPolicy = 'no-referrer';
  return link;
}

function materialList(product, materials) {
  const list = el('div','supply-list');
  list.append(el('p','supply-note',product.note));
  for (const [kind, keys] of [['主料',product.main],['配件',product.aux]]) {
    for (const key of keys) {
      const {name,offers} = materials[key];
      const group = el('section','supply-group');
      const heading = el('h3');
      heading.append(el('span','',kind),name);
      group.append(heading);
      const eligible = offers.filter(o => !product.exclude.includes(o.url));
      const rank = o => (product.match.includes(o.url) ? 0 : 2) + (o.platform === '淘寶' ? 0 : 1);
      for (const offer of eligible.sort((a,b) => rank(a)-rank(b))) {
        const item = el('div','supply-offer');
        const shop = el('p','supply-shop',offer.platform+' · '+offer.seller);
        if (product.match.includes(offer.url)) shop.append(el('span','','標題有相符珠徑'));
        const title = el('p','supply-title',offer.title);
        title.lang = 'zh-Hans';
        const actions = el('div','supply-actions');
        const search = 'https://s.taobao.com/search?q=' + encodeURIComponent(offer.title);
        actions.append(
          outbound(offer.link,'到'+offer.platform+'採購 ↗',true),
          outbound(search,'淘寶搜原名'),
          outbound(offer.url,'查看貨源')
        );
        item.append(shop,title,actions);
        group.append(item);
      }
      list.append(group);
    }
  }
  list.append(el('p','supply-hint','購買連結來自虎窩淘，可能包含推廣優惠。如已失效，請按「淘寶搜原名」查找同一款材料。'));
  return list;
}

const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s-]+/g,'');
function directory(panel,{products,materials}) {
  const search = el('input','supply-search');
  search.type = 'search';
  search.maxLength = 80;
  search.autocomplete = 'off';
  search.placeholder = '搜尋產品名稱、編號或材料';
  search.setAttribute('aria-label',search.placeholder);
  const count = el('span','supply-count');
  count.setAttribute('role','status');
  const head = el('div','supply-head');
  head.append(el('h2','','淘寶採購'),count,search);
  const results = el('div','supply-results');
  const more = el('button','text-link','顯示更多產品');
  more.type = 'button';
  const rows = Object.entries(products).map(([id,p]) => ({
    id, product:p, terms:normalize([id,p.name,p.description,p.size,...p.main,...p.main.map(k=>materials[k].name)].join(' '))
  }));
  let found, shown;
  function appendBatch() {
    for (const {id,product} of found.slice(shown,shown+8)) {
      const row = el('details','supply-row');
      const summary = el('summary');
      summary.append(el('span','supply-code',id.toUpperCase()),el('strong','',product.name),el('small','',product.size));
      row.append(summary);
      row.addEventListener('toggle',()=>{
        if (!row.open || row.children.length>1) return;
        const contents = materialList(product,materials);
        contents.prepend(pageLink('/products/'+id+'/#procurement','查看產品 ↗'));
        row.append(contents);
      });
      results.append(row);
      shown++;
    }
    more.hidden = shown>=found.length;
  }
  function filter() {
    const query = normalize(search.value);
    found = rows.filter(row=>row.terms.includes(query));
    shown = 0;
    count.textContent = '共 '+found.length+' 款';
    results.replaceChildren();
    if (!found.length) results.append(el('p','supply-note','找不到產品，試試輸入款式編號或材料名稱。'));
    appendBatch();
  }
  search.addEventListener('input',filter);
  more.addEventListener('click',appendBatch);
  panel.append(head,results,more);
  filter();
}

export function view(data, id) {
  const panel = el('section','supply-panel');
  panel.id = 'procurement';
  panel.lang = 'zh-Hant-HK';
  panel.translate = false;
  panel.setAttribute('aria-label','淘寶採購');
  if (id) {
    const product = data.products[id];
    const heading = el('div','supply-head');
    heading.append(el('h2','','淘寶採購'),el('span','supply-code',id.toUpperCase()));
    panel.append(heading,materialList(product,data.materials),pageLink('/members/#procurement','全部產品採購'));
  } else {
    directory(panel,data);
  }
  return panel;
}
