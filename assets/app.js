/* =================================================================
   Pasta Ama — KOL / Creator application form · front-end logic
   - Bilingual rendering (Thai / English)
   - Conditional fields (content "Other", rate)
   - Validation
   - Submit to Google Apps Script Web App (-> Google Sheet)
   ================================================================= */

/* ---------------------------------------------------------------
   CONFIG — paste your Apps Script Web App URL here (see INTEGRATION.md).
   Leave as "" to run in DEMO MODE (no data is sent; success is simulated)
   so you can preview the form before the backend is connected.
   --------------------------------------------------------------- */
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyW6-9f8OSqnPDhFp6s0soFrnV2sYz-HIeVlR2XMl2mIpeTW4kwdB-3jwkx81cOoHbu/exec";

/* ---------------- i18n ---------------- */
const dict = window.I18N;
let lang = localStorage.getItem("pa_lang") || "th";

function t(key) {
  return (dict[lang] && dict[lang][key]) || dict.th[key] || key;
}

function applyLang() {
  document.documentElement.lang = lang;
  document.body.dataset.lang = lang;
  localStorage.setItem("pa_lang", lang);
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.getAttribute("data-i18n"));
  });
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
  });
}

document.getElementById("langToggle").addEventListener("click", () => {
  lang = lang === "th" ? "en" : "th";
  applyLang();
});

/* ---------------- Conditional fields ---------------- */
function toggle(el, show) {
  el.classList.toggle("is-hidden", !show);
}

// Show "specify other" when the "Other" content type is ticked.
const ctOther = document.getElementById("ctOther");
ctOther.addEventListener("change", () =>
  toggle(document.getElementById("contentOtherField"), ctOther.checked)
);

// Show rate field when compensation includes payment.
const rateField = document.getElementById("rateField");
document.querySelectorAll('input[name="compensationType"]').forEach((r) => {
  r.addEventListener("change", () => {
    toggle(rateField, r.value === "Paid" || r.value === "Both");
  });
});

/* ---------------- Validation ---------------- */
function setError(name, msg) {
  const box = document.querySelector(`[data-error-for="${name}"]`);
  const input = document.querySelector(`[name="${name}"]`);
  if (box) box.textContent = msg || "";
  if (input) input.classList.toggle("invalid", !!msg);
}

function clearErrors(form) {
  form.querySelectorAll(".error").forEach((e) => (e.textContent = ""));
  form.querySelectorAll(".invalid").forEach((e) => e.classList.remove("invalid"));
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Friendly per-field messages: "กรุณากรอก<ชื่อช่อง>" / "Please enter <field>"
function msgFill(labelKey) { return t("err_fill_prefix") + t(labelKey); }
function msgSelect(labelKey) { return t("err_select_prefix") + t(labelKey); }

function validate(form) {
  clearErrors(form);
  let ok = true;
  const v = (n) => (form.elements[n] ? form.elements[n].value.trim() : "");

  // required text fields -> "กรุณากรอก<ชื่อช่อง>"
  const requiredText = {
    fullName: "f_fullname_label",
    nickname: "f_nickname_label",
    phone: "f_phone_label",
    lineId: "f_line_label",
  };
  Object.keys(requiredText).forEach((n) => {
    if (!v(n)) { setError(n, msgFill(requiredText[n])); ok = false; }
  });

  // email
  if (!v("email")) { setError("email", msgFill("f_email_label")); ok = false; }
  else if (!EMAIL_RE.test(v("email"))) { setError("email", t("err_email")); ok = false; }

  // main platform (select)
  if (!v("mainPlatform")) { setError("mainPlatform", msgSelect("f_mainplatform_label")); ok = false; }

  // at least one social channel link
  const anySocial = ["igLink", "tiktokLink", "ytLink", "fbLink"].some((n) => v(n));
  if (!anySocial) { setError("social", t("err_social")); ok = false; }

  // portfolio link
  const link = v("portfolioLink");
  if (!link) { setError("portfolioLink", msgFill("f_portfolio_label")); ok = false; }
  else if (!/^https?:\/\/.+/i.test(link)) { setError("portfolioLink", t("err_url")); ok = false; }

  // compensation type (radio)
  const comp = form.querySelector('input[name="compensationType"]:checked');
  if (!comp) { setError("compensationType", msgSelect("f_comp_label")); ok = false; }

  // consent
  if (!form.elements["agreeReview"].checked) { setError("agreeReview", t("err_check")); ok = false; }
  if (!form.elements["agreeContact"].checked) { setError("agreeContact", t("err_check")); ok = false; }

  return ok;
}

// Scroll to (and focus) the first field with an error so nothing is missed.
function focusFirstError(form) {
  const target = form.querySelector(".invalid, .error:not(:empty)");
  if (!target) return;
  target.scrollIntoView({ behavior: "smooth", block: "center" });
  if (typeof target.focus === "function" && target.matches("input, select, textarea")) {
    target.focus({ preventScroll: true });
  }
}

/* ---------------- Collect ---------------- */
function collect(form) {
  const data = { formType: "Application", language: lang, submittedAt: new Date().toISOString() };
  const contentTypes = [];
  Array.from(form.elements).forEach((el) => {
    if (!el.name) return;
    if (el.type === "checkbox") {
      if (el.name === "contentType") { if (el.checked) contentTypes.push(el.value); }
      else data[el.name] = el.checked ? "Yes" : "No";
    } else if (el.type === "radio") {
      if (el.checked) data[el.name] = el.value;
    } else {
      data[el.name] = el.value.trim();
    }
  });
  data.contentType = contentTypes.join(", ");
  return data;
}

/* ---------------- Submit ---------------- */
async function send(payload, form, btn) {
  const status = document.querySelector(`[data-status-for="${form.id}"]`);
  status.className = "form-status";
  status.textContent = t("sending");
  btn.disabled = true;

  try {
    if (!APPS_SCRIPT_URL) {
      // DEMO MODE — no backend connected yet
      console.info("[Pasta Ama DEMO] payload that would be sent:", payload);
      await new Promise((r) => setTimeout(r, 700));
    } else {
      // 'no-cors' + text/plain avoids CORS preflight; Apps Script reads the body.
      await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
    }
    showSuccess();
    form.reset();
    // re-hide conditional fields after reset
    toggle(document.getElementById("contentOtherField"), false);
    toggle(rateField, false);
    status.textContent = "";
  } catch (err) {
    console.error(err);
    status.className = "form-status error-text";
    status.textContent = t("err_submit");
  } finally {
    btn.disabled = false;
  }
}

document.getElementById("applicationForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  if (validate(form)) {
    send(collect(form), form, form.querySelector("button[type=submit]"));
  } else {
    focusFirstError(form);
  }
});

/* ---------------- Success modal ---------------- */
const modal = document.getElementById("successModal");
function showSuccess() { modal.classList.remove("is-hidden"); }
document.getElementById("successClose").addEventListener("click", () => modal.classList.add("is-hidden"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.add("is-hidden"); });

/* ---------------- Init ---------------- */
applyLang();
