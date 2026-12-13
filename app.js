"use strict";

// إعدادات الحملة: حدّث الرابط والرقم المعلن قبل النشر.
const CONFIG = {
  OFFICIAL_CAMPAIGN_URL: "https://x.com/hashtag/100%D9%85%D9%84%D9%8A%D9%88%D9%86_%D8%B5%D9%88%D8%AA", // مثال: https://example.org/campaign (ضع الرابط الرسمي فقط)
  TARGET_VOTES: 100000000,
  // اتركها null إلى أن يتوفر رقم معلن موثوق. هذا الرقم يُحدّث يدوياً أو من مصدر بيانات موثوق.
  CURRENT_REPORTED_VOTES: null,
  DEFAULT_SHARE_TEXT: "أشارككم حملة «100 مليون صوت للفلسطيني على دخول الكرفانات». شاركوا الرابط وساعدوا الرسالة توصل أبعد:",
  UTM_CAMPAIGN: "million_voice_caravans",
  COUNTER_STORAGE_KEY: "million-voice-share-count-v1"
};

const CHANNELS = ["whatsapp", "x", "telegram", "copy"];
const $ = (selector) => document.querySelector(selector);

function formatNumber(value) {
  return new Intl.NumberFormat("ar-SA").format(value);
}

function campaignUrlFor(channel) {
  const base = new URL(CONFIG.OFFICIAL_CAMPAIGN_URL);
  base.searchParams.set("utm_source", channel);
  base.searchParams.set("utm_medium", "share");
  base.searchParams.set("utm_campaign", CONFIG.UTM_CAMPAIGN);
  base.searchParams.set("utm_content", `share_button_${channel}`);
  return base.toString();
}

function shareMessage(channel) {
  return `${CONFIG.DEFAULT_SHARE_TEXT}\n${campaignUrlFor(channel)}`;
}

function setUpShareLinks() {
  if (!CONFIG.OFFICIAL_CAMPAIGN_URL) {
    $("#setup-notice").hidden = false;
    $("#official-link").setAttribute("aria-disabled", "true");
    $("#official-link").addEventListener("click", (event) => event.preventDefault());
    return;
  }

  let parsed;
  try {
    parsed = new URL(CONFIG.OFFICIAL_CAMPAIGN_URL);
    if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Invalid protocol");
  } catch {
    $("#setup-notice").hidden = false;
    $("#setup-notice").textContent = "رابط الحملة في OFFICIAL_CAMPAIGN_URL غير صالح. أدخل رابطاً كاملاً يبدأ بـ https://.";
    $("#official-link").setAttribute("aria-disabled", "true");
    $("#official-link").addEventListener("click", (event) => event.preventDefault());
    return;
  }

  const destination = campaignUrlFor("direct");
  $("#official-link").href = destination;
  $("#share-whatsapp").href = `https://wa.me/?text=${encodeURIComponent(shareMessage("whatsapp"))}`;
  $("#share-x").href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(CONFIG.DEFAULT_SHARE_TEXT)}&url=${encodeURIComponent(campaignUrlFor("x"))}`;
  $("#share-telegram").href = `https://t.me/share/url?url=${encodeURIComponent(campaignUrlFor("telegram"))}&text=${encodeURIComponent(CONFIG.DEFAULT_SHARE_TEXT)}`;

  ["#official-link", "#share-whatsapp", "#share-x", "#share-telegram"].forEach((selector) => {
    $(selector).addEventListener("click", () => incrementCounter());
  });
}

function incrementCounter() {
  const next = getCounter() + 1;
  try { localStorage.setItem(CONFIG.COUNTER_STORAGE_KEY, String(next)); } catch { /* التخزين قد يكون معطلاً */ }
  $("#share-count").textContent = formatNumber(next);
}

function getCounter() {
  try {
    const count = Number.parseInt(localStorage.getItem(CONFIG.COUNTER_STORAGE_KEY) || "0", 10);
    return Number.isFinite(count) && count >= 0 ? count : 0;
  } catch { return 0; }
}

async function copyShareMessage() {
  const button = $("#share-copy");
  const status = $("#copy-status");
  if (!CONFIG.OFFICIAL_CAMPAIGN_URL) {
    status.textContent = "أضف رابط الحملة الرسمي في إعدادات الصفحة أولاً.";
    return;
  }
  const message = shareMessage("copy");
  try {
    await navigator.clipboard.writeText(message);
    status.textContent = "تم نسخ الرسالة والرابط المميز بنجاح. الصقهما في المكان الذي تريد المشاركة فيه.";
  } catch {
    status.textContent = "تعذر النسخ تلقائياً. انسخ الرابط الظاهر في الرسالة من إعدادات المتصفح أو افتح الصفحة عبر HTTPS.";
  }
  incrementCounter();
  button.setAttribute("aria-label", "نسخ الرابط، تم تسجيل محاولة المشاركة");
}

function renderProgress() {
  const target = Number(CONFIG.TARGET_VOTES);
  $("#target-votes").textContent = formatNumber(target);
  const bar = $(".progress-track");
  const current = CONFIG.CURRENT_REPORTED_VOTES;
  if (!Number.isFinite(current) || current === null || current < 0) {
    $("#current-votes").textContent = "—";
    $("#progress-label").textContent = "لم يُضف رقم معلن بعد";
    $("#progress-percent").textContent = "—";
    bar.setAttribute("aria-valuenow", "0");
    return;
  }
  const percent = target > 0 ? Math.min((current / target) * 100, 100) : 0;
  $("#current-votes").textContent = formatNumber(current);
  $("#progress-label").textContent = `التقدم من الرقم المعلن نحو الهدف`;
  $("#progress-percent").textContent = `${new Intl.NumberFormat("ar-SA", { maximumFractionDigits: 1 }).format(percent)}٪`;
  $("#progress-fill").style.width = `${percent}%`;
  bar.setAttribute("aria-valuenow", String(Math.round(percent)));
}

function init() {
  if (!CHANNELS.includes("copy")) return;
  renderProgress();
  setUpShareLinks();
  $("#share-count").textContent = formatNumber(getCounter());
  $("#share-copy").addEventListener("click", copyShareMessage);
  $("#year").textContent = String(new Date().getFullYear());
}

init();
