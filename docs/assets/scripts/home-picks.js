(() => {
  const grid=document.querySelector('.mobile-picks');
  const pool=document.querySelector('#mobile-pool');
  if(!grid || !pool)return;

  const count=4;
  const key='shunyi.mobilePicks.v1';
  const cards=[...pool.content.children];
  const mobile=matchMedia('(max-width:690px)');
  let shown=false;
  let previous=[];
  try {
    const ids=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(ids))previous=ids;
  } catch {}
  const fresh=cards.filter(card=>!previous.includes(card.dataset.id));
  const candidates=fresh.length>=count ? fresh : cards;
  const picks=[];
  while(picks.length<count && candidates.length){
    const index=Math.floor(Math.random()*candidates.length);
    picks.push(candidates.splice(index,1)[0]);
  }
  // Install cards before currency, translation and favourite handlers initialise.
  grid.replaceChildren(...picks);
  pool.remove();
  function remember(){
    if(!mobile.matches || shown)return;
    shown=true;
    try {localStorage.setItem(key,JSON.stringify(picks.map(card=>card.dataset.id)))} catch {}
  }
  remember();
  mobile.addEventListener('change',remember);
})();
