/* Prices always start from the unrounded, original HKD or TWD amount.
   Coinbase gives current reference rates, not executable bank quotes.
   Its Last-Modified is the API response time, not a market trade time. */
(() => {
  'use strict';
  const locales = {
    zh:    ['', '參考匯率', '上次報價', '每日參考匯率', '離線參考匯率', '查詢時間'],
    cn:    ['CNY', '参考汇率', '上次报价', '每日参考汇率', '离线参考汇率', '查询时间'],
    en:    ['USD', 'Indicative rates', 'Last quote', 'Daily rates', 'Offline rates', 'Checked'],
    fil:   ['PHP', 'Tantiyang palitan', 'Huling palitan', 'Arawang palitan', 'Offline na palitan', 'Sinuri'],
    id:    ['IDR', 'Kurs acuan', 'Kurs terakhir', 'Kurs harian', 'Kurs luring', 'Diperiksa'],
    hi:    ['INR', 'सांकेतिक दरें', 'पिछली दरें', 'दैनिक दरें', 'ऑफ़लाइन दरें', 'जाँच समय'],
    th:    ['THB', 'อัตราอ้างอิง', 'อัตราก่อนหน้า', 'อัตรารายวัน', 'อัตราออฟไลน์', 'ตรวจสอบเมื่อ'],
    ja:    ['JPY', '参考為替レート', '前回の参考レート', '日次レート', 'オフライン参考レート', '取得日時'],
    ko:    ['KRW', '참고 환율', '이전 환율', '일별 환율', '오프라인 환율', '조회 시각'],
    ms:    ['MYR', 'Kadar rujukan', 'Kadar terakhir', 'Kadar harian', 'Kadar luar talian', 'Disemak'],
    fr:    ['EUR', 'Taux indicatifs', 'Derniers taux', 'Taux journaliers', 'Taux hors ligne', 'Consulté le'],
    de:    ['EUR', 'Referenzkurse', 'Letzte Kurse', 'Tageskurse', 'Offline-Kurse', 'Abgerufen']
  };
  const codes = [...new Set(['TWD',...Object.values(locales).map(v=>v[0]).filter(Boolean)])];
  const currentURL = 'https://api.coinbase.com/v2/exchange-rates?currency=HKD';
  const dailyURL = 'https://api.frankfurter.dev/v2/rates?base=HKD&quotes=' + codes.join(',');
  const storageKey = 'syk.fx.v1', interval = 120000;
  // Frankfurter v2, HKD base, 2026-12-23. Used only before a better response is available.
  const backup = {provider:'Frankfurter', daily:true, time:'2026-12-23', checked:0,
    rates:{HKD:1,CNY:0.85455,EUR:0.11926,IDR:2350.52,INR:11.8179,JPY:20.631,KRW:170.72,MYR:0.53239,PHP:8.1914,THB:4.3472,TWD:4.2233,USD:0.12754}};
  function readRates(obj) {
    const rates = {HKD:1};
    for (const code of codes) {
      const value = Number(obj[code]);
      if (!Number.isFinite(value) || value <= 0) throw Error('Missing ' + code);
      rates[code] = value;
    }
    return rates;
  }
  function cached() {
    try {
      const rec = JSON.parse(localStorage.getItem(storageKey));
      if (!rec || !Number.isFinite(rec.checked) || rec.checked <= 0 || rec.checked > Date.now() ||
          !['Coinbase','Frankfurter'].includes(rec.provider) || !Number.isFinite(Date.parse(rec.time)) ||
          Date.parse(rec.time)>Date.now()+300000 || typeof rec.time !== 'string' ||
          (rec.provider==='Frankfurter') !== rec.daily) return null;
      return {...rec,rates:readRates(rec.rates)};
    } catch {return null;}
  }
  let quote = cached() || backup, offline = false, inFlight, attempted = 0;
  const locale = () => {
    const tag = document.documentElement.lang.toLowerCase();
    if (/^zh-(?:cn|hans)/.test(tag)) return locales.cn;
    return locales[tag.split('-')[0]] || locales.zh;
  };
  const formatters = new Map();
  function decimal(value, code) {
    const digits = ['JPY','KRW','IDR'].includes(code)?0:2;
    const tag = code==='HKD'?'en-HK':document.documentElement.lang||'zh-HK';
    const key = tag+'-'+digits;
    if (!formatters.has(key)) formatters.set(key,new Intl.NumberFormat(tag,{maximumFractionDigits:digits}));
    return formatters.get(key).format(value);
  }
  function hkd(value, currency='HKD') {
    return Number(value) / quote.rates[currency];
  }
  function format(low, upper, currency='HKD') {
    const foreign = locale()[0];
    const a = hkd(low,currency);
    const b = upper==null || upper===''?a:hkd(upper,currency);
    if (!Number.isFinite(a)||!Number.isFinite(b)) return '—';
    const range = code =>{
      const x = decimal(a*quote.rates[code],code), y = decimal(b*quote.rates[code],code);
      return x===y?x:x+'–'+y;
    };
    return 'HK$'+range('HKD')+(foreign?'  ≈ '+foreign+' '+range(foreign):'');
  }
  function info() {
    const words = locale();
    const stale = !quote.daily && (Date.now()-Date.parse(quote.time)>600000 ||
      Date.now()-quote.checked>600000 || [0,6].includes(new Date().getUTCDay()));
    const status = !quote.checked || offline ? 4 : quote.daily ? 3 : stale ? 2 : 1;
    const when = quote.daily?quote.time:words[5]+' '+new Date(quote.time).toISOString().slice(0,16).replace('T',' ')+' UTC';
    return words[status]+' · '+quote.provider+' · '+when;
  }
  const selector = '[data-money],[data-fx-info]';
  function update(el) {
    const value = el.hasAttribute('data-money')?format(el.dataset.money,el.dataset.upper,el.dataset.currency||'HKD'):info();
    if (el.textContent!==value) el.textContent=value;
  }
  function render(root=document) {
    if (root.matches?.(selector)) update(root);
    root.querySelectorAll?.(selector).forEach(update);
  }
  async function download(url) {
    const abort = new AbortController();
    const timer = setTimeout(()=>abort.abort(),5000);
    try {
      const res = await fetch(url,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if (!res.ok) throw Error('HTTP '+res.status);
      const data = await res.json(), checked = Date.now();
      if (url===currentURL) {
        if (data.data?.currency!=='HKD') throw Error('Wrong quote currency');
        const advertised = Date.parse(res.headers.get('last-modified'));
        const ts = Number.isFinite(advertised)?advertised:checked;
        if (ts>checked+300000 || ts<checked-86400000) throw Error('Outdated quote');
        return {provider:'Coinbase',daily:false,checked,time:new Date(ts).toISOString(),rates:readRates(data.data.rates)};
      }
      if (!Array.isArray(data)) throw Error('Missing daily rates');
      const rates = {}, days=[];
      for (const row of data) {
        if(row.base!=='HKD'||!codes.includes(row.quote)||!/^\d{4}-\d{2}-\d{2}$/.test(row.date)||
            !Number.isFinite(Date.parse(row.date))||Date.parse(row.date)>checked+86400000) continue;
        rates[row.quote]=row.rate;
        days.push(row.date);
      }
      days.sort();
      return {provider:'Frankfurter',daily:true,checked,time:days[0],rates:readRates(rates)};
    } finally {clearTimeout(timer);}
  }
  function refresh(force=false) {
    if (inFlight) return inFlight;
    const newer = cached();
    if (newer && newer.checked>quote.checked) {quote=newer;offline=false;render();}
    if (!force && Date.now()-Math.max(attempted,quote.checked)<interval) return Promise.resolve();
    attempted=Date.now();
    inFlight = (async()=>{
      let result;
      try {result=await download(currentURL);}
      catch {
        try {result=await download(dailyURL);} catch {}
      }
      if (result && (result.provider==='Coinbase'||Date.parse(result.time)>=Date.parse(quote.time))) {
        quote=result;
        offline=false;
        try {localStorage.setItem(storageKey,JSON.stringify(quote));} catch {}
      } else offline=true;
      render();
      window.dispatchEvent(new Event('shopfx:update'));
    })().finally(()=>{inFlight=null;});
    return inFlight;
  }
  window.ShopFX = {render,format,hkd,refresh,info};
  const start = () => {
    const poll = () => {
      if (!document.hidden && document.querySelector(selector)) refresh();
    };
    const observer = new MutationObserver(changes=>{
      let full=false, added=false;
      for(const change of changes) {
        if(change.type==='attributes') {
          if(change.attributeName==='lang' && change.target===document.documentElement) full=true;
          else if(change.target.matches(selector)) {update(change.target);added=true;}
        } else for(const node of change.addedNodes) if(node.nodeType===1 && (node.matches(selector)||node.querySelector(selector))) {render(node);added=true;}
      }
      if (full) render();
      if ((full || added) && Date.now()-Math.max(attempted,quote.checked)>=interval) poll();
    });
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang','data-money','data-upper','data-currency'],subtree:true,childList:true});
    render();
    poll();
    window.addEventListener('pageshow',poll);
    document.addEventListener('visibilitychange',poll);
    window.addEventListener('online',()=>refresh(true));
    setInterval(poll,interval);
  };
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();
