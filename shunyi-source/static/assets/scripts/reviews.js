(() => {
  'use strict';

  // Register review controls before language.js translates the page.
  const labels=['留言評價','客戶評價','留言與星級僅供示例','匿名','寫評價','評分','留言',
    '同意店方審閱後匿名刊登我的評分和留言','前往 WhatsApp','請在 WhatsApp 對話中確認並送出。','請填寫留言。','只供店方閱讀，請勿公開。'];
  const translations={
    'zh-CN':['留言评价','客户评价','留言与星级仅供示例','匿名','写评价','评分','留言',
      '同意店方审核后匿名刊登我的评分和留言','前往 WhatsApp','请在 WhatsApp 对话中确认并发送。','请填写留言。','仅供店方阅读，请勿公开。'],
    en:['Reviews','Customer reviews','Comments and star ratings are examples only.','Anonymous','Write a review','Rating','Your review',
      'The shop may publish my rating and comment anonymously after review.','Open WhatsApp','Confirm and send your message in WhatsApp.','Please write a review.','For the shop only. Please do not publish.'],
    fil:['Mga review','Mga review ng customer','Mga halimbawa lamang ang mga komento at rating.','Hindi nagpakilala','Sumulat ng review','Rating','Komento',
      'Puwedeng ilathala ng tindahan ang rating at komento ko nang walang pangalan matapos suriin.','Buksan ang WhatsApp','Kumpirmahin at ipadala ang mensahe sa WhatsApp.','Maglagay ng komento.','Para lang sa tindahan. Huwag ilathala.'],
    id:['Ulasan','Ulasan pelanggan','Komentar dan peringkat bintang hanya contoh.','Anonim','Tulis ulasan','Nilai','Komentar',
      'Toko boleh menerbitkan nilai dan komentar saya secara anonim setelah ditinjau.','Buka WhatsApp','Konfirmasi dan kirim pesan di WhatsApp.','Tulis komentar Anda.','Khusus untuk toko. Jangan dipublikasikan.'],
    hi:['समीक्षाएँ','ग्राहक समीक्षाएँ','टिप्पणियाँ और स्टार रेटिंग केवल उदाहरण हैं।','अनाम','समीक्षा लिखें','रेटिंग','आपकी समीक्षा',
      'जाँच के बाद दुकान मेरी रेटिंग और टिप्पणी बिना नाम के प्रकाशित कर सकती है।','WhatsApp खोलें','WhatsApp में संदेश की पुष्टि करके भेजें।','कृपया अपनी समीक्षा लिखें।','केवल दुकान के लिए। प्रकाशित न करें।'],
    th:['รีวิว','รีวิวจากลูกค้า','ความคิดเห็นและคะแนนดาวเป็นเพียงตัวอย่าง','ไม่ระบุชื่อ','เขียนรีวิว','คะแนน','ความคิดเห็น',
      'อนุญาตให้ร้านเผยแพร่คะแนนและความคิดเห็นโดยไม่ระบุชื่อหลังตรวจสอบ','เปิด WhatsApp','ยืนยันและส่งข้อความใน WhatsApp','กรุณาเขียนความคิดเห็น','สำหรับร้านค้าเท่านั้น โปรดอย่าเผยแพร่'],
    ja:['レビュー','お客様のレビュー','コメントと星評価はサンプルです。','匿名','レビューを書く','評価','コメント',
      '店舗の確認後、評価とコメントの匿名掲載に同意します。','WhatsApp を開く','WhatsApp で内容を確認して送信してください。','コメントを入力してください。','店舗のみ閲覧可。公開しないでください。'],
    ko:['후기','고객 후기','후기와 별점은 예시입니다.','익명','후기 작성','별점','내용',
      '매장 검토 후 별점과 후기의 익명 공개에 동의합니다.','WhatsApp 열기','WhatsApp에서 내용을 확인하고 전송하세요.','후기를 입력해 주세요.','매장만 열람 가능하며 공개하지 말아 주세요.'],
    ms:['Ulasan','Ulasan pelanggan','Komen dan penilaian bintang hanyalah contoh.','Tanpa nama','Tulis ulasan','Penilaian','Komen',
      'Kedai boleh menyiarkan penilaian dan komen saya tanpa nama selepas semakan.','Buka WhatsApp','Sahkan dan hantar mesej di WhatsApp.','Sila tulis ulasan.','Untuk kedai sahaja. Jangan siarkan.'],
    fr:['Avis','Avis clients','Les avis et les notes sont fictifs.','Anonyme','Donner mon avis','Note','Votre avis',
      'La boutique peut publier ma note et mon avis de façon anonyme après modération.','Ouvrir WhatsApp','Confirmez et envoyez votre message dans WhatsApp.','Veuillez saisir un avis.','Pour la boutique uniquement. Ne pas publier.'],
    de:['Bewertungen','Kundenbewertungen','Kommentare und Sternebewertungen sind Beispiele.','Anonym','Bewertung schreiben','Sterne','Ihr Kommentar',
      'Der Shop darf meine Bewertung und meinen Kommentar nach Prüfung anonym veröffentlichen.','WhatsApp öffnen','Nachricht in WhatsApp prüfen und senden.','Bitte schreiben Sie einen Kommentar.','Nur für den Shop. Bitte nicht veröffentlichen.']
  };
  for(const [code,values] of Object.entries(translations)){
    const words=window.storeWords?.[code];
    if(!words)continue;
    labels.forEach((label,i)=>{words[label]=values[i]});
  }

  const rail=document.getElementById('review-rail');
  if(rail){
    const slides=[...rail.children];
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let current=-1;
    function sync(){
      if(!rail.clientWidth)return;
      const index=Math.max(0,Math.min(slides.length-1,Math.round(rail.scrollLeft/rail.getBoundingClientRect().width)));
      if(index===current)return;
      current=index;
      slides.forEach((slide,i)=>slide.setAttribute('aria-hidden',String(i!==index)));
    }
    function move(step){
      const next=(current+step+slides.length)%slides.length;
      const animate=!reduce.matches && Math.abs(next-current)===1;
      rail.scrollTo({left:next*rail.getBoundingClientRect().width,behavior:animate?'smooth':'instant'});
    }
    rail.addEventListener('click',event=>{
      if(!window.getSelection().isCollapsed)return;
      const box=rail.getBoundingClientRect();
      move(event.clientX < box.left + box.width/2 ? -1 : 1);
    });
    rail.addEventListener('scroll',sync,{passive:true});
    rail.addEventListener('keydown',event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
      if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
      event.preventDefault();
      move(event.key==='ArrowLeft'?-1:1);
    });
    window.addEventListener('resize',sync);
    sync();
  }

  const form=document.querySelector('#review-form form');
  if(!form)return;
  const message=form.querySelector('textarea');
  const length=form.querySelector('#review-length');
  const share=form.querySelector('#review-share');
  const t=key=>window.shunyiI18n?.t(key)||key;
  function validate(){
    length.textContent=message.value.length+' / '+message.maxLength;
    message.setCustomValidity(message.value && !message.value.trim()?t('請填寫留言。'):'');
  }
  message.addEventListener('input',validate);
  window.addEventListener('shunyi:language',validate);
  window.addEventListener('pageshow',validate);
  // Keep the site's no-form-submissions policy. Open a draft like the cart does.
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const score=form.elements.rating.value;
    const consent=share.checked?'同意店方審閱後匿名刊登我的評分和留言':'只供店方閱讀，請勿公開。';
    const text=[t('留言評價')+' · '+score+'/5',message.value.trim(),t(consent)].join('\n\n');
    const link=document.createElement('a');
    link.href='https://wa.me/'+document.body.dataset.phone+'?text='+encodeURIComponent(text);
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.click();
  });
})();
