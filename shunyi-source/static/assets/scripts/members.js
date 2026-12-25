/* The local membership vault never sends account data off the device. */
(() => {
  'use strict';

  const access = window.shunyiAccess;
  const version = 1;
  const rounds = 600_000;
  const activityLimit = 2_000;
  const savedLimit = 100;
  const cartLimit = 20, quantityLimit = 99;
  const sessionLifetime = 8 * 60 * 60 * 1000;
  const backupLimit = 2_000_000;
  const namespace = 'shunyi.members.v1:' + document.body.dataset.profile + ':' + document.body.dataset.sitePath;
  const sessionStore = namespace + ':session';
  const page = document.body.dataset.page;
  let supported = false;
  try {
    supported = Boolean(globalThis.crypto?.subtle && globalThis.indexedDB && globalThis.sessionStorage);
  } catch { /* Blocked site storage must not prevent browsing the catalogue. */ }
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  const labels = Object.freeze({
    visit:'瀏覽頁面', login:'登入會員', logout:'登出會員', search:'使用網站搜尋', result:'開啟搜尋結果',
    series:'切換選物系列', filter:'篩選選物', pairing:'篩選配搭', example:'查看範例',
    save:'加入收藏', remove:'移除收藏', photo:'查看商品相片', zoom:'放大商品相片',
    slide:'切換首頁主圖', rotation:'調整輪播', film:'播放短片', pause:'暫停短片', finish:'看完短片',
    faq:'打開常見問題', details:'收起常見問題', collection:'開啟收藏清單',
    contact:'前往 WhatsApp', copy:'複製電話號碼', menu:'打開選單',
  });

  let database, session, vault, expiry;
  let operations = Promise.resolve();
  let pending = 0;
  let channel;
  const idPattern = /^[a-z0-9-]{1,70}$/;
  const keyPattern = /^[A-Za-z0-9+/]{43}=$/;
  const pathPattern = /^\/(?:[a-z0-9-]+\/)*(?:\?(?:series=[a-z0-9-]+(?:&wish=[a-z0-9-]+)?|wish=[a-z0-9-]+|occasion=[a-z0-9-]+|photo=[1-9]\d?))?(?:#[a-z0-9-]{1,80})?$/;
  const exists = (object, key) => Object.hasOwn(object, key);
  function b64(bytes) {
    if (bytes.toBase64) return bytes.toBase64();
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(binary);
  }
  function from64(text) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  const random = size => crypto.getRandomValues(new Uint8Array(size));
  const uid = () => b64(random(16)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const limited = (text, limit) => String(text ?? '').trim().replace(/\s+/g, ' ').slice(0, limit);
  const safePath = path => typeof path === 'string' && path.length <= 180 && pathPattern.test(path) ? path : '';
  const memberError = (code, message) => Object.assign(new Error(message), {code});
  const unavailable = () => memberError('unavailable', '瀏覽器未能開啟本機會員儲存空間。');
  const changed = () => memberError('changed', '會員狀態已在另一個分頁更新，請重新登入。');
  const wrongPassword = () => memberError('locked', '會員名稱或密碼有誤，請再試一次。');

  function normalizeName(name) {
    const display = String(name).normalize('NFKC').trim().replace(/\s+/g, ' ');
    if (!/^[\p{L}\p{N}][\p{L}\p{N} .・_-]{1,31}$/u.test(display)) {
      throw memberError('name', '請輸入 2 至 32 個字的會員名稱，可用中英文、數字、空格或連字號。');
    }
    return display;
  }

  async function identify(name) {
    const hash = await crypto.subtle.digest('SHA-256', encoder.encode('shunyi-member:' + name.toLowerCase()));
    return b64(new Uint8Array(hash));
  }

  async function derive(password, salt) {
    const input = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bytes = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:from64(salt), iterations:rounds}, input, 256));
    const raw = b64(bytes);
    bytes.fill(0);
    return raw;
  }

  function importKey(raw) {
    return crypto.subtle.importKey('raw', from64(raw), 'AES-GCM', false, ['encrypt','decrypt']);
  }

  function aad(id, salt) {
    return encoder.encode('shunyi-member:' + version + ':' + id + ':' + salt);
  }

  function validRecord(row) {
    return row && typeof row.id === 'string' && typeof row.salt === 'string' && typeof row.iv === 'string' &&
      keyPattern.test(row.id) && /^[A-Za-z0-9+/]{22}==$/.test(row.salt) &&
      /^[A-Za-z0-9+/]{16}$/.test(row.iv) && typeof row.data === 'string' && row.data.length <= backupLimit;
  }

  function eventRecord(row) {
    if (!row || typeof row.id !== 'string' || !/^[A-Za-z0-9_-]{22}$/.test(row.id) ||
        typeof row.type !== 'string' || !exists(labels, row.type) ||
        !Number.isSafeInteger(row.at) || row.at < 0 || row.at > 8.64e15) return null;
    return {id:row.id, type:row.type, at:row.at, subject:limited(row.subject, 100), path:safePath(row.path)};
  }

  function activities(records) {
    const unique = new Map();
    for (const item of records) {
      const row = eventRecord(item);
      if (row) unique.set(row.id, row);
    }
    return [...unique.values()].sort((a,b) => a.at - b.at).slice(-activityLimit);
  }

  function favorites(ids) {
    return [...new Set(ids.filter(id => typeof id === 'string' && idPattern.test(id)))].slice(0, savedLimit);
  }

  const validCartKey = (id, variant) => typeof id === 'string' && idPattern.test(id) &&
    typeof variant === 'string' && variant.length <= 80 && !/[\r\n]/.test(variant);
  function cartRows(rows) {
    const unique = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      if (row && validCartKey(row.id,row.variant) && Number.isInteger(row.quantity) && row.quantity > 0 && row.quantity <= quantityLimit) {
        const {id,variant,quantity} = row;
        unique.set(id+':'+variant,{id,variant,quantity});
      }
    }
    return [...unique.values()].slice(0,cartLimit);
  }

  // Only the pre-provisioned key can open the authenticated panel. Never
  // accept a role from a display name, a stored flag or a local profile.
  async function openPanel(id, key) {
    if (id !== access?.id) return null;
    const bytes = await crypto.subtle.decrypt({
      name:'AES-GCM', iv:from64(access.iv),
      additionalData:encoder.encode('shunyi-admin:v1:' + id),
    }, key, from64(access.data));
    const panel = JSON.parse(decoder.decode(bytes));
    if (await identify(panel.name) !== id || typeof panel.panel !== 'string') throw wrongPassword();
    return panel;
  }

  async function decrypt(row, key, admin) {
    if (!validRecord(row)) throw Error('Invalid membership file');
    const bytes = await crypto.subtle.decrypt({name:'AES-GCM', iv:from64(row.iv), additionalData:aad(row.id, row.salt)}, key, from64(row.data));
    const data = JSON.parse(decoder.decode(bytes));
    if (typeof data.name !== 'string' || typeof data.recording !== 'boolean' ||
        !Array.isArray(data.favorites) || !Array.isArray(data.events)) throw Error('Invalid membership record');
    const name = admin ? admin.name : normalizeName(data.name);
    if ((admin && (data.name !== name || row.salt !== access.salt)) || await identify(name) !== row.id) throw changed();
    return {
      name,
      recording:Boolean(admin && data.recording),
      favorites:favorites(data.favorites),
      cart:cartRows(data.cart),
      events:activities(data.events),
    };
  }

  async function encrypt(head, data, key) {
    const iv = random(12);
    const cipher = await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:aad(head.id, head.salt)}, key, encoder.encode(JSON.stringify(data)));
    const next = {...head, revision:uid(), iv:b64(iv), data:b64(new Uint8Array(cipher))};
    if (next.data.length > backupLimit - 500) throw memberError('limit','紀錄檔案已滿，請先匯出備份及清理紀錄。');
    return next;
  }

  function getDatabase() {
    if (!supported) return Promise.reject(unavailable());
    if (!database) {
      database = new Promise((resolve, reject) => {
        const request = indexedDB.open(namespace, version);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('vaults', {keyPath:'id'});
        };
        request.onsuccess = () => {
          request.result.onversionchange = () => {
            request.result.close();
            database = undefined;
          };
          resolve(request.result);
        };
        request.onerror = request.onblocked = () => reject(unavailable());
      }).catch(err => {
        database = undefined;
        throw err;
      });
    }
    return database;
  }

  async function read(id) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const store = db.transaction('vaults', 'readonly').objectStore('vaults');
      const request = id ? store.get(id) : store.count();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(unavailable());
    });
  }

  // Encryption happens outside the transaction. Comparing revisions in a single
  // read/write transaction prevents losing changes made in another tab.
  async function commit(id, expected, row) {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('vaults', 'readwrite');
      const store = transaction.objectStore('vaults');
      const read = store.get(id);
      let saved = false;
      read.onsuccess = () => {
        if ((read.result?.revision ?? null) !== expected) return;
        if (row) store.put(row);
        else store.delete(id);
        saved = true;
      };
      transaction.oncomplete = () => resolve(saved);
      transaction.onabort = () => reject(unavailable());
    });
  }

  function queue(action) {
    pending++;
    const next = operations.then(action);
    operations = next.catch(() => {}).finally(() => pending--);
    return next;
  }

  function notifyUpdate() {
    window.dispatchEvent(new Event('shunyi:memberchange'));
  }

  function publishUpdate(id) {
    channel?.postMessage(id);
    notifyUpdate();
  }

  function snapshot() {
    if (!session || !vault || session.expires <= Date.now()) return null;
    return {
      name:vault.name, admin:Boolean(session.admin), favorites:[...vault.favorites],
      recording:Boolean(session.admin && vault.recording),
      cart:cartRows(vault.cart),
      count:session.admin ? vault.events.length : 0,
    };
  }

  function forgetSession() {
    clearTimeout(expiry);
    session = vault = null;
    try { sessionStorage.removeItem(sessionStore); } catch { /* Browser storage can be blocked. */ }
    notifyUpdate();
  }

  function planExpiry() {
    clearTimeout(expiry);
    if (!session) return;
    expiry = setTimeout(() => {
      if (session && session.expires <= Date.now()) forgetSession();
      else planExpiry();
    }, Math.max(0, session.expires - Date.now()));
  }

  function checkTabStorage() {
    const testKey = sessionStore + ':test';
    try {
      sessionStorage.setItem(testKey, '');
      sessionStorage.removeItem(testKey);
    } catch {
      throw memberError('session', '請允許瀏覽器儲存網站資料，再登入本機會員。');
    }
  }

  function remember(row, key, raw, data, admin = null) {
    const next = {id:row.id, generation:row.generation, expires:Date.now() + sessionLifetime, raw};
    try { sessionStorage.setItem(sessionStore, JSON.stringify(next)); }
    catch {
      throw memberError('session', '請允許瀏覽器儲存網站資料，再登入本機會員。');
    }
    session = {...next, key, admin};
    delete session.raw;
    vault = data;
    planExpiry();
    notifyUpdate();
  }

  async function recoverSession() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(sessionStore) || 'null'); }
    catch { /* An invalid or unavailable session is signed out below. */ }
    if (!saved && !session) return;
    try {
      if (!saved || !keyPattern.test(saved.id) || !keyPattern.test(saved.raw) ||
          !Number.isSafeInteger(saved.expires) || saved.expires <= Date.now()) throw changed();
      const row = await read(saved.id);
      if (!row || row.generation !== saved.generation) throw changed();
      const key = await importKey(saved.raw);
      const admin = await openPanel(saved.id, key);
      const data = await decrypt(row, key, admin);
      session = {id:saved.id, generation:saved.generation, expires:saved.expires, key, admin};
      vault = data;
      planExpiry();
      notifyUpdate();
    } catch { forgetSession(); }
  }

  function activeSession() {
    if (!snapshot()) {
      if (session) forgetSession();
      throw memberError('expired', '會員已鎖定，請重新登入。');
    }
    return session;
  }

  function append(data, row) {
    if (!row || !data.recording) return;
    data.events.push(row);
    if (data.events.length > activityLimit) data.events.shift();
  }

  const entry = (type, subject='', path=page) => ({
    id:uid(), type, subject:limited(subject, 100), path:safePath(path), at:Date.now(),
  });

  async function update(change) {
    const opened = activeSession();
    for (let attempt = 0; attempt < 6; attempt++) {
      const row = await read(opened.id);
      if (!row || row.generation !== opened.generation) {
        forgetSession();
        throw changed();
      }
      const next = await decrypt(row, opened.key, opened.admin);
      const result = change(next);
      if (result === false) return false;
      const encoded = await encrypt(row, next, opened.key);
      if (opened !== activeSession()) throw changed();
      if (await commit(row.id, row.revision, encoded)) {
        vault = next;
        publishUpdate(row.id);
        return result;
      }
    }
    throw memberError('busy', '有另一個分頁正在更新紀錄，請再試一次。');
  }

  async function start(name, password, saved) {
    if (password.length < 12 || password.length > 128) {
      throw memberError('password', '請設定 12 至 128 個字元的密碼。');
    }
    const display = normalizeName(name);
    checkTabStorage();
    const id = await identify(display);
    if (await read(id)) throw memberError('duplicate', '這個會員名稱已在此瀏覽器使用，請登入或選擇另一個名稱。');
    const salt = b64(random(16));
    const raw = await derive(password, salt);
    const key = await importKey(raw);
    const data = {name:display, recording:false, favorites:favorites(saved), cart:[], events:[]};
    const row = await encrypt({id, salt, generation:uid()}, data, key);
    if (!await commit(id, null, row)) throw memberError('duplicate', '這個會員名稱已在此瀏覽器使用。');
    remember(row, key, raw, data);
  }

  async function unlock(name, password) {
    checkTabStorage();
    if (!password || password.length > 128) throw wrongPassword();
    const display = String(name).trim().toLowerCase();
    const id = await identify(display.includes('@') ? display : normalizeName(name));
    const provisioned = id === access?.id;
    let row = await read(id);
    if (!row && !provisioned) throw wrongPassword();
    const salt = provisioned ? access.salt : row.salt;
    const raw = await derive(password, salt);
    const key = await importKey(raw);
    let admin, data;
    try {
      admin = await openPanel(id, key);
      if (admin && admin.name !== display) throw wrongPassword();
      if (row) data = await decrypt(row, key, admin);
    } catch { throw wrongPassword(); }
    if (!row) {
      if (!admin) throw wrongPassword();
      data = {name:admin.name, recording:false, favorites:[], cart:[], events:[]};
      row = await encrypt({id, salt, generation:uid()}, data, key);
      if (!await commit(id, null, row)) throw changed();
    }
    if ((await read(id))?.generation !== row.generation) throw changed();
    remember(row, key, raw, data, admin);
    if (data.recording) await update(next => append(next, entry('login')));
  }

  async function lock(remove = false) {
    const opened = activeSession();
    // The generation invalidates other tabs and history entries restored from cache.
    try {
      for (let attempt = 0; attempt < 6; attempt++) {
        const row = await read(opened.id);
        if (!row || row.generation !== opened.generation) {
          if (remove && row) throw changed();
          return;
        }
        let next;
        if (!remove) {
          next = {...row, generation:uid(), revision:uid()};
          const data = await decrypt(row, opened.key, opened.admin);
          if (data.recording) {
            append(data, entry('logout'));
            next = await encrypt(next, data, opened.key);
          }
        }
        if (await commit(row.id, row.revision, next)) {
          channel?.postMessage(row.id);
          return;
        }
      }
      throw memberError('busy', '會員資料正在更新，請再試一次。');
    } finally {
      if (!remove) forgetSession();
    }
  }

  async function backup() {
    const opened = activeSession();
    const row = await read(opened.id);
    if (!row || row.generation !== opened.generation) throw changed();
    const {id, salt, iv, data} = row;
    return JSON.stringify({app:'shunyi-member', version, id, salt, iv, data});
  }

  function asAdmin(action) {
    const opened = session;
    if (!snapshot()?.admin) return Promise.reject(changed());
    return queue(() => {
      if (opened !== activeSession() || !opened.admin) throw changed();
      return action();
    });
  }

  function record(type, subject, path) {
    if (!snapshot()?.recording || !exists(labels, type)) return null;
    const row = entry(type, subject, path);
    return queue(() => update(data => {
      if (!data.recording) return false;
      append(data, row);
    })).catch(() => {
      window.dispatchEvent(new Event('shunyi:activityerror'));
    });
  }

  function toggleSaved(id, subject, remove = false) {
    if (!idPattern.test(id)) return Promise.resolve(false);
    return queue(() => update(data => {
      const had = data.favorites.includes(id);
      const add = !had && !remove;
      if (remove && !had) return false;
      if (add && data.favorites.length >= savedLimit) {
        throw memberError('limit', '收藏已達 100 款，請先移除一款。');
      }
      data.favorites = add ? [...data.favorites, id] : data.favorites.filter(item => item !== id);
      append(data, entry(add ? 'save' : 'remove', subject, '/products/' + id + '/'));
      return {added:add};
    })).then(result => Boolean(result?.added));
  }

  function refreshFromOtherTab() {
    const opened = session;
    if (!opened) return;
    try {
      if (opened.expires <= Date.now()) {
        forgetSession();
        return;
      }
      return read(opened.id).then(async row => {
        if (row?.generation !== opened.generation) forgetSession();
        else {
          vault = await decrypt(row, opened.key, opened.admin);
          notifyUpdate();
        }
      }).catch(forgetSession);
    } catch { forgetSession(); }
  }

  if (supported && typeof BroadcastChannel === 'function') {
    try {
      channel = new BroadcastChannel(namespace);
      channel.onmessage = ({data}) => {
        if (session?.id === data) queue(refreshFromOtherTab);
      };
    } catch { /* Single-tab membership remains available. */ }
  }

  const ready = supported ? queue(recoverSession) : Promise.resolve();
  window.addEventListener('pagehide', e => {
    if (e.persisted) {
      clearTimeout(expiry);
      session = vault = null;
      notifyUpdate();
    }
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted && supported) queue(recoverSession);
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && session) queue(refreshFromOtherTab);
  });

  function changeCart(id,variant,delta) {
    if (!validCartKey(id,variant) || ![-1,0,1].includes(delta)) return Promise.reject(Error('Invalid cart change'));
    return queue(() => update(data => {
      const cart = data.cart;
      const row = cart.find(item => item.id===id && item.variant===variant);
      if (!row && delta !== 1) return false;
      if (!row && cart.length === cartLimit) throw memberError('limit','購物車已達 20 個款式，請先移除一款。');
      if (row?.quantity === quantityLimit && delta === 1) throw memberError('limit','每個款式最多可加入 99 件。');
      const quantity = delta ? (row?.quantity || 0) + delta : 0;
      if (!row) cart.push({id,variant,quantity});
      else if (quantity) row.quantity = quantity;
      else cart.splice(cart.indexOf(row),1);
    }));
  }


  // Only a verified administrator on a relevant page needs the private catalogue.
  const purchase = document.getElementById('purchase');
  const selectedSku = () => purchase?.querySelector('[name="variant"]:checked')?.dataset.sku || purchase?.dataset.product;
  let item = selectedSku();
  const dashboard = document.getElementById('member-admin');
  if (item || dashboard) {
    let current, currentItem, panel, request=0;
    async function syncProcurement() {
      const opened = snapshot()?.admin ? session : null;
      if (opened === current && item === currentItem) return;
      current = opened;
      const sku=currentItem=item, run=++request;
      panel?.remove();
      panel = null;
      if (!opened) return;
      let next;
      try {
        const [{default:sealed},{view}] = await Promise.all([
          import('./procurement-data.js?v=2'),
          import('./procurement.js?v=1')
        ]);
        if (run !== request || opened !== session || !snapshot()?.admin) return;
        const bytes = await crypto.subtle.decrypt({
          name:'AES-GCM', iv:from64(sealed.iv),
          additionalData:encoder.encode('shunyi-procurement:v1:' + opened.id),
        }, opened.key, from64(sealed.data));
        if (run !== request || opened !== session || !snapshot()?.admin) return;
        next = view(JSON.parse(decoder.decode(bytes)),sku);
      } catch {
        if (run !== request || opened !== session || !snapshot()?.admin) return;
        next = document.createElement('p');
        next.setAttribute('role','status');
        next.textContent = '未能載入採購資料，請重新整理頁面。';
      }
      panel = next;
      if (item) document.getElementById('purchase').after(panel);
      else {
        const supply = document.getElementById('member-supply');
        if (supply) supply.append(panel);
        else dashboard.before(panel);
      }
      if (location.hash === '#procurement') panel.scrollIntoView({block:'start'});
    }
    document.addEventListener('shunyi:variant',event=>{
      item=event.detail.sku;
      syncProcurement();
    });
    window.addEventListener('shunyi:memberchange',syncProcurement);
    ready.then(syncProcurement);
  }

  window.shunyiMember = Object.freeze({
    ready, supported, labels, activityLimit, snapshot,
    count:() => read(),
    adminPanel:() => snapshot()?.admin ? session.admin.panel : null,
    events:() => snapshot()?.admin ? vault.events.map(row => ({...row})).reverse() : [],
    register:(name, password, saved = []) => queue(() => start(name, password, Array.isArray(saved) ? saved : [])),
    signIn:(...args) => queue(() => unlock(...args)),
    signOut:() => queue(() => lock()),
    delete:() => asAdmin(async () => { await lock(true); forgetSession(); }),
    export:() => asAdmin(backup),
    setRecording:enabled => asAdmin(() => update(data => { data.recording = Boolean(enabled); })),
    clear:() => asAdmin(() => update(data => { data.events = []; })),
    removeEvent:id => asAdmin(() => update(data => { data.events = data.events.filter(row => row.id !== id); })),
    record, toggleSaved, changeCart,
    pruneSaved:allowed => queue(() => update(data => { data.favorites = data.favorites.filter(id => allowed.has(id)); })),
    hasPending:() => pending > 0 && Boolean(session),
    flush:() => operations,
  });
})();
