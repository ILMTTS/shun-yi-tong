document.documentElement.classList.add('js');
(() => {
  const key='shunyi.language.v1';
  const requested=new URL(location.href).searchParams.get('lang');
  let saved;
  try { saved=localStorage.getItem(key); } catch {}
  // An older history entry may still contain the language used before switching.
  const returning=performance.getEntriesByType?.('navigation')[0]?.type==='back_forward';
  const initial=returning && saved ? saved : ['zh','en'].includes(requested) ? requested : saved;
  window.shunyiLanguage={key, initial:initial==='en'?'en':'zh'};
  if(initial==='en') {
    document.documentElement.classList.add('translating');
    setTimeout(()=>document.documentElement.classList.remove('translating'),1800);
  }
})();
