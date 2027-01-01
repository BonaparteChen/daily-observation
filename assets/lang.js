(function(){
"use strict";
var KEY = "qdaily-lang";
var PH = {
  wishTitle: {
    zh: ["例：每天把群里几十条零散消息整理成待办太费劲", "愿望一句话"],
    en: ["e.g., Turning dozens of scattered group messages into a daily to-do list takes forever", "Your wish in one line"]
  },
  wishScene: {
    zh: ["说说你平时怎么处理这件事，哪一步最耗时或最容易出错", "场景（现在怎么做、卡在哪）"],
    en: ["Walk us through your current routine and the step that slows you down or breaks", "The scenario (how you do it now & where you get stuck)"]
  },
  wishGoal: {
    zh: ["你理想中希望 AI 帮你做到哪一步、交付什么样子", "希望的结果"],
    en: ["What a genuinely helpful result from AI would look like for you", "Desired outcome"]
  },
  wishTried: {
    zh: ["试过什么工具或提示词、哪里不好用", "试过的 AI 或办法（选填）"],
    en: ["Tools, prompts, or workarounds you tried and why they fell short", "What you've tried so far (optional)"]
  },
  wishContact: {
    zh: ["邮箱 / 微信号 / 小红书号（只用于成文后回访，绝不公开）", "联系方式（选填）"],
    en: ["Email, WeChat, or Xiaohongshu ID (used only to notify you if published — never shared publicly)", "Contact info (optional)"]
  }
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
