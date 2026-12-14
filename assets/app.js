(function(){
"use strict";
var LANG = document.documentElement.getAttribute("data-lang") === "en" ? "en" : "zh";
var params = new URLSearchParams(window.location.search);
var CURRENT_TIP_ID = params.get("tip") || "";
var ROOT = document.body.dataset.root || "./";
var PAGE = document.body.dataset.page || "home";
if (PAGE === "home" && CURRENT_TIP_ID) {
  var legacy = new URLSearchParams();
  legacy.set("tip", CURRENT_TIP_ID);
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

/* ① 首页长文 Banner：最新 3–5 条轮动（现有几条轮几条，最多 5 条），
   7 秒自动换；悬停/聚焦先停，可以手动切、暂停；减少动态时不自动换。 */
var hlEls = null;          /* {section,track,slides,dots,counter,status,pause,prev,next,dotsWrap} */
var hlIndex = 0;
var hlPaused = false;
var hlHover = false;
var hlFocus = false;
var hlTimer = null;
var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
function hlIsInteractionPaused(){ return hlHover || hlFocus; }
function hlUpdateStatus(){
  if (!hlEls) return;
  var isEn = LANG === "en";
  hlEls.section.setAttribute("aria-label", isEn ? "Latest long reads" : "最新长文");
  if (hlEls.prev) hlEls.prev.setAttribute("aria-label", isEn ? "Previous long read" : "上一篇长文");
  if (hlEls.next) hlEls.next.setAttribute("aria-label", isEn ? "Next long read" : "下一篇长文");
  if (hlEls.dotsWrap) hlEls.dotsWrap.setAttribute("aria-label", isEn ? "Choose a long read" : "选一篇长文");
  hlEls.dots.forEach(function(d, i){
    d.setAttribute("aria-label", isEn ? ("Long read " + (i + 1)) : ("第 " + (i + 1) + " 篇长文"));
  });
  if (!hlEls.status || !hlEls.pause) return;
  if (mqReduce.matches) hlEls.status.textContent = isEn ? "Reduced motion · switch manually" : "减少动态 · 手动切换";
  else if (hlPaused) hlEls.status.textContent = isEn ? "Paused · switch manually" : "已暂停 · 手动切换";
  else if (hlIsInteractionPaused()) hlEls.status.textContent = isEn ? "Paused while you look" : "你看着的时候先停下";
  else hlEls.status.textContent = isEn ? "Changes every 7 seconds" : "每 7 秒换一篇";
  hlEls.pause.setAttribute("aria-pressed", hlPaused ? "true" : "false");
  hlEls.pause.textContent = hlPaused ? (isEn ? "Resume" : "继续轮播") : (isEn ? "Pause" : "暂停轮播");
}
function hlGo(idx){
  if (!hlEls || !hlEls.slides.length) return;
  hlIndex = ((idx % hlEls.slides.length) + hlEls.slides.length) % hlEls.slides.length;
  hlEls.track.style.transform = "translateX(-" + (hlIndex * 100) + "%)";
  hlEls.slides.forEach(function(sl, i){
    var active = i === hlIndex;
    sl.setAttribute("aria-hidden", active ? "false" : "true");
    if ("inert" in sl) sl.inert = !active;
    sl.querySelectorAll("a[href], button").forEach(function(f){
      if (active) f.removeAttribute("tabindex"); else f.setAttribute("tabindex", "-1");
    });
  });
  hlEls.dots.forEach(function(d, i){ d.setAttribute("aria-current", i === hlIndex ? "true" : "false"); });
  if (hlEls.counter) hlEls.counter.textContent = (hlIndex + 1) + " / " + hlEls.slides.length;
}
function hlRestartTimer(){
  if (hlTimer) { clearInterval(hlTimer); hlTimer = null; }
  if (!hlEls || hlEls.slides.length < 2 || mqReduce.matches || hlPaused || hlIsInteractionPaused()) return;
  hlTimer = setInterval(function(){ hlGo(hlIndex + 1); }, 7000);
}
if (mqReduce && mqReduce.addEventListener) {
  mqReduce.addEventListener("change", function(){ hlUpdateStatus(); hlRestartTimer(); });
}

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
    orderOk: function(n){ return "已下单，订单号 #" + n + "。已经排上了，进度会显示在下面的「大家最近点的单」里。"; },
    st_published: "已经发出来", st_reviewing: "写好了，在检查", st_producing: "正在写", st_accepted: "已经接单", st_waiting: "等着接单", st_closed: "这一单关了，没发出来",
    orderDetails: "订单详情",
    feedLoading: "正在把可以点的文章和视频搬过来，稍等一下…",
    feedError: "这份名单没加载出来，可能是网络问题。你贴的链接不受影响。",
    feedUpdated: function(when){ return "这份名单最后更新：" + when + "（北京时间）。"; },
    feedInvalid: function(n){ return "有 " + n + " 条还没标好能不能点，先不放出来，后台会查。"; },
    /* 技巧四段严格定名 */
    sec1: "先说结论", sec2: "拆开看就这么点事", sec3: "适合什么情况", sec4: "现在就试",
    tocTitle: "这篇讲什么", statusTitle: "这篇怎么来的",
    backTips: "← 返回技巧", backHome: "返回首页", goArchive: "看全部长文", goPool: "去点单",
    seeHow: "看看怎么做 →", tryStep1: "现在就试第一步 ↓", viewSteps: "查看步骤 ↓",
    origin_editorial_adapted: "我们改写过", origin_adapted_method: "按原方法整理", origin_original: "原文里的话",
    verify_unverified: "我们还没试过", verify_editorial_tested: "我们真试过", verify_original_demo: "原文里演示过",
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
    stOriginLbl: "这些话从哪来", stVerifyLbl: "我们试过没有", stPubLbl: "现在能看吗",
    pubStatePub: "已经发出来",
    emptyTitle: "第一批 AI 技巧还在写",
    emptyDesc: "写好、试过，中英文都齐了才会放出来。你可以先看长文，或者回首页点一单。",
    loadTitle: "正在把 AI 技巧搬过来，稍等一下…",
    errTitle: "技巧没加载出来",
    errDesc: "可能是网络问题，点下面再试一次。",
    retryBtn: "再试一次",
    unpubTitle: "这篇不在这里",
    unpubDesc: "可能还没发出来，也可能是链接写错了。"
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
    orderOk: function(n){ return "Order placed, order number #" + n + ". It is in line; progress will show below under “Recent orders from everyone.”"; },
    st_published: "Out now", st_reviewing: "Written, being checked", st_producing: "Being written", st_accepted: "Picked up", st_waiting: "Waiting", st_closed: "Closed, not published",
    orderDetails: "Order details",
    feedLoading: "Loading the articles and videos you can order…",
    feedError: "This list did not load — probably the network. Links you paste still work.",
    feedUpdated: function(when){ return "This list was last updated " + when + " (Beijing time)."; },
    feedInvalid: function(n){ return n + (n === 1 ? " item is" : " items are") + " not marked yet, so we are holding " + (n === 1 ? "it" : "them") + " back while we check."; },
    sec1: "Key Takeaway", sec2: "How It Works", sec3: "When to Use It", sec4: "Try It Now",
    tocTitle: "In this piece", statusTitle: "How this piece was made",
    backTips: "← Back to tips", backHome: "Back to Home", goArchive: "See all long reads", goPool: "Place an order",
    seeHow: "See How to Try It →", tryStep1: "Try Step 1 Now ↓", viewSteps: "View Steps ↓",
    origin_editorial_adapted: "We rewrote it", origin_adapted_method: "Based on the original method", origin_original: "Words from the original",
    verify_unverified: "We have not tried it", verify_editorial_tested: "We tried it", verify_original_demo: "Shown in the original",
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
    stOriginLbl: "Where the words came from", stVerifyLbl: "Did we try it?", stPubLbl: "Can you read it now?",
    pubStatePub: "Out now",
    emptyTitle: "The first AI tips are still being written",
    emptyDesc: "We put them out after writing, trying them, and finishing both languages. Read a long piece or place an order on the home page.",
    loadTitle: "Loading AI Tips, just a moment…",
    errTitle: "The tips did not load",
    errDesc: "It may be the network. Try again.",
    retryBtn: "Try again",
    unpubTitle: "This piece is not here",
    unpubDesc: "It may not be out yet, or the link may be wrong."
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
    loadTips();
  });
  box.appendChild(btn);
  container.replaceChildren(box);
}

function renderTipsFeed(){
  if (!tipsBody) return;
  if (tipsLoadState === "loading") { renderLoadingState(tipsBody); return; }
  if (tipsLoadState === "error" || !tipsData || !Array.isArray(tipsData.items)) { renderErrorState(tipsBody); return; }

  /* 生产数据只放已发布（管线校验强制）；这里再挡一次，未发布的绝不显示 */
  var visible = tipsData.items.filter(function(it){
    return it.status === "published" && it.bilingual_ready === true;
  });
  visible.sort(byNewest);
  if (PAGE === "home") visible = visible.slice(0, 20); /* 首页技巧 Feed 最多 20 条，最新在前 */
  if (!visible.length) { renderEmptyState(tipsBody); return; }

  var frag = document.createDocumentFragment();
  var grid = el("div", "tips-grid");
  visible.forEach(function(item, idx){
    var card = el("article", "tip-card " + (idx % 2 === 0 ? "accent-coral" : "accent-teal"));
    var tags = el("div");
    tags.appendChild(el("span", "tag sun", LANG === "en" ? "AI tip" : "AI 技巧"));
    var vKey = "verify_" + ((item.source && item.source.verify_status) || "unverified");
    tags.appendChild(el("span", "tag muted", t(vKey)));
    var pm = item.try_now && item.try_now.prompt_mode;
    var mKey = pm === "none" ? "mode_none" : (pm === "multi_round" ? "mode_multi" : "mode_single");
    tags.appendChild(el("span", "tag sky", t(mKey)));
    card.appendChild(tags);
    if (item.published_at) card.appendChild(dateLine(item));

    var h3 = el("h3", "", pickText(item.title));
    card.appendChild(h3);

    if (item.scope_hint && pickText(item.scope_hint)) {
      var sh = el("span", "scope-hint");
      var dot = el("span", "scope-dot");
      dot.setAttribute("aria-hidden", "true");
      sh.appendChild(dot);
      sh.appendChild(document.createTextNode(pickText(item.scope_hint)));
      card.appendChild(sh);
    }

    var sum = el("p", "tip-card-summary", pickText(item.card_summary));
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
  var allowed = item && item.status === "published" && item.bilingual_ready === true;
  if (!allowed) { renderUnpublishedGate(); return; }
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
  var vKey = "verify_" + ((item.source && item.source.verify_status) || "unverified");
  tags.appendChild(el("span", "tag muted", t(vKey)));
  var mKey = pm === "none" ? "mode_none" : (pm === "multi_round" ? "mode_multi" : "mode_single");
  tags.appendChild(el("span", "tag sky", t(mKey)));
  hero.appendChild(tags);


  var h1 = el("h1", "", pickText(item.title));
  hero.appendChild(h1);
  if (item.published_at) hero.appendChild(dateLine(item));
  document.title = pickText(item.title) + (LANG === "en" ? " | Daily Observation" : "｜每日观察");

  /* 标题下单行来源元信息（不设第 5 大章节） */
  var srcLine = el("p", "tip-source-line");
  if (item.source && item.source.author) {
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
    if (item.source.line_note && pickText(item.source.line_note)) {
      srcLine.appendChild(document.createTextNode("（" + pickText(item.source.line_note) + "）"));
    }
  }
  hero.appendChild(srcLine);

  if (item.scope_hint && pickText(item.scope_hint)) {
    var sh = el("span", "scope-hint");
    var dot = el("span", "scope-dot");
    dot.setAttribute("aria-hidden", "true");
    sh.appendChild(dot);
    sh.appendChild(document.createTextNode(pickText(item.scope_hint)));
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
  var p1 = el("p", "", pickText(item.tldr));
  s1.appendChild(p1);
  mainCol.appendChild(s1);

  /* 第 2 段：拆开看就这么点事 */
  var s2 = el("section", "tip-sec");
  s2.id = "tip-sec-2";
  s2.appendChild(el("h2", "", t("sec2")));
  var sumList = (LANG === "en" && item.summary && item.summary.en) ? item.summary.en : ((item.summary && item.summary.zh) || []);
  sumList.forEach(function(row){
    var p = el("p");
    p.appendChild(document.createTextNode(row.text || ""));
    if (row.ts) p.appendChild(el("small", "ts", row.ts));
    s2.appendChild(p);
  });
  mainCol.appendChild(s2);

  /* 第 3 段：适合什么情况 */
  var s3 = el("section", "tip-sec");
  s3.id = "tip-sec-3";
  s3.appendChild(el("h2", "", t("sec3")));
  var scList = (LANG === "en" && item.scenarios && item.scenarios.en) ? item.scenarios.en : ((item.scenarios && item.scenarios.zh) || []);
  scList.forEach(function(line){
    var p = el("p", "", line);
    s3.appendChild(p);
  });
  mainCol.appendChild(s3);

  /* 第 4 段：现在就试 */
  var s4 = el("section", "tip-sec");
  s4.id = "tip-sec-4";
  s4.appendChild(el("h2", "", t("sec4")));
  if (item.try_now && item.try_now.intro) {
    var introP = el("p", "", pickText(item.try_now.intro));
    s4.appendChild(introP);
  }
  var stepList = (LANG === "en" && item.try_now && item.try_now.steps && item.try_now.steps.en)
    ? item.try_now.steps.en
    : ((item.try_now && item.try_now.steps && item.try_now.steps.zh) || []);
  if (stepList.length) {
    var ol = el("ol", "tip-steps");
    stepList.forEach(function(st){ ol.appendChild(el("li", "", st)); });
    s4.appendChild(ol);
  }

  if (pm === "none") {
    var npBox = el("div", "no-prompt-box");
    npBox.id = "noPromptBox";
    var npIcon = el("div", "state-icon", "∅");
    npIcon.setAttribute("aria-hidden", "true");
    npBox.appendChild(npIcon);
    npBox.appendChild(el("h3", "", t("noPromptTitle")));
    npBox.appendChild(el("p", "", t("noPromptDesc")));
    s4.appendChild(npBox);
  } else {
    var rounds = (item.try_now && item.try_now.rounds) || [];
    rounds.forEach(function(rd){
      var box = el("div", "prompt-round");
      var head = el("div", "round-head");
      head.appendChild(el("span", "round-badge", t("roundOf")(rd.round, rounds.length)));
      var rt = el("h3", "round-title", pickText(rd.title));
      head.appendChild(rt);
      box.appendChild(head);

      if (rd.bridge && pickText(rd.bridge)) {
        var bp = el("p", "round-bridge", pickText(rd.bridge));
        box.appendChild(bp);
      }

      var purePrompt = pickText(rd.prompt);
      var pre = el("pre", "prompt-pre", purePrompt);
      box.appendChild(pre);

      var vars = (LANG === "en" && rd.vars && rd.vars.en) ? rd.vars.en : ((rd.vars && rd.vars.zh) || []);
      if (vars.length) {
        var vr = el("div", "round-vars");
        vr.appendChild(el("span", "", t("varsLabel")));
        vars.forEach(function(v){
          var chip = el("span", "var-chip", v);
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

  var outroList = (LANG === "en" && item.try_now && item.try_now.outro && item.try_now.outro.en)
    ? item.try_now.outro.en
    : ((item.try_now && item.try_now.outro && item.try_now.outro.zh) || []);
  outroList.forEach(function(line){
    var p = el("p", "", line);
    s4.appendChild(p);
  });

  /* 行动段末尾小字来源标记与验证状态（非第 5 章节） */
  var foot = el("div", "tip-source-foot");
  var oKey = "origin_" + ((item.source && item.source.origin_tag) || "editorial_adapted");
  foot.appendChild(document.createTextNode(t(oKey) + " · " + t(vKey)));
  var fnText = item.source && item.source.footnote ? pickText(item.source.footnote) : "";
  if (fnText) {
    foot.appendChild(document.createTextNode(" · "));
    var fnSpan = el("span", "", fnText);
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
    [t("stPubLbl"), t("pubStatePub")]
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


/* 长文：首页 Banner 轮动最新 3–5 条 / 长文页全部倒序，同一数据源 */
var longData=null, longState="loading";
function buildLongBanner(items){
  var isEn = LANG === "en";
  var shell = el("div", "headline-shell"); shell.id = "headline";
  shell.setAttribute("role", "region"); shell.setAttribute("aria-roledescription", "carousel");
  var top = el("div", "hl-topbar");
  top.appendChild(el("span", "hl-kicker", isEn ? "Latest long reads" : "最新长文"));
  var meta = el("div", "hl-meta-right");
  var counter = el("span", "hl-counter"); counter.id = "hlCounter";
  meta.appendChild(counter); top.appendChild(meta); shell.appendChild(top);
  var viewport = el("div", "hl-viewport"); viewport.id = "hlRegion";
  var track = el("div", "hl-track"); track.id = "hlTrack";
  var slides = items.map(function(item, i){
    var sl = el("article", "hl-slide");
    sl.setAttribute("role", "group");
    sl.setAttribute("aria-roledescription", "slide");
    sl.setAttribute("aria-label", (i + 1) + " / " + items.length);
    var body = el("div");
    var tags = el("div"); tags.appendChild(el("span", "tag coral", isEn ? "Long read" : "长文")); body.appendChild(tags);
    body.appendChild(dateLine(item));
    body.appendChild(el("h2", "hl-title", pickText(item.title)));
    body.appendChild(el("p", "hl-lede", pickText(item.summary)));
    var a = el("a", "btn primary", isEn ? "Read the article →" : "读全文 →");
    a.href = ROOT + item.url; body.appendChild(a);
    sl.appendChild(body); track.appendChild(sl); return sl;
  });
  viewport.appendChild(track); shell.appendChild(viewport);
  hlEls = { section: shell, track: track, slides: slides, dots: [], counter: counter };
  if (items.length > 1) {
    var controls = el("div", "hl-controls");
    var group = el("div", "hl-ctrl-group");
    var prev = el("button", "hl-btn", "←"); prev.type = "button"; prev.id = "hlPrev";
    var next = el("button", "hl-btn", "→"); next.type = "button"; next.id = "hlNext";
    var pause = el("button", "hl-btn"); pause.type = "button"; pause.id = "hlPause";
    var dotsWrap = el("div", "hl-dots"); dotsWrap.id = "hlDots";
    hlEls.dots = items.map(function(_, i){
      var d = el("button", "hl-dot"); d.type = "button";
      d.addEventListener("click", function(){ hlGo(i); hlRestartTimer(); });
      dotsWrap.appendChild(d); return d;
    });
    prev.addEventListener("click", function(){ hlGo(hlIndex - 1); hlRestartTimer(); });
    next.addEventListener("click", function(){ hlGo(hlIndex + 1); hlRestartTimer(); });
    pause.addEventListener("click", function(){ hlPaused = !hlPaused; hlUpdateStatus(); hlRestartTimer(); });
    group.appendChild(prev); group.appendChild(next); group.appendChild(pause); group.appendChild(dotsWrap);
    var status = el("span", "hl-status"); status.id = "hlStatus";
    status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
    controls.appendChild(group); controls.appendChild(status); shell.appendChild(controls);
    hlEls.prev = prev; hlEls.next = next; hlEls.pause = pause; hlEls.dotsWrap = dotsWrap; hlEls.status = status;
    shell.addEventListener("mouseenter", function(){ hlHover = true; hlUpdateStatus(); hlRestartTimer(); });
    shell.addEventListener("mouseleave", function(){ hlHover = false; hlUpdateStatus(); hlRestartTimer(); });
    shell.addEventListener("focusin", function(){ hlFocus = true; hlUpdateStatus(); hlRestartTimer(); });
    shell.addEventListener("focusout", function(e){
      if (!shell.contains(e.relatedTarget)) { hlFocus = false; hlUpdateStatus(); hlRestartTimer(); }
    });
  }
  return shell;
}
function renderLong(){
  var box=document.getElementById("longBody"); if(!box) return;
  if (hlTimer) { clearInterval(hlTimer); hlTimer = null; }
  if(longState==="loading"){ box.replaceChildren(el("p","pool-note",LANG==="en"?"Loading long reads…":"正在把长文搬过来…")); return; }
  if(longState==="error"||!longData){ var b=el("div","state-card"); b.appendChild(el("h3","",LANG==="en"?"The long reads did not load":"长文没加载出来")); var r=el("button","btn coral",t("retryBtn")); r.type="button"; r.addEventListener("click",loadLong); b.appendChild(r); box.replaceChildren(b); return; }
  var items=longData.items.slice().sort(byNewest);
  if (PAGE === "home") {
    /* Banner 只轮最新几条：多于 5 取 5，少于 3 就显示现有的；下方不再重复长文列表 */
    var bannerItems = items.slice(0, 5);
    if (!bannerItems.length) { hlEls = null; box.replaceChildren(el("p","pool-note",LANG==="en"?"No long reads yet.":"还没有长文。")); return; }
    hlIndex = Math.min(hlIndex, bannerItems.length - 1);
    box.replaceChildren(buildLongBanner(bannerItems));
    hlGo(hlIndex); hlUpdateStatus(); hlRestartTimer();
    return;
  }
  hlEls = null;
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

/* ③ 点单台（状态写在 feed.json 里，页面不猜） */
/* 每条候选的状态由生产端写进 feed.json 的 candidate_status，只认这三个值：
   show＝放出来可以点；hold＝先压着；exclude＝不进点单台。
   缺了或写了别的值＝invalid：不显示、不装作压着，页面明说有几条没标好，
   管线校验（daily-observation-orders/validate_site_data.py）会在提交前直接拦下报警。 */
var CANDIDATE_STATUSES = ["show", "hold", "exclude"];
var SRC_MANUAL = "手动添加";
var manualFeedItems = typeof WeakSet === "function" ? new WeakSet() : null;
function isManualFeedItem(item){
  return !!(item && manualFeedItems && manualFeedItems.has(item));
}
function candidateStatus(item){
  if (!item) return "invalid";
  if (isManualFeedItem(item)) return "show";
  return CANDIDATE_STATUSES.indexOf(item.candidate_status) >= 0 ? item.candidate_status : "invalid";
}
var feedLoadState = "loading"; /* loading | ready | error */
var feedUpdatedAt = "";
var feedInvalidCount = 0;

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
function formatFeedUpdated(iso){
  var d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(LANG === "en" ? "en-CA" : "zh-CN", {
      timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).format(d);
  } catch (ex) { return String(iso).slice(0, 16).replace("T", " "); }
}
function renderFeedState(){
  var box = document.getElementById("feedState");
  if (!box) return;
  box.replaceChildren();
  if (feedLoadState === "loading") {
    box.appendChild(el("p", "pool-note", t("feedLoading")));
  } else if (feedLoadState === "error") {
    var card = el("div", "state-card feed-state-card");
    card.appendChild(el("p", "", t("feedError")));
    var btn = el("button", "btn coral", t("retryBtn"));
    btn.type = "button";
    btn.id = "feedRetry";
    btn.addEventListener("click", loadFeed);
    card.appendChild(btn);
    box.appendChild(card);
  } else {
    var when = formatFeedUpdated(feedUpdatedAt);
    if (when) box.appendChild(el("p", "pool-note", t("feedUpdated")(when)));
    if (feedInvalidCount > 0) box.appendChild(el("p", "pool-note feed-invalid", t("feedInvalid")(feedInvalidCount)));
  }
}
function renderFeeds(){
  if (!form) return;
  renderFeedState();
  var latest = feedItems.filter(function(it){ return candidateStatus(it) === "show"; }).slice(0, 20);
  feed.replaceChildren.apply(feed, latest.slice(0, 10).map(makeFeedItem));
  feedAll.replaceChildren.apply(feedAll, latest.map(makeFeedItem));
  /* 真空才说空：加载中/失败时由上面的状态区说话，不冒充没内容 */
  var reallyEmpty = feedLoadState === "ready" && latest.length === 0;
  feedEmpty.hidden = !reallyEmpty;
  document.getElementById("feedAllEmpty").hidden = !reallyEmpty;
  document.getElementById("feedLimit").hidden = feedItems.filter(function(it){ return candidateStatus(it) === "show"; }).length <= latest.length;
  feedMore.hidden = feedLoadState !== "ready" && latest.length === 0;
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

function loadFeed(){
  if (!form) return;
  feedLoadState = "loading";
  renderFeeds();
  fetch(ROOT + "feed.json", { cache: "no-store" })
    .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(data){
      if (!data || !Array.isArray(data.items)) throw new Error("Invalid feed schema");
      feedUpdatedAt = data.updated_at || "";
      feedInvalidCount = 0;
      /* 重试成功时换掉旧的服务端条目，自己贴的链接留着 */
      feedItems = feedItems.filter(isManualFeedItem);
      data.items.forEach(function(item){
        if (!item || !item.title || !item.url) { feedInvalidCount++; return; }
        if (candidateStatus(item) === "invalid") { feedInvalidCount++; return; }
        feedItems.push(item);
      });
      feedLoadState = "ready";
      renderFeeds();
    })
    .catch(function(){
      feedLoadState = "error";
      renderFeeds();
    });
}
loadFeed();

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

/* 状态只认标签（标签是累积的，取最靠后的一步）：
   已发布 > 待审 > 生产中 > 已接单 > 无标签＝等着接单。
   单子关了但没「已发布」标签，绝不算发出来了，明说关了没发。 */
function orderStatusKey(issue){
  var names = Array.isArray(issue.labels) ? issue.labels.map(function(l){ return l && l.name; }) : [];
  if (names.indexOf("已发布") >= 0) return "st_published";
  if (issue.state === "closed") return "st_closed";
  if (names.indexOf("待审") >= 0) return "st_reviewing";
  if (names.indexOf("生产中") >= 0) return "st_producing";
  if (names.indexOf("已接单") >= 0) return "st_accepted";
  return "st_waiting";
}
/* 已发布的文章链接只认订单评论里明确写出的本站具体网址：
   优先「文章链接：<网址>」那一行（管线关单口径），其次评论里的
   posts/<号>/、tips/?tip=、archive/<号>/ 这类具体文章网址（旧单就是这么写的）。
   首页、#share 这种不指到具体文章的不算；没有明确链接就不冒充，标题只链订单本身。
   点单正文是提交者写的，不从正文取文章链接。 */
function siteArticlePath(raw, marked){
  var u;
  try { u = new URL(raw); } catch (ex) { return null; }
  var path = u.pathname;
  if (u.hostname === "bonapartechen.github.io") {
    if (path.indexOf("/daily-observation/") !== 0) return null;
    path = path.slice("/daily-observation".length);
  } else if (u.hostname !== "qdaily.gunson.win") {
    return null;
  }
  var rel = path.replace(/^\/+/, "");
  var specific = /^posts\/[^/]+\/?$/.test(rel) || /^archive\/[^/]+\/?$/.test(rel) ||
    (/^tips\/?$/.test(rel) && !!u.searchParams.get("tip"));
  if (!specific && !(marked && rel && rel !== "")) return null;
  return ROOT + rel + u.search;
}
function articleLinkFromComments(comments){
  var bodies = (Array.isArray(comments) ? comments : []).map(function(c){ return String((c && c.body) || ""); });
  var i, m;
  for (i = bodies.length - 1; i >= 0; i--) {
    m = bodies[i].match(/(?:文章链接|Article(?: link)?)\s*[:：]\s*(https?:\/\/[^\s<>"'）)】\]]+)/);
    if (m) { var marked = siteArticlePath(m[1].replace(/[。，、；]+$/, ""), true); if (marked) return marked; }
  }
  for (i = bodies.length - 1; i >= 0; i--) {
    var urls = bodies[i].match(/https?:\/\/[^\s<>"'）)】\]]+/g) || [];
    for (var j = 0; j < urls.length; j++) {
      var found = siteArticlePath(urls[j].replace(/[。，、；]+$/, ""), false);
      if (found) return found;
    }
  }
  return null;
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
        var key = orderStatusKey(issue);
        li.setAttribute("data-order-status", key);
        var stLabel = t(key);
        li.appendChild(el("span", "order-chip", LANG === "en" ? ("[" + stLabel + "]") : ("【" + stLabel + "】")));
        var safeIssueUrl = safeHttpUrl(issue && issue.html_url);
        var titleNode;
        if (safeIssueUrl) {
          titleNode = el("a", "order-title", issue.title);
          titleNode.href = safeIssueUrl; titleNode.target = "_blank"; titleNode.rel = "noopener";
        } else {
          titleNode = el("span", "order-title", (issue && issue.title) || "");
        }
        li.appendChild(titleNode);
        list.appendChild(li);
        if (key !== "st_published") return;
        var commentsUrl = (typeof issue.comments_url === "string" && issue.comments_url.indexOf("https://api.github.com/") === 0)
          ? issue.comments_url
          : "https://api.github.com/repos/BonaparteChen/daily-observation/issues/" + issue.number + "/comments";
        fetch(commentsUrl)
          .then(function(r){ return r.ok ? r.json() : null; })
          .then(function(comments){
            var article = articleLinkFromComments(comments);
            if (!article || !li.isConnected) return;
            /* 有明确文章链接：标题直接去文章，订单本身退成小链接 */
            var a = el("a", "order-title order-article", issue.title);
            a.href = article;
            li.replaceChild(a, titleNode);
            if (safeIssueUrl) {
              var d = el("a", "order-detail-link", t("orderDetails"));
              d.href = safeIssueUrl; d.target = "_blank"; d.rel = "noopener";
              li.appendChild(d);
            }
          })
          .catch(function(){ /* 评论读不到就保持链订单，不猜文章网址 */ });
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
