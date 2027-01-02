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
/* 头版感悟文本库（data/slogans.json）：每天一条，按 Asia/Shanghai 日期
   确定性轮换——同一天所有访客看同一条，刷新不变。anchor_date 当天
   显示库里第一条，之后逐日按顺序轮；加新条目自动进轮换。
   加载失败/为空/全禁用时静默保留 index.html 的静态版。 */
if (PAGE === "home") (function(){
  var intro = document.querySelector(".intro");
  if (!intro) return;
  var nodes = {
    zhTitle: intro.querySelector("h1.lz"), enTitle: intro.querySelector("h1.le"),
    zhBody: intro.querySelector("p.lz"), enBody: intro.querySelector("p.le")
  };
  if (!nodes.zhTitle || !nodes.enTitle || !nodes.zhBody || !nodes.enBody) return;
  var list = [nodes.zhTitle, nodes.enTitle, nodes.zhBody, nodes.enBody];
  /* 先藏住静态文字等当天条目，免得先闪一条错的再跳；久等不到就放出来 */
  list.forEach(function(n){ n.style.visibility = "hidden"; });
  var done = false;
  function reveal(){ done = true; list.forEach(function(n){ n.style.visibility = ""; }); }
  setTimeout(function(){ if (!done) reveal(); }, 2500);
  function dayNumber(ymd){
    var p = String(ymd || "").split("-");
    if (p.length !== 3) return null;
    var ms = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    return isNaN(ms) ? null : Math.round(ms / 86400000);
  }
  function shanghaiToday(){
    try {
      return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    } catch (ex) {
      var d = new Date();
      return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    }
  }
  function text(v){ return typeof v === "string" && v.trim() ? v : ""; }
  fetch(ROOT + "data/slogans.json", { cache: "no-store" })
    .then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(d){
      var items = (d && Array.isArray(d.items) ? d.items : []).filter(function(it){
        return it && it.enabled !== false && it.title && it.body &&
          text(it.title.zh) && text(it.title.en) && text(it.body.zh) && text(it.body.en);
      });
      if (!items.length) { reveal(); return; }
      var anchor = dayNumber(d.anchor_date);
      if (anchor === null) anchor = dayNumber("2026-12-15");
      var today = dayNumber(shanghaiToday());
      if (today === null) { reveal(); return; }
      var idx = ((today - anchor) % items.length + items.length) % items.length;
      var it = items[idx];
      nodes.zhTitle.textContent = it.title.zh;
      nodes.enTitle.textContent = it.title.en;
      nodes.zhBody.textContent = it.body.zh;
      nodes.enBody.textContent = it.body.en;
      if (it.id) intro.setAttribute("data-slogan-id", String(it.id));
      var byZh = it.by && text(it.by.zh), byEn = it.by && text(it.by.en);
      if (byZh || byEn) {
        var acts = intro.querySelector(".acts");
        var bz = el("p", "intro-by lz", byZh || byEn);
        var be = el("p", "intro-by le", byEn || byZh);
        if (acts) { intro.insertBefore(bz, acts); intro.insertBefore(be, acts); }
        else { intro.appendChild(bz); intro.appendChild(be); }
      }
      reveal();
    })
    .catch(reveal);
})();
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
   每 7 秒自动切下一篇，也可以点圆点切。 */
var hlEls = null;          /* {section,track,slides,dots,counter,dotsWrap} */
var hlIndex = 0;
var hlTimer = null;
var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
function hlUpdateLabels(){
  if (!hlEls) return;
  var isEn = LANG === "en";
  hlEls.section.setAttribute("aria-label", isEn ? "Latest long reads" : "最新长文");
  if (hlEls.dotsWrap) hlEls.dotsWrap.setAttribute("aria-label", isEn ? "Choose a long read" : "选一篇长文");
  hlEls.dots.forEach(function(d, i){
    d.setAttribute("aria-label", isEn ? ("Long read " + (i + 1)) : ("第 " + (i + 1) + " 篇长文"));
  });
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
  if (!hlEls || hlEls.slides.length < 2) return;
  hlTimer = setInterval(function(){ hlGo(hlIndex + 1); }, 7000);
}

/* 双语文案表（AI 许愿池 + AI 技巧详情） */
var STR = {
  zh: {
    /* 愿望墙与许愿表单 */
    wishLoading: "正在把愿望墙搬过来，稍等一下…",
    wishError: "愿望墙没加载出来，可能是网络问题。你仍可以先投下愿望。",
    wishUpdated: function(when){ return "愿望墙最后更新：" + when + "（北京时间）。"; },
    viewAllWishes: function(n){ return "看全部愿望（共 " + n + " 条）"; },
    badgeFulfilled: "已实现",
    readGuide: "看解答 →",
    badgeDoing: "正在做",
    fmtTip: "技巧",
    fmtLong: "长文",
    errPlatform: "请先选择你关注并留言的平台（小红书、微信公众号、Twitter 或领英）。",
    errPlatformNickname: "请填写你在该平台的昵称，长度需在 1 到 60 个字符之间。",
    errCommentConfirmed: "请先确认并勾选「我已关注，并在这篇帖子下留言了这个愿望」。",
    errWishLen: "愿望一句话必填，长度需在 4 到 120 个字符之间。",
    errSceneLen: "场景必填，长度需在 10 到 1500 个字符之间。",
    errGoalLen: "希望的结果必填，长度需在 4 到 800 个字符之间。",
    errTriedLen: "试过的办法不能超过 800 个字符。",
    errContactLen: "联系方式不能超过 120 个字符。",
    errAnonymity: "请选择公开展示署名方式（用我的昵称展示或匿名展示）。",
    errConsent: "请先勾选同意将愿望、实现过程和成果公开展示在 Super AI。",
    wisherAnonymous: "许愿人：匿名",
    wisherName: function(name){ return "许愿人：" + name; },
    errTurnstile: "请先完成人机验证再提交（若验证组件未加载，请刷新页面重试）。",
    wishSubmitting: "提交中…",
    wishSubmitBtn: "投进许愿池",
    errRateLimit: "提交太频繁（429），请稍后再试。",
    errPayloadLarge: "内容过长（超过 16KB），请精简后再试。",
    errSubmitStatus: function(s){ return "提交失败（" + s + "），请稍后重试。"; },
    errSubmitNet: "提交失败：网络异常，请稍后重试。",
    wishAgainCooldown: function(sec){ return "再许一个（" + sec + "s）"; },
    wishAgainBtn: "再许一个",
    /* 技巧四段严格定名 */
    sec1: "先说结论", sec2: "拆开看就这么点事", sec3: "适合什么情况", sec4: "现在就试",
    tocTitle: "这篇讲什么", statusTitle: "这篇怎么来的",
    backTips: "← 返回技巧", backHome: "返回首页", goArchive: "看全部长文", goPool: "去许愿",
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
    emptyDesc: "写好、试过，中英文都齐了才会放出来。你可以先看长文，或者回首页许个愿。",
    loadTitle: "正在把 AI 技巧搬过来，稍等一下…",
    errTitle: "技巧没加载出来",
    errDesc: "可能是网络问题，点下面再试一次。",
    retryBtn: "再试一次",
    unpubTitle: "这篇不在这里",
    unpubDesc: "可能还没发出来，也可能是链接写错了。"
  },
  en: {
    /* Wish Wall & Form */
    wishLoading: "Loading the wish wall…",
    wishError: "The wish wall did not load — probably the network. You can still submit a wish above.",
    wishUpdated: function(when){ return "Wish wall last updated " + when + " (Beijing time)."; },
    viewAllWishes: function(n){ return "See all wishes (" + n + ")"; },
    badgeFulfilled: "Fulfilled",
    readGuide: "Read guide →",
    badgeDoing: "In progress",
    fmtTip: "Tip",
    fmtLong: "Long read",
    errPlatform: "Please select the platform where you followed and commented (Xiaohongshu, WeChat, Twitter, or LinkedIn).",
    errPlatformNickname: "Please enter your nickname on that platform (1 to 60 characters).",
    errCommentConfirmed: "Please confirm and check that you have followed and left this wish as a comment under the post.",
    errWishLen: "Your wish in one line is required and must be 4 to 120 characters.",
    errSceneLen: "The scenario is required and must be 10 to 1500 characters.",
    errGoalLen: "Desired outcome is required and must be 4 to 800 characters.",
    errTriedLen: "What you tried so far must be 800 characters or fewer.",
    errContactLen: "Contact info must be 120 characters or fewer.",
    errAnonymity: "Please choose your public display attribution (show nickname or show anonymously).",
    errConsent: "Please agree that your wish, process, and results will be publicly showcased on Super AI before submitting.",
    wisherAnonymous: "Wisher: Anonymous",
    wisherName: function(name){ return "Wisher: " + name; },
    errTurnstile: "Please complete the verification check first (if it did not load, refresh the page and try again).",
    wishSubmitting: "Submitting…",
    wishSubmitBtn: "Drop into the wish pool",
    errRateLimit: "Too many submissions (429). Please try again later.",
    errPayloadLarge: "Your submission is too large (over 16KB). Please shorten it and try again.",
    errSubmitStatus: function(s){ return "Submission failed (" + s + "). Please try again later."; },
    errSubmitNet: "Submission failed: a network error. Please try again later.",
    wishAgainCooldown: function(sec){ return "Make another wish (" + sec + "s)"; },
    wishAgainBtn: "Make another wish",
    sec1: "Key Takeaway", sec2: "How It Works", sec3: "When to Use It", sec4: "Try It Now",
    tocTitle: "In this piece", statusTitle: "How this piece was made",
    backTips: "← Back to tips", backHome: "Back to Home", goArchive: "See all long reads", goPool: "Make a wish",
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
    emptyDesc: "We put them out after writing, trying them, and finishing both languages. Read a long piece or make a wish on the home page.",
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
  document.title = pickText(item.title) + (LANG === "en" ? " | Super AI" : "｜Super AI");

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

var SITE_ORIGIN = "https://superai.yygdao.com";
var BASE_CANONICAL = (function(){
  var c = document.querySelector('link[rel="canonical"]');
  return c ? (c.getAttribute("href") || SITE_ORIGIN + "/") : SITE_ORIGIN + "/";
})();
function setCanonical(href){
  var c = document.querySelector('link[rel="canonical"]');
  var o = document.querySelector('meta[property="og:url"]');
  if (c) c.setAttribute("href", href);
  if (o) o.setAttribute("content", href);
}
function renderRoute(){
  if (PAGE === "tips" && CURRENT_TIP_ID) {
    homeView.hidden = true;
    tipView.hidden = false;
    setCanonical(SITE_ORIGIN + "/tips/?tip=" + encodeURIComponent(CURRENT_TIP_ID));
    renderTipDetail(CURRENT_TIP_ID);
  } else {
    if (tipView) tipView.hidden = true;
    if (homeView) homeView.hidden = false;
    if (PAGE === "tips") setCanonical(BASE_CANONICAL);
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
/* 长文配图：long.json 里有 image 才显示；没图或图加载失败就退回无图版 */
function longArt(item, cls){
  if (!item || !item.image) return null;
  var box = el("div", cls);
  var img = document.createElement("img");
  img.src = ROOT + item.image;
  img.alt = pickText(item.image_alt);
  img.width = 960; img.height = 640; img.decoding = "async";
  if (cls === "long-art") img.loading = "lazy";
  img.addEventListener("error", function(){
    if (box.parentNode) box.parentNode.classList.remove("has-art");
    box.remove();
  });
  box.appendChild(img);
  return box;
}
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
    sl.appendChild(body);
    var art = longArt(item, "hl-art");
    if (art) { sl.classList.add("has-art"); sl.appendChild(art); }
    track.appendChild(sl); return sl;
  });
  viewport.appendChild(track); shell.appendChild(viewport);
  hlEls = { section: shell, track: track, slides: slides, dots: [], counter: counter };
  if (items.length > 1) {
    var controls = el("div", "hl-controls");
    var dotsWrap = el("div", "hl-dots"); dotsWrap.id = "hlDots";
    hlEls.dots = items.map(function(_, i){
      var d = el("button", "hl-dot"); d.type = "button";
      d.addEventListener("click", function(){ hlGo(i); hlRestartTimer(); });
      dotsWrap.appendChild(d); return d;
    });
    controls.appendChild(dotsWrap); shell.appendChild(controls);
    hlEls.dotsWrap = dotsWrap;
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
    hlGo(hlIndex); hlUpdateLabels(); hlRestartTimer();
    return;
  }
  hlEls = null;
  var grid=el("div","tips-grid");
  items.forEach(function(item,idx){
    var card=el("article","tip-card "+(idx%2?"accent-teal":"accent-coral"));
    var art=longArt(item,"long-art"); if(art) card.appendChild(art);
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

/* ③ AI 许愿池（许愿表单 + 愿望墙） */
var WISH_API_URL = "https://wish.yygdao.com/submit";
/* 占位常量：按 CF-CHECKLIST.md 创建 Turnstile 站点后替换为真实 Site Key */
var TURNSTILE_SITE_KEY = "0x4AAAAAAA_REPLACE_WITH_TURNSTILE_SITE_KEY";

var wishLoadState = "loading"; /* loading | ready | error */
var wishUpdatedAt = "";
var wishItems = [];
var detailDialogTrigger = null;

var wishForm = document.getElementById("wishForm");
var wishNicknameInput = document.getElementById("wishNickname");
var wishCommentConfirmedInput = document.getElementById("wishCommentConfirmed");
var wishPlatformFirst = document.getElementById("wishPlatformXhs");
var wishAnonFirst = document.getElementById("wishAnonNickname");
var wishTitleInput = document.getElementById("wishTitle");
var wishSceneInput = document.getElementById("wishScene");
var wishGoalInput = document.getElementById("wishGoal");
var wishTriedInput = document.getElementById("wishTried");
var wishContactInput = document.getElementById("wishContact");
var wishConsentInput = document.getElementById("wishConsent");
var wishHpInput = document.getElementById("wishHp");
var turnstileBox = document.getElementById("turnstileBox");
var wishErrEl = document.getElementById("wishErr");
var wishSubmitBtn = document.getElementById("wishSubmit");
var wishOkBox = document.getElementById("wishOk");
var wishAgainBtn = document.getElementById("wishAgain");
var wishStateBox = document.getElementById("wishState");
var wishListEl = document.getElementById("wishList");
var wishEmptyEl = document.getElementById("wishEmpty");
var wishMoreBtn = document.getElementById("wishMore");
var wishAllEl = document.getElementById("wishAll");

var turnstileWidgetId = null;
var turnstileToken = "";
var wishSubmitting = false;
var wishErrKey = "";
var wishErrArg = null;
var wishCooldownSec = 0;
var wishCooldownTimer = null;

function safeWishArticleUrl(raw){
  if (typeof raw !== "string") return null;
  var s = raw.trim();
  if (!s) return null;
  if (/^https?:\/\//i.test(s)) return safeHttpUrl(s);
  if (/^\/\//.test(s) || /[:\\]/.test(s) || /[\u0000-\u001f\u007f]/.test(s)) return null;
  if (!/^[A-Za-z0-9/?=&\-_.]+$/.test(s)) return null;
  var cleaned = s.replace(/^\.?\//, "");
  if (!cleaned || cleaned.indexOf("..") !== -1) return null;
  return ROOT + cleaned;
}

function charLen(s){
  return Array.from(String(s || "")).length;
}

function utf8ByteLength(s){
  if (typeof TextEncoder === "function") {
    return new TextEncoder().encode(s).length;
  }
  return unescape(encodeURIComponent(s)).length;
}

function formatWishUpdated(iso){
  var d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(LANG === "en" ? "en-CA" : "zh-CN", {
      timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", hour12: false
    }).format(d);
  } catch (ex) { return String(iso).slice(0, 16).replace("T", " "); }
}

function showWishErr(key, arg){
  wishErrKey = key || "";
  wishErrArg = arg;
  if (!wishErrEl) return;
  if (!wishErrKey) {
    wishErrEl.textContent = "";
    wishErrEl.style.display = "none";
    return;
  }
  var v = t(wishErrKey);
  wishErrEl.textContent = typeof v === "function" ? v(wishErrArg) : (v || "");
  wishErrEl.style.display = "block";
}

function syncWishControls(){
  if (wishSubmitBtn) {
    wishSubmitBtn.disabled = wishSubmitting;
    wishSubmitBtn.textContent = wishSubmitting ? t("wishSubmitting") : t("wishSubmitBtn");
  }
  if (wishAgainBtn) {
    if (wishCooldownSec > 0) {
      wishAgainBtn.disabled = true;
      wishAgainBtn.textContent = t("wishAgainCooldown")(wishCooldownSec);
    } else {
      wishAgainBtn.disabled = false;
      wishAgainBtn.textContent = t("wishAgainBtn");
    }
  }
  if (wishErrKey) showWishErr(wishErrKey, wishErrArg);
}

function startWishCooldown(){
  if (wishCooldownTimer) { clearInterval(wishCooldownTimer); wishCooldownTimer = null; }
  wishCooldownSec = 10;
  syncWishControls();
  wishCooldownTimer = setInterval(function(){
    wishCooldownSec -= 1;
    if (wishCooldownSec <= 0) {
      wishCooldownSec = 0;
      clearInterval(wishCooldownTimer);
      wishCooldownTimer = null;
    }
    syncWishControls();
  }, 1000);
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

function sortWishes(items){
  return items.slice().sort(function(a, b){
    var aRank = a.status === "fulfilled" ? 0 : 1;
    var bRank = b.status === "fulfilled" ? 0 : 1;
    if (aRank !== bRank) return aRank - bRank;
    var aDate = String(aRank === 0 ? (a.fulfilled_at || "") : (a.selected_at || ""));
    var bDate = String(bRank === 0 ? (b.fulfilled_at || "") : (b.selected_at || ""));
    var dc = bDate.localeCompare(aDate);
    if (dc !== 0) return dc;
    return String(b.id || "").localeCompare(String(a.id || ""));
  });
}

function makeWishItem(item){
  var isFulfilled = item.status === "fulfilled";
  var li = el("li", "wish-card " + (isFulfilled ? "is-fulfilled" : "is-doing"));
  var badges = el("div", "wish-badges");
  var fmtLabel = item.format === "long" ? t("fmtLong") : t("fmtTip");
  if (isFulfilled) {
    badges.appendChild(el("span", "wish-badge is-fulfilled", t("badgeFulfilled")));
    badges.appendChild(el("span", "tag muted", fmtLabel));
  } else {
    badges.appendChild(el("span", "wish-badge is-doing", t("badgeDoing") + " · " + fmtLabel));
  }
  if (item.anonymity === "anonymous") {
    badges.appendChild(el("span", "wish-author is-anon", t("wisherAnonymous")));
  } else if (item.anonymity === "nickname" && item.display_name) {
    var dn = pickText(item.display_name).trim();
    if (dn) badges.appendChild(el("span", "wish-author", t("wisherName")(dn)));
  }
  li.appendChild(badges);
  li.appendChild(el("p", "wish-text", pickText(item.wish)));
  if (item.summary) {
    var sumText = pickText(item.summary).trim();
    if (sumText) li.appendChild(el("p", "wish-summary", sumText));
  }
  if (isFulfilled) {
    var safeUrl = safeWishArticleUrl(item.article_url);
    var titleText = pickText(item.article_title);
    if (safeUrl) {
      var a = el("a", "wish-link");
      a.href = safeUrl;
      a.appendChild(document.createTextNode((titleText ? titleText + " · " : "") + t("readGuide")));
      li.appendChild(a);
    }
  }
  return li;
}

function renderWishState(){
  if (!wishStateBox) return;
  wishStateBox.replaceChildren();
  if (wishLoadState === "loading") {
    wishStateBox.appendChild(el("p", "pool-note", t("wishLoading")));
  } else if (wishLoadState === "error") {
    var card = el("div", "state-card feed-state-card");
    card.appendChild(el("p", "", t("wishError")));
    var btn = el("button", "btn coral", t("retryBtn"));
    btn.type = "button";
    btn.addEventListener("click", loadWishes);
    card.appendChild(btn);
    wishStateBox.appendChild(card);
  } else {
    var when = formatWishUpdated(wishUpdatedAt);
    if (when) wishStateBox.appendChild(el("p", "pool-note", t("wishUpdated")(when)));
  }
}

function renderWishWall(){
  if (!wishListEl) return;
  renderWishState();
  var visible = wishItems.filter(function(item){
    return item && (item.status === "fulfilled" || item.status === "in_progress") &&
      item.wish && (item.wish.zh || item.wish.en);
  });
  var sorted = sortWishes(visible);
  var listItems = PAGE === "wishes" ? sorted : sorted.slice(0, 10);
  wishListEl.replaceChildren.apply(wishListEl, listItems.map(makeWishItem));
  if (wishAllEl) {
    wishAllEl.replaceChildren.apply(wishAllEl, sorted.map(makeWishItem));
  }
  var reallyEmpty = wishLoadState === "ready" && sorted.length === 0;
  if (wishEmptyEl) wishEmptyEl.hidden = !reallyEmpty;
  if (wishMoreBtn) {
    wishMoreBtn.hidden = sorted.length <= 10;
    wishMoreBtn.textContent = t("viewAllWishes")(sorted.length);
  }
}

function loadWishes(){
  if (!wishListEl) return;
  wishLoadState = "loading";
  renderWishWall();
  fetch(ROOT + "data/wishes.json", { cache: "no-store" })
    .then(function(r){ if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(data){
      if (!data || !Array.isArray(data.items)) throw new Error("Invalid wishes schema");
      wishUpdatedAt = data.updated_at || "";
      wishItems = data.items;
      wishLoadState = "ready";
      renderWishWall();
    })
    .catch(function(){
      wishLoadState = "error";
      renderWishWall();
    });
}
loadWishes();

/* Turnstile 显式挂载（避免 async defer 竞态，占位符时不抛未捕获异常） */
function initTurnstile(){
  if (!turnstileBox) return;
  if (!TURNSTILE_SITE_KEY || TURNSTILE_SITE_KEY.indexOf("REPLACE_WITH") !== -1) return;
  var tries = 0;
  var maxTries = 20;
  function tryRender(){
    if (turnstileWidgetId !== null) return;
    if (window.turnstile && typeof window.turnstile.render === "function") {
      try {
        turnstileWidgetId = window.turnstile.render(turnstileBox, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: function(token){ turnstileToken = String(token || ""); },
          "expired-callback": function(){ turnstileToken = ""; },
          "error-callback": function(){ turnstileToken = ""; }
        });
      } catch (ex) {}
      return;
    }
    tries += 1;
    if (tries < maxTries) setTimeout(tryRender, 500);
  }
  tryRender();
}
initTurnstile();

function resetTurnstile(){
  turnstileToken = "";
  if (turnstileWidgetId !== null && window.turnstile && typeof window.turnstile.reset === "function") {
    try { window.turnstile.reset(turnstileWidgetId); } catch (ex) {}
  }
}

if (wishAgainBtn) {
  wishAgainBtn.addEventListener("click", function(){
    if (wishCooldownSec > 0) return;
    if (wishOkBox) wishOkBox.hidden = true;
    if (wishForm) wishForm.hidden = false;
    showWishErr("");
    if (wishTitleInput) wishTitleInput.focus();
  });
}

if (wishForm) {
  wishForm.addEventListener("submit", function(e){
    e.preventDefault();
    if (wishSubmitting) return;
    showWishErr("");

    var platformChecked = wishForm.querySelector('input[name="platform"]:checked');
    var platform = platformChecked ? platformChecked.value : "";
    var platformNickname = wishNicknameInput ? wishNicknameInput.value.trim() : "";
    var commentConfirmed = !!(wishCommentConfirmedInput && wishCommentConfirmedInput.checked);
    var wish = wishTitleInput ? wishTitleInput.value.trim() : "";
    var scene = wishSceneInput ? wishSceneInput.value.trim() : "";
    var goal = wishGoalInput ? wishGoalInput.value.trim() : "";
    var tried = wishTriedInput ? wishTriedInput.value.trim() : "";
    var contact = wishContactInput ? wishContactInput.value.trim() : "";
    var anonChecked = wishForm.querySelector('input[name="anonymity"]:checked');
    var anonymity = anonChecked ? anonChecked.value : "";
    var consent = !!(wishConsentInput && wishConsentInput.checked);
    var hp = wishHpInput ? wishHpInput.value : "";

    if (platform !== "xiaohongshu" && platform !== "wechat" && platform !== "twitter" && platform !== "linkedin") {
      showWishErr("errPlatform");
      if (wishPlatformFirst) wishPlatformFirst.focus();
      return;
    }
    var nLen = charLen(platformNickname);
    if (nLen < 1 || nLen > 60) {
      showWishErr("errPlatformNickname");
      if (wishNicknameInput) wishNicknameInput.focus();
      return;
    }
    if (!commentConfirmed) {
      showWishErr("errCommentConfirmed");
      if (wishCommentConfirmedInput) wishCommentConfirmedInput.focus();
      return;
    }
    var wLen = charLen(wish);
    if (wLen < 4 || wLen > 120) {
      showWishErr("errWishLen");
      if (wishTitleInput) wishTitleInput.focus();
      return;
    }
    var sLen = charLen(scene);
    if (sLen < 10 || sLen > 1500) {
      showWishErr("errSceneLen");
      if (wishSceneInput) wishSceneInput.focus();
      return;
    }
    var gLen = charLen(goal);
    if (gLen < 4 || gLen > 800) {
      showWishErr("errGoalLen");
      if (wishGoalInput) wishGoalInput.focus();
      return;
    }
    if (charLen(tried) > 800) {
      showWishErr("errTriedLen");
      if (wishTriedInput) wishTriedInput.focus();
      return;
    }
    if (charLen(contact) > 120) {
      showWishErr("errContactLen");
      if (wishContactInput) wishContactInput.focus();
      return;
    }
    if (anonymity !== "nickname" && anonymity !== "anonymous") {
      showWishErr("errAnonymity");
      if (wishAnonFirst) wishAnonFirst.focus();
      return;
    }
    if (!consent) {
      showWishErr("errConsent");
      if (wishConsentInput) wishConsentInput.focus();
      return;
    }
    var turnstileEnabled = !(!TURNSTILE_SITE_KEY || TURNSTILE_SITE_KEY.indexOf("REPLACE_WITH") !== -1);
    if (turnstileEnabled && !turnstileToken) {
      showWishErr("errTurnstile");
      return;
    }

    var payload = JSON.stringify({
      platform: platform,
      platform_nickname: platformNickname,
      comment_confirmed: true,
      wish: wish,
      scene: scene,
      goal: goal,
      tried: tried,
      contact: contact,
      anonymity: anonymity,
      consent: true,
      lang: LANG,
      hp: hp,
      cf_turnstile_token: turnstileToken
    });
    if (utf8ByteLength(payload) > 16384) {
      showWishErr("errPayloadLarge");
      return;
    }

    wishSubmitting = true;
    syncWishControls();
    fetch(WISH_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload
    }).then(function(r){
      return r.json().catch(function(){ return {}; }).then(function(j){ return { ok: r.ok, status: r.status, j: j }; });
    }).then(function(res){
      wishSubmitting = false;
      syncWishControls();
      if (res.ok && res.j && res.j.ok) {
        wishForm.reset();
        resetTurnstile();
        showWishErr("");
        wishForm.hidden = true;
        if (wishOkBox) wishOkBox.hidden = false;
        startWishCooldown();
      } else if (res.status === 429) {
        showWishErr("errRateLimit");
      } else if (res.status === 413) {
        showWishErr("errPayloadLarge");
      } else if (res.status === 400 && res.j && res.j.error) {
        var backendErrMap = {
          invalid_platform: "errPlatform",
          invalid_platform_nickname: "errPlatformNickname",
          comment_confirmed_required: "errCommentConfirmed",
          invalid_anonymity: "errAnonymity",
          consent_required: "errConsent",
          turnstile_required: "errTurnstile",
          turnstile_failed: "errTurnstile"
        };
        var fieldErrMap = {
          wish: "errWishLen",
          scene: "errSceneLen",
          goal: "errGoalLen",
          tried: "errTriedLen",
          contact: "errContactLen"
        };
        if (backendErrMap[res.j.error]) {
          showWishErr(backendErrMap[res.j.error]);
        } else if (res.j.error === "invalid_field" && res.j.field && fieldErrMap[res.j.field]) {
          showWishErr(fieldErrMap[res.j.field]);
        } else {
          showWishErr("errSubmitStatus", res.status);
        }
      } else {
        showWishErr("errSubmitStatus", res.status);
      }
    }).catch(function(){
      wishSubmitting = false;
      syncWishControls();
      showWishErr("errSubmitNet");
    });
  });
}

document.addEventListener("qdaily-lang", function(e){
  LANG = e.detail === "en" ? "en" : "zh";
  hlUpdateLabels();
  renderRoute();
  renderLong();
  renderWishWall();
  syncWishControls();
});
syncWishControls();
})();
