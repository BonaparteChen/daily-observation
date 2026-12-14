(function(){
"use strict";
var KEY = "qdaily-lang";
var PH = {
  srcUrl: { zh: ["贴一个文章或视频链接", "信源链接"], en: ["Paste an article or video link", "Source link"] },
  srcTitle: { zh: ["标题（可选，不填用域名）", "标题（可选）"], en: ["Title (optional — the domain is used if left blank)", "Title (optional)"] },
  codeInput: { zh: ["邀请码", "邀请码"], en: ["Invite code", "Invite code"] }
};
var TITLES = { zh: document.body.dataset.titleZh || document.title, en: document.body.dataset.titleEn || document.title };
function setLang(l, persist){
  document.documentElement.setAttribute("data-lang", l);
  document.documentElement.setAttribute("lang", l === "en" ? "en" : "zh-CN");
  if (persist !== false) {
    try { localStorage.setItem(KEY, l); } catch (e) {}
  }
  var bz = document.getElementById("btn-zh"), be = document.getElementById("btn-en");
  if (bz) bz.setAttribute("aria-pressed", l === "zh" ? "true" : "false");
  if (be) be.setAttribute("aria-pressed", l === "en" ? "true" : "false");
  Object.keys(PH).forEach(function(id){
    var el = document.getElementById(id);
    if (el) { el.placeholder = PH[id][l][0]; el.setAttribute("aria-label", PH[id][l][1]); }
  });
  document.title = TITLES[l];
  document.dispatchEvent(new CustomEvent("qdaily-lang", { detail: l }));
}
window.__QD_SET_LANG = setLang;
var urlParams = new URLSearchParams(window.location.search);
var qLang = urlParams.get("lang");
var saved = "zh";
if (qLang === "zh" || qLang === "en") {
  saved = qLang;
} else {
  try { saved = localStorage.getItem(KEY) || "zh"; } catch (e) {}
}
if (saved !== "en") saved = "zh";
var bz = document.getElementById("btn-zh"), be = document.getElementById("btn-en");
if (bz) bz.addEventListener("click", function(){ setLang("zh", true); });
if (be) be.addEventListener("click", function(){ setLang("en", true); });
setLang(saved, false);
})();
