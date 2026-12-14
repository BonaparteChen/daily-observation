(function(){
"use strict";
var LANG = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "zh";
var params = new URLSearchParams(window.location.search);
var IS_PREVIEW = params.get("preview") === "1";
var PREVIEW_STATE = IS_PREVIEW ? (params.get("state") || "") : "";
var CURRENT_TIP_ID = params.get("tip") || "";
var ROOT = document.body.dataset.root || "./";
var PAGE = document.body.dataset.page || "home";
if (PAGE === "home" && CURRENT_TIP_ID) {
  var legacy = new URLSearchParams();
  legacy.set("tip", CURRENT_TIP_ID);
  if (IS_PREVIEW) legacy.set("preview", "1");
  if (params.get("lang")) legacy.set("lang", params.get("lang"));
  window.location.replace(ROOT + "tips/?" + legacy.toString());
  return;
}
function byNewest(a,b){
  var d=String(b.published_at||"").localeCompare(String(a.published_at||""));
  return d || String(b.id||"").localeCompare(String(a.id||""));
}
function dateLine(item){
  var p=el("p","card-date");
  var tm=document.createElement("time"); tm.dateTime=item.published_at||"";
  tm.textContent=(LANG==="en"?"Published ":"发布于 ")+(item.published_at||"");
  p.appendChild(tm); return p;
}

/* 预览横幅显示与当前高亮 */
var previewBar = document.getElementById("previewBar");
function syncPreviewBar(){
  if (!IS_PREVIEW || !previewBar) return;
  previewBar.hidden = false;
  var activePv = CURRENT_TIP_ID || PREVIEW_STATE || "home";
  previewBar.querySelectorAll("[data-pv]").forEach(function(a){
    a.setAttribute("aria-current", a.getAttribute("data-pv") === activePv ? "true" : "false");
  });
}
if (IS_PREVIEW && previewBar) {
  syncPreviewBar();
  var bLink = document.getElementById("brandLink");
  var nHome = document.getElementById("navHome");
  var mHome = document.getElementById("mNavHome");
  if (bLink) bLink.href = "?preview=1";
  if (nHome) nHome.href = "?preview=1";
  if (mHome) mHome.href = "?preview=1";
}

/* 移动端导航抽屉 */
var menuBtn = document.getElementById("menuToggle");
var drawer = document.getElementById("mobileDrawer");
if (menuBtn && drawer) {
  menuBtn.addEventListener("click", function(){
    var open = menuBtn.getAttribute("aria-expanded") === "true";
    menuBtn.setAttribute("aria-expanded", open ? "false" : "true");
    drawer.hidden = open;
  });
  drawer.querySelectorAll("a").forEach(function(a){
    a.addEventListener("click", function(){
      drawer.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
    });
  });
  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && !drawer.hidden) {
      drawer.hidden = true;
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.focus();
    }
  });
}

/* ① 头条跑马灯（2 张真实双语卡，7000ms，悬停/聚焦/减动效暂停） */
var hlSection = document.getElementById("headline");
var hlTrack = document.getElementById("hlTrack");
var hlRegion = document.getElementById("hlRegion");
var hlCounter = document.getElementById("hlCounter");
var hlStatus = document.getElementById("hlStatus");
var hlPause = document.getElementById("hlPause");
var hlPrev = document.getElementById("hlPrev");
var hlNext = document.getElementById("hlNext");
var hlDotsWrap = document.getElementById("hlDots");
var hlSlides = hlTrack ? Array.prototype.slice.call(hlTrack.querySelectorAll(".hl-slide")) : [];
var hlDots = Array.prototype.slice.call(document.querySelectorAll(".hl-dot"));
var hlIndex = 0;
var hlPaused = false;
var hlHover = false;
var hlFocus = false;
var hlTimer = null;
var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
function hlIsInteractionPaused(){ return hlHover || hlFocus; }

function hlUpdateStatus(){
  var isEn = LANG === "en";
  if (hlSection) hlSection.setAttribute("aria-label", isEn ? "Weekly deep-read headlines" : "每周深度头条");
  if (hlPrev) hlPrev.setAttribute("aria-label", isEn ? "Previous headline" : "上一条头条");
  if (hlNext) hlNext.setAttribute("aria-label", isEn ? "Next headline" : "下一条头条");
  if (hlDotsWrap) hlDotsWrap.setAttribute("aria-label", isEn ? "Choose headline slide" : "切换头条");
  hlDots.forEach(function(d, i){
    d.setAttribute("aria-label", isEn ? ("Headline " + (i + 1)) : ("第 " + (i + 1) + " 条头条"));
  });
  if (!hlStatus || !hlPause) return;
  if (mqReduce.matches) {
    hlStatus.textContent = isEn ? "Reduced motion · Manual" : "减少动态 · 手动切换";
  } else if (hlPaused) {
    hlStatus.textContent = isEn ? "Paused · Manual" : "已暂停 · 手动切换";
  } else if (hlIsInteractionPaused()) {
    hlStatus.textContent = isEn ? "Paused on hover/focus" : "悬停/聚焦暂停中";
  } else {
    hlStatus.textContent = isEn ? "Auto · 7s" : "自动轮播 · 7 秒";
  }
  hlPause.setAttribute("aria-pressed", hlPaused ? "true" : "false");
  var lz = hlPause.querySelector(".lz"), le = hlPause.querySelector(".le");
  if (lz) lz.textContent = hlPaused ? "继续轮播" : "暂停轮播";
  if (le) le.textContent = hlPaused ? "Resume" : "Pause";
}
function hlGo(idx){
  if (!hlSlides.length || !hlTrack) return;
  hlIndex = (idx + hlSlides.length) % hlSlides.length;
  hlTrack.style.transform = "translateX(-" + (hlIndex * 100) + "%)";
  hlSlides.forEach(function(s, i){
    var active = (i === hlIndex);
    s.setAttribute("aria-hidden", active ? "false" : "true");
    if ("inert" in s) s.inert = !active;
    s.querySelectorAll("a[href], button, input, select, textarea").forEach(function(focusable){
      if (active) focusable.removeAttribute("tabindex");
      else focusable.setAttribute("tabindex", "-1");
    });
  });
  hlDots.forEach(function(d, i){ d.setAttribute("aria-current", i === hlIndex ? "true" : "false"); });
  if (hlCounter) hlCounter.textContent = "0" + (hlIndex + 1) + " / 0" + hlSlides.length;
}
function hlRestartTimer(){
  if (hlTimer) { clearInterval(hlTimer); hlTimer = null; }
  if (!hlSlides.length || mqReduce.matches || hlPaused || hlIsInteractionPaused()) return;
  hlTimer = setInterval(function(){ hlGo(hlIndex + 1); }, 7000);
}
if (hlPrev) hlPrev.addEventListener("click", function(){ hlGo(hlIndex - 1); hlRestartTimer(); });
if (hlNext) hlNext.addEventListener("click", function(){ hlGo(hlIndex + 1); hlRestartTimer(); });
hlDots.forEach(function(d){
  d.addEventListener("click", function(){
    hlGo(parseInt(d.getAttribute("data-go-slide"), 10) || 0);
    hlRestartTimer();
  });
});
if (hlPause) hlPause.addEventListener("click", function(){
  hlPaused = !hlPaused;
  hlUpdateStatus();
  hlRestartTimer();
});
if (hlRegion) {
  hlRegion.addEventListener("mouseenter", function(){ hlHover = true; hlUpdateStatus(); hlRestartTimer(); });
  hlRegion.addEventListener("mouseleave", function(){ hlHover = false; hlUpdateStatus(); hlRestartTimer(); });
  hlRegion.addEventListener("focusin", function(){ hlFocus = true; hlUpdateStatus(); hlRestartTimer(); });
  hlRegion.addEventListener("focusout", function(e){
    if (!hlRegion.contains(e.relatedTarget)) { hlFocus = false; hlUpdateStatus(); hlRestartTimer(); }
  });
}
if (mqReduce && mqReduce.addEventListener) {
  mqReduce.addEventListener("change", function(){ hlUpdateStatus(); hlRestartTimer(); });
}
hlGo(0);
hlUpdateStatus();
hlRestartTimer();

/* 双语文案表（点单契约 + AI 技巧详情） */
var STR = {
  zh: {
    viewAll: function(n){ return "看全部（共 " + n + " 条）"; },
    sourcePrefix: "来自：",
    fromFeed: "来自 ",
    unknownSource: "未知来源",
    srcManual: "手动添加",
    btnDeep: "写成长文", btnShare: "写成简短摘要", btnSkip: "跳过",
    typeDeep: "长文", typeShare: "简短摘要",
    badgeCand: "可以点", badgeUnverified: "还没查过", badgeManual: "你贴的链接",
    errLink: "链接格式不对：请粘贴一条以 http:// 或 https:// 开头的完整链接。",
    noneYet: "暂无",
    noOrders: "还没有订单。下第一张单试试。",
    ordersFail: "订单现在看不到，稍后再看。",
    submitOrder: "提交订单", submitting: "提交中…", resubmit: "重新提交",
    codeEmpty: "先填邀请码再提交。",
    codeWrong: "邀请码不对，请重新填写；也可以点「放弃下单」关掉弹窗。",
    submitFailStatus: function(s){ return "提交失败（" + s + "），可以重试，或点「放弃下单」关掉弹窗。"; },
    submitFailNet: "提交失败：网络问题，可以重试，或点「放弃下单」关掉弹窗。",
    orderOk: function(n){ return "已下单，订单号 #" + n + "。已经排上了，进度会显示在上面的「我点的单」里。"; },
    previewNoSubmit: "预览里不会真的下单，输入框已经清空。",
    st_published: "已经发出来", st_producing: "正在写", st_accepted: "已经接单", st_waiting: "等着接单",
    /* 技巧四段严格定名 */
    sec1: "先说结论", sec2: "拆开看就这么点事", sec3: "适合什么情况", sec4: "现在就试",
    tocTitle: "这篇讲什么", statusTitle: "这篇怎么来的",
    backTips: "← 返回技巧", backHome: "返回首页", goArchive: "看全部长文", goPool: "去点单",
    seeHow: "看看怎么做 →", tryStep1: "现在就试第一步 ↓", viewSteps: "查看步骤 ↓",
    trialTag: "还没发出来", sampleTag: "只是个样子",
    origin_editorial_adapted: "我们改写过", origin_adapted_method: "按原方法整理", origin_original: "原文里的话", origin_placeholder: "只是个样子",
    verify_unverified: "我们还没试过", verify_editorial_tested: "我们真试过", verify_original_demo: "原文里演示过", verify_placeholder: "只是个样子",
    mode_multi: "分几轮发", mode_single: "复制就能用", mode_none: "不用 Prompt",
    roundOf: function(r, total){ return "第 " + r + " 轮 · 共 " + total + " 轮"; },
    copyRound: function(r, total){ return total > 1 ? "复制第 " + r + " 轮" : "复制 Prompt"; },
    copied: "已复制", copyOkMsg: "复制好了。把方括号换成你自己的事就能发。",
    copyFailBtn: "再试一次复制", copyFailMsg: "自动复制未成功，请手动选中上方文本复制。",
    varsLabel: "需替换：",
    privacyNote: "别把密码、验证码和不能给别人看的资料贴进去。",
    noPromptTitle: "这招不用 Prompt",
    noPromptDesc: "没有要复制的话，照上面的步骤做一次就行。",
    srcPrefix: "来源：", srcLinkText: "查看原文 ↗",
    srcSampleLine: "这只是个样子，没有真文章",
    stOriginLbl: "这些话从哪来", stVerifyLbl: "我们试过没有", stPubLbl: "现在能看吗",
    pubStateTrial: "还没发出来", pubStateSample: "只是个样子", pubStatePub: "已经发出来",
    emptyTitle: "第一批 AI 技巧还在写",
    emptyDesc: "写好、试过，中英文都齐了才会放出来。你可以先看长文，或者回首页点一单。",
    loadTitle: "正在把 AI 技巧搬过来，稍等一下…",
    errTitle: "技巧没加载出来",
    errDesc: "可能是网络问题，点下面再试一次。",
    retryBtn: "再试一次",
    unpubTitle: "这篇还没发出来",
    unpubDesc: "还在写和翻译，先不能看。",
    samplePreviewCta: "看不用 Prompt 的样子 →"
  },
  en: {
    viewAll: function(n){ return "See all (" + n + " in total)"; },
    sourcePrefix: "Source: ",
    fromFeed: "From ",
    unknownSource: "Unknown source",
    srcManual: "Added manually",
    btnDeep: "Write a long read", btnShare: "Write a short summary", btnSkip: "Skip",
    typeDeep: "Long read", typeShare: "Short summary",
    badgeCand: "You can order this", badgeUnverified: "Not checked yet", badgeManual: "Your link",
    errLink: "That link doesn’t look right: please paste a complete link starting with http:// or https://.",
    noneYet: "None yet",
    noOrders: "No orders yet. Place the first one and try it out.",
    ordersFail: "Order statuses can’t be synced right now; check back in a bit.",
    submitOrder: "Submit order", submitting: "Submitting…", resubmit: "Submit again",
    codeEmpty: "Enter the invite code before submitting.",
    codeWrong: "That invite code isn’t right — please enter it again, or click “Cancel order” to close this dialog.",
    submitFailStatus: function(s){ return "Submission failed (" + s + "). You can try again, or click “Cancel order” to close this dialog."; },
    submitFailNet: "Submission failed: a network problem. You can try again, or click “Cancel order” to close this dialog.",
    orderOk: function(n){ return "Order placed, order number #" + n + ". It is in line; progress will show under “My orders.”"; },
    previewNoSubmit: "Preview does not place real orders. The box has been cleared.",
    st_published: "Out now", st_producing: "Being written", st_accepted: "Picked up", st_waiting: "Waiting",
    sec1: "Key Takeaway", sec2: "How It Works", sec3: "When to Use It", sec4: "Try It Now",
    tocTitle: "In this piece", statusTitle: "How this piece was made",
    backTips: "← Back to tips", backHome: "Back to Home", goArchive: "See all long reads", goPool: "Place an order",
    seeHow: "See How to Try It →", tryStep1: "Try Step 1 Now ↓", viewSteps: "View Steps ↓",
    trialTag: "Not out yet", sampleTag: "Just an example",
    origin_editorial_adapted: "We rewrote it", origin_adapted_method: "Based on the original method", origin_original: "Words from the original", origin_placeholder: "Just an example",
    verify_unverified: "We have not tried it", verify_editorial_tested: "We tried it", verify_original_demo: "Shown in the original", verify_placeholder: "Just an example",
    mode_multi: "Send in rounds", mode_single: "Copy and use", mode_none: "No Prompt needed",
    roundOf: function(r, total){ return "Round " + r + " of " + total; },
    copyRound: function(r, total){ return total > 1 ? "Copy Round " + r : "Copy Prompt"; },
    copied: "Copied", copyOkMsg: "Copied. Replace the brackets with your own task.",
    copyFailBtn: "Try copying again", copyFailMsg: "Copy failed automatically. Please select and copy the text above manually.",
    varsLabel: "Replace:",
    privacyNote: "Do not paste passwords, codes, or anything other people should not see.",
    noPromptTitle: "No Prompt needed for this tip",
    noPromptDesc: "There is no copyable Prompt here — just follow the action steps above.",
    srcPrefix: "Source: ", srcLinkText: "Open source ↗",
    srcSampleLine: "Just an example, not a real article",
    stOriginLbl: "Where the words came from", stVerifyLbl: "Did we try it?", stPubLbl: "Can you read it now?",
    pubStateTrial: "Not out yet", pubStateSample: "Just an example", pubStatePub: "Out now",
    emptyTitle: "The first AI tips are still being written",
    emptyDesc: "We put them out after writing, trying them, and finishing both languages. Read a long piece or place an order on the home page.",
    loadTitle: "Loading AI Tips, just a moment…",
    errTitle: "The tips did not load",
    errDesc: "It may be the network. Try again.",
    retryBtn: "Try again",
    unpubTitle: "This piece is not out yet",
    unpubDesc: "It is still being written and translated.",
    samplePreviewCta: "See the no-Prompt example →"
  }
};
function t(k){ return STR[LANG][k]; }

/* 安全 DOM 工具（禁 innerHTML 裸插数据） */
function safeHttpUrl(raw){
  if (typeof raw !== "string") return null;
  var s = raw.trim();
  if (!s) return null;
  try {
    var u = new URL(s);
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch (ex) {}
  return null;
}
function el(tag, cls, text){
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text;
  return n;
}
function pickText(obj, forceZhFallback){
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  if (LANG === "en" && obj.en && !forceZhFallback) return obj.en;
  return obj.zh || obj.en || "";
}
function copyPlainText(text){
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise(function(resolve, reject){
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (ex) { ok = false; }
    document.body.removeChild(ta);
    if (ok) resolve(); else reject(new Error("copy failed"));
  });
}

/* ② AI 技巧 与 #tipView 渲染 */
var tipsData = null;
var tipsLoadState = "loading"; /* loading | ready | error */
var tipsBody = document.getElementById("tipsBody");
var homeView = document.getElementById("homeView");
var tipView = document.getElementById("tipView");

function buildUrl(tipId){
  var p = new URLSearchParams();
  if (IS_PREVIEW) p.set("preview", "1");
  if (tipId) p.set("tip", tipId);
  var qs = p.toString();
  return ROOT + "tips/" + (qs ? ("?" + qs) : "");
}
function navigateToTip(tipId){
  CURRENT_TIP_ID = tipId || "";
  var nextUrl = buildUrl(CURRENT_TIP_ID);
  if (window.history && window.history.pushState) {
    window.history.pushState({ tip: CURRENT_TIP_ID }, "", nextUrl);
  }
  renderRoute();
  window.scrollTo({ top: 0, behavior: mqReduce.matches ? "auto" : "smooth" });
}
window.addEventListener("popstate", function(){
  var p = new URLSearchParams(window.location.search);
  CURRENT_TIP_ID = p.get("tip") || "";
  renderRoute();
});


function renderLoadingState(container){
  var wrap = el("div");
  wrap.appendChild(el("p", "pool-note", t("loadTitle")));
  var grid = el("div", "skel-grid");
  grid.style.marginTop = "12px";
  for (var i = 0; i < 2; i++) {
    var c = el("div", "skel-card");
    c.setAttribute("aria-hidden", "true");
    c.appendChild(el("div", "skel-line sm"));
    c.appendChild(el("div", "skel-line lg"));
    c.appendChild(el("div", "skel-line md"));
    c.appendChild(el("div", "skel-line sm"));
    grid.appendChild(c);
  }
  wrap.appendChild(grid);
  container.replaceChildren(wrap);
}
function renderEmptyState(container){
  var box = el("div", "state-card");
  var icon = el("div", "state-icon", "∅");
  icon.setAttribute("aria-hidden", "true");
  box.appendChild(icon);
  box.appendChild(el("h3", "", t("emptyTitle")));
  box.appendChild(el("p", "", t("emptyDesc")));
  var acts = el("div", "acts");
  var aPool = el("a", "btn primary", t("goPool"));
  aPool.href = ROOT + "#pool";
  var aArch = el("a", "btn", t("goArchive"));
  aArch.href = ROOT + "long/";
  acts.appendChild(aPool);
  acts.appendChild(aArch);
  box.appendChild(acts);
  container.replaceChildren(box);
}
function renderErrorState(container){
  var box = el("div", "state-card");
  var icon = el("div", "state-icon err-icon", "!");
  icon.setAttribute("aria-hidden", "true");
  box.appendChild(icon);
  box.appendChild(el("h3", "", t("errTitle")));
  box.appendChild(el("p", "", t("errDesc")));
  var btn = el("button", "btn coral", t("retryBtn"));
  btn.type = "button";
  btn.addEventListener("click", function(){
    PREVIEW_STATE = "";
    loadTips();
  });
  box.appendChild(btn);
  container.replaceChildren(box);
}

function renderTipsFeed(){
  if (!tipsBody) return;
  if (IS_PREVIEW && PREVIEW_STATE === "loading") { renderLoadingState(tipsBody); return; }
  if (IS_PREVIEW && PREVIEW_STATE === "empty") { renderEmptyState(tipsBody); return; }
  if (IS_PREVIEW && PREVIEW_STATE === "error") { renderErrorState(tipsBody); return; }
  if (tipsLoadState === "loading") { renderLoadingState(tipsBody); return; }
  if (tipsLoadState === "error" || !tipsData || !Array.isArray(tipsData.items)) { renderErrorState(tipsBody); return; }

  var visible = tipsData.items.filter(function(it){
    if (it.status === "published" && it.bilingual_ready === true) return true;
    if (IS_PREVIEW && it.status === "trial") return true;
    return false;
  });
  visible.sort(byNewest);
  if (PAGE === "home") visible = visible.slice(0, 6);
  if (!visible.length) { renderEmptyState(tipsBody); return; }

  var frag = document.createDocumentFragment();
  var grid = el("div", "tips-grid");
  visible.forEach(function(item, idx){
    var card = el("article", "tip-card " + (idx % 2 === 0 ? "accent-coral" : "accent-teal"));
    var tags = el("div");
    tags.appendChild(el("span", "tag sun", LANG === "en" ? "AI tip" : "AI 技巧"));
    if (item.status === "trial") {
      tags.appendChild(el("span", "tag coral", t("trialTag")));
    }
    var vKey = "verify_" + ((item.source && item.source.verify_status) || "unverified");
    tags.appendChild(el("span", "tag muted", t(vKey)));
    var pm = item.try_now && item.try_now.prompt_mode;
    var mKey = pm === "none" ? "mode_none" : (pm === "multi_round" ? "mode_multi" : "mode_single");
    tags.appendChild(el("span", "tag sky", t(mKey)));
    card.appendChild(tags);
    if (item.published_at) card.appendChild(dateLine(item));

    var zhFallback = (LANG === "en" && !item.bilingual_ready && item.status === "trial");
    if (zhFallback) {
      card.appendChild(el("div", "en-fallback-bar", "Trial draft in Chinese only — official English edition follows Chinese final review"));
    }

    var h3 = el("h3", "", pickText(item.title, zhFallback));
    if (zhFallback) h3.setAttribute("lang", "zh-CN");
    card.appendChild(h3);

    if (item.scope_hint && pickText(item.scope_hint, zhFallback)) {
      var sh = el("span", "scope-hint");
      if (zhFallback) sh.setAttribute("lang", "zh-CN");
      var dot = el("span", "scope-dot");
      dot.setAttribute("aria-hidden", "true");
      sh.appendChild(dot);
      sh.appendChild(document.createTextNode(pickText(item.scope_hint, zhFallback)));
      card.appendChild(sh);
    }

    var sum = el("p", "tip-card-summary", pickText(item.card_summary, zhFallback));
    if (zhFallback) sum.setAttribute("lang", "zh-CN");
    card.appendChild(sum);


    var cta = el("a", "btn primary", t("seeHow"));
    cta.href = buildUrl(item.id);
    if (PAGE === "tips") cta.addEventListener("click", function(e){
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault(); navigateToTip(item.id);
    });
    card.appendChild(cta);
    grid.appendChild(card);
  });
  frag.appendChild(grid);

  if (IS_PREVIEW) {
    var pvNote = el("p", "pool-note");
    var sampleLink = el("a", "", t("samplePreviewCta"));
    sampleLink.href = buildUrl("sample-no-prompt");
    sampleLink.addEventListener("click", function(e){
      e.preventDefault();
      navigateToTip("sample-no-prompt");
    });
    pvNote.appendChild(sampleLink);
    frag.appendChild(pvNote);
  }
  tipsBody.replaceChildren(frag);
}

function renderUnpublishedGate(){
  var box = el("div", "state-card");
  var icon = el("div", "state-icon", "!");
  icon.setAttribute("aria-hidden", "true");
  box.appendChild(icon);
  box.appendChild(el("h3", "", t("unpubTitle")));
  box.appendChild(el("p", "", t("unpubDesc")));
  var acts = el("div", "acts");
  var aHome = el("a", "btn primary", t("backHome"));
  aHome.href = ROOT;
  var aArch = el("a", "btn", t("goArchive"));
  aArch.href = ROOT + "long/";
  acts.appendChild(aHome);
  acts.appendChild(aArch);
  box.appendChild(acts);
  tipView.replaceChildren(box);
}

function renderTipDetail(tipId){
  if (tipsLoadState === "loading") { renderLoadingState(tipView); return; }
  if (tipsLoadState === "error" || !tipsData || !Array.isArray(tipsData.items)) { renderErrorState(tipView); return; }
  var item = null;
  for (var i = 0; i < tipsData.items.length; i++) {
    if (tipsData.items[i].id === tipId) { item = tipsData.items[i]; break; }
  }
  var allowed = item && (
    (item.status === "published" && item.bilingual_ready === true) ||
    (IS_PREVIEW && (item.status === "trial" || item.status === "sample"))
  );
  if (!allowed) { renderUnpublishedGate(); return; }

  var zhFallback = (LANG === "en" && !item.bilingual_ready && item.status === "trial");
  var isSample = item.status === "sample";
  var pm = (item.try_now && item.try_now.prompt_mode) || "none";
  var frag = document.createDocumentFragment();

  /* 顶部返回条 */
  var backbar = el("div", "tip-backbar");
  var backBtn = el("a", "pill", t("backTips"));
  backBtn.href = buildUrl("");
  backbar.appendChild(backBtn);
  frag.appendChild(backbar);

  /* 详情首屏卡 */
  var hero = el("div", "tip-hero");
  var tags = el("div");
  tags.appendChild(el("span", "tag sun", LANG === "en" ? "AI tip" : "AI 技巧"));
  if (item.status === "trial") tags.appendChild(el("span", "tag coral", t("trialTag")));
  else if (isSample) tags.appendChild(el("span", "tag pink", t("sampleTag")));
  var vKey = "verify_" + ((item.source && item.source.verify_status) || "unverified");
  tags.appendChild(el("span", "tag muted", t(vKey)));
  var mKey = pm === "none" ? "mode_none" : (pm === "multi_round" ? "mode_multi" : "mode_single");
  tags.appendChild(el("span", "tag sky", t(mKey)));
  hero.appendChild(tags);

  if (zhFallback) {
    hero.appendChild(el("div", "en-fallback-bar", "Trial draft in Chinese only — official English edition follows Chinese final review"));
  }

  var h1 = el("h1", "", pickText(item.title, zhFallback));
  if (zhFallback) h1.setAttribute("lang", "zh-CN");
  hero.appendChild(h1);
  if (item.published_at) hero.appendChild(dateLine(item));
  document.title = pickText(item.title, zhFallback) + (LANG === "en" ? " | Daily Observation" : "｜每日观察");

  /* 标题下单行来源元信息（不设第 5 大章节） */
  var srcLine = el("p", "tip-source-line");
  if (isSample || !item.source || !item.source.author) {
    srcLine.textContent = t("srcSampleLine");
  } else {
    if (zhFallback) srcLine.setAttribute("lang", "zh-CN");
    var srcText = t("srcPrefix") + item.source.author + "《" + item.source.original_title + "》" +
      (item.source.date ? " · " + item.source.date : "");
    srcLine.appendChild(document.createTextNode(srcText));
    var safeSrcUrl = safeHttpUrl(item.source.url);
    if (safeSrcUrl) {
      srcLine.appendChild(document.createTextNode(" · "));
      var sa = el("a", "", t("srcLinkText"));
      sa.href = safeSrcUrl;
      sa.target = "_blank";
      sa.rel = "noopener";
      srcLine.appendChild(sa);
    }
    if (item.source.line_note && pickText(item.source.line_note, zhFallback)) {
      srcLine.appendChild(document.createTextNode("（" + pickText(item.source.line_note, zhFallback) + "）"));
    }
  }
  hero.appendChild(srcLine);

  if (item.scope_hint && pickText(item.scope_hint, zhFallback)) {
    var sh = el("span", "scope-hint");
    if (zhFallback) sh.setAttribute("lang", "zh-CN");
    var dot = el("span", "scope-dot");
    dot.setAttribute("aria-hidden", "true");
    sh.appendChild(dot);
    sh.appendChild(document.createTextNode(pickText(item.scope_hint, zhFallback)));
    hero.appendChild(sh);
  }

  var heroActs = el("div", "acts");
  var goSec4 = el("a", "btn primary", pm === "none" ? t("viewSteps") : t("tryStep1"));
  goSec4.href = "#tip-sec-4";
  heroActs.appendChild(goSec4);
  hero.appendChild(heroActs);
  frag.appendChild(hero);

  /* 双栏主体：左侧四段正文 + 右侧四段目录与状态卡 */
  var layout = el("div", "tip-layout");
  var mainCol = el("div", "tip-main");

  /* 第 1 段：先说结论 */
  var s1 = el("section", "tip-sec tip-tldr");
  s1.id = "tip-sec-1";
  var h2_1 = el("h2");
  h2_1.appendChild(document.createTextNode(t("sec1")));
  h2_1.appendChild(el("span", "tldr-badge", "TL;DR"));
  s1.appendChild(h2_1);
  var p1 = el("p", "", pickText(item.tldr, zhFallback));
  if (zhFallback) p1.setAttribute("lang", "zh-CN");
  s1.appendChild(p1);
  mainCol.appendChild(s1);

  /* 第 2 段：拆开看就这么点事 */
  var s2 = el("section", "tip-sec");
  s2.id = "tip-sec-2";
  s2.appendChild(el("h2", "", t("sec2")));
  var sumList = (LANG === "en" && !zhFallback && item.summary && item.summary.en) ? item.summary.en : ((item.summary && item.summary.zh) || []);
  sumList.forEach(function(row){
    var p = el("p");
    if (zhFallback) p.setAttribute("lang", "zh-CN");
    p.appendChild(document.createTextNode(row.text || ""));
    if (row.ts) p.appendChild(el("small", "ts", row.ts));
    s2.appendChild(p);
  });
  mainCol.appendChild(s2);

  /* 第 3 段：适合什么情况 */
  var s3 = el("section", "tip-sec");
  s3.id = "tip-sec-3";
  s3.appendChild(el("h2", "", t("sec3")));
  var scList = (LANG === "en" && !zhFallback && item.scenarios && item.scenarios.en) ? item.scenarios.en : ((item.scenarios && item.scenarios.zh) || []);
  scList.forEach(function(line){
    var p = el("p", "", line);
    if (zhFallback) p.setAttribute("lang", "zh-CN");
    s3.appendChild(p);
  });
  mainCol.appendChild(s3);

  /* 第 4 段：现在就试 */
  var s4 = el("section", "tip-sec");
  s4.id = "tip-sec-4";
  s4.appendChild(el("h2", "", t("sec4")));
  if (item.try_now && item.try_now.intro) {
    var introP = el("p", "", pickText(item.try_now.intro, zhFallback));
    if (zhFallback) introP.setAttribute("lang", "zh-CN");
    s4.appendChild(introP);
  }
  var stepList = (LANG === "en" && !zhFallback && item.try_now && item.try_now.steps && item.try_now.steps.en)
    ? item.try_now.steps.en
    : ((item.try_now && item.try_now.steps && item.try_now.steps.zh) || []);
  if (stepList.length) {
    var ol = el("ol", "tip-steps");
    if (zhFallback) ol.setAttribute("lang", "zh-CN");
    stepList.forEach(function(st){ ol.appendChild(el("li", "", st)); });
    s4.appendChild(ol);
  }

  if (pm === "none") {
    var npBox = el("div", "no-prompt-box");
    npBox.id = "noPromptBox";
    var npIcon = el("div", "state-icon", "∅");
    npIcon.setAttribute("aria-hidden", "true");
    npBox.appendChild(npIcon);
    npBox.appendChild(el("span", "tag pink", t("origin_placeholder")));
    npBox.appendChild(el("h3", "", t("noPromptTitle")));
    npBox.appendChild(el("p", "", t("noPromptDesc")));
    s4.appendChild(npBox);
  } else {
    var rounds = (item.try_now && item.try_now.rounds) || [];
    rounds.forEach(function(rd){
      var box = el("div", "prompt-round");
      var head = el("div", "round-head");
      head.appendChild(el("span", "round-badge", t("roundOf")(rd.round, rounds.length)));
      var rt = el("h3", "round-title", pickText(rd.title, zhFallback));
      if (zhFallback) rt.setAttribute("lang", "zh-CN");
      head.appendChild(rt);
      box.appendChild(head);

      if (rd.bridge && pickText(rd.bridge, zhFallback)) {
        var bp = el("p", "round-bridge", pickText(rd.bridge, zhFallback));
        if (zhFallback) bp.setAttribute("lang", "zh-CN");
        box.appendChild(bp);
      }

      var purePrompt = pickText(rd.prompt, zhFallback);
      var pre = el("pre", "prompt-pre", purePrompt);
      if (zhFallback) pre.setAttribute("lang", "zh-CN");
      box.appendChild(pre);

      var vars = (LANG === "en" && !zhFallback && rd.vars && rd.vars.en) ? rd.vars.en : ((rd.vars && rd.vars.zh) || []);
      if (vars.length) {
        var vr = el("div", "round-vars");
        vr.appendChild(el("span", "", t("varsLabel")));
        vars.forEach(function(v){
          var chip = el("span", "var-chip", v);
          if (zhFallback) chip.setAttribute("lang", "zh-CN");
          vr.appendChild(chip);
        });
        box.appendChild(vr);
      }

      var rActs = el("div", "round-acts");
      var defaultLabel = t("copyRound")(rd.round, rounds.length);
      var copyBtn = el("button", "btn primary btn-copy-round", defaultLabel);
      copyBtn.type = "button";
      var statusEl = el("span", "copy-status");
      statusEl.setAttribute("role", "status");
      statusEl.setAttribute("aria-live", "polite");
      var resetTimer = null;
      copyBtn.addEventListener("click", function(){
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
        copyPlainText(purePrompt).then(function(){
          copyBtn.textContent = t("copied");
          statusEl.textContent = t("copyOkMsg");
          resetTimer = setTimeout(function(){
            copyBtn.textContent = defaultLabel;
            statusEl.textContent = "";
          }, 3200);
        }).catch(function(){
          copyBtn.textContent = t("copyFailBtn");
          statusEl.textContent = t("copyFailMsg");
        });
      });
      rActs.appendChild(copyBtn);
      rActs.appendChild(statusEl);
      box.appendChild(rActs);
      s4.appendChild(box);
    });
    s4.appendChild(el("p", "privacy-box", t("privacyNote")));
  }

  var outroList = (LANG === "en" && !zhFallback && item.try_now && item.try_now.outro && item.try_now.outro.en)
    ? item.try_now.outro.en
    : ((item.try_now && item.try_now.outro && item.try_now.outro.zh) || []);
  outroList.forEach(function(line){
    var p = el("p", "", line);
    if (zhFallback) p.setAttribute("lang", "zh-CN");
    s4.appendChild(p);
  });

  /* 行动段末尾小字来源标记与验证状态（非第 5 章节） */
  var foot = el("div", "tip-source-foot");
  var oKey = "origin_" + ((item.source && item.source.origin_tag) || "editorial_adapted");
  foot.appendChild(document.createTextNode(t(oKey) + " · " + t(vKey)));
  var fnText = item.source && item.source.footnote ? pickText(item.source.footnote, zhFallback) : "";
  if (fnText) {
    foot.appendChild(document.createTextNode(" · "));
    var fnSpan = el("span", "", fnText);
    if (zhFallback) fnSpan.setAttribute("lang", "zh-CN");
    foot.appendChild(fnSpan);
  }
  s4.appendChild(foot);

  var endActs = el("div", "acts");
  endActs.style.marginTop = "18px";
  var b1 = el("a", "pill", t("backTips"));
  b1.href = buildUrl("");
  b1.addEventListener("click", function(e){
    e.preventDefault();
    navigateToTip("");
    setTimeout(function(){
      var s = document.getElementById("tips");
      if (s) s.scrollIntoView({ behavior: mqReduce.matches ? "auto" : "smooth" });
    }, 30);
  });
  var b2 = el("a", "pill", t("goPool"));
  b2.href = buildUrl("") + "#pool";
  b2.addEventListener("click", function(e){
    e.preventDefault();
    navigateToTip("");
    setTimeout(function(){
      var s = document.getElementById("pool");
      if (s) s.scrollIntoView({ behavior: mqReduce.matches ? "auto" : "smooth" });
    }, 30);
  });
  endActs.appendChild(b1);
  endActs.appendChild(b2);
  s4.appendChild(endActs);
  mainCol.appendChild(s4);

  /* 右侧栏：严格四段目录 + 内容状态 */
  var aside = el("aside", "tip-aside");
  var tocCard = el("nav", "aside-card");
  tocCard.setAttribute("aria-label", t("tocTitle"));
  tocCard.appendChild(el("h3", "", t("tocTitle")));
  var ul = el("ul", "toc-list");
  [
    { id: "tip-sec-1", label: t("sec1"), badge: "TL;DR" },
    { id: "tip-sec-2", label: t("sec2") },
    { id: "tip-sec-3", label: t("sec3") },
    { id: "tip-sec-4", label: t("sec4") }
  ].forEach(function(entry){
    var li = el("li");
    var a = el("a");
    a.href = "#" + entry.id;
    a.appendChild(el("span", "", entry.label));
    if (entry.badge) a.appendChild(el("span", "tldr-badge", entry.badge));
    li.appendChild(a);
    ul.appendChild(li);
  });
  tocCard.appendChild(ul);
  aside.appendChild(tocCard);

  var stCard = el("div", "aside-card");
  stCard.appendChild(el("h3", "", t("statusTitle")));
  var dl = el("dl", "status-dl");
  [
    [t("stOriginLbl"), t(oKey)],
    [t("stVerifyLbl"), t(vKey)],
    [t("stPubLbl"), isSample ? t("pubStateSample") : (item.status === "published" ? t("pubStatePub") : t("pubStateTrial"))]
  ].forEach(function(pair){
    var row = el("div");
    row.appendChild(el("dt", "", pair[0]));
    row.appendChild(el("dd", "", pair[1]));
    dl.appendChild(row);
  });
  stCard.appendChild(dl);
  aside.appendChild(stCard);

  layout.appendChild(mainCol);
  layout.appendChild(aside);
  frag.appendChild(layout);
  tipView.replaceChildren(frag);
}

function renderRoute(){
  syncPreviewBar();
  if (PAGE === "tips" && CURRENT_TIP_ID) {
    homeView.hidden = true;
    tipView.hidden = false;
    renderTipDetail(CURRENT_TIP_ID);
  } else {
    if (tipView) tipView.hidden = true;
    if (homeView) homeView.hidden = false;
    document.title = LANG === "en" ? document.body.dataset.titleEn : document.body.dataset.titleZh;
    renderTipsFeed();
  }
}
function loadTips(){
  tipsLoadState = "loading";
  renderRoute();
  fetch(ROOT + "data/tips.json", { cache: "no-store" })
    .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(data){
      if (!data || !Array.isArray(data.items)) throw new Error("Invalid tips schema");
      tipsData = data;
      tipsLoadState = "ready";
      renderRoute();
    })
    .catch(function(){
      tipsLoadState = "error";
      renderRoute();
    });
}
if (tipsBody || tipView) loadTips();


/* 长文：首页最新 3 篇 / 长文页全部，同一数据源 */
var longData=null, longState="loading";
function renderLong(){
  var box=document.getElementById("longBody"); if(!box) return;
  if(longState==="loading"){ box.replaceChildren(el("p","pool-note",LANG==="en"?"Loading long reads…":"正在把长文搬过来…")); return; }
  if(longState==="error"||!longData){ var b=el("div","state-card"); b.appendChild(el("h3","",LANG==="en"?"The long reads did not load":"长文没加载出来")); var r=el("button","btn coral",t("retryBtn")); r.type="button"; r.addEventListener("click",loadLong); b.appendChild(r); box.replaceChildren(b); return; }
  var items=longData.items.slice().sort(byNewest);
  if(PAGE==="home") items=items.slice(0,3);
  var grid=el("div","tips-grid");
  items.forEach(function(item,idx){
    var card=el("article","tip-card "+(idx%2?"accent-teal":"accent-coral"));
    var tags=el("div"); tags.appendChild(el("span","tag coral",LANG==="en"?"Long read":"长文")); card.appendChild(tags);
    card.appendChild(dateLine(item));
    card.appendChild(el("h3","",pickText(item.title)));
    card.appendChild(el("p","tip-card-summary",pickText(item.summary)));
    var a=el("a","btn primary",LANG==="en"?"Read the article →":"读全文 →"); a.href=ROOT+item.url; card.appendChild(a);
    grid.appendChild(card);
  });
  box.replaceChildren(grid);
}
function loadLong(){
  if(!document.getElementById("longBody")) return;
  longState="loading"; renderLong();
  fetch(ROOT+"data/long.json",{cache:"no-store"}).then(function(r){if(!r.ok)throw new Error(r.status);return r.json();})
  .then(function(d){if(!d||!Array.isArray(d.items))throw new Error("schema");longData=d;longState="ready";renderLong();})
  .catch(function(){longState="error";renderLong();});
}
loadLong();

/* ③ 点单台（复用现站契约 + 可逆 CANDIDATE_FILTER + 修复 orderList 状态 + 预览禁写） */
var CANDIDATE_FILTER = {
  "https://post.smzdm.com/p/a4q697nl/": "show",
  "https://sspai.com/post/119438": "show",
  "https://sspai.com/post/119035": "hold",
  "https://post.smzdm.com/p/ak8oe3qk/": "exclude",
  "https://sspai.com/post/119848": "exclude",
  "https://sspai.com/post/119651": "exclude",
  "https://www.bilibili.com/video/BV1KEymzrE8u": "exclude",
  "https://sspai.com/post/119686": "exclude"
};
var SRC_MANUAL = "手动添加";
var manualFeedItems = typeof WeakSet === "function" ? new WeakSet() : null;
function isManualFeedItem(item){
  return !!(item && manualFeedItems && manualFeedItems.has(item));
}
function normalizeCandidateUrl(u){
  var raw = String(u || "").trim();
  if (CANDIDATE_FILTER[raw]) return raw;
  var noSlash = raw.replace(/\/+$/, "");
  if (CANDIDATE_FILTER[noSlash]) return noSlash;
  if (CANDIDATE_FILTER[noSlash + "/"]) return noSlash + "/";
  return raw;
}
function candidateStatus(item){
  if (!item) return "hold";
  if (isManualFeedItem(item)) return "show";
  if (item.candidate_status) return item.candidate_status;
  var key = normalizeCandidateUrl(item.url);
  return Object.prototype.hasOwnProperty.call(CANDIDATE_FILTER, key) ? CANDIDATE_FILTER[key] : "hold";
}

var form = document.getElementById("addForm");
var urlInput = document.getElementById("srcUrl");
var titleInput = document.getElementById("srcTitle");
var err = document.getElementById("formErr");
var feed = document.getElementById("feedList");
var feedEmpty = document.getElementById("feedEmpty");
var feedAll = document.getElementById("feedAll");
var feedMore = document.getElementById("feedMore");
var feedDialog = document.getElementById("feedDialog");
var feedItems = [];
var deepDone = document.getElementById("deepDone");
var shareDone = document.getElementById("shareDone");
var counts = { deep: 0, share: 0, skip: 0 };
var doneItems = { deep: [], share: [] };
var detailDialogTrigger = null;
var codeModalTrigger = null;

function refreshCounts(){
  if (!form) return;
  document.getElementById("deepCount").textContent = counts.deep;
  document.getElementById("shareCount").textContent = counts.share;
  document.getElementById("skipCount").textContent = counts.skip;
  var skEn = document.getElementById("skipCountEn");
  if (skEn) skEn.textContent = counts.skip;
}
function renderDoneList(ul, items){
  ul.replaceChildren();
  if (!items.length) {
    ul.appendChild(el("li", "none", t("noneYet")));
    return;
  }
  items.forEach(function(it){
    var li = el("li");
    li.appendChild(el("strong", "", it.title));
    li.appendChild(document.createElement("br"));
    var safeDoneUrl = safeHttpUrl(it.url);
    if (safeDoneUrl) {
      var a = el("a", "", t("sourcePrefix") + safeDoneUrl);
      a.href = safeDoneUrl; a.target = "_blank"; a.rel = "noopener";
      li.appendChild(a);
    } else {
      li.appendChild(el("span", "", t("sourcePrefix") + String(it.url || "")));
    }
    ul.appendChild(li);
  });
}
function renderDone(){
  if (!form) return;
  renderDoneList(deepDone, doneItems.deep);
  renderDoneList(shareDone, doneItems.share);
}
function addDone(kind, title, url){
  doneItems[kind].push({ title: title, url: url });
  renderDone();
}
function renderFeeds(){
  if (!form) return;
  var latest = feedItems.filter(function(it){ return candidateStatus(it) === "show"; }).slice(0, 20);
  feed.replaceChildren.apply(feed, latest.slice(0, 10).map(makeFeedItem));
  feedAll.replaceChildren.apply(feedAll, latest.map(makeFeedItem));
  feedEmpty.hidden = document.getElementById("feedAllEmpty").hidden = latest.length > 0;
  document.getElementById("feedLimit").hidden = feedItems.length <= latest.length;
  feedMore.textContent = t("viewAll")(latest.length);
}
function removeFeedItem(item){
  var index = feedItems.indexOf(item);
  if (index === -1) return;
  var list = feedDialog.open ? feedAll : feed;
  var restoreFocus = list.contains(document.activeElement);
  feedItems.splice(index, 1);
  renderFeeds();
  if (restoreFocus) {
    var next = list.children[Math.min(index, list.children.length - 1)];
    var fallback = feedDialog.open ? feedDialog.querySelector("[data-close]") : feedMore;
    (next ? next.querySelector(".b-deep") : fallback).focus({ preventScroll: true });
  }
}
function onBackdropClick(dialog, close){
  dialog.addEventListener("click", function(e){
    if (e.target !== dialog) return;
    var b = dialog.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
  });
}
document.querySelectorAll("dialog.detail").forEach(function(dialog){
  function close(){ dialog.close(); }
  dialog.querySelectorAll("[data-close]").forEach(function(btn){ btn.addEventListener("click", close); });
  onBackdropClick(dialog, close);
  dialog.addEventListener("close", function(){
    if (detailDialogTrigger && typeof detailDialogTrigger.focus === "function") {
      detailDialogTrigger.focus();
      detailDialogTrigger = null;
    }
  });
});
document.querySelectorAll("button[data-dialog]").forEach(function(button){
  button.addEventListener("click", function(){
    var dialog = document.getElementById(button.dataset.dialog);
    if (!dialog) return;
    detailDialogTrigger = button;
    dialog.showModal();
    dialog.scrollTop = 0;
  });
});
function makeFeedItem(item){
  var li = el("li");
  var badges = el("div", "feed-badges");
  badges.appendChild(el("span", "tag coral", t("badgeCand")));
  badges.appendChild(el("span", "tag muted", t("badgeUnverified")));
  if (isManualFeedItem(item)) badges.appendChild(el("span", "tag sun", t("badgeManual")));
  li.appendChild(badges);

  var tt = el("div", "t", item.title);
  tt.setAttribute("lang", "zh-CN");
  li.appendChild(tt);

  var u = el("div", "u");
  var safeItemUrl = safeHttpUrl(item.url);
  if (safeItemUrl) {
    var a = el("a", "", item.url);
    a.href = safeItemUrl; a.target = "_blank"; a.rel = "noopener";
    u.appendChild(a);
  } else {
    u.textContent = String(item.url || "");
  }
  li.appendChild(u);

  var srcName = isManualFeedItem(item) ? t("srcManual") : (item.source || t("unknownSource"));
  li.appendChild(el("div", "u", t("fromFeed") + srcName + (item.date ? " · " + item.date : "")));

  var acts = el("div", "acts");
  function btn(label, cls, fn){
    var b = el("button", cls, label);
    b.type = "button";
    b.addEventListener("click", fn);
    return b;
  }
  acts.appendChild(btn(t("btnDeep"), "b-deep", function(e){
    codeModalTrigger = e.currentTarget;
    openCodeDialog("深挖长文", item);
  }));
  acts.appendChild(btn(t("btnShare"), "b-share", function(e){
    codeModalTrigger = e.currentTarget;
    openCodeDialog("做成摘要", item);
  }));
  acts.appendChild(btn(t("btnSkip"), "b-skip", function(){
    counts.skip++;
    removeFeedItem(item);
    refreshCounts();
  }));
  li.appendChild(acts);
  return li;
}

if (form) fetch(ROOT + "feed.json", { cache: "no-store" })
  .then(function(r){ return r.ok ? r.json() : null; })
  .then(function(data){
    if (!data || !Array.isArray(data.items)) return;
    data.items.forEach(function(item){
      if (item && item.title && item.url && candidateStatus(item) === "show") feedItems.push(item);
    });
    renderFeeds();
  })
  .catch(function(){ /* 动态清单读不到时，保持手动模式 */ });

if (form) form.addEventListener("submit", function(e){
  e.preventDefault();
  err.style.display = "none";
  var raw = urlInput.value.trim();
  var parsed = null;
  try { parsed = new URL(raw); } catch (ex) { parsed = null; }
  if (!parsed || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
    err.textContent = t("errLink");
    err.style.display = "block";
    urlInput.focus();
    return;
  }
  var title = titleInput.value.trim() || parsed.hostname;
  var manualItem = { title: title, url: parsed.href, source: SRC_MANUAL };
  if (manualFeedItems) manualFeedItems.add(manualItem);
  feedItems.unshift(manualItem);
  urlInput.value = "";
  titleInput.value = "";
  renderFeeds();
});

var RELAY_URL = "https://daily-observation-relay.bonapartechen.workers.dev";
function orderMsg(text, isErr){
  var m = document.getElementById("orderMsg");
  m.textContent = text;
  m.style.display = "block";
  m.style.color = isErr ? "var(--coral)" : "";
}
var pendingOrder = null;
var codeModal = document.getElementById("codeModal");
var codeInput = document.getElementById("codeInput");
var codeErr = document.getElementById("codeErr");
var codeOk = document.getElementById("codeOk");

function openCodeDialog(type, item){
  pendingOrder = { type: type, title: item.title, url: item.url, item: item };
  document.getElementById("codeModalSub").textContent = (type === "深挖长文" ? t("typeDeep") : t("typeShare")) + " · " + item.title;
  codeInput.value = "";
  codeErr.style.display = "none";
  codeOk.disabled = false;
  codeOk.textContent = t("submitOrder");
  codeModal.showModal();
  codeInput.focus();
}
function closeCodeDialog(){
  codeInput.value = "";
  codeModal.close();
  pendingOrder = null;
  if (codeModalTrigger && typeof codeModalTrigger.focus === "function") {
    codeModalTrigger.focus();
    codeModalTrigger = null;
  }
}
function codeFail(text){
  codeErr.textContent = text;
  codeErr.style.display = "block";
  codeOk.disabled = false;
  codeOk.textContent = t("resubmit");
  codeInput.select();
}
if (codeModal) {
document.getElementById("codeCancel").addEventListener("click", closeCodeDialog);
onBackdropClick(codeModal, closeCodeDialog);
codeModal.addEventListener("cancel", function(e){ e.preventDefault(); closeCodeDialog(); });
codeModal.addEventListener("keydown", function(e){
  if (e.isComposing) return;
  if (e.key === "Escape") { e.preventDefault(); closeCodeDialog(); }
  if (e.key === "Enter" && e.target === codeInput) { e.preventDefault(); codeOk.click(); }
});
codeOk.addEventListener("click", function(){
  if (!pendingOrder) return;
  var code = codeInput.value.trim();
  if (!code) { codeFail(t("codeEmpty")); return; }
  /* 预览模式硬拦截：绝不向 RELAY_URL 发真实写入 */
  if (IS_PREVIEW) {
    closeCodeDialog();
    orderMsg(t("previewNoSubmit"), false);
    return;
  }
  codeErr.style.display = "none";
  codeOk.disabled = true;
  codeOk.textContent = t("submitting");
  var order = pendingOrder;
  fetch(RELAY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: order.type, title: order.title, url: order.url, code: code })
  }).then(function(r){
    return r.json().catch(function(){ return {}; }).then(function(j){ return { status: r.status, j: j }; });
  }).then(function(res){
    if (res.status === 201 && res.j.ok) {
      if (pendingOrder === order) {
        closeCodeDialog();
        if (feedDialog.open) feedDialog.close();
      }
      if (order.type === "深挖长文") { counts.deep++; addDone("deep", order.title, order.url); }
      else { counts.share++; addDone("share", order.title, order.url); }
      removeFeedItem(order.item);
      refreshCounts();
      orderMsg(t("orderOk")(res.j.number), false);
      setTimeout(loadOrders, 1500);
    } else if (pendingOrder !== order) {
      return;
    } else if (res.status === 403) {
      codeFail(t("codeWrong"));
    } else {
      codeFail(t("submitFailStatus")(res.status));
    }
  }).catch(function(){
    if (pendingOrder === order) codeFail(t("submitFailNet"));
  });
});

}

function orderStatusKey(issue){
  var names = Array.isArray(issue.labels) ? issue.labels.map(function(l){ return l.name; }) : [];
  if (issue.state === "closed" || names.indexOf("已发布") >= 0) return "st_published";
  if (names.indexOf("生产中") >= 0) return "st_producing";
  if (names.indexOf("已接单") >= 0) return "st_accepted";
  return "st_waiting";
}
function loadOrders(){
  var list = document.getElementById("orderList");
  if (!list) return;
  fetch("https://api.github.com/repos/BonaparteChen/daily-observation/issues?labels=" + encodeURIComponent("点单") + "&state=all&per_page=20")
    .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(items){
      list.replaceChildren();
      if (!Array.isArray(items)) throw new Error("Unexpected response");
      if (!items.length) {
        list.appendChild(el("li", "none", t("noOrders")));
        return;
      }
      items.forEach(function(issue){
        var li = el("li");
        var stLabel = t(orderStatusKey(issue));
        var chip = el("span", "order-chip", LANG === "en" ? ("[" + stLabel + "]") : ("【" + stLabel + "】"));
        var safeIssueUrl = safeHttpUrl(issue && issue.html_url);
        li.appendChild(chip);
        if (safeIssueUrl) {
          var a = el("a", "", issue.title);
          a.href = safeIssueUrl; a.target = "_blank"; a.rel = "noopener";
          li.appendChild(a);
        } else {
          li.appendChild(el("span", "", (issue && issue.title) || ""));
        }
        list.appendChild(li);
      });
    })
    .catch(function(){
      list.replaceChildren(el("li", "none", t("ordersFail")));
    });
}

document.addEventListener("qdaily-lang", function(e){
  LANG = e.detail === "en" ? "en" : "zh";
  hlUpdateStatus();
  renderRoute();
  renderLong();
  renderFeeds();
  renderDone();
  loadOrders();
});
loadOrders();
refreshCounts();
})();
