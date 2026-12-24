document.documentElement.classList.add('js');
(() => {
  const key='shunyi.language.v2';
  // URL code, document language, flag, native name, picker heading, social locale.
  const languages=[
    ['zh','zh-Hant-HK','hk','繁體中文','選擇語言','zh_HK'],
    ['zh-CN','zh-Hans-CN','cn','简体中文','选择语言','zh_CN'],
    ['en','en','gb','English','Choose a language','en_GB'],
    ['fil','fil','ph','Filipino','Pumili ng wika','fil_PH'],
    ['id','id','id','Bahasa Indonesia','Pilih bahasa','id_ID'],
    ['hi','hi','in','हिन्दी','भाषा चुनें','hi_IN'],
    ['th','th','th','ไทย','เลือกภาษา','th_TH'],
    ['ja','ja','jp','日本語','言語を選択','ja_JP'],
    ['ko','ko','kr','한국어','언어 선택','ko_KR'],
    ['ms','ms','my','Bahasa Melayu','Pilih bahasa','ms_MY'],
    ['fr','fr','fr','Français','Choisir la langue','fr_FR'],
    ['de','de','de','Deutsch','Sprache wählen','de_DE']
  ];
  function resolve(value){
    const code=value?.toLowerCase().replaceAll('_','-');
    const alias={'zh-hk':'zh','zh-tw':'zh','zh-hant':'zh','zh-hans':'zh-CN',cn:'zh-CN',tl:'fil',ph:'fil'};
    return languages.find(([id,tag])=>id.toLowerCase()===code||tag.toLowerCase()===code||id===alias[code])?.[0];
  }
  function deviceLanguage(){
    for(const tag of [...(navigator.languages||[]),navigator.language]){
      if(!tag)continue;
      let locale;
      try { locale=new Intl.Locale(tag.replaceAll('_','-')); } catch { continue; }
      if(locale.language==='en')return 'en';
      if(locale.language!=='zh' && locale.language!=='yue')continue;
      if(locale.script==='Hant')return 'zh';
      if(locale.script==='Hans')return 'zh-CN';
      return ['CN','SG','MY'].includes(locale.region)?'zh-CN':'zh';
    }
    return 'zh';
  }
  const requested=resolve(new URL(location.href).searchParams.get('lang'));
  let saved;
  try {
    saved=resolve(localStorage.getItem(key));
    // v1 also saved the default on every visit, even without a selection.
    if(!saved){
      const previous=resolve(localStorage.getItem('shunyi.language.v1'));
      if(previous!=='zh')saved=previous;
    }
  } catch {}
  const returning=performance.getEntriesByType?.('navigation')[0]?.type==='back_forward';
  const initial=(returning && saved)||requested||saved||deviceLanguage();
  const welcomeKey='shunyi.language.welcome';
  let showWelcome=!requested && !saved;
  try { if(sessionStorage.getItem(welcomeKey))showWelcome=false; } catch {}
  window.shunyiLanguage={key,initial,languages,resolve,saved,showWelcome,welcomeKey};
  if(initial!=='zh' || showWelcome){
    document.documentElement.classList.add('translating');
    // Reveal the original text if a deferred translation script fails.
    document.addEventListener('DOMContentLoaded',()=>document.documentElement.classList.remove('translating'),{once:true});
  }
})();
