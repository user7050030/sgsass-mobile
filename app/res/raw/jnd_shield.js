/* ===========================================================================
 * 锦囊袋入口屏蔽器（运行时）
 *
 * 原则：不改 jinnangdai.user.js（9.8MB 混淆脚本）与 sgs-synthesize 的任何字节，
 *      只在页面渲染后隐藏入口。插件本体、更新功能、插件市场全部保留原样。
 *
 * 屏蔽清单：
 *   1) 锦囊袋侧栏「频道」页签 + 频道页（反馈频道 / QQ 群号）
 *   2) 锦囊袋侧栏「版本」页签 + 版本页（更新交给手机助手的版本页统一管）
 *   3) 插件页底部「QQ 频道」跳转
 *   4) 快捷指令里的收费二维码 / 收费提示框（入口与正常扫荡功能保留）
 *   5) 综合插件「面板形态」切换，并把形态锁死在「并入锦囊袋」
 *
 * 明确不动：插件市场的所有条目、其余妙计项。
 * ======================================================================== */
(function () {
  var STYLE_ID = 'jnd-shield-css';
  var META_KEY = 'sgs-synthesize:settings:v2';

  var CSS = [
    /* 1. 频道：侧栏页签与对应面板 */
    'nav.jnd-sidebar .jnd-tab[data-pane="channel"]',
    '.jnd-pane[data-pane="channel"]',
    /* 2. 版本：侧栏页签与对应面板（更新统一走手机助手版本页） */
    'nav.jnd-sidebar .jnd-tab[data-pane="version"]',
    '.jnd-pane[data-pane="version"]',
    /* 3. 插件页底部的 QQ 频道入口 */
    '.jnd-plugin-more',
    /* 4. 综合插件「面板形态」标签与切换按钮组（只命中紧跟标签的那一组） */
    '.sgs-syn-mode-label',
    '.sgs-syn-mode-label + .sgs-syn-seg',
    /* 5. 手机版不需要：/sound 台词搜索、快捷键截图（含音效预设/保存位置），
       这些段落由 sweepSynMobile() 按小标题文本逐段打标，这里只负责藏打标节点 */
    '[data-jnd-shield]'
  ].join(',') + '{display:none !important;}';

  /* 侧栏修正：页签少了两个之后，「综合」容易被面板底边裁掉（横屏矮窗口尤甚）。
     允许侧栏滚动 + 把页签压扁一点，保证五个页签全部落在面板里。 */
  var CSS_SIDEBAR =
    'nav.jnd-sidebar{overflow-y:auto !important;scrollbar-width:none !important;}' +
    'nav.jnd-sidebar::-webkit-scrollbar{display:none !important;}' +
    'nav.jnd-sidebar .jnd-tab{padding-top:5px !important;padding-bottom:5px !important;min-height:0 !important;flex:0 0 auto !important;}';

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS + CSS_SIDEBAR;
    (document.head || document.documentElement).appendChild(st);
  }

  function norm(s) {
    return (s == null ? '' : String(s)).replace(/[\s\u3000]+/g, '');
  }

  var modeLocked = false;

  /* 面板形态锁死「并入锦囊袋」：只改一次，之后不再碰 localStorage，
     避免用户手动切过又被反复拉回。 */
  function lockPanelMode() {
    if (modeLocked) return;
    try {
      var raw = localStorage.getItem(META_KEY);
      if (!raw) { modeLocked = true; return; }
      var o = JSON.parse(raw);
      if (o && typeof o === 'object') {
        if (o.panelMode && o.panelMode !== 'integrated') {
          o.panelMode = 'integrated';
          localStorage.setItem(META_KEY, JSON.stringify(o));
        }
      }
      modeLocked = true;
    } catch (e) { modeLocked = true; }
  }

  function hide(el) {
    if (el && !el.getAttribute('data-jnd-shield')) el.setAttribute('data-jnd-shield', '1');
  }

  /* 妙计页入口不再屏蔽：快捷指令本身保留，只清里面的收费码/提示 */

  /* 快捷指令：保留面板与「开始扫荡」等正常功能，只清收费二维码和收费提示框。
     注意：扫荡入口常和「余额不足 / 开通会员」之类的收费提示同处一个面板甚至同一容器，
     早先向上回溯最多 5 层整块 hide，会把扫荡按钮一起端掉。现在：
       - 任何节点自身文本含「扫荡」→ 它及其祖先永不隐藏；
       - 收费文案只 hide 命中的最小节点，不再向上吞并祖先容器。 */
  var PAY_TEXT = /(扫码充值|扫码支付|二维码|余额不足|银两不足|请充值|开通会员|前往充值|立即购买银两|付费购买)/;
  var PAY_CLASS = /(^|[-_])qr([-_]|$)|qrcode|(^|[-_])pay([-_]|$)|charge|recharge|topup/i;
  var KEEP_TEXT = /扫荡/;

  function isSweepNode(el) {
    if (!el) return false;
    try {
      var t = norm(el.textContent);
      return !!t && t.length <= 40 && KEEP_TEXT.test(t);
    } catch (e) { return false; }
  }
  // 只看节点自身（扫荡按钮的文字就在自身 textContent 里）。
  // 不遍历父级：整个快捷指令面板/弹层容器都含「开始扫荡」，向上一级就会把同容器的
  // 收费提示和二维码一起保下来，等于什么都没清。
  function keepForSweep(el) {
    return isSweepNode(el);
  }

  function looksLikeQr(el) {
    try {
      var r = el.getBoundingClientRect();
      if (r.width < 90 || r.height < 90) return false;
      var ratio = r.width / r.height;
      return ratio > 0.8 && ratio < 1.25;
    } catch (e) { return false; }
  }

  function cleanShortcut(sec) {
    if (!sec) return;
    // 1) 方形二维码图片/画布，或类名带 qr/pay/charge 的块
    var qs = sec.querySelectorAll('img,canvas,[class]');
    for (var i = 0; i < qs.length; i++) {
      var el = qs[i];
      if (el.getAttribute('data-jnd-shield')) continue;
      var cls = String(el.className || '');
      if (keepForSweep(el)) continue;
      if ((el.tagName === 'IMG' || el.tagName === 'CANVAS') && looksLikeQr(el)) { hide(el); continue; }
      if (PAY_CLASS.test(cls) && looksLikeQr(el)) hide(el);
    }
    // 2) 文案命中收费/充值/余额不足：优先藏整只弹窗，别只藏一行字
    var all = sec.querySelectorAll('div,section,p,span,button,a');
    for (var j = 0; j < all.length; j++) {
      var n = all[j];
      if (n.getAttribute('data-jnd-shield') || n.children.length > 4) continue;
      if (keepForSweep(n)) continue;
      var t = norm(n.textContent);
      if (!t || t.length > 60) continue;
      if (!PAY_TEXT.test(t)) continue;
      // 只藏命中的最小收费节点；若它自身就是带 modal/popup 类的小弹层，
      // 且这块里没有「扫荡」，才整块藏（其上溯最多 2 层，避免误伤）。
      var box = n, pcl = String(n.className || '');
      if (/(modal|dialog|confirm|popup|pop\b|notice|tip|hint)/i.test(pcl)) {
        for (var up = 0; up < 2 && box.parentElement && box !== sec; up++) {
          if (keepForSweep(box.parentElement)) break;
          box = box.parentElement;
        }
      }
      hide(box);
    }
  }

  /* 翻开后的面板：标题是「快捷指令」时只清理收费内容 */
  function sweepScreens() {
    var titles = document.querySelectorAll('.jnd-screen-title');
    for (var i = 0; i < titles.length; i++) {
      if (norm(titles[i].textContent) !== '快捷指令') continue;
      var sec = titles[i].closest ? titles[i].closest('.jnd-screen') : null;
      if (sec) cleanShortcut(sec);
    }
    // 3) 面板外的全局收费弹窗 / toast
    var mods = document.querySelectorAll('[class*="modal"],[class*="dialog"],[class*="toast"],[class*="mask"],[class*="notice"],[class*="confirm"]');
    for (var k = 0; k < mods.length; k++) {
      var m = mods[k];
      if (m.getAttribute('data-jnd-shield') || keepForSweep(m)) continue;
      var mt = norm(m.textContent);
      if (mt && mt.length < 120 && PAY_TEXT.test(mt) && !KEEP_TEXT.test(mt)) hide(m);
    }
  }

  /* 综合插件里「面板设置」这行小标题也随之隐藏，避免只剩孤立标题 */
  function sweepSynSections() {
    var list = document.querySelectorAll('.sgs-syn-sec:not([data-jnd-shield])');
    for (var i = 0; i < list.length; i++) {
      if (norm(list[i].textContent) === '面板设置') hide(list[i]);
    }
  }

  /* 手机版屏蔽两段桌面功能：
       - 「/sound 台词搜索」：整段（含搜索框、结果、发送通道）
       - 「快捷键截图」：整段（含截图键、音效预设、保存位置）
     这两段在手机壳里没有物理键盘、没有可信的目录权限，留着只会误触。
     做法：按 .sgs-syn-sec 小标题文本找到段首，从段首到下一个 .sgs-syn-sec
     之前的所有兄弟节点一起打标（含段首自身），由 CSS 统一 display:none。 */
  var SYN_HIDE_SECTIONS = /快捷截图|快捷键截图|台词搜索|^\/sound/;
  function sweepSynMobile() {
    var secs = document.querySelectorAll('.sgs-syn-sec:not([data-jnd-shield])');
    for (var i = 0; i < secs.length; i++) {
      var title = norm(secs[i].textContent);
      if (!SYN_HIDE_SECTIONS.test(title)) continue;
      hide(secs[i]);
      var sib = secs[i].nextElementSibling;
      while (sib && !sib.classList.contains('sgs-syn-sec')) {
        hide(sib);
        sib = sib.nextElementSibling;
      }
    }
    // 独立面板里的台词搜索弹层：role=dialog 且标题含「台词搜索」
    var dlg = document.querySelectorAll('[role="dialog"][aria-label],.sgs-syn-modal-card');
    for (var k = 0; k < dlg.length; k++) {
      var label = String(dlg[k].getAttribute('aria-label') || '') + String(dlg[k].textContent || '').slice(0, 40);
      if (/台词搜索|\/sound/.test(norm(label))) hide(dlg[k]);
    }
  }

  /* 若刷新时停在已被隐藏的页（频道 / 版本），切回「显示」 */
  var HIDDEN_PANES = { channel: 1, version: 1 };
  function escapeHiddenPane() {
    var panel = document.getElementById('jnd-panel');
    var cur = panel ? panel.getAttribute('data-active-pane') : null;
    var stuck = !!(cur && HIDDEN_PANES[cur]);
    if (!stuck) {
      var act = document.querySelector('nav.jnd-sidebar .jnd-tab.active');
      var p = act && act.getAttribute('data-pane');
      stuck = !!(p && HIDDEN_PANES[p]);
    }
    if (!stuck) return;
    var disp = document.querySelector('nav.jnd-sidebar .jnd-tab[data-pane="display"]');
    if (disp) { try { disp.click(); } catch (e) {} }
  }

  function sweep() {
    ensureStyle();
    try {
      sweepScreens();
      sweepSynSections();
      sweepSynMobile();
      escapeHiddenPane();
      lockPanelMode();
    } catch (e) {}
  }

  var timer = 0;
  function schedule() {
    if (timer) return;
    timer = setTimeout(function () { timer = 0; sweep(); }, 180);
  }

  sweep();

  var mo = new MutationObserver(schedule);
  var start = function () {
    mo.observe(document.documentElement, { childList: true, subtree: true });
    schedule();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, true);
  } else {
    start();
  }
  window.addEventListener('load', schedule, true);

  window.__JND_SHIELD__ = { on: true, ver: '1.0', sweep: sweep };
})();
