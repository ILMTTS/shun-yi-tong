// The cart modal and the member centre use the same local account controls.
window.shunyiMemberForm = function (prefix, onSuccess, onBusy) {
  'use strict';
  const member = window.shunyiMember;
  const byId = suffix => document.getElementById(prefix + '-' + suffix);
  let mode, busy = false;
  const form = byId('form');
  const modes = [...form.parentElement.querySelectorAll('[data-member-mode]')];
  const nameInput = byId('name');
  const password = byId('password');
  const confirmation = byId('confirm-password');
  const createOptions = byId('create-options');
  const importGuest = byId('import-guest');
  const submit = byId('submit');
  const formMessage = byId('form-message');
  const modeLabels = {signin:'登入', register:'建立本機會員'};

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

  function changeMode(next, moveFocus = false) {
    mode = next;
    const registering = mode === 'register';
    modes.forEach(button => button.setAttribute('aria-pressed',String(button.dataset.memberMode === mode)));
    byId('confirm-field').hidden = !registering;
    byId('name-help').hidden = !registering;
    byId('password-help').hidden = !registering;
    if (registering) {
      nameInput.setAttribute('aria-describedby',byId('name-help').id);
      password.setAttribute('aria-describedby',byId('password-help').id);
    } else {
      nameInput.removeAttribute('aria-describedby');
      password.removeAttribute('aria-describedby');
    }
    createOptions.hidden = !registering;
    byId('import-option').hidden = guestFavorites().length === 0;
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
    for (const el of [...modes, ...form.elements]) el.disabled = on;
    onBusy?.(on);
  }

  function reset() {
    form.reset();
    message(formMessage);
  }

  modes.forEach(button => button.addEventListener('click',() => changeMode(button.dataset.memberMode, true)));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    if (mode === 'register' && password.value !== confirmation.value) {
      message(formMessage, '兩次輸入的密碼不一致，請再輸入一次。', true);
      confirmation.focus();
      if (form.closest('dialog[open]')) formMessage.scrollIntoView({block:'nearest'});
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
      reset();
      await onSuccess();
    } catch (error) {
      if (!form.closest('dialog:not([open])')) report(formMessage, error);
      if (form.closest('dialog[open]')) formMessage.scrollIntoView({block:'nearest'});
    } finally {
      controlBusy(false);
    }
  });

  return {changeMode, reset, controlBusy, get mode() { return mode; }, get busy() { return busy; }};
};
