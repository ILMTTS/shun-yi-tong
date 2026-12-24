(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const member = window.shunyiMember;
  const status = byId('member-start-status');
  const access = byId('member-access');
  const dashboard = byId('member-dashboard');
  const form = byId('member-form');
  const modes = [...access.querySelectorAll('[data-member-mode]')];
  const nameInput = byId('member-name');
  const password = byId('member-password');
  const confirmation = byId('member-confirm-password');
  const createOptions = byId('member-create-options');
  const importGuest = byId('member-import-guest');
  const submit = byId('member-submit');
  const formMessage = byId('member-form-message');
  const admin = byId('member-admin');
  const signOut = byId('member-signout');
  let panelMessage, recording, options, recent, recentItems, filter, more,
    downloadEvents, exportBackup, clear, deleteMember, confirmPanel;
  const productLinks = new Map();
  const pageSize = 25;
  window.addEventListener('shunyi:language',()=>{if(panelActive())renderHistory()});
  const clock = new Intl.DateTimeFormat('zh-HK', {hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const modeLabels = {signin:'登入', register:'建立本機會員'};
  const categories = {
    browse:['visit','search','result','example','faq','details','menu'],
    select:['series','filter','pairing','slide','rotation'],
    favorites:['collection','save','remove'],
    media:['photo','zoom','film','pause','finish'],
    contact:['contact','copy'],
    account:['login','logout'],
  };
  let mode, busy = false, visible = pageSize, confirmAction, historyIdentity;
  const params = new URL(location.href).searchParams;
  const item = params.get('item');
  const initialMode = ['register','signin'].includes(params.get('mode')) ? params.get('mode') : null;

  function make(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content) el.textContent = content;
    return el;
  }

  function message(node, text='', error=false) {
    if (!node || !node.isConnected) return;
    node.textContent = text;
    node.toggleAttribute('data-error', error);
  }

  function report(node, error) {
    message(node, typeof error.code==='string' ? error.message : '未能讀取或儲存本機資料。請允許此瀏覽器儲存網站資料，再試一次。', true);
  }

  function guestFavorites() {
    const storageKey = document.body.dataset.profile === 'pages' ? 'shunyi.showcase.saved.v1' : 'shunyi.saved.v1';
    try {
      const items = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return Array.isArray(items) ? items : [];
    } catch { return []; }
  }

  function pageLink(path) {
    if (document.body.dataset.relative) {
      return document.body.dataset.relative + path.slice(1).replace(/(?=[?#]|$)/, 'index.html');
    }
    return document.body.dataset.sitePath + path;
  }

  function changeMode(next, moveFocus = false) {
    mode = next;
    const registering = mode === 'register';
    modes.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.memberMode === mode)));
    byId('member-confirm-field').hidden = !registering;
    byId('member-name-help').hidden = !registering;
    byId('member-password-help').hidden = !registering;
    if (registering) {
      nameInput.setAttribute('aria-describedby','member-name-help');
      password.setAttribute('aria-describedby','member-password-help');
    } else {
      nameInput.removeAttribute('aria-describedby');
      password.removeAttribute('aria-describedby');
    }
    createOptions.hidden = !registering;
    byId('member-import-option').hidden = guestFavorites().length === 0;
    confirmation.required = registering;
    password.minLength = registering ? 12 : 1;
    password.autocomplete = registering ? 'new-password' : 'current-password';
    password.value = confirmation.value = '';
    submit.textContent = modeLabels[mode];
    message(formMessage);
    form.hidden = false;
    if (moveFocus) nameInput.focus();
  }

  function controlBusy(on) {
    busy = on;
    form.setAttribute('aria-busy', String(on));
    [...modes, submit, nameInput, password, confirmation, importGuest,
      recording, signOut, downloadEvents, exportBackup, clear, deleteMember]
      .forEach(el => { if (el) el.disabled = on; });
  }

  function createActivity(row) {
    const li = make('li','member-event');
    const time = make('time','member-event-time',clock.format(row.at));
    time.dateTime = new Date(row.at).toISOString();
    const detail = make('div','member-event-detail');
    const type = make('span','member-event-type',member.labels[row.type]);
    detail.append(type);
    if (row.subject && row.subject !== member.labels[row.type]) {
      const item = row.path && row.path !== '/members/' ? make('a','member-event-subject',row.subject) :
        make('strong','member-event-subject',row.subject);
      if (item instanceof HTMLAnchorElement) item.href = pageLink(row.path);
      detail.append(item);
    }
    const remove = byId('member-remove-template').content.firstElementChild.cloneNode(true);
    remove.setAttribute('aria-label','刪除 ' + time.textContent + ' ' + member.labels[row.type] + ' 的紀錄');
    remove.addEventListener('click', () => ask(row.id,'刪除這筆紀錄？',
      time.textContent+'　'+member.labels[row.type]+(row.subject?' · '+row.subject:''),'刪除紀錄'));
    li.append(time, detail, remove);
    return li;
  }

  function panelActive() { return !admin.hidden && member.snapshot()?.admin; }

  function renderHistory() {
    if (!panelActive()) return;
    const calendar = new Intl.DateTimeFormat(document.documentElement.lang==='en'?'en-GB':document.documentElement.lang, {dateStyle:'long'});
    const events = member.events();
    const visited = new Set();
    for (const event of events) {
      if (event.type !== 'visit') continue;
      const id = event.path.match(/^\/products\/([a-z0-9-]+)\//)?.[1];
      if (productLinks.has(id)) visited.add(id);
      if (visited.size === 4) break;
    }
    if (recentItems.dataset.current !== [...visited].join('/')) {
      recentItems.dataset.current = [...visited].join('/');
      recentItems.replaceChildren(...[...visited].map(id => {
        const product = productLinks.get(id);
        const link = make('a');
        link.href = pageLink(product.to);
        const img = new Image(50,50);
        img.alt = '';
        img.loading = 'lazy';
        img.src = window.shopCover?.(id) || (document.body.dataset.relative || document.body.dataset.sitePath+'/') + product.img.slice(1);
        link.append(img,make('span','',product.title));
        return link;
      }));
    }
    recent.hidden = !visited.size;
    const category = categories[filter.value];
    const matched = category ? events.filter(event => category.includes(event.type)) : events;
    const target = byId('member-history');
    historyIdentity = [events.length, events[0]?.id, member.snapshot()?.recording].join('/');
    byId('member-history-summary').textContent = filter.value ?
      '共 ' + matched.length + ' 筆符合條件' : '共 ' + events.length + ' 筆活動';
    const contents = document.createDocumentFragment();
    let groupDate, list;
    for (const row of matched.slice(0,visible)) {
      const date = calendar.format(row.at);
      if (date !== groupDate) {
        groupDate = date;
        const day = make('section','member-day');
        const title = make('h3','member-date',date);
        list = make('ol','member-events');
        day.append(title, list);
        contents.append(day);
      }
      list.append(createActivity(row));
    }
    if (!matched.length) {
      const empty = make('div','member-empty');
      empty.append(
        make('h3','',events.length ? '此類別暫時沒有紀錄' : '暫時沒有活動紀錄'),
        make('p','',events.length ? '請選擇另一個類別。' : member.snapshot()?.recording ?
          '瀏覽選物或收藏心儀款式後，便可以在這裏重溫。' : '開啟「記錄網站活動」，即可回看之後的瀏覽和操作。'),
      );
      if (!events.length) {
        const browse = make('a','text-link','瀏覽結緣選物');
        browse.href = pageLink('/collection/');
        empty.append(browse);
      }
      contents.append(empty);
    }
    target.replaceChildren(contents);
    more.hidden = visible >= matched.length;
  }

  function render() {
    const profile = member.snapshot();
    status.hidden = true;
    access.hidden = Boolean(profile);
    dashboard.hidden = !profile;
    if (!profile?.admin && !admin.hidden) {
      if (confirmPanel.open) confirmPanel.close('cancel');
      admin.hidden = true;
      admin.replaceChildren();
      panelMessage = recording = options = recent = recentItems = filter = more =
        downloadEvents = exportBackup = clear = deleteMember = confirmPanel = null;
      visible = pageSize;
      historyIdentity = confirmAction = null;
    }
    if (!profile) {
      if (byId('member-display-name').textContent) {
        form.reset();
        changeMode('signin');
      }
      byId('member-display-name').textContent = '';
      byId('member-saved-total').textContent = '';
      if (!mode) changeMode('signin');
      return;
    }
    byId('member-role').textContent = profile.admin ? '管理員後台' : '本機會員';
    byId('member-display-name').textContent = profile.name;
    byId('member-saved-total').textContent = String(profile.favorites.length);
    byId('member-saved-total').setAttribute('aria-label',profile.favorites.length+' 款');
    if (!profile.admin) return;
    if (admin.hidden) mountPanel();
    if (!panelActive()) return;
    recording.checked = profile.recording;
    const badge = byId('member-record-state');
    badge.textContent = profile.recording ? '記錄中' : '已暫停';
    badge.toggleAttribute('data-recording',profile.recording);
    if (historyIdentity !== [profile.count,member.events()[0]?.id,profile.recording].join('/')) renderHistory();
  }

  function download(text, filename, type) {
    const href = URL.createObjectURL(new Blob([text], {type}));
    const link = make('a');
    link.download = filename;
    link.href = href;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 5_000);
  }

  function csvCell(value) {
    const field = String(value);
    const safe = /^[\s\uFEFF]*[=+@\-＝＋＠－]/u.test(field) ? "'" + field : field;
    return '"' + safe.replaceAll('"','""') + '"';
  }

  modes.forEach(button => button.addEventListener('click',() => changeMode(button.dataset.memberMode, true)));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'register' && password.value !== confirmation.value) {
      message(formMessage, '兩次輸入的密碼不一致，請再輸入一次。', true);
      confirmation.focus();
      return;
    }
    controlBusy(true);
    message(formMessage, mode === 'signin' ? '正在登入…' : '正在處理加密會員資料…');
    try {
      if (mode === 'register') {
        await member.register(nameInput.value, password.value, importGuest.checked ? guestFavorites() : []);
      } else {
        await member.signIn(nameInput.value, password.value);
      }
      const group=window.shunyiStore.productGroup(item);
      const purchase = /^[a-z0-9-]{1,70}$/.test(item || '') ?
        (await window.shunyiStore.loadIndex().catch(() => [])).find(row => row.id === group && row.to === '/products/'+group+'/') : null;
      if (purchase) {
        const destination = new URL(pageLink(purchase.to),location.href);
        const variant = params.get('variant'), lang = params.get('lang');
        if(purchase.variants.some(v=>v.sku===variant))destination.searchParams.set('variant',variant);
        else if(purchase.variants.some(v=>v.sku===item))destination.searchParams.set('variant',item);
        else if(variant!==null && /^[0-9]{1,2}$/.test(variant))destination.searchParams.set('variant',variant);
        if (lang) destination.searchParams.set('lang',lang);
        destination.hash = 'purchase';
        location.assign(destination);
        return;
      }
      form.reset();
      message(formMessage);
      byId('member-display-name').focus();
    } catch (error) {
      report(formMessage, error);
    } finally {
      controlBusy(false);
    }
  });

  signOut.addEventListener('click', async () => {
    controlBusy(true);
    try {
      await member.signOut();
      changeMode('signin',true);
      message(formMessage,'已登出本機會員。');
    } catch (error) {
      changeMode('signin',true);
      report(formMessage,error);
    } finally {
      controlBusy(false);
      if (!dashboard.hidden) signOut.focus();
      else nameInput.focus();
    }
  });
  function mountPanel() {
    const markup = member.adminPanel();
    if (!markup) return;
    admin.innerHTML = markup;
    panelMessage = byId('member-panel-message');
    recording = byId('member-recording');
    options = byId('member-options');
    recent = byId('member-recent');
    recentItems = byId('member-recent-items');
    filter = byId('member-filter');
    more = byId('member-more');
    downloadEvents = byId('member-download');
    exportBackup = byId('member-export');
    clear = byId('member-clear');
    deleteMember = byId('member-delete');
    confirmPanel = byId('member-confirm');
    admin.hidden = false;
    window.shunyiStore.loadIndex().then(records => {
      for(const product of records)if(product.to.startsWith('/products/')){
        productLinks.set(product.id,product);
        for(const v of product.variants||[])if(v.sku&&v.sku!==product.id)productLinks.set(v.sku,{...product,to:'/products/'+v.sku+'/'});
      }
      renderHistory();
    }).catch(() => {});
    bindPanel();
  }

  function ask(action, title, text, button) {
    if (busy || !panelActive() || confirmPanel.open) return;
    confirmAction = action;
    byId('member-confirm-title').textContent = title;
    byId('member-confirm-copy').textContent = text;
    byId('member-confirm-go').textContent = button;
    confirmPanel.returnValue = 'cancel';
    confirmPanel.showModal();
    document.body.classList.add('is-modal');
  }

  function bindPanel() {
    const dialog = confirmPanel;
    const toggle = recording;
    const exportButton = exportBackup;
    const notice = panelMessage;
    recording.addEventListener('change',async () => {
      toggle.disabled = true;
      try {
        const enabled = toggle.checked;
        await member.setRecording(enabled);
        message(panelMessage, enabled ? '已啟用活動紀錄。' : '已暫停活動紀錄。過往的紀錄仍可查看。');
      } catch (error) { report(panelMessage,error); }
      finally {
        toggle.disabled = false;
        toggle.checked = Boolean(member.snapshot()?.recording);
      }
    });

    options.addEventListener('click', () => {
      options.setAttribute('aria-expanded',String(options.getAttribute('aria-expanded') !== 'true'));
    });

    filter.addEventListener('change',() => {
      visible = pageSize;
      renderHistory();
    });
    more.addEventListener('click',() => {
      const index = visible;
      visible += pageSize;
      renderHistory();
      const row = document.querySelectorAll('#member-history .member-event')[index];
      if (row) {
        row.tabIndex = -1;
        row.focus();
      }
    });

    downloadEvents.addEventListener('click',async () => {
      await member.flush();
      const profile = member.snapshot();
      if (!profile?.admin || !notice.isConnected) return;
      const records = [['時間（UTC）', '活動', '詳細資料', '站內頁面'], ...member.events().map(event => [
        new Date(event.at).toISOString(), member.labels[event.type], event.subject, event.path,
      ])];
      download('\uFEFF' + records.map(row => row.map((v,i)=>csvCell(i<3?window.shunyiI18n.t(v):v)).join(',')).join('\r\n'), 'shun-yi-tong-activity.csv', 'text/csv;charset=utf-8');
      message(panelMessage, '活動紀錄已下載，可以用試算表開啟。');
    });
    exportBackup.addEventListener('click',async () => {
      exportButton.disabled = true;
      try {
        const file = await member.export();
        if (!notice.isConnected || !panelActive()) return;
        download(file, 'shun-yi-tong-member-backup.json', 'application/json');
        message(notice, '加密備份已下載。');
      } catch (error) { report(panelMessage,error); }
      finally { exportButton.disabled = false; }
    });

    clear.addEventListener('click',() => ask('clear','清除全部活動紀錄？','活動時間線會清空，收藏會保留。','清除紀錄'));
    deleteMember.addEventListener('click',() => ask('delete','刪除這部裝置上的管理資料？','將移除此瀏覽器的管理員收藏、購物車和活動紀錄。下載的備份會保留。','刪除本機管理資料'));
    dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close('cancel'); });
    dialog.addEventListener('close',async () => {
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('is-modal');
      if (!dialog.isConnected || dialog.returnValue !== 'confirm' || !confirmAction) return;
      const action = confirmAction;
      confirmAction = null;
      controlBusy(true);
      try {
        if (action === 'clear') {
          await member.clear();
          visible = pageSize;
          filter.value = '';
          renderHistory();
          message(panelMessage, '活動紀錄已清除。');
        } else if (action === 'delete') {
          await member.delete();
          changeMode('signin');
          nameInput.focus();
          message(formMessage, '管理資料已刪除。');
          message(panelMessage);
        } else {
          await member.removeEvent(action);
          renderHistory();
          message(panelMessage,'紀錄已刪除。');
        }
      } catch (error) { report(panelMessage,error); }
      finally {
        controlBusy(false);
        if (action === 'delete' && !access.hidden) nameInput.focus();
        if (action === 'clear') clear?.focus();
        if (action !== 'delete' && action !== 'clear') filter?.focus({preventScroll:true});
      }
    });

  }

  window.addEventListener('shunyi:memberchange', () => {
    if (mode) render();
  });

  async function initialize() {
    if (!member?.supported) {
      status.textContent = '此瀏覽器暫時無法開啟本機會員。請允許網站儲存資料，並使用支援加密功能的瀏覽器。一般瀏覽仍可使用。';
      return;
    }
    try {
      await member.ready;
      changeMode(initialMode || (await member.count() ? 'signin' : 'register'));
      render();
    } catch (error) { report(status,error); }
  }

  initialize();
})();
