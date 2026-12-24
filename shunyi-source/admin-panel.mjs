import {icon as I} from './icons.mjs';

export const adminPanel=`<section class="member-recent" id="member-recent" hidden>
 <h2>最近看過</h2><div id="member-recent-items"></div>
</section>
 <div class="member-columns">
 <section class="member-timeline" aria-labelledby="member-activity-heading">
 <div class="member-timeline-head">
 <div><p class="micro" lang="en">Activity</p><h2 id="member-activity-heading">活動紀錄</h2></div>
 <div class="member-activity-filter"><label class="sr" for="member-filter">篩選活動類別</label><select id="member-filter">
 <option value="">所有活動</option><option value="browse">瀏覽及搜尋</option><option value="select">系列及篩選</option>
 <option value="favorites">收藏</option><option value="media">相片及短片</option><option value="contact">聯絡</option><option value="account">登入及登出</option>
 </select></div></div>
 <p class="member-count" id="member-history-summary" aria-live="polite"></p>
 <div id="member-history"></div>
 <template id="member-remove-template"><button type="button" class="tools member-remove">${I('remove')}</button></template>
 <button class="btn btn-border" id="member-more" type="button" hidden>顯示較早紀錄</button></section>
 <aside class="member-settings" aria-labelledby="member-settings-heading">
 <h2 id="member-settings-heading">紀錄設定</h2>
 <label class="member-record-toggle"><input type="checkbox" id="member-recording"><span>記錄網站活動</span></label>
 <p id="member-record-state">已暫停</p>
 <button id="member-options" type="button" aria-controls="member-option-panel" aria-expanded="false">備份及管理${I('plus')}</button>
 <div id="member-option-panel">
 <p class="member-settings-note">保留最近 2,000 筆，隨時可暫停。搜尋字詞及 WhatsApp 對話不會記錄。</p>
 <div class="member-settings-actions">
 <button class="text-link" id="member-download" type="button">${I('download')}下載活動紀錄 CSV</button>
 <button class="text-link" id="member-export" type="button">${I('lock')}匯出加密備份</button>
 </div>
 <p class="member-settings-note">CSV 可直接閱讀，請妥善保管下載的檔案。</p>
 <details class="fold member-manage"><summary>管理會員資料${I('plus')}</summary>
 <div><button class="text-link" id="member-clear" type="button">清除活動紀錄</button>
 <button class="text-link member-destructive" id="member-delete" type="button">刪除本機管理資料</button></div></details></div>
 <p class="member-message" id="member-panel-message" role="status"></p></aside>
 </div>
 <dialog class="member-confirm" id="member-confirm" aria-labelledby="member-confirm-title" aria-describedby="member-confirm-copy">
 <form method="dialog"><h2 id="member-confirm-title"></h2><p id="member-confirm-copy"></p>
 <div><button class="btn btn-border" value="cancel" autofocus>取消</button>
 <button class="btn btn-solid member-confirm-action" value="confirm" id="member-confirm-go">確認</button></div></form></dialog>`;
