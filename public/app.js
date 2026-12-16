const I18N = {
  fa: {
    brand: "حساب",
    loginTitle: "ورود",
    user: "نام کاربری",
    pass: "رمز عبور",
    code: "کد Authenticator (اگر فعال است)",
    login: "ورود",
    logout: "خروج",
    lang: "English",
    tabs: { entry: "ثبت داده", invoices: "صورتحساب", people: "افراد", users: "کاربران", settings: "Settings" },
    item: "نام مورد",
    amount: "مبلغ (تومان)",
    debtor: "بدهکار",
    creditor: "بستانکار",
    description: "توضیح",
    date: "تاریخ",
    calendar: "تقویم",
    submit: "ثبت",
    person1: "شخص ۱",
    person2: "شخص ۲",
    show: "نمایش صورتحساب",
    settle: "ثبت تسویه",
    settleDate: "تاریخ تسویه",
    note: "یادداشت",
    sendBale: "ارسال خلاصه در بله",
    sendTelegram: "ارسال خلاصه در تلگرام",
    pdfBale: "ارسال PDF در بله",
    pdfTelegram: "ارسال PDF در تلگرام",
    archive: "بایگانی تسویه‌ها",
    cols: ["ردیف", "نام مورد", "مبلغ", "بدهکار", "بستانکار", "توضیح", "تاریخ"],
    addPerson: "افزودن فرد",
    name: "نام",
    bale: "شناسه بله",
    telegram: "شناسه تلگرام",
    remove: "حذف",
    edit: "ویرایش",
    save: "ذخیره",
    zero: "حساب صفر است",
    createUser: "ساخت کاربر",
    role: "نقش",
    reset: "بازنشانی رمز",
    disable: "غیرفعال",
    enable: "فعال",
    del: "حذف",
    confirmDelete: "این مورد حذف شود؟",
    search: "جستجو",
    prev: "قبلی",
    next: "بعدی",
    page: "صفحه",
    setup: "فعال‌سازی Authenticator",
    authOff: "غیرفعال کردن Authenticator",
    authOffHint: "برای خاموش کردن، کد فعلی Authenticator را وارد کنید.",
    cancel: "انصراف",
    pick: "انتخاب کنید",
    saved: "ذخیره شد",
    sent: "ارسال شد",
    fromStart: "ابتدا",
  },
  en: {
    brand: "Hesab",
    loginTitle: "Sign in",
    user: "Username",
    pass: "Password",
    code: "Authenticator code (if enabled)",
    login: "Sign in",
    logout: "Log out",
    lang: "فارسی",
    tabs: { entry: "Data Entry", invoices: "Invoices", people: "People", users: "Users", settings: "Settings" },
    item: "Item name",
    amount: "Amount (tomans)",
    debtor: "Debtor",
    creditor: "Creditor",
    description: "Description",
    date: "Date",
    calendar: "Calendar",
    submit: "Submit",
    person1: "Person 1",
    person2: "Person 2",
    show: "Show statement",
    settle: "Record settlement",
    settleDate: "Settlement date",
    note: "Note",
    sendBale: "Send summary via Bale",
    sendTelegram: "Send summary via Telegram",
    pdfBale: "Send PDF via Bale",
    pdfTelegram: "Send PDF via Telegram",
    archive: "Settlement archive",
    cols: ["Row", "Item name", "Amount", "Debtor", "Creditor", "Description", "Date"],
    addPerson: "Add person",
    name: "Name",
    bale: "Bale ID",
    telegram: "Telegram ID",
    remove: "Remove",
    edit: "Edit",
    save: "Save",
    zero: "The balance is zero",
    createUser: "Create user",
    role: "Role",
    reset: "Reset password",
    disable: "Disable",
    enable: "Enable",
    del: "Delete",
    confirmDelete: "Delete this item?",
    search: "Search",
    prev: "Previous",
    next: "Next",
    page: "Page",
    setup: "Set up Authenticator",
    authOff: "Turn off Authenticator",
    authOffHint: "Enter the current Authenticator code to turn it off.",
    cancel: "Cancel",
    pick: "Select",
    saved: "Saved",
    sent: "Sent",
    fromStart: "the beginning",
  },
};

let lang = localStorage.getItem("hesab-lang") || "fa";
let me = null;
let people = [];
let tab = "entry";
let entrySearch = "";
let entryPage = 1;

function confirmDelete() {
  return confirm(t().confirmDelete);
}

const $ = (id) => document.getElementById(id);

function t() { return I18N[lang]; }

function applyDir() {
  document.documentElement.lang = lang === "fa" ? "fa" : "en";
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  $("brand-name").textContent = t().brand;
  $("login-title").textContent = t().loginTitle;
  $("lbl-user").textContent = t().user;
  $("lbl-pass").textContent = t().pass;
  $("lbl-code").textContent = t().code;
  $("login-btn").textContent = t().login;
  $("logout-btn").textContent = t().logout;
  $("lang-btn").textContent = t().lang;
  document.title = t().brand;
}

function div(a, b) { return ~~(a / b); }
function toJalaali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = 355666 + 365 * gy + div(gy2 + 3, 4) - div(gy2 + 99, 100) + div(gy2 + 399, 400) + gd + g_d_m[gm - 1];
  let jy = -1595 + 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) { jy += div(days - 1, 365); days = (days - 1) % 365; }
  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}
function toGregorian(jy, jm, jd) {
  let jyy = jy + 1595;
  let days = -355668 + 365 * jyy + div(jyy, 33) * 8 + div((jyy % 33) + 3, 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * div(days, 146097);
  days %= 146097;
  if (days > 36524) { gy += 100 * div(--days, 36524); days %= 36524; if (days >= 365) days++; }
  gy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) { gy += div(days - 1, 365); days = (days - 1) % 365; }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const sal = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  for (; gm <= 12 && gd > sal[gm]; gm++) gd -= sal[gm];
  return { gy, gm, gd };
}
function pad(n) { return String(n).padStart(2, "0"); }
function formatWhen(iso) {
  if (!iso) return "";
  const normalized = String(iso).includes("T") ? String(iso) : String(iso).replace(" ", "T") + "Z";
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return String(iso);
  if (lang === "fa") {
    const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`;
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function todayParts() {
  const n = new Date();
  if (lang === "fa") return toJalaali(n.getFullYear(), n.getMonth() + 1, n.getDate());
  return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate() };
}
function setDateInputs(prefix, iso) {
  const [gy, gm, gd] = String(iso).slice(0, 10).split("-").map(Number);
  if (!gy || !gm || !gd) return;
  if (lang === "fa") {
    const j = toJalaali(gy, gm, gd);
    $(prefix + "-y").value = j.jy;
    $(prefix + "-m").value = j.jm;
    $(prefix + "-d").value = j.jd;
  } else {
    $(prefix + "-y").value = gy;
    $(prefix + "-m").value = gm;
    $(prefix + "-d").value = gd;
  }
}
function dateInputsToIso(prefix) {
  const y = Number($(prefix + "-y").value);
  const m = Number($(prefix + "-m").value);
  const d = Number($(prefix + "-d").value);
  if (!y || !m || !d) return "";
  const g = lang === "fa" ? toGregorian(y, m, d) : { gy: y, gm: m, gd: d };
  return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`;
}
function datePartsNow() {
  const p = todayParts();
  return { y: p.jy || p.y, m: p.jm || p.m, d: p.jd || p.d };
}
function monthLength(y, m) {
  if (lang === "fa") {
    if (m <= 6) return 31;
    if (m <= 11) return 30;
    const g = toGregorian(y, 12, 30);
    const back = toJalaali(g.gy, g.gm, g.gd);
    return back.jy === y && back.jm === 12 && back.jd === 30 ? 30 : 29;
  }
  return new Date(y, m, 0).getDate();
}
function weekdayOf(y, m, d) {
  const g = lang === "fa" ? toGregorian(y, m, d) : { gy: y, gm: m, gd: d };
  return new Date(g.gy, g.gm - 1, g.gd).getDay();
}
function dateField(prefix, label) {
  const p = datePartsNow();
  return `<div class="date-field"><label>${esc(label || t().date)}</label>
    <div class="date-row">
      <input id="${prefix}-y" inputmode="numeric" value="${p.y}" />
      <input id="${prefix}-m" inputmode="numeric" value="${p.m}" />
      <input id="${prefix}-d" inputmode="numeric" value="${p.d}" />
      <button type="button" class="neon neon-cyan cal-btn" data-cal="${prefix}" aria-label="${esc(t().calendar)}">▦</button>
    </div></div>`;
}
const MONTHS = {
  fa: ["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"],
  en: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
};
const WEEKDAYS = { fa: ["ش","ی","د","س","چ","پ","ج"], en: ["Su","Mo","Tu","We","Th","Fr","Sa"] };
function closeCalendar() {
  document.getElementById("cal-pop")?.remove();
}
function openCalendar(prefix, anchor) {
  closeCalendar();
  let y = Number($(prefix + "-y").value) || datePartsNow().y;
  let m = Number($(prefix + "-m").value) || datePartsNow().m;
  const pop = document.createElement("div");
  pop.id = "cal-pop";
  pop.className = "cal-pop";
  const paint = () => {
    const len = monthLength(y, m);
    const first = weekdayOf(y, m, 1);
    const lead = lang === "fa" ? (first + 1) % 7 : first;
    const names = WEEKDAYS[lang === "fa" ? "fa" : "en"];
    const monthName = MONTHS[lang === "fa" ? "fa" : "en"][m - 1];
    let cells = "";
    for (let i = 0; i < lead; i++) cells += `<span></span>`;
    for (let day = 1; day <= len; day++) cells += `<button type="button" data-day="${day}">${day}</button>`;
    pop.innerHTML = `<div class="cal-head">
      <button type="button" data-nav="-1">‹</button>
      <strong>${monthName} ${y}</strong>
      <button type="button" data-nav="1">›</button>
    </div><div class="cal-grid">${names.map((n) => `<span class="cal-wd">${n}</span>`).join("")}${cells}</div>`;
    pop.querySelectorAll("[data-nav]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      m += Number(btn.dataset.nav);
      if (m < 1) { m = 12; y--; }
      if (m > 12) { m = 1; y++; }
      paint();
    }));
    pop.querySelectorAll("[data-day]").forEach((btn) => btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      $(prefix + "-y").value = y;
      $(prefix + "-m").value = m;
      $(prefix + "-d").value = btn.dataset.day;
      closeCalendar();
    }));
  };
  paint();
  document.body.appendChild(pop);
  const rect = anchor.getBoundingClientRect();
  pop.style.top = `${rect.bottom + 6}px`;
  const shift = 2 * 96 / 2.54;
  let left = rect.left - shift;
  left = Math.max(8, Math.min(left, window.innerWidth - pop.offsetWidth - 8));
  pop.style.left = `${left}px`;
}
document.addEventListener("click", (ev) => {
  if (ev.target.closest("#cal-pop") || ev.target.closest(".cal-btn")) return;
  closeCalendar();
});
function bindCalendars() {
  document.querySelectorAll(".cal-btn").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      openCalendar(btn.dataset.cal, btn);
    });
  });
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function personOptions(selected) {
  const head = `<option value="">${esc(t().pick)}</option>`;
  return head + people.map((p) => `<option value="${p.id}" ${Number(selected) === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("");
}

function renderTabs() {
  const items = [
    ["entry", t().tabs.entry],
    ["invoices", t().tabs.invoices],
  ];
  if (me.role === "admin") {
    items.push(["people", t().tabs.people], ["users", t().tabs.users], ["settings", t().tabs.settings]);
  } else if (!["entry", "invoices"].includes(tab)) tab = "entry";
  $("tabs").innerHTML = items.map(([id, label]) => `<button type="button" class="tab ${tab === id ? "active" : ""}" data-tab="${id}">${label}</button>`).join("");
  $("tabs").querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => { tab = btn.dataset.tab; render(); }));
}

function table(cols, rowsHtml) {
  return `<div class="table-wrap"><table><thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${rowsHtml || ""}</tbody></table></div>`;
}

function fitTables(root = document) {
  root.querySelectorAll("table").forEach((el) => {
    const labels = [...el.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    el.querySelectorAll("tbody tr").forEach((tr) => {
      [...tr.children].forEach((td, i) => { td.dataset.label = labels[i] || ""; });
    });
  });
}

new MutationObserver(() => fitTables(document.getElementById("main"))).observe(document.getElementById("main"), { childList: true, subtree: true });

function money(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? "");
  return num.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function entryTable(rows, actions, start = 0) {
  const cols = actions ? t().cols.concat("") : t().cols;
  const body = rows.map((r, i) => `<tr>
    <td>${start + i + 1}</td><td>${esc(r.item_name)}</td><td>${esc(money(r.amount))}</td>
    <td>${esc(r.debtor_name)}</td><td>${esc(r.creditor_name)}</td>
    <td>${esc(r.description)}</td><td>${esc(formatWhen(r.created_at))}</td>
    ${actions ? `<td class="row-actions"><button type="button" class="neon neon-cyan" data-edit-entry="${r.id}">${esc(t().edit)}</button><button type="button" class="neon neon-red" data-del-entry="${r.id}">${esc(t().del)}</button></td>` : ""}
  </tr>`).join("");
  return table(cols, body);
}

function matchEntry(r, q) {
  if (!q) return true;
  const blob = [r.item_name, money(r.amount), r.debtor_name, r.creditor_name, r.description, formatWhen(r.created_at)].join(" ").toLowerCase();
  return blob.includes(q);
}

async function renderEntry() {
  const data = await api("/api/entries");
  const newestFirst = [...data.entries].sort((a, b) => b.id - a.id);
  $("main").innerHTML = `<section class="panel">
    <form id="entry-form" class="card grid-form">
      <div><label>${esc(t().item)}</label><input id="item-name" required /></div>
      <div><label>${esc(t().amount)}</label><input id="amount" type="number" min="0.01" step="0.01" required /></div>
      <div><label>${esc(t().debtor)}</label><select id="debtor" required>${personOptions()}</select></div>
      <div><label>${esc(t().creditor)}</label><select id="creditor" required>${personOptions()}</select></div>
      <div class="span-2"><label>${esc(t().description)}</label><input id="description" /></div>
      ${dateField("entry")}
      <div><button class="neon neon-cyan" type="submit">${esc(t().submit)}</button></div>
      <p id="entry-msg" class="error"></p>
    </form>
    <form class="card grid-form" id="entry-search-form">
      <div><label>${esc(t().search)}</label><input id="entry-search" value="${esc(entrySearch)}" /></div>
    </form>
    <div id="entry-list"></div>
  </section>`;
  function paintList() {
    const q = entrySearch.trim().toLowerCase();
    const rows = newestFirst.filter((r) => matchEntry(r, q));
    const pages = Math.max(1, Math.ceil(rows.length / 10));
    if (entryPage > pages) entryPage = pages;
    if (entryPage < 1) entryPage = 1;
    const start = (entryPage - 1) * 10;
    const slice = rows.slice(start, start + 10);
    $("entry-list").innerHTML = `${entryTable(slice, true, start)}
      <div class="pager">
        <button type="button" class="neon neon-cyan" id="entry-prev" ${entryPage <= 1 ? "disabled" : ""}>${esc(t().prev)}</button>
        <span>${esc(t().page)} ${entryPage} / ${pages}</span>
        <button type="button" class="neon neon-cyan" id="entry-next" ${entryPage >= pages ? "disabled" : ""}>${esc(t().next)}</button>
      </div>`;
    $("entry-prev").onclick = () => { entryPage -= 1; paintList(); };
    $("entry-next").onclick = () => { entryPage += 1; paintList(); };
    $("main").querySelectorAll("[data-edit-entry]").forEach((btn) => btn.onclick = () => {
      const row = newestFirst.find((r) => String(r.id) === btn.dataset.editEntry);
      if (!row) return;
      editingId = row.id;
      $("item-name").value = row.item_name;
      $("amount").value = row.amount;
      $("debtor").value = String(row.debtor_id);
      $("creditor").value = String(row.creditor_id);
      $("description").value = row.description || "";
      const iso = String(row.created_at || "").slice(0, 10);
      if (iso) setDateInputs("entry", iso);
      $("entry-form").querySelector("button[type=submit]").textContent = t().save;
    });
    $("main").querySelectorAll("[data-del-entry]").forEach((btn) => btn.onclick = async () => {
      if (!confirmDelete()) return;
      try {
        await api("/api/entries/" + btn.dataset.delEntry, { method: "DELETE" });
        await renderEntry();
      } catch (err) { $("entry-msg").textContent = err.message; }
    });
  }
  let editingId = 0;
  paintList();
  $("entry-search-form").addEventListener("submit", (ev) => ev.preventDefault());
  $("entry-search").addEventListener("input", () => {
    entrySearch = $("entry-search").value;
    entryPage = 1;
    paintList();
  });
  function entryBody() {
    return {
      itemName: $("item-name").value,
      amount: $("amount").value,
      debtorId: $("debtor").value,
      creditorId: $("creditor").value,
      description: $("description").value,
      createdOn: dateInputsToIso("entry"),
    };
  }
  $("entry-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    $("entry-msg").textContent = "";
    try {
      if (editingId) {
        await api("/api/entries/" + editingId, { method: "PATCH", body: JSON.stringify(entryBody()) });
      } else {
        await api("/api/entries", { method: "POST", body: JSON.stringify(entryBody()) });
        entryPage = 1;
      }
      await renderEntry();
    } catch (err) {
      $("entry-msg").textContent = err.message;
    }
  });
  bindCalendars();
}

function balanceText(data) {
  const p1 = data.person1.name;
  const p2 = data.person2.name;
  const net = data.totals.netForP1;
  const from = data.from ? formatWhen(data.from + "T12:00:00Z") : t().fromStart;
  const to = formatWhen(new Date().toISOString());
  const debt = money(data.totals.p1Debt);
  const credit = money(data.totals.p1Credit);
  const abs = money(Math.abs(net));
  if (lang === "fa") {
    const who = net < 0 ? `"${p1}" مبلغ ${abs} تومان به "${p2}" بدهکار است` : net > 0 ? `"${p2}" مبلغ ${abs} تومان به "${p1}" بدهکار است` : t().zero;
    return `از ${esc(from)} تا ${esc(to)}<br>جمع بدهکاری ${esc(p1)}: ${esc(debt)} تومان<br>جمع بستانکاری ${esc(p1)}: ${esc(credit)} تومان<br>${esc(who)}`;
  }
  const who = net < 0 ? `"${p1}" owes ${abs} tomans to "${p2}"` : net > 0 ? `"${p2}" owes ${abs} tomans to "${p1}"` : t().zero;
  return `From ${esc(from)} to ${esc(to)}<br>${esc(p1)} total debt: ${esc(debt)} tomans<br>${esc(p1)} total credit: ${esc(credit)} tomans<br>${esc(who)}`;
}

async function renderInvoices() {
  const archive = await api("/api/settlements");
  $("main").innerHTML = `<section class="panel">
    <form id="inv-form" class="card filters">
      <div><label>${esc(t().person1)}</label><select id="p1">${personOptions()}</select></div>
      <div><label>${esc(t().person2)}</label><select id="p2">${personOptions()}</select></div>
      <div><button class="neon neon-cyan" type="submit">${esc(t().show)}</button></div>
    </form>
    <div id="statement"></div>
    <form id="settle-form" class="card filters">
      ${dateField("set", t().settleDate)}
      <div><label>${esc(t().note)}</label><input id="settle-note" /></div>
      <div><button class="neon neon-amber" type="submit">${esc(t().settle)}</button></div>
      <div class="send-pairs">
        ${me.baleId ? `<div class="row-actions">
          <button type="button" class="neon neon-teal" id="send-bale">${esc(t().sendBale)}</button>
          <button type="button" class="neon neon-yellow" id="pdf-bale">${esc(t().pdfBale)}</button>
        </div>` : ""}
        ${me.telegramId ? `<div class="row-actions">
          <button type="button" class="neon neon-teal" id="send-tg">${esc(t().sendTelegram)}</button>
          <button type="button" class="neon neon-yellow" id="pdf-tg">${esc(t().pdfTelegram)}</button>
        </div>` : ""}
      </div>
      <p id="inv-msg" class="error"></p>
    </form>
    <h2>${esc(t().archive)}</h2>
    ${table(["#", t().person1, t().person2, t().settleDate, t().amount], archive.settlements.map((s) => `<tr>
      <td>${s.id}</td><td>${esc(s.p1_name)}</td><td>${esc(s.p2_name)}</td>
      <td>${esc(formatWhen(s.settled_on + "T12:00:00Z"))}</td>
      <td>${esc(money(s.owes_amount))} ${s.owes_name ? " / " + esc(s.owes_name) : ""}</td>
    </tr>`).join(""))}
  </section>`;

  async function currentPair() {
    return { person1: $("p1").value, person2: $("p2").value };
  }
  $("inv-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    $("inv-msg").textContent = "";
    try {
      const q = new URLSearchParams(await currentPair());
      const data = await api("/api/statement?" + q.toString());
      $("statement").innerHTML = entryTable(data.rows) + `<div class="totals">${balanceText(data)}</div>`;
    } catch (err) { $("inv-msg").textContent = err.message; }
  });
  $("settle-form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    try {
      const pair = await currentPair();
      await api("/api/settlements", { method: "POST", body: JSON.stringify({ ...pair, settledOn: dateInputsToIso("set"), note: $("settle-note").value }) });
      $("inv-msg").className = "ok";
      $("inv-msg").textContent = t().saved;
      await renderInvoices();
    } catch (err) { $("inv-msg").className = "error"; $("inv-msg").textContent = err.message; }
  });
  async function send(kind, channel) {
    $("inv-msg").className = "error";
    $("inv-msg").textContent = "";
    try {
      const pair = await currentPair();
      const path = kind === "pdf" ? "/api/send-pdf" : "/api/send-summary";
      const result = await api(path, { method: "POST", body: JSON.stringify({ ...pair, channel, lang }) });
      $("inv-msg").className = "ok";
      $("inv-msg").textContent = t().sent + (result.errors?.length ? " / " + result.errors.join(" | ") : "");
    } catch (err) { $("inv-msg").textContent = err.message; }
  }
  if ($("send-bale")) $("send-bale").onclick = () => send("text", "bale");
  if ($("send-tg")) $("send-tg").onclick = () => send("text", "telegram");
  if ($("pdf-bale")) $("pdf-bale").onclick = () => send("pdf", "bale");
  if ($("pdf-tg")) $("pdf-tg").onclick = () => send("pdf", "telegram");
  bindCalendars();
}

async function renderPeople() {
  $("main").innerHTML = `<section class="panel">
    <form id="person-form" class="card grid-form">
      <div><label>${esc(t().name)}</label><input id="pname" required /></div>
      <div><button class="neon neon-cyan" id="person-submit">${esc(t().addPerson)}</button></div>
      <p id="pmsg" class="error"></p>
    </form>
    ${table(["#", t().name, ""], people.map((p) => `<tr>
      <td>${p.id}</td><td>${esc(p.name)}</td>
      <td class="row-actions"><button type="button" class="neon neon-cyan" data-edit-person="${p.id}">${esc(t().edit)}</button><button type="button" class="neon neon-red" data-del="${p.id}">${esc(t().remove)}</button></td>
    </tr>`).join(""))}
  </section>`;
  let editingId = 0;
  $("person-form").onsubmit = async (ev) => {
    ev.preventDefault();
    const body = JSON.stringify({ name: $("pname").value });
    try {
      if (editingId) await api("/api/people/" + editingId, { method: "PATCH", body });
      else await api("/api/people", { method: "POST", body });
      people = (await api("/api/people")).people;
      renderPeople();
    } catch (err) { $("pmsg").textContent = err.message; }
  };
  $("main").querySelectorAll("[data-edit-person]").forEach((btn) => btn.onclick = () => {
    const p = people.find((x) => String(x.id) === btn.dataset.editPerson);
    if (!p) return;
    editingId = p.id;
    $("pname").value = p.name;
    $("person-submit").textContent = t().save;
  });
  $("main").querySelectorAll("[data-del]").forEach((btn) => btn.onclick = async () => {
    if (!confirmDelete()) return;
    await api("/api/people/" + btn.dataset.del, { method: "DELETE" });
    people = (await api("/api/people")).people;
    renderPeople();
  });
}

async function renderUsers() {
  const data = await api("/api/users");
  $("main").innerHTML = `<section class="panel">
    <form id="user-form" class="card grid-form">
      <div><label>${esc(t().user)}</label><input id="nu" required /></div>
      <div><label>${esc(t().pass)}</label><input id="np" type="password" required /></div>
      <div><label>${esc(t().role)}</label><select id="nr"><option value="user">User</option><option value="admin">Admin</option></select></div>
      <div><label>${esc(t().bale)}</label><input id="nb" /></div>
      <div><label>${esc(t().telegram)}</label><input id="nt" /></div>
      <div><button class="neon neon-cyan" id="user-submit">${esc(t().createUser)}</button></div>
      <p id="umsg" class="error"></p>
    </form>
    ${table([t().user, t().role, t().bale, t().telegram, ""], data.users.map((u) => `<tr>
      <td>${esc(u.username)}</td><td>${esc(u.role)}</td><td>${esc(u.baleId)}</td><td>${esc(u.telegramId)}</td>
      <td class="row-actions">
        <button type="button" class="neon neon-cyan" data-edit-user="${u.id}">${esc(t().edit)}</button>
        <button class="neon neon-amber" data-pass="${u.id}">${esc(t().reset)}</button>
        <button class="neon neon-lime" data-en="${u.id}" data-on="${u.enabled ? "1" : "0"}">${u.enabled ? esc(t().disable) : esc(t().enable)}</button>
        <button class="neon neon-red" data-user-del="${u.id}">${esc(t().del)}</button>
      </td>
    </tr>`).join(""))}
  </section>`;
  let editingId = 0;
  $("user-form").onsubmit = async (ev) => {
    ev.preventDefault();
    const body = { role: $("nr").value, baleId: $("nb").value, telegramId: $("nt").value };
    if ($("np").value) body.password = $("np").value;
    try {
      if (editingId) {
        await api("/api/users/" + editingId, { method: "PATCH", body: JSON.stringify(body) });
        if (me && me.id === editingId) me = (await api("/api/me")).user;
      } else {
        await api("/api/users", { method: "POST", body: JSON.stringify({ ...body, username: $("nu").value, password: $("np").value }) });
      }
      renderUsers();
    } catch (err) { $("umsg").textContent = err.message; }
  };
  $("main").querySelectorAll("[data-edit-user]").forEach((btn) => btn.onclick = () => {
    const u = data.users.find((x) => String(x.id) === btn.dataset.editUser);
    if (!u) return;
    editingId = u.id;
    $("nu").value = u.username;
    $("nu").readOnly = true;
    $("np").value = "";
    $("np").required = false;
    $("nr").value = u.role;
    $("nb").value = u.baleId || "";
    $("nt").value = u.telegramId || "";
    $("user-submit").textContent = t().save;
  });
  $("main").querySelectorAll("[data-pass]").forEach((btn) => btn.onclick = async () => {
    const password = prompt(t().pass);
    if (!password) return;
    try { await api("/api/users/" + btn.dataset.pass, { method: "PATCH", body: JSON.stringify({ password }) }); renderUsers(); }
    catch (err) { $("umsg").textContent = err.message; }
  });
  $("main").querySelectorAll("[data-en]").forEach((btn) => btn.onclick = async () => {
    await api("/api/users/" + btn.dataset.en, { method: "PATCH", body: JSON.stringify({ enabled: btn.dataset.on !== "1" }) });
    renderUsers();
  });
  $("main").querySelectorAll("[data-user-del]").forEach((btn) => btn.onclick = async () => {
    if (!confirmDelete()) return;
    try { await api("/api/users/" + btn.dataset.userDel, { method: "DELETE" }); renderUsers(); }
    catch (err) { $("umsg").textContent = err.message; }
  });
}

async function renderSettings() {
  const s = await api("/api/settings");
  $("main").innerHTML = `<section class="panel settings-box">
    <form id="settings-form" class="card grid-form">
      <div class="span-2"><label>Telegram bot token</label><input id="tg-token" value="${esc(s.telegramBotToken)}" /></div>
      <div class="span-2"><label>Bale bot token</label><input id="bale-token" value="${esc(s.baleBotToken)}" /></div>
      <div><button class="neon neon-cyan" type="submit">Save settings</button></div>
      <p id="smsg" class="error"></p>
      <div class="span-2">
        <p>These tokens are stored in the database and can be changed here. Chat IDs belong on each user. Summaries are sent only to the logged-in user.</p>
        <p>Google Authenticator and Bitwarden both understand the same 6-digit TOTP code. Each user turns it on or off with the Authenticator button. It is optional.</p>
      </div>
    </form>
  </section>`;
  $("settings-form").onsubmit = async (ev) => {
    ev.preventDefault();
    try {
      await api("/api/settings", { method: "PUT", body: JSON.stringify({ telegramBotToken: $("tg-token").value, baleBotToken: $("bale-token").value }) });
      $("smsg").className = "ok";
      $("smsg").textContent = "Saved";
    } catch (err) { $("smsg").textContent = err.message; }
  };
}

function bindTotpButton() {
  const btn = $("totp-btn");
  btn.textContent = me.totpEnabled ? t().authOff : t().setup;
  btn.onclick = () => (me.totpEnabled ? disableTotp() : startTotp());
}

async function render() {
  applyDir();
  renderTabs();
  $("who").textContent = me.username;
  bindTotpButton();
  if (tab === "entry") return renderEntry();
  if (tab === "invoices") return renderInvoices();
  if (tab === "people") return renderPeople();
  if (tab === "users") return renderUsers();
  if (tab === "settings") return renderSettings();
}

function openModal() {
  $("modal").classList.remove("hidden");
  $("modal-cancel").textContent = t().cancel;
  $("modal-cancel").onclick = () => $("modal").classList.add("hidden");
}

async function startTotp() {
  const data = await api("/api/totp/start", { method: "POST", body: "{}" });
  openModal();
  $("modal-title").textContent = "Authenticator";
  $("modal-text").textContent = "Scan this QR in Google Authenticator or Bitwarden, then enter the 6-digit code. You can cancel and turn it on later.";
  $("modal-qr").classList.remove("hidden");
  $("modal-qr").src = data.qr;
  $("modal-secret").textContent = data.secret;
  $("modal-code").value = "";
  $("modal-error").textContent = "";
  $("modal-ok").onclick = async () => {
    try {
      await api("/api/totp/confirm", { method: "POST", body: JSON.stringify({ code: $("modal-code").value }) });
      $("modal").classList.add("hidden");
      me.totpEnabled = true;
      bindTotpButton();
    } catch (err) { $("modal-error").textContent = err.message; }
  };
}

function disableTotp() {
  openModal();
  $("modal-title").textContent = "Authenticator";
  $("modal-text").textContent = t().authOffHint;
  $("modal-qr").classList.add("hidden");
  $("modal-secret").textContent = "";
  $("modal-code").value = "";
  $("modal-error").textContent = "";
  $("modal-ok").onclick = async () => {
    try {
      await api("/api/totp/disable", { method: "POST", body: JSON.stringify({ code: $("modal-code").value }) });
      $("modal").classList.add("hidden");
      me.totpEnabled = false;
      bindTotpButton();
    } catch (err) { $("modal-error").textContent = err.message; }
  };
}

async function showApp(user) {
  me = user;
  people = (await api("/api/people")).people;
  $("login-view").classList.add("hidden");
  $("app-view").classList.remove("hidden");
  await render();
}

$("lang-btn").onclick = async () => {
  lang = lang === "fa" ? "en" : "fa";
  localStorage.setItem("hesab-lang", lang);
  applyDir();
  if (me) await render();
};
$("login-form").onsubmit = async (ev) => {
  ev.preventDefault();
  $("login-error").textContent = "";
  try {
    const data = await api("/api/login", { method: "POST", body: JSON.stringify({ username: $("login-username").value, password: $("login-password").value, code: $("login-code").value }) });
    await showApp(data.user, data.mustSetupTotp);
  } catch (err) { $("login-error").textContent = err.message; }
};
$("logout-btn").onclick = async () => {
  await api("/api/logout", { method: "POST", body: "{}" });
  location.reload();
};

applyDir();
api("/api/me").then((data) => showApp(data.user, data.mustSetupTotp)).catch(() => {});
