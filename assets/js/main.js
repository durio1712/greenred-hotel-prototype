/* =========================================================
   GreenRed Hotel Syariah — Prototype JS
   - Inject header/footer (komponen bersama)
   - Ikon SVG via <i data-icon="nama">
   - Modal booking -> WhatsApp / Email + simpan ke localStorage
   ========================================================= */

/* ---------- KONFIGURASI (ganti dengan data asli klien) ---------- */
const CONFIG = {
  waNumber: "6285141124988",              // WhatsApp reservasi: 0851-4112-4988 (format wa.me 62xxx)
  waCatering: "6281234567891",            // TODO: nomor WhatsApp Omah Kebon
  email: "reservasi@greenredhotel.example",  // TODO: email reservasi
  emailEvent: "sales@greenredhotel.example", // TODO: email sales / event
  phone: "(0321) 000 0000",
  address: "Jl. Lorem Ipsum No. 00, Jombang, Jawa Timur 61400",
  mapsQuery: "GreenRed Hotel Syariah Jombang",
  bank: "BCA 000-000-0000 a.n. PT GreenRed Hotel Syariah", // TODO: rekening pembayaran asli
};

/* ---------- ICONS (stroke, 24x24) ---------- */
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  calendar: '<rect x="3" y="4.5" width="18" height="16" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M17.5 14.5c2.2.3 3.6 2 4 4.5"/>',
  bed: '<path d="M3 18V6M3 13h18v5M21 13v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="10" r="2"/>',
  door: '<path d="M4 21h16M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="14.5" cy="12" r=".8" fill="currentColor"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>',
  wifi: '<path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1" fill="currentColor"/>',
  car: '<path d="M5 17h14M5 17v2M19 17v2M3.5 13l2-5.5A2 2 0 0 1 7.4 6h9.2a2 2 0 0 1 1.9 1.5l2 5.5v4h-17z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
  utensils: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 21V3c-2.2 1-3.5 3.5-3.5 7v3H17"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12.5h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  shirt: '<path d="m8 3-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3z"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8.2 8 9 4.6-.8 8-4.5 8-9V6z"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  snow: '<path d="M12 2v20M4 7l16 10M20 7 4 17"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
  pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8S10.5 3 8 3.5 7 8 12 8zm0 0s1.5-5 4-4.5S17 8 12 8z"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  projector: '<rect x="3" y="8" width="18" height="9" rx="2"/><circle cx="15" cy="12.5" r="2"/><path d="M7 17v3M17 17v3"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  ruler: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  leaf: '<path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15z"/><path d="M5 19 13 11"/>',
  crown: '<path d="m3 8 4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>',
  facebook: '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>',
  tiktok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.8 2.3 4.5 5 4.8"/>',
  youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6.5 8-6.5s7.2 2.5 8 6.5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M3 3l18 18M10.6 5.1A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.1 3.9M6.6 6.6C3.9 8.4 2 12 2 12s3.6 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  upload: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/>',
  pen: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="m13.5 6.5 4 4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-9 9"/>',
  handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2"/><path d="m14 14 2.5 2.5a1.4 1.4 0 0 0 2-2l-3.9-3.9a2 2 0 0 0-2.8 0l-.9.9a1.4 1.4 0 0 1-2-2L12 6.5a3.5 3.5 0 0 1 4 0l1 .5 3-1M3 6l3 1 .5.5M21 14l-2.5 2.5M3 14l5 5a1.4 1.4 0 0 0 2-2"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  mobile: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  trash: '<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
};
const WA_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.4-1.5-.9-.8-1.5-1.8-1.6-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 21.8c-1.8 0-3.5-.5-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.8 17.9L.1 24l6.3-1.6A11.8 11.8 0 0 0 23.8 12c0-3.2-1.2-6.1-3.4-8.4z"/></svg>';

function icon(name, cls = "") {
  return `<svg class="${cls}" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}
function renderIcons(root = document) {
  root.querySelectorAll("i[data-icon]").forEach((el) => {
    el.outerHTML = el.dataset.icon === "whatsapp" ? WA_SVG : icon(el.dataset.icon, el.className);
  });
}

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rupiah = (n) => "Rp " + Number(n).toLocaleString("id-ID");
const fmtDate = (d) => new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const isoDate = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const nightsBetween = (a, b) => Math.max(1, Math.round((new Date(b) - new Date(a)) / 86400000));
const waLink = (text, num = CONFIG.waNumber) => `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
const mailLink = (subject, body, to = CONFIG.email) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

function toast(msg) {
  let t = $(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.innerHTML = icon("check") .replace("<svg", '<svg width="18" height="18"') + msg;
  t.classList.add("is-show");
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("is-show"), 2600);
}

/* ---------- Layout: header & footer ---------- */
const NAV = [
  { id: "beranda", label: "Beranda", href: "index.html" },
  { id: "reservasi", label: "Hotel", href: "reservasi.html" },
  { id: "omah-kebon", label: "Omah Kebon", href: "omah-kebon.html" },
  { id: "meeting", label: "Meeting & Event", href: "meeting-event.html" },
  { id: "promo", label: "Promo & Voucher", href: "promo.html" },
  { id: "blog", label: "Blog", href: "blog.html" },
];

function renderHeader() {
  const page = document.body.dataset.page;
  const links = NAV.map((n) => `<a href="${n.href}" class="${n.id === page ? "is-active" : ""}">${n.label}</a>`).join("");
  const dlinks = [...NAV, { id: "reservasi-saya", label: "Reservasi Saya", href: "reservasi-saya.html" }]
    .map((n) => `<a href="${n.href}" class="drawer-link ${n.id === page ? "is-active" : ""}">${n.label}</a>`).join("");
  const el = $("#site-header");
  if (!el) return;
  el.outerHTML = `
  <header class="site-header">
    <div class="container header-inner">
      <a href="index.html" class="brand" aria-label="GreenRed Hotel Syariah - Beranda"><img src="assets/img/logo.png" alt="GreenRed Hotel Syariah"></a>
      <nav class="nav" aria-label="Menu utama">${links}</nav>
      <div class="header-actions">
        <button class="lang" type="button" aria-label="Bahasa">ID ${icon("chevron")}</button>
        <div class="account" id="accountSlot"></div>
        <button class="menu-toggle" type="button" aria-label="Buka menu">${icon("menu")}</button>
      </div>
    </div>
  </header>
  <div class="drawer" aria-hidden="true">
    <div class="drawer__backdrop"></div>
    <div class="drawer__panel">
      <div class="drawer__head"><img src="assets/img/logo.png" alt="GreenRed Hotel"><button class="menu-toggle" style="display:grid" data-close aria-label="Tutup menu">${icon("close")}</button></div>
      ${dlinks}
      <div class="drawer-auth" id="drawerAuth"></div>
    </div>
  </div>`;

  const header = $(".site-header");
  const drawer = $(".drawer");
  const toggle = (open) => { drawer.classList.toggle("is-open", open); document.body.style.overflow = open ? "hidden" : ""; };
  $(".header-actions .menu-toggle").addEventListener("click", () => toggle(true));
  $("[data-close]", drawer).addEventListener("click", () => toggle(false));
  $(".drawer__backdrop", drawer).addEventListener("click", () => toggle(false));
  addEventListener("scroll", () => header.classList.toggle("is-scrolled", scrollY > 8), { passive: true });
}

function renderFooter() {
  const el = $("#site-footer");
  if (!el) return;
  el.outerHTML = `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <img src="assets/img/logo.png" alt="GreenRed Hotel Syariah">
          <p>Hotel syariah di jantung Kota Jombang. Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor.</p>
          <div class="socials">
            <a href="#" aria-label="Instagram">${icon("instagram")}</a>
            <a href="#" aria-label="Facebook">${icon("facebook")}</a>
            <a href="#" aria-label="TikTok">${icon("tiktok")}</a>
            <a href="#" aria-label="YouTube">${icon("youtube")}</a>
          </div>
        </div>
        <div>
          <h4>Jelajahi</h4>
          <ul class="footer-links">${NAV.map((n) => `<li><a href="${n.href}">${n.label}</a></li>`).join("")}</ul>
        </div>
        <div>
          <h4>Layanan</h4>
          <ul class="footer-links">
            <li><a href="reservasi.html">Kamar & Suite</a></li>
            <li><a href="omah-kebon.html#catering">Order Catering</a></li>
            <li><a href="meeting-event.html">Paket Meeting</a></li>
            <li><a href="meeting-event.html#wedding">Wedding & Gathering</a></li>
            <li><a href="reservasi-saya.html">Loyalty Card</a></li>
          </ul>
        </div>
        <div>
          <h4>Hubungi Kami</h4>
          <ul class="footer-contact">
            <li>${icon("pin")}<span>${CONFIG.address}</span></li>
            <li>${icon("phone")}<span>${CONFIG.phone}</span></li>
            <li>${icon("mail")}<span>${CONFIG.email}</span></li>
            <li>${icon("clock")}<span>Resepsionis 24 jam</span></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${new Date().getFullYear()} GreenRed Hotel Syariah Jombang. All rights reserved.</span>
        <span>Kebijakan Privasi · Syarat & Ketentuan</span>
      </div>
    </div>
  </footer>
  <a class="wa-float" href="${waLink("Assalamu'alaikum, saya ingin bertanya tentang GreenRed Hotel Syariah Jombang.")}" target="_blank" rel="noopener" aria-label="Chat WhatsApp">${WA_SVG}<span>Chat Kami</span></a>`;
}

/* ---------- UI: reveal, tabs, filter chips, copy ---------- */
function initReveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }), { threshold: .12 });
  $$(".reveal").forEach((el) => io.observe(el));
}
function initTabs() {
  $$("[data-tabs]").forEach((group) => {
    const scope = group.dataset.tabs;
    $$(".tab", group).forEach((t) => t.addEventListener("click", () => {
      $$(".tab", group).forEach((x) => x.classList.toggle("is-active", x === t));
      $$(`[data-tab-panel="${scope}"]`).forEach((p) => p.classList.toggle("is-active", p.dataset.panel === t.dataset.target));
    }));
  });
}
function initFilters() {
  $$("[data-filter-group]").forEach((group) => {
    const target = group.dataset.filterGroup;
    $$(".chip", group).forEach((c) => c.addEventListener("click", () => {
      $$(".chip", group).forEach((x) => x.classList.toggle("is-active", x === c));
      const f = c.dataset.filter;
      $$(`[data-filter-item="${target}"]`).forEach((it) => { it.style.display = f === "all" || it.dataset.cat.split(" ").includes(f) ? "" : "none"; });
    }));
  });
}
function initCopy() {
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-copy]");
    if (!b) return;
    navigator.clipboard?.writeText(b.dataset.copy).catch(() => {});
    toast(`Kode ${b.dataset.copy} disalin`);
  });
}

/* ---------- Modal ---------- */
function openModal(id) { const m = document.getElementById(id); if (!m) return; m.classList.add("is-open"); document.body.style.overflow = "hidden"; }
function closeModal(m) { m.classList.remove("is-open"); document.body.style.overflow = ""; }
document.addEventListener("click", (e) => {
  const m = e.target.closest(".modal");
  if (m && !m.dataset.locked && (e.target.classList.contains("modal__backdrop") || e.target.closest(".modal__close"))) closeModal(m);
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !CS.active && !DP.active) $$(".modal.is-open").filter((m) => !m.dataset.locked).forEach(closeModal); });
document.addEventListener("click", (e) => { if (e.target.closest(".modal__close, .modal__backdrop")) { csClose(); dpClose(); } });

/* =========================================================
   AUTH (PROTOTYPE) — akun user & admin disimpan di localStorage.
   PENTING: ini hanya simulasi front-end. Di versi produksi,
   login/daftar, hash password, Google OAuth, dan cek role
   WAJIB dilakukan di server (backend).
   ========================================================= */
const USERS_KEY = "grh_users";
const SESSION_KEY = "grh_session";
const SEED_USERS = [
  { name: "Admin GreenRed", email: "admin@greenredhotel.example", password: "admin123", role: "admin", phone: "", provider: "email", createdAt: "2024-01-01T00:00:00.000Z", points: 0 },
  { name: "Ahmad Fauzi", email: "ahmad.fauzi@email.com", password: "user123", role: "user", phone: "081234567890", provider: "email", createdAt: "2024-03-18T00:00:00.000Z", points: 2450, demo: true },
];
const DEMO_GOOGLE = { name: "Tamu Google", email: "tamu.google@gmail.com" };

const Auth = {
  pending: null,
  users() {
    try { const u = JSON.parse(localStorage.getItem(USERS_KEY)); if (Array.isArray(u) && u.length) return u; } catch {}
    localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
    return SEED_USERS.map((u) => ({ ...u }));
  },
  save(list) { localStorage.setItem(USERS_KEY, JSON.stringify(list)); },
  find(email) { return this.users().find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase()) || null; },
  current() { const e = localStorage.getItem(SESSION_KEY); return e ? this.find(e) : null; },
  isAdmin() { return this.current()?.role === "admin"; },
  start(u) {
    localStorage.setItem(SESSION_KEY, u.email);
    document.dispatchEvent(new CustomEvent("auth:change", { detail: u }));
    return u;
  },
  signIn(email, password) {
    const u = this.find(email);
    if (!u) throw new Error("Email belum terdaftar. Silakan daftar terlebih dahulu.");
    if (u.provider === "google" && !u.password) throw new Error("Akun ini terdaftar dengan Google. Gunakan tombol Google.");
    if (u.password !== password) throw new Error("Password yang Anda masukkan salah.");
    return this.start(u);
  },
  signUp({ name, email, phone, password }) {
    if (this.find(email)) throw new Error("Email sudah terdaftar. Silakan masuk.");
    const u = { name, email: email.trim(), phone, password, role: "user", provider: "email", createdAt: new Date().toISOString(), points: 0 };
    this.save([...this.users(), u]);
    return this.start(u);
  },
  google() { // Simulasi: di produksi diganti Google Identity Services / OAuth
    let u = this.find(DEMO_GOOGLE.email);
    if (!u) {
      u = { ...DEMO_GOOGLE, phone: "", password: "", role: "user", provider: "google", createdAt: new Date().toISOString(), points: 0 };
      this.save([...this.users(), u]);
    }
    return this.start(u);
  },
  signOut() {
    localStorage.removeItem(SESSION_KEY);
    document.dispatchEvent(new CustomEvent("auth:change", { detail: null }));
  },
};
const initials = (name = "") => name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";
const firstName = (name = "") => name.trim().split(/\s+/)[0] || "Akun";

/* Jalankan aksi yang butuh login; kalau belum login, tampilkan modal Masuk/Daftar dulu */
function requireAuth(action, opts = {}) {
  const u = Auth.current();
  if (u) return action(u);
  Auth.pending = action;
  openAuth(opts.mode || "signin", opts);
}

const GOOGLE_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1 .7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"/></svg>';

const AUTH_COPY = {
  signin: ["Selamat datang kembali", "Masuk untuk memesan kamar dan melihat reservasi Anda."],
  signup: ["Buat akun GreenRed", "Daftar gratis untuk pesan kamar, simpan riwayat, dan kumpulkan poin."],
};

function renderAuthModal() {
  if ($("#authModal")) return;
  const wrap = document.createElement("div");
  wrap.innerHTML = `
  <div class="modal modal--auth" id="authModal" role="dialog" aria-modal="true" aria-labelledby="authTitle">
    <div class="modal__backdrop"></div>
    <div class="modal__dialog auth">
      <button class="modal__close" type="button" aria-label="Tutup">${icon("close")}</button>
      <aside class="auth__aside">
        <img src="assets/img/logo.png" alt="GreenRed Hotel Syariah" class="auth__logo">
        <div class="auth__aside-body">
          <h3>Satu akun untuk semua layanan GreenRed</h3>
          <ul class="auth__perks">
            <li>${icon("bed")}Pesan kamar lebih cepat, data otomatis terisi</li>
            <li>${icon("calendar")}Pantau riwayat &amp; status reservasi</li>
            <li>${icon("crown")}Kumpulkan poin Loyalty Card</li>
            <li>${icon("ticket")}Promo &amp; voucher khusus member</li>
          </ul>
        </div>
      </aside>
      <div class="auth__main">
        <div class="auth__reason" hidden>${icon("lock")}<span></span></div>
        <div class="tabs auth__tabs" role="tablist">
          <button class="tab is-active" type="button" role="tab" data-auth-tab="signin">Masuk</button>
          <button class="tab" type="button" role="tab" data-auth-tab="signup">Daftar</button>
        </div>
        <h3 class="h3 mt-24" id="authTitle" data-auth-title></h3>
        <p class="text-muted mt-8" style="font-size:14px" data-auth-sub></p>

        <button type="button" class="btn btn--google btn--block mt-24" data-auth-google>${GOOGLE_SVG}<span data-google-label>Masuk dengan Google</span></button>
        <div class="auth__divider"><span>atau dengan email</span></div>

        <form class="auth__form" data-auth-form="signin" novalidate>
          <div class="input-group"><label for="si-email">Email</label><input class="input" id="si-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com"></div>
          <div class="input-group"><label for="si-pw">Password</label>
            <div class="pw-field"><input class="input" id="si-pw" name="password" type="password" autocomplete="current-password" placeholder="Masukkan password"><button type="button" class="pw-toggle" data-pw-toggle aria-label="Tampilkan password">${icon("eye")}</button></div></div>
          <div class="auth__row"><label class="check"><input type="checkbox" name="remember" checked> Ingat saya</label><button type="button" class="cdate-link" data-forgot>Lupa password?</button></div>
          <p class="auth__error" role="alert" hidden></p>
          <button class="btn btn--primary btn--block" type="submit">Masuk</button>
          <p class="auth__switch">Belum punya akun? <button type="button" class="cdate-link" data-auth-tab="signup">Daftar sekarang</button></p>
        </form>

        <form class="auth__form" data-auth-form="signup" novalidate hidden>
          <div class="input-group"><label for="su-name">Nama lengkap</label><input class="input" id="su-name" name="name" autocomplete="name" placeholder="Nama sesuai identitas"></div>
          <div class="form-grid">
            <div class="input-group"><label for="su-email">Email</label><input class="input" id="su-email" name="email" type="email" autocomplete="email" placeholder="nama@email.com"></div>
            <div class="input-group"><label for="su-phone">No. WhatsApp</label><input class="input" id="su-phone" name="phone" type="tel" autocomplete="tel" placeholder="08xxxxxxxxxx"></div>
          </div>
          <div class="input-group"><label for="su-pw">Password</label>
            <div class="pw-field"><input class="input" id="su-pw" name="password" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter"><button type="button" class="pw-toggle" data-pw-toggle aria-label="Tampilkan password">${icon("eye")}</button></div></div>
          <label class="check"><input type="checkbox" name="agree"><span>Saya setuju dengan <a href="#" class="text-green">Syarat &amp; Ketentuan</a> dan <a href="#" class="text-green">Kebijakan Privasi</a></span></label>
          <p class="auth__error" role="alert" hidden></p>
          <button class="btn btn--primary btn--block" type="submit">Daftar &amp; Lanjutkan</button>
          <p class="auth__switch">Sudah punya akun? <button type="button" class="cdate-link" data-auth-tab="signin">Masuk</button></p>
        </form>

        <div class="auth__demo">
          <strong>Akun demo (prototype)</strong>
          <button type="button" data-demo="ahmad.fauzi@email.com" data-pw="user123">${icon("user")} User · ahmad.fauzi@email.com</button>
          <button type="button" data-demo="admin@greenredhotel.example" data-pw="admin123">${icon("shield")} Admin · admin@greenredhotel.example</button>
        </div>
      </div>
    </div>
  </div>`;
  document.body.appendChild(wrap.firstElementChild);
  const m = $("#authModal");

  m.addEventListener("click", (e) => {
    const tab = e.target.closest("[data-auth-tab]");
    if (tab) return authMode(tab.dataset.authTab);
    const pw = e.target.closest("[data-pw-toggle]");
    if (pw) {
      const inp = pw.previousElementSibling;
      inp.type = inp.type === "password" ? "text" : "password";
      pw.innerHTML = icon(inp.type === "password" ? "eye" : "eyeOff");
      pw.setAttribute("aria-label", inp.type === "password" ? "Tampilkan password" : "Sembunyikan password");
      return;
    }
    const demo = e.target.closest("[data-demo]");
    if (demo) {
      authMode("signin");
      const f = $("[data-auth-form='signin']", m);
      f.email.value = demo.dataset.demo;
      f.password.value = demo.dataset.pw;
      return;
    }
    if (e.target.closest("[data-forgot]")) toast("Prototype: link reset password akan dikirim ke email");
    if (e.target.closest("[data-auth-google]")) authDone(Auth.google(), "google");
  });

  const showErr = (f, msg) => { const el = $(".auth__error", f); el.textContent = msg; el.hidden = !msg; };
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  $("[data-auth-form='signin']", m).addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (!emailOk(f.email.value.trim())) return showErr(f, "Masukkan alamat email yang valid.");
    if (!f.password.value) return showErr(f, "Masukkan password Anda.");
    try { showErr(f, ""); authDone(Auth.signIn(f.email.value, f.password.value)); }
    catch (err) { showErr(f, err.message); }
  });
  $("[data-auth-form='signup']", m).addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    const v = { name: f.name.value.trim(), email: f.email.value.trim(), phone: f.phone.value.trim(), password: f.password.value };
    if (v.name.length < 3) return showErr(f, "Nama lengkap minimal 3 karakter.");
    if (!emailOk(v.email)) return showErr(f, "Masukkan alamat email yang valid.");
    if (!/^(\+62|62|0)8\d{7,12}$/.test(v.phone.replace(/[\s-]/g, ""))) return showErr(f, "Masukkan nomor WhatsApp yang valid (contoh 0812xxxxxxx).");
    if (v.password.length < 8) return showErr(f, "Password minimal 8 karakter.");
    if (!f.agree.checked) return showErr(f, "Anda perlu menyetujui Syarat & Ketentuan.");
    try { showErr(f, ""); authDone(Auth.signUp(v), "signup"); }
    catch (err) { showErr(f, err.message); }
  });
}

function authMode(mode) {
  const m = $("#authModal");
  $$("[data-auth-tabs], .auth__tabs .tab", m).forEach((t) => t.classList.toggle("is-active", t.dataset.authTab === mode));
  $$("[data-auth-form]", m).forEach((f) => { f.hidden = f.dataset.authForm !== mode; $(".auth__error", f).hidden = true; });
  $("[data-auth-title]", m).textContent = AUTH_COPY[mode][0];
  $("[data-auth-sub]", m).textContent = AUTH_COPY[mode][1];
  $("[data-google-label]", m).textContent = mode === "signup" ? "Daftar dengan Google" : "Masuk dengan Google";
  m.classList.toggle("auth--signup", mode === "signup");
  $(".modal__dialog", m).scrollTop = 0;
}

function openAuth(mode = "signin", { reason = "", locked = false, signinOnly = false } = {}) {
  renderAuthModal();
  const m = $("#authModal");
  authMode(mode);
  const r = $(".auth__reason", m);
  $("span", r).innerHTML = reason;
  r.hidden = !reason;
  m.dataset.locked = locked ? "1" : "";
  m.classList.toggle("auth--signin-only", signinOnly); // mis. halaman admin: tanpa pendaftaran
  $(".modal__close", m).hidden = locked;
  $(".drawer.is-open")?.classList.remove("is-open");
  openModal("authModal");
  setTimeout(() => $(`[data-auth-form='${mode}'] input`, m)?.focus(), 250);
}

function authDone(user, via) {
  const m = $("#authModal");
  m.dataset.locked = "";
  closeModal(m);
  toast(via === "google" ? `Prototype: masuk dengan Google sebagai ${user.name}`
    : via === "signup" ? `Akun berhasil dibuat. Selamat datang, ${firstName(user.name)}!`
    : `Selamat datang, ${firstName(user.name)}!`);
  // Admin / master hotel langsung diarahkan ke panel admin
  if (user.role === "admin" && !/admin\.html$/.test(location.pathname)) {
    Auth.pending = null;
    setTimeout(() => (location.href = "admin.html"), 700);
    return;
  }
  const next = Auth.pending;
  Auth.pending = null;
  if (next) setTimeout(() => next(user), 300);
}

/* Tombol akun di header + drawer mobile */
function renderAccount() {
  const u = Auth.current();
  const page = document.body.dataset.page;
  const slot = $("#accountSlot");
  if (slot) {
    slot.innerHTML = u ? `
      <button class="account-btn ${page === "reservasi-saya" ? "is-active" : ""}" type="button" aria-haspopup="menu" aria-expanded="false" data-account-toggle>
        <span class="label">${firstName(u.name)}</span><span class="avatar">${initials(u.name)}</span>
      </button>
      <div class="account-menu" role="menu">
        <div class="account-menu__head">
          <span class="avatar">${initials(u.name)}</span>
          <div><strong>${u.name}</strong><span>${u.email}</span></div>
        </div>
        ${u.role === "admin" ? `<a role="menuitem" href="admin.html">${icon("layout")} Panel Admin <span class="badge">Admin</span></a>` : ""}
        <a role="menuitem" href="reservasi-saya.html">${icon("calendar")} Reservasi Saya</a>
        <a role="menuitem" href="reservasi-saya.html#loyalty">${icon("crown")} Loyalty Card</a>
        <button role="menuitem" type="button" data-logout>${icon("logout")} Keluar</button>
      </div>`
      : `<button class="btn btn--primary btn--sm account-login" type="button" data-auth-open="signin">${icon("user")}<span class="label">Masuk / Daftar</span></button>`;
  }
  const d = $("#drawerAuth");
  if (d) {
    d.innerHTML = u ? `
      <div class="drawer-user"><span class="avatar">${initials(u.name)}</span><div><strong>${u.name}</strong><span>${u.email}</span></div></div>
      ${u.role === "admin" ? `<a href="admin.html" class="btn btn--dark btn--block">${icon("layout")} Panel Admin</a>` : ""}
      <a href="reservasi.html" class="btn btn--primary btn--block">Pesan Kamar</a>
      <button type="button" class="btn btn--outline btn--block" data-logout>${icon("logout")} Keluar</button>`
      : `<button type="button" class="btn btn--primary btn--block" data-auth-open="signin">Masuk</button>
         <button type="button" class="btn btn--outline btn--block" data-auth-open="signup">Daftar Akun</button>`;
  }
}
document.addEventListener("auth:change", renderAccount);
document.addEventListener("click", (e) => {
  const open = e.target.closest("[data-auth-open]");
  if (open) { e.preventDefault(); openAuth(open.dataset.authOpen); return; }
  if (e.target.closest("[data-logout]")) { Auth.signOut(); toast("Anda telah keluar"); return; }
  const tg = e.target.closest("[data-account-toggle]");
  const acc = $("#accountSlot");
  if (tg) { const on = acc.classList.toggle("is-open"); tg.setAttribute("aria-expanded", String(on)); return; }
  if (acc?.classList.contains("is-open") && !e.target.closest(".account-menu")) { acc.classList.remove("is-open"); $("[data-account-toggle]")?.setAttribute("aria-expanded", "false"); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("#accountSlot")?.classList.remove("is-open"); });

/* ---------- Data kamar ----------
   Dikelola admin di Panel Admin › Kamar & Harga, disimpan di localStorage (prototype).
   Dipakai website (katalog, detail kamar, booking) & admin (atur kamar, status kamar). */
const UNS = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`;
const ROOMS_KEY = "grh_rooms";
const AMENITY_PRESETS = ["Wi-Fi", "AC", "TV LED", "Smart TV", "Shower", "Water Heater", "Bathtub", "Kulkas Mini", "Air Mineral",
  "Kopi & Teh", "Sarapan", "Sarapan 2 Orang", "Sarapan 4 Orang", "Perlengkapan Sholat", "Arah Kiblat", "Sofa", "Ruang Tamu",
  "Meja Kerja", "Brankas", "Welcome Drink", "Late Check-out", "Bebas Asap Rokok"];
const DEFAULT_ROOMS = [
  { id: "standard", name: "Standard Room", price: 350000, was: 420000, size: 20, guest: 2, bed: "Double / Twin", floor: 1,
    units: ["101", "102", "103", "104", "105", "106", "107", "108"],
    gallery: [UNS("photo-1631049307264-da0ec9d70304"), UNS("photo-1595576508898-0ad5c879a061"), UNS("photo-1552321554-5fefe8c9ef14")],
    amen: ["Wi-Fi", "AC", "TV LED", "Shower", "Air Mineral", "Perlengkapan Sholat"],
    desc: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Kamar nyaman dan efisien untuk perjalanan bisnis maupun singgah sejenak." },
  { id: "superior", name: "Superior Room", price: 425000, was: 500000, size: 24, guest: 2, bed: "Queen / Twin", floor: 2,
    units: ["201", "202", "203", "204", "205", "206"],
    gallery: [UNS("photo-1611892440504-42a792e24d32"), UNS("photo-1566665797739-1674de7a421a"), UNS("photo-1584622650111-993a426fbf0a")],
    amen: ["Wi-Fi", "AC", "Smart TV", "Kulkas Mini", "Sarapan", "Perlengkapan Sholat"],
    desc: "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ruang lebih lega dengan pencahayaan alami." },
  { id: "deluxe", name: "Deluxe Room", price: 525000, was: 625000, size: 28, guest: 2, bed: "King", floor: 3, tag: "Terlaris",
    units: ["301", "302", "303", "304", "305"],
    gallery: [UNS("photo-1590490360182-c33d57733427"), UNS("photo-1578683010236-d716f9a3f461"), UNS("photo-1620626011761-996317b8d101")],
    amen: ["Wi-Fi", "AC", "Smart TV", "Kulkas Mini", "Sarapan 2 Orang", "Bathtub", "Kopi & Teh"],
    desc: "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris. Pilihan favorit tamu keluarga muda." },
  { id: "family", name: "Family Room", price: 750000, was: 880000, size: 36, guest: 4, bed: "King + Single", floor: 4,
    units: ["401", "402", "403", "404"],
    gallery: [UNS("photo-1582719478250-c89cae4dc85b"), UNS("photo-1596394516093-501ba68a0ba6"), UNS("photo-1552321554-5fefe8c9ef14")],
    amen: ["Wi-Fi", "AC", "Smart TV", "Sofa", "Sarapan 4 Orang", "Kulkas Mini", "Kopi & Teh"],
    desc: "Duis aute irure dolor in reprehenderit in voluptate velit esse. Kamar luas untuk keluarga hingga 4 orang." },
  { id: "suite", name: "Executive Suite", price: 950000, was: 1150000, size: 45, guest: 3, bed: "King", floor: 5, tag: "Premium",
    units: ["501", "502"],
    gallery: [UNS("photo-1618773928121-c32242e63f39"), UNS("photo-1591088398332-8a7791972843"), UNS("photo-1564078516393-cf04bd966897")],
    amen: ["Wi-Fi", "AC", "Smart TV", "Ruang Tamu", "Sarapan 2 Orang", "Bathtub", "Welcome Drink", "Late Check-out"],
    desc: "Excepteur sint occaecat cupidatat non proident. Suite dengan ruang tamu terpisah dan pemandangan kota." },
];
/* Lengkapi field turunan: type (filter), img (foto sampul = foto pertama galeri) */
const normRoom = (r) => {
  const gallery = (r.gallery && r.gallery.length ? r.gallery : r.img ? [r.img] : []).filter(Boolean);
  return { tag: "", was: 0, active: true, units: [], amen: [], desc: "", floor: 1, ...r, type: r.id, gallery, img: gallery[0] || UNS("photo-1631049307264-da0ec9d70304") };
};
const ROOMS = [];                       // array tetap (referensi sama), isinya dimuat ulang
const ROOM_UNITS = {};                  // { roomId: { floor, nos: [...] } } turunan dari ROOMS
function loadRooms() {
  let list = null;
  try { list = JSON.parse(localStorage.getItem(ROOMS_KEY)); } catch {}
  if (!Array.isArray(list) || !list.length) list = DEFAULT_ROOMS;
  ROOMS.splice(0, ROOMS.length, ...list.map(normRoom));
  Object.keys(ROOM_UNITS).forEach((k) => delete ROOM_UNITS[k]);
  ROOMS.forEach((r) => (ROOM_UNITS[r.id] = { floor: r.floor, nos: [...r.units] }));
}
/* Simpan daftar kamar (admin). Melempar Error bila penyimpanan browser penuh. */
function saveRooms(list) {
  const clean = list.map(({ type, img, ...r }) => r);
  try { localStorage.setItem(ROOMS_KEY, JSON.stringify(clean)); }
  catch { throw new Error("Penyimpanan browser penuh. Kurangi jumlah / ukuran foto kamar."); }
  loadRooms();
}
const siteRooms = () => ROOMS.filter((r) => r.active !== false);   // yang tampil di website
const roomById = (id) => ROOMS.find((r) => r.id === id);
loadRooms();
addEventListener("storage", (e) => { if (e.key === ROOMS_KEY) loadRooms(); });

/* ---------- Reservasi (localStorage) ---------- */
/* Status reservasi — dipakai bersama oleh website (Reservasi Saya) & Panel Admin.
   Semua perubahan status dilakukan MANUAL oleh admin setelah komunikasi/pembayaran via WhatsApp. */
const RES_STATUS = {
  pending:          { label: "Menunggu Konfirmasi",      cls: "badge--warn", group: "upcoming", step: 1 },
  awaiting_payment: { label: "Menunggu Pembayaran",      cls: "badge--info", group: "upcoming", step: 2 },
  paid:             { label: "Pembayaran Terkonfirmasi", cls: "",            group: "upcoming", step: 3 },
  checked_in:       { label: "Check In",                 cls: "badge--violet", group: "upcoming", step: 4 },
  done:             { label: "Selesai",                  cls: "badge--gray", group: "done",     step: 5 },
  cancelled:        { label: "Dibatalkan",               cls: "badge--red",  group: "cancel" },
  refund_pending:   { label: "Refund Diproses",          cls: "badge--orange", group: "cancel" },
  refunded:         { label: "Refund Selesai",           cls: "badge--gray", group: "cancel" },
};
const guestCount = (g = "") => (/lebih/i.test(g) ? 11 : parseInt(g, 10) || 1);
/* Cek kapasitas: maks. tamu per kamar diatur admin di Kamar & Harga */
const guestCheck = (room, guests, rooms) => { const g = guestCount(guests), cap = (+room.guest || 1) * (+rooms || 1); return { g, cap, over: g > cap, need: Math.ceil(g / (+room.guest || 1)) }; };
const guestLabel = (g = "") => String(g).replace(/\s*·.*$/, ""); // data lama: "2 Tamu · 1 Kamar" -> "2 Tamu"
const normStatus = (st) => (st === "confirmed" ? "paid" : RES_STATUS[st] ? st : "pending");
/* 08xx / +62xx -> 62xx (format wa.me) */
const waPhone = (p) => { let d = String(p || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); return d; };

const STORE_KEY = "grh_reservations";
const SEED_KEY = "grh_seed_v3";

/* Nomor kamar per tipe kini diatur di Panel Admin › Kamar & Harga (lihat ROOM_UNITS di atas) */
const allUnits = () => Object.entries(ROOM_UNITS).flatMap(([roomId, u]) => u.nos.map((no) => ({ no, roomId, floor: u.floor })));
const unitRoom = (no) => allUnits().find((u) => u.no === no)?.roomId;
/* Kamar yang sedang perbaikan / tidak bisa dijual */
const MAINT_KEY = "grh_room_maint";   // format lama {no: catatan} — dimigrasi otomatis
const MJOBS_KEY = "grh_maint_jobs";   // jadwal + log perbaikan per nomor kamar
const MAINT_KINDS = ["Perbaikan AC", "Listrik", "Plumbing / air", "Deep cleaning", "Pengecatan", "Furnitur & perabot", "Renovasi", "Lainnya"];
/* job: { id, no, kind, note, pic, from, until, state, doneAt, createdAt, log:[{at, action, note, by}] }
   from  = hari pertama kamar tidak dijual
   until = tanggal kamar siap dijual lagi (eksklusif); "" = sampai ditandai selesai
   state = "open" | "done" | "cancelled"   (Prototype: localStorage — produksi pakai API) */
const readJobs = () => { try { return JSON.parse(localStorage.getItem(MJOBS_KEY)) || []; } catch { return []; } };
const setMaintJobs = (l) => localStorage.setItem(MJOBS_KEY, JSON.stringify(l));
function getMaintJobs() { seedMaint(); return readJobs(); }
const jobEndX = (j) => { const u = j.until || "9999-12-31"; if (j.state !== "done") return u; const dd = toISO(new Date(j.doneAt)); return dd < u ? dd : u; };
const jobOn = (j, d) => j.state !== "cancelled" && j.from <= d && d < jobEndX(j);
const jobHits = (j, a, b) => j.state !== "cancelled" && j.from < b && a < jobEndX(j); // bentrok dengan rentang [a, b)
const maintOn = (no, d, jobs = getMaintJobs()) => jobs.find((j) => j.no === no && jobOn(j, d));
const maintHit = (no, span, jobs = getMaintJobs()) => jobs.find((j) => j.no === no && jobHits(j, span.checkin, span.checkout));
const maintLabel = (j) => (j ? j.kind + (j.note ? ` — ${j.note}` : "") : "");
const getMaint = (d = toISO(today0())) => Object.fromEntries(getMaintJobs().filter((j) => jobOn(j, d)).map((j) => [j.no, maintLabel(j)]));
const jobStatus = (j, t = toISO(today0())) =>
  j.state === "cancelled" ? "cancelled" : j.state === "done" ? "done" : j.until && j.until <= t ? "ended" : j.from > t ? "scheduled" : "active";
const JOB_STATUS = { active: ["Berlangsung", "warn"], scheduled: ["Terjadwal", "info"], done: ["Selesai", "paid"], ended: ["Selesai (sesuai jadwal)", "paid"], cancelled: ["Dibatalkan", "cancelled"] };
/* ---------- Ketersediaan per tipe kamar ----------
   Sisa = jumlah nomor kamar − kamar yang dipesan (SEMUA order aktif, sudah/belum diberi
   nomor kamar) − kamar yang sedang perbaikan. Dihitung per malam; yang dipakai adalah
   malam dengan sisa paling sedikit pada rentang tanggal tersebut. */
const BOOK_HOLD = ["pending", "awaiting_payment", "paid", "checked_in"];
function roomAvail(roomId, checkin, checkout, { except = null, list = null } = {}) {
  const nos = ROOM_UNITS[roomId]?.nos || [];
  if (!checkin || !checkout || checkout <= checkin) return { total: nos.length, free: nos.length, nights: [] };
  const res = (list || getReservations()).filter((r) => r.roomId === roomId && r.code !== except && BOOK_HOLD.includes(r.status) && r.checkin < checkout && checkin < r.checkout);
  const jobs = getMaintJobs(), nights = [];
  for (let d = parseISO(checkin); toISO(d) < checkout; d = dayAdd(d, 1)) {
    const iso = toISO(d), on = res.filter((r) => r.checkin <= iso && iso < r.checkout);
    const assigned = new Set(on.flatMap((r) => r.units || []));
    const booked = on.reduce((a, r) => a + (+r.rooms || 1), 0);
    const mt = nos.filter((no) => !assigned.has(no) && maintOn(no, iso, jobs)).length;
    nights.push({ d: iso, free: Math.max(0, nos.length - booked - mt) });
  }
  return { total: nos.length, free: Math.min(...nights.map((n) => n.free)), nights };
}
const availText = (a) => (a.free <= 0 ? "Penuh" : a.free <= 2 ? `Tinggal ${a.free} kamar` : `Tersedia ${a.free} kamar`);
const availCls = (a) => (a.free <= 0 ? "is-full" : a.free <= 2 ? "is-low" : "is-ok");

function seedMaint() {
  if (localStorage.getItem(MJOBS_KEY)) return;
  const t0 = today0(), D = (n) => toISO(dayAdd(t0, n)), at = (n, h = 9) => new Date(dayAdd(t0, n).getTime() + h * 3600e3).toISOString(), by = "Admin GreenRed";
  let old = {}; try { old = JSON.parse(localStorage.getItem(MAINT_KEY)) || {}; } catch {}
  const legacy = Object.entries(old).filter(([no, note]) => !(no === "106" && note === "Perbaikan AC")).map(([no, note], i) => ({
    id: "MT-L" + i, no, kind: "Lainnya", note, pic: "", from: D(0), until: "", state: "open", createdAt: at(0),
    log: [{ at: at(0), action: "Ditandai perbaikan", note, by }] }));
  setMaintJobs([
    { id: "MT-1001", no: "106", kind: "Perbaikan AC", note: "AC tidak dingin, isi ulang freon & cek kompresor", pic: "CV Sejuk Teknik", from: D(-1), until: D(2), state: "open", createdAt: at(-3),
      log: [{ at: at(-3, 10), action: "Perbaikan dijadwalkan", note: `${fmtDate(D(-1))} – kamar siap ${fmtDate(D(2))}`, by },
            { at: at(-1, 8), action: "Perbaikan dimulai", note: "Teknisi datang, kamar ditutup sementara", by }] },
    { id: "MT-1002", no: "108", kind: "Deep cleaning", note: "Cuci karpet, gorden & kasur", pic: "Tim Housekeeping", from: D(4), until: D(5), state: "open", createdAt: at(-1),
      log: [{ at: at(-1, 14), action: "Perbaikan dijadwalkan", note: `${fmtDate(D(4))} – kamar siap ${fmtDate(D(5))}`, by }] },
    { id: "MT-0990", no: "106", kind: "Plumbing / air", note: "Kran wastafel bocor", pic: "Teknisi internal", from: D(-20), until: D(-18), state: "done", doneAt: at(-19, 15), createdAt: at(-21),
      log: [{ at: at(-21, 11), action: "Perbaikan dijadwalkan", note: `${fmtDate(D(-20))} – kamar siap ${fmtDate(D(-18))}`, by },
            { at: at(-19, 15), action: "Selesai — kamar siap dijual", note: "Lebih cepat 1 hari dari jadwal", by }] },
    ...legacy,
  ]);
}
const readStore = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; } };
const setReservations = (list) => localStorage.setItem(STORE_KEY, JSON.stringify(list));
const getReservations = () => { seedReservations(); return readStore().map((r) => ({ ...r, status: normStatus(r.status) })); };
const saveReservation = (r) => setReservations([r, ...getReservations()]);
const updateReservation = (code, fn) => {
  const list = getReservations();
  const i = list.findIndex((x) => x.code === code);
  if (i < 0) return null;
  list[i] = fn({ ...list[i] }) || list[i];
  setReservations(list);
  return list[i];
};
const newResCode = () => "GRH-" + Math.random().toString(36).slice(2, 7).toUpperCase();

/* Data contoh (sekali saja) agar panel admin & Reservasi Saya akun demo terisi */
function seedReservations() {
  if (localStorage.getItem(SEED_KEY)) return;
  localStorage.setItem(SEED_KEY, "1");
  const t0 = today0();
  const at = (d, h = 10) => { const x = new Date(d); x.setHours(h, 15, 0, 0); return x.toISOString(); };
  const mk = (code, name, phone, email, roomId, inOff, nights, status, o = {}) => {
    const room = ROOMS.find((x) => x.id === roomId);
    const ci = dayAdd(t0, inOff), co = dayAdd(ci, nights);
    const rooms = o.rooms || 1, total = room.price * nights * rooms;
    const created = dayAdd(t0, Math.min(inOff, 0) - (o.lead || 6));
    const log = [{ at: at(created, 9), action: "Permintaan reservasi masuk via WhatsApp", by: "Sistem" }];
    const step = RES_STATUS[status].step || (o.paid ? 3 : 2);
    if (step >= 2) log.push({ at: at(dayAdd(created, 0), 11), action: "Ketersediaan dikonfirmasi, instruksi pembayaran dikirim via WhatsApp", by: "Admin GreenRed" });
    const payment = (step >= 3 || o.paid) ? { amount: total, method: o.method || "Transfer BCA", date: toISO(dayAdd(created, 1)), ref: "TRF" + code.slice(4) } : null;
    if (payment) log.push({ at: at(dayAdd(created, 1), 14), action: "Pembayaran terkonfirmasi", note: `${rupiah(total)} · ${payment.method}`, by: "Admin GreenRed" });
    if (step >= 4) log.push({ at: at(ci, 14), action: "Tamu check-in", by: "Admin GreenRed" });
    if (step >= 5) log.push({ at: at(co, 11), action: "Tamu check-out, reservasi selesai", by: "Admin GreenRed" });
    return { code, userEmail: email, name, phone, roomId, room: room.name, img: room.img, checkin: toISO(ci), checkout: toISO(co), nights, rooms,
      guests: o.guests || "2 Tamu", total, note: o.note || "", channel: "whatsapp", status, createdAt: at(created, 9), payment, log, reschedules: [], units: o.units || [] };
  };
  const seeds = [
    mk("GRH-8K2PQ", "Ahmad Fauzi", "081234567890", "ahmad.fauzi@email.com", "superior", 14, 2, "paid", { units: ["203"] }),
    mk("GRH-7HD3A", "Ahmad Fauzi", "081234567890", "ahmad.fauzi@email.com", "deluxe", -45, 1, "done", { units: ["302"] }),
    mk("GRH-5TQ9M", "Ahmad Fauzi", "081234567890", "ahmad.fauzi@email.com", "family", -130, 1, "done", { guests: "4 Tamu", rooms: 2, units: ["401", "402"] }),
    mk("GRH-A1B2C", "Siti Rahmawati", "081311112222", null, "deluxe", 3, 2, "pending", { lead: 1, note: "Datang malam hari ±21.00" }),
    mk("GRH-R2S3T", "Andi Wijaya", "085733334444", null, "standard", 5, 2, "pending", { lead: 0 }),
    mk("GRH-D3E4F", "Budi Santoso", "082155556666", null, "standard", 1, 1, "awaiting_payment", { lead: 2 }),
    mk("GRH-G5H6J", "Dewi Lestari", "081977778888", null, "family", -1, 2, "checked_in", { guests: "4 Tamu", rooms: 2, units: ["403", "404"] }),
    mk("GRH-K7L8M", "Rizki Pratama", "087899990000", null, "suite", 7, 3, "paid", { method: "QRIS", units: ["501"] }),
    mk("GRH-W2X3Y", "Hendra Gunawan", "081388889999", null, "standard", -1, 3, "checked_in", { guests: "1 Tamu", units: ["101"] }),
    mk("GRH-Z5A6B", "Laila Sari", "085600001111", null, "deluxe", 0, 1, "checked_in", { units: ["301"] }),
    mk("GRH-C7D8E", "Yusuf Maulana", "082233334545", null, "superior", 0, 2, "paid", { lead: 3, note: "Tiba ±15.00" }),
    mk("GRH-F9G1H", "Rina Kartika", "087711112222", null, "standard", -2, 2, "checked_in", { units: ["102"] }),
    mk("GRH-N9P1Q", "Nur Hidayah", "081212123434", null, "superior", 2, 1, "refund_pending", { paid: true }),
    mk("GRH-U4V5W", "Fitri Handayani", "089656567878", null, "deluxe", 10, 1, "cancelled"),
  ];
  // Riwayat tambahan untuk contoh pembatalan, refund & reschedule
  const nur = seeds.find((x) => x.code === "GRH-N9P1Q");
  nur.cancel = { reason: "Permintaan tamu", note: "Ada keperluan keluarga mendadak", date: new Date().toISOString() };
  nur.refund = { amount: nur.total, status: "pending" };
  nur.log.push({ at: new Date().toISOString(), action: "Dibatalkan — Permintaan tamu", note: `Refund ${rupiah(nur.total)} diproses`, by: "Admin GreenRed" });
  const fitri = seeds.find((x) => x.code === "GRH-U4V5W");
  fitri.cancel = { reason: "Tidak ada pembayaran", note: "Tidak ada pembayaran 1x24 jam", date: new Date().toISOString() };
  fitri.log.push({ at: new Date().toISOString(), action: "Dibatalkan — Tidak ada pembayaran", by: "Admin GreenRed" });
  const rizki = seeds.find((x) => x.code === "GRH-K7L8M");
  const oldIn = toISO(dayAdd(t0, 4)), oldOut = toISO(dayAdd(t0, 7));
  rizki.reschedules = [{ from: { checkin: oldIn, checkout: oldOut }, to: { checkin: rizki.checkin, checkout: rizki.checkout }, reason: "Jadwal kerja tamu berubah", diff: 0, at: new Date().toISOString(), by: "Admin GreenRed" }];
  rizki.log.push({ at: new Date().toISOString(), action: "Reschedule", note: `${fmtDate(oldIn)} – ${fmtDate(oldOut)} → ${fmtDate(rizki.checkin)} – ${fmtDate(rizki.checkout)}`, by: "Admin GreenRed" });
  const codes = new Set(seeds.map((x) => x.code));
  const old = readStore().filter((x) => !codes.has(x.code)); // reservasi buatan user tetap dipertahankan
  setReservations([...old, ...seeds]);
}

/* ---------- Detail kamar (modal) — dipakai di Beranda & Reservasi ---------- */
const ROOM_POLICY = [
  ["clock", "Check-in mulai 14.00 · Check-out maks. 12.00"],
  ["shield", "Hotel syariah: tamu pasangan wajib menunjukkan buku nikah / KTP"],
  ["moon", "Perlengkapan sholat & penunjuk arah kiblat tersedia"],
  ["leaf", "Seluruh area kamar bebas asap rokok"],
];
function roomModalEl() {
  let m = $("#roomModal");
  if (m) return m;
  m = document.createElement("div");
  m.className = "modal room-modal";
  m.id = "roomModal";
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.innerHTML = `<div class="modal__backdrop"></div>
    <div class="modal__dialog room-modal__dialog">
      <button class="modal__close" type="button" aria-label="Tutup">${icon("close")}</button>
      <div class="room-modal__body" id="roomModalBody"></div>
    </div>`;
  document.body.appendChild(m);
  m.addEventListener("click", (e) => {
    const g = $(".rm-gallery", m);
    if (!g) return;
    const go = (i) => {
      const imgs = JSON.parse(g.dataset.imgs), n = imgs.length;
      const k = ((i % n) + n) % n;
      g.dataset.i = k;
      $(".rm-gallery__main img", m).src = imgs[k];
      $(".rm-gallery__count", m).textContent = `${k + 1} / ${n}`;
      $$(".rm-thumbs button", m).forEach((b, j) => b.classList.toggle("is-active", j === k));
    };
    const th = e.target.closest("[data-rm-thumb]");
    if (th) go(+th.dataset.rmThumb);
    if (e.target.closest("[data-rm-prev]")) go(+g.dataset.i - 1);
    if (e.target.closest("[data-rm-next]")) go(+g.dataset.i + 1);
  });
  return m;
}
function openRoomDetail(id) {
  const r = roomById(id);
  if (!r) return;
  const m = roomModalEl();
  const imgs = r.gallery.length ? r.gallery : [r.img];
  const save = r.was > r.price ? Math.round((1 - r.price / r.was) * 100) : 0;
  const canBook = !!$("#bookingModal");
  const cta = canBook
    ? `<button class="btn btn--primary btn--lg" type="button" data-book="${r.id}">Pesan Kamar <i data-icon="arrow"></i></button>`
    : `<a class="btn btn--primary btn--lg" href="reservasi.html?book=${r.id}">Pesan Kamar <i data-icon="arrow"></i></a>`;
  $("#roomModalBody").innerHTML = `
    <div class="rm-gallery" data-imgs='${JSON.stringify(imgs).replace(/'/g, "&#39;")}' data-i="0">
      <div class="rm-gallery__main">
        <img src="${imgs[0]}" alt="${r.name}">
        ${r.tag ? `<span class="badge badge--white">${r.tag}</span>` : ""}
        ${imgs.length > 1 ? `<button class="rm-nav rm-nav--prev" type="button" data-rm-prev aria-label="Foto sebelumnya">${icon("chevron")}</button>
          <button class="rm-nav rm-nav--next" type="button" data-rm-next aria-label="Foto berikutnya">${icon("chevron")}</button>` : ""}
        <span class="rm-gallery__count">1 / ${imgs.length}</span>
      </div>
      ${imgs.length > 1 ? `<div class="rm-thumbs">${imgs.map((src, i) => `<button type="button" data-rm-thumb="${i}" class="${i ? "" : "is-active"}"><img src="${src}" alt="Foto ${i + 1}" loading="lazy"></button>`).join("")}</div>` : ""}
    </div>
    <div class="rm-info">
      <div class="rm-head">
        <h3 class="h3">${r.name}</h3>
        <div class="room-meta"><span><i data-icon="ruler"></i>${r.size} m²</span><span><i data-icon="users"></i>Maks. ${r.guest} tamu</span><span><i data-icon="bed"></i>${r.bed}</span><span><i data-icon="door"></i>Lantai ${r.floor}</span></div>
      </div>
      <p class="rm-desc">${r.desc || ""}</p>
      <h4 class="rm-title">Fasilitas kamar</h4>
      <ul class="rm-amen">${r.amen.map((a) => `<li><i data-icon="check"></i>${a}</li>`).join("")}</ul>
      <h4 class="rm-title">Informasi &amp; kebijakan</h4>
      <ul class="rm-policy">${ROOM_POLICY.map(([ic, t]) => `<li><i data-icon="${ic}"></i>${t}</li>`).join("")}</ul>
      <div class="rm-foot">
        <div class="price"><small>Harga per malam${save ? ` · <b class="rm-save">Hemat ${save}%</b>` : ""}</small>${save ? `<s>${rupiah(r.was)}</s>` : ""}<strong>${rupiah(r.price)}</strong></div>
        ${cta}
      </div>
    </div>`;
  renderIcons($("#roomModalBody"));
  $(".room-modal__dialog", m).scrollTop = 0;
  openModal("roomModal");
}
document.addEventListener("click", (e) => {
  const d = e.target.closest("[data-room-detail]");
  if (d && !e.target.closest("[data-book]")) { e.preventDefault(); openRoomDetail(d.dataset.roomDetail); }
});

/* ---------- Booking modal (dipakai di reservasi.html) ---------- */
function initBooking() {
  const modal = $("#bookingModal");
  if (!modal) return;
  const form = $("form", modal);
  let room = null;

  const params = new URLSearchParams(location.search);
  const today = new Date();
  form.checkin.min = isoDate(today);
  form.checkin.value = params.get("checkin") || isoDate(addDays(today, 1));
  form.checkout.value = params.get("checkout") || isoDate(addDays(today, 2));
  if (params.get("guests")) form.guests.value = guestLabel(params.get("guests"));

  const calc = () => {
    if (!room) return;
    if (form.checkout.value <= form.checkin.value) form.checkout.value = isoDate(addDays(form.checkin.value, 1));
    form.checkout.min = isoDate(addDays(form.checkin.value, 1));
    const n = nightsBetween(form.checkin.value, form.checkout.value);
    const qty = +form.rooms.value || 1;
    $("[data-nights]", modal).textContent = `${n} malam × ${qty} kamar`;
    $("[data-total]", modal).textContent = rupiah(room.price * n * qty);
    // Ketersediaan tipe kamar ini pada tanggal yang dipilih
    const a = roomAvail(room.id, form.checkin.value, form.checkout.value);
    [...form.rooms.options].forEach((o) => (o.disabled = +o.value > Math.max(1, a.free)));
    if (a.free > 0 && +form.rooms.value > a.free) { form.rooms.value = String(a.free); form.rooms.dispatchEvent(new Event("change", { bubbles: true })); return; }
    const box = $("[data-avail]", modal);
    if (box) {
      const full = a.nights.filter((x) => x.free <= 0).map((x) => fmtDate(x.d));
      const di = parseISO(form.checkin.value), dO = parseISO(form.checkout.value);
      const dm = (d, y) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(y ? { year: "numeric" } : {}) });
      const range = `${dm(di, di.getFullYear() !== dO.getFullYear())} – ${dm(dO, true)} · ${n} malam`;
      box.className = `avail-banner ${availCls(a)}`;
      box.innerHTML = a.free > 0
        ? `<span class="avail-banner__icon">${icon(a.free <= 2 ? "clock" : "check")}</span>
           <div><b>${availText(a)}</b><small>${room.name} · ${range}</small></div>`
        : `<span class="avail-banner__icon">${icon("close")}</span>
           <div><b>Kamar penuh di tanggal ini</b><small>Penuh pada ${full.slice(0, 3).join(", ")}${full.length > 3 ? ` +${full.length - 3} malam` : ""} — silakan pilih tanggal lain.</small></div>`;
    }
    // Catatan bila jumlah tamu melebihi kapasitas kamar
    const gn = $("[data-guest-note]", modal);
    if (gn) {
      const gc = guestCheck(room, form.guests.value, qty);
      gn.hidden = !gc.over;
      if (gc.over) gn.innerHTML = `${icon("users")}<div><b>Jumlah tamu melebihi kapasitas</b>
        <span>${room.name} maks. ${room.guest} tamu per kamar (${qty} kamar = maks. ${gc.cap} tamu). Untuk ${form.guests.value.toLowerCase()} dibutuhkan minimal ${gc.need} kamar.</span>
        ${gc.need <= Math.min(5, a.free) ? `<button type="button" class="guest-note__fix" data-fix-rooms="${gc.need}">Ubah jadi ${gc.need} kamar</button>` : ""}</div>`;
    }
    const send = $("[data-send='whatsapp']", modal);
    if (send) send.disabled = a.free < qty;
  };
  form.addEventListener("change", calc);
  modal.addEventListener("click", (e) => {
    const fx = e.target.closest("[data-fix-rooms]");
    if (fx) { form.rooms.value = fx.dataset.fixRooms; form.rooms.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  form.addEventListener("input", calc);

  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    const target = ROOMS.find((r) => r.id === b.dataset.book);
    if (!target) return;
    const rm = $("#roomModal.is-open");
    if (rm) rm.classList.remove("is-open"); // tutup detail kamar, lanjut ke form booking
    // Wajib login dulu; setelah login/daftar, form booking kamar ini langsung terbuka
    requireAuth((user) => {
      room = target;
      if (b.dataset.in && b.dataset.out) { form.checkin.value = b.dataset.in; form.checkout.value = b.dataset.out; form.checkin._dp?.update(); }
      if (b.dataset.rooms) { form.rooms.value = b.dataset.rooms; form.rooms.dispatchEvent(new Event("change")); }
      if (b.dataset.guests) { form.guests.value = b.dataset.guests; form.guests.dispatchEvent(new Event("change")); }
      $("[data-room-img]", modal).src = room.img;
      $("[data-room-name]", modal).textContent = room.name;
      $("[data-room-price]", modal).textContent = rupiah(room.price) + " / malam";
      if (!form.name.value) form.name.value = user.name;
      if (!form.phone.value) form.phone.value = user.phone || "";
      calc();
      openModal("bookingModal");
    }, { reason: `Masuk atau daftar dulu untuk memesan <b>${target.name}</b>.` });
  });

  const buildMessage = () => {
    const f = Object.fromEntries(new FormData(form));
    const n = nightsBetween(f.checkin, f.checkout);
    const total = room.price * n * (+f.rooms || 1);
    const code = "GRH-" + Math.random().toString(36).slice(2, 7).toUpperCase();
    const text =
`Assalamu'alaikum, saya ingin melakukan reservasi di GreenRed Hotel Syariah Jombang.

Kode Permintaan : ${code}
Nama            : ${f.name}
No. HP          : ${f.phone}
Email Akun      : ${Auth.current()?.email || "-"}
Tipe Kamar      : ${room.name}
Check-in        : ${fmtDate(f.checkin)}
Check-out       : ${fmtDate(f.checkout)} (${n} malam)
Jumlah Kamar    : ${f.rooms}
Jumlah Tamu     : ${f.guests}${guestCheck(room, f.guests, f.rooms).over ? " (melebihi kapasitas kamar)" : ""}
Estimasi Total  : ${rupiah(total)}
Catatan         : ${f.note || "-"}

Mohon konfirmasi ketersediaannya. Terima kasih.`;
    return { f, n, total, code, text };
  };

  const submit = (channel) => {
    if (!form.reportValidity()) return;
    const av = roomAvail(room.id, form.checkin.value, form.checkout.value);
    if (av.free < (+form.rooms.value || 1)) { calc(); return toast(av.free ? `Hanya tersisa ${av.free} kamar di tanggal tersebut` : "Kamar penuh di tanggal tersebut"); }
    const { f, n, total, code, text } = buildMessage();
    const now = new Date().toISOString();
    saveReservation({ userEmail: Auth.current()?.email, code, roomId: room.id, room: room.name, img: room.img, checkin: f.checkin, checkout: f.checkout, nights: n,
      rooms: +f.rooms, guests: f.guests, total, name: f.name, phone: f.phone, note: f.note || "", channel, status: "pending", createdAt: now,
      payment: null, reschedules: [], log: [{ at: now, action: "Permintaan reservasi dikirim via WhatsApp (website)", by: f.name }] });
    window.open(waLink(text), "_blank"); // reservasi hanya melalui WhatsApp
    closeModal(modal);
    toast(`Permintaan ${code} tersimpan di Reservasi Saya`);
  };
  $("[data-send='whatsapp']", modal).addEventListener("click", () => submit("whatsapp"));
}

/* ---------- Generic WA forms (catering, event) ---------- */
function initWaForms() {
  $$("form[data-wa-form]").forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const lines = [...f.entries()].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
      const text = `${form.dataset.waForm}\n\n${lines}\n\nTerima kasih.`;
      const via = e.submitter?.dataset.via || "whatsapp";
      if (via === "email") window.location.href = mailLink(form.dataset.waForm, text, form.dataset.email || CONFIG.email);
      else window.open(waLink(text, form.dataset.wa || CONFIG.waNumber), "_blank");
      toast("Permintaan dikirim, tim kami akan segera menghubungi Anda");
    });
  });
}

/* ---------- Custom select: panel putih di bawah field ----------
   <select> asli tetap ada (disembunyikan) supaya submit form,
   event input/change, dan nilai programatik tetap jalan.        */
const CS = { panel: null, active: null, focus: -1 };

function csPanel() {
  if (CS.panel) return CS.panel;
  const p = document.createElement("div");
  p.className = "cselect-panel";
  p.setAttribute("role", "listbox");
  p.id = "cselect-panel";
  document.body.appendChild(p);
  p.addEventListener("mousedown", (e) => e.preventDefault()); // fokus tetap di trigger
  p.addEventListener("click", (e) => { const o = e.target.closest(".cselect-option"); if (o) csPick(+o.dataset.i); });
  p.addEventListener("mousemove", (e) => { const o = e.target.closest(".cselect-option"); if (o) csFocus(+o.dataset.i, false); });
  document.addEventListener("mousedown", (e) => {
    if (CS.active && !p.contains(e.target) && !CS.active.host.contains(e.target)) csClose();
  });
  addEventListener("resize", csPosition);
  addEventListener("scroll", (e) => { if (e.target !== p) csPosition(); }, true);
  return (CS.panel = p);
}

/* Posisi panel melayang (dipakai select & kalender):
   selalu di bawah anchor; ke atas hanya jika halaman terkunci (modal) dan ruang bawah sempit. */
function placePanel(p, anchor, { locked = false, maxH = 320, minW = 200, width = 0 } = {}) {
  const r = anchor.getBoundingClientRect(), gap = 8;
  const w = Math.min(width || Math.max(r.width, minW), innerWidth - 16);
  p.style.width = w + "px";
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + "px";
  p.style.maxHeight = "";
  const ph = Math.min(p.scrollHeight, maxH);
  const below = innerHeight - r.bottom - gap - 12;
  const flip = locked && below < Math.min(ph, 180) && r.top > below;
  const max = Math.max(140, Math.min(maxH, flip ? r.top - gap - 12 : below));
  p.style.maxHeight = max + "px";
  p.style.top = (flip ? r.top - gap - Math.min(ph, max) : r.bottom + gap) + "px";
  p.classList.toggle("is-up", flip);
}
/* Ruang di bawah kurang -> scroll halaman (atau isi modal, jika halaman terkunci)
   agar panel muat di bawah field */
function ensureRoomBelow(p, anchor, locked, maxH = 320) {
  const need = anchor.getBoundingClientRect().bottom + 8 + Math.min(p.scrollHeight, maxH) + 16 - innerHeight;
  if (need <= 0) return;
  const box = locked ? anchor.closest(".modal__dialog, .adm-drawer__body") : window;
  box?.scrollBy({ top: need, behavior: "smooth" });
}

function csPosition() {
  if (CS.active) placePanel(CS.panel, CS.active.anchor, { locked: CS.locked });
}

function csOpen(cs) {
  if (CS.active) csClose();
  if (DP.active) dpClose();
  const p = csPanel();
  p.innerHTML = [...cs.sel.options].map((o, i) => `
    <div class="cselect-option" role="option" id="cs-opt-${i}" data-i="${i}" aria-selected="${i === cs.sel.selectedIndex}"${o.disabled ? ' aria-disabled="true"' : ""}>
      <span>${o.text}</span>${icon("check")}
    </div>`).join("");
  CS.active = cs;
  cs.host.classList.add("is-open");
  cs.trigger.setAttribute("aria-expanded", "true");
  cs.trigger.setAttribute("aria-controls", p.id);
  CS.locked = document.body.style.overflow === "hidden";
  csPosition();
  ensureRoomBelow(p, cs.anchor, CS.locked);
  requestAnimationFrame(() => p.classList.add("is-open"));
  csFocus(Math.max(0, cs.sel.selectedIndex));
}

function csClose() {
  const cs = CS.active;
  if (!cs) return;
  CS.panel.classList.remove("is-open");
  cs.host.classList.remove("is-open");
  cs.trigger.setAttribute("aria-expanded", "false");
  cs.trigger.removeAttribute("aria-activedescendant");
  CS.active = null;
}

function csFocus(i, scroll = true) {
  const opts = $$(".cselect-option", CS.panel);
  if (!opts.length) return;
  CS.focus = (i + opts.length) % opts.length;
  opts.forEach((o, k) => o.classList.toggle("is-focus", k === CS.focus));
  CS.active?.trigger.setAttribute("aria-activedescendant", opts[CS.focus].id);
  if (scroll) opts[CS.focus].scrollIntoView({ block: "nearest" });
}

function csPick(i) {
  const cs = CS.active;
  if (!cs || cs.sel.options[i]?.disabled) return;
  if (cs.sel.selectedIndex !== i) {
    cs.sel.selectedIndex = i;
    cs.sel.dispatchEvent(new Event("input", { bubbles: true }));
    cs.sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  cs.update();
  csClose();
  cs.trigger.focus();
}

function csKey(e, cs) {
  const open = CS.active === cs;
  switch (e.key) {
    case "ArrowDown": case "ArrowUp":
      e.preventDefault();
      if (!open) csOpen(cs); else csFocus(CS.focus + (e.key === "ArrowDown" ? 1 : -1));
      break;
    case "Enter": case " ":
      e.preventDefault();
      if (open) csPick(CS.focus); else csOpen(cs);
      break;
    case "Escape": if (open) { e.preventDefault(); e.stopPropagation(); csClose(); } break;
    case "Tab": if (open) csClose(); break;
  }
}

function enhanceSelect(sel) {
  if (sel._cs) return;
  const field = sel.closest(".field-control");
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = field ? "cselect-trigger" : `${sel.className} cselect-box`;
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-expanded", "false");
  trigger.innerHTML = `<span class="cselect-value"></span>${field ? "" : icon("chevron")}`;
  sel.parentNode.insertBefore(trigger, sel);
  sel.classList.add("cselect-native");
  sel.tabIndex = -1;
  sel.setAttribute("aria-hidden", "true");

  const labelEl = sel.id ? document.querySelector(`label[for="${sel.id}"]`) : sel.closest(".input-group")?.querySelector("label");
  const labelText = (sel.getAttribute("aria-label") || labelEl?.textContent || "").replace("*", "").trim();
  const cs = {
    sel, trigger,
    anchor: field || trigger,
    host: field || trigger,
    update() {
      const t = sel.selectedOptions[0]?.text || "";
      trigger.querySelector(".cselect-value").textContent = t;
      trigger.setAttribute("aria-label", labelText ? `${labelText}: ${t}` : t);
    },
  };
  sel._cs = cs;
  cs.update();
  sel.addEventListener("change", cs.update);
  trigger.addEventListener("click", () => (CS.active === cs ? csClose() : csOpen(cs)));
  trigger.addEventListener("keydown", (e) => csKey(e, cs));
  labelEl?.addEventListener("click", (e) => { e.preventDefault(); trigger.focus(); });
}
const enhanceSelects = (root = document) => $$("select", root).forEach(enhanceSelect);

/* ---------- Custom date picker ----------
   - input[type=date] biasa  -> kalender 1 tanggal
   - input dengan data-range-end="idCheckout" -> kalender rentang (check-in/out)
   Input asli tetap ada (disembunyikan) & menerima event input/change. */
const DP = { panel: null, active: null, phase: "single", view: null, cursor: null, hover: null };
const MONTHS_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const WEEK_ID = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const pad2 = (n) => String(n).padStart(2, "0");
const toISO = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const parseISO = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const sameDay = (a, b) => a && b && a.getTime() === b.getTime();
const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const dayAdd = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const fmtShort = (d) => d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
const fmtDay = (d) => d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });

function dpPanel() {
  if (DP.panel) return DP.panel;
  const p = document.createElement("div");
  p.className = "cdate-panel";
  p.setAttribute("role", "dialog");
  p.setAttribute("aria-label", "Pilih tanggal");
  document.body.appendChild(p);
  p.addEventListener("mousedown", (e) => e.preventDefault()); // fokus tetap di trigger (keyboard tetap jalan)
  p.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b || b.disabled) return;
    const act = b.dataset.act;
    if (act === "prev" || act === "next") { DP.view = addMonths(DP.view, act === "prev" ? -1 : 1); dpRender(); }
    else if (act === "day") dpPick(parseISO(b.dataset.date));
    else if (act === "today") dpPick(today0());
    else if (act === "done") dpClose(true);
  });
  p.addEventListener("mouseover", (e) => {
    if (!DP.active?.range || DP.phase !== "end") return;
    const b = e.target.closest("[data-act='day']");
    DP.hover = b && !b.disabled ? parseISO(b.dataset.date) : null;
    dpPaint();
  });
  p.addEventListener("mouseleave", () => { if (DP.hover) { DP.hover = null; dpPaint(); } });
  document.addEventListener("mousedown", (e) => {
    if (DP.active && !p.contains(e.target) && !DP.active.host.contains(e.target)) dpClose();
  });
  addEventListener("resize", () => { if (DP.active) { dpRender(); dpPosition(); } });
  addEventListener("scroll", () => dpPosition(), true);
  return (DP.panel = p);
}

const dpMonthsCount = () => (DP.active?.range && innerWidth >= 720 ? 2 : 1);
const dpVal = (input) => parseISO(input?.value);

function dpMin() {
  const dp = DP.active;
  const base = parseISO(dp.start.min);
  if (DP.phase !== "end") return base;
  const s = dpVal(dp.start);
  const m = s ? dayAdd(s, 1) : base;
  const endMin = parseISO(dp.end.min);
  return endMin && m && endMin > m ? endMin : m;
}
function dpMax() { const dp = DP.active; return parseISO((DP.phase === "end" ? dp.end : dp.start).max); }
const dpDisabled = (d) => { const mn = dpMin(), mx = dpMax(); return (mn && d < mn) || (mx && d > mx); };

function dpPosition() {
  const dp = DP.active;
  if (!dp) return;
  placePanel(DP.panel, dp.anchorFor(DP.phase), { locked: DP.locked, maxH: 640, width: dpMonthsCount() === 2 ? 660 : 340 });
}

function dpRender() {
  const dp = DP.active, p = DP.panel;
  const n = dpMonthsCount(), t = today0();
  const mn = dpMin();
  const months = Array.from({ length: n }, (_, k) => addMonths(DP.view, k));
  const monthHtml = (m) => {
    const lead = (m.getDay() + 6) % 7; // minggu dimulai Senin
    const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    let cells = "";
    for (let i = 0; i < lead; i++) cells += `<span class="cdate-blank"></span>`;
    for (let d = 1; d <= days; d++) {
      const date = new Date(m.getFullYear(), m.getMonth(), d);
      cells += `<button type="button" class="cdate-day${sameDay(date, t) ? " is-today" : ""}" data-act="day" data-date="${toISO(date)}"
        aria-label="${date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}"${dpDisabled(date) ? " disabled" : ""}><span>${d}</span></button>`;
    }
    return `<div class="cdate-month">
      <div class="cdate-title">${MONTHS_ID[m.getMonth()]} ${m.getFullYear()}</div>
      <div class="cdate-week">${WEEK_ID.map((w) => `<span>${w}</span>`).join("")}</div>
      <div class="cdate-grid">${cells}</div>
    </div>`;
  };
  const prevDisabled = mn && addMonths(DP.view, -1) < monthStart(mn) && monthStart(DP.view) <= monthStart(mn);

  let foot;
  if (dp.range) {
    const s = dpVal(dp.start), e = dpVal(dp.end);
    const nights = s && e ? Math.round((e - s) / 86400000) : 0;
    foot = `
      <div class="cdate-summary">
        <div class="cdate-slot${DP.phase !== "end" ? " is-active" : ""}"><small>${dp.labels[0]}</small><strong>${s ? fmtDay(s) : "–"}</strong></div>
        <span class="cdate-arrow">${icon("arrow")}</span>
        <div class="cdate-slot${DP.phase === "end" ? " is-active" : ""}"><small>${dp.labels[1]}</small><strong>${e ? fmtDay(e) : "–"}</strong></div>
        ${nights && dp.start.dataset.count ? `<span class="badge">${nights} ${dp.start.dataset.count}</span>` : nights && !dp.start.dataset.labels ? `<span class="badge">${nights} malam</span>` : nights ? `<span class="badge">${nights + 1} hari</span>` : ""}
      </div>
      <button type="button" class="btn btn--primary btn--sm" data-act="done">Selesai</button>`;
  } else {
    const v = dpVal(dp.start);
    foot = `<span class="text-muted">${v ? fmtDay(v) : "Belum dipilih"}</span>
      <button type="button" class="cdate-link" data-act="today"${dpDisabled(t) ? " disabled" : ""}>Hari ini</button>`;
  }

  p.innerHTML = `
    <button type="button" class="cdate-nav cdate-nav--prev" data-act="prev" aria-label="Bulan sebelumnya"${prevDisabled ? " disabled" : ""}>${icon("chevron")}</button>
    <button type="button" class="cdate-nav cdate-nav--next" data-act="next" aria-label="Bulan berikutnya">${icon("chevron")}</button>
    ${dp.range ? `<div class="cdate-hint">${DP.phase === "end" ? `Pilih tanggal ${dp.labels[1].toLowerCase()}` : `Pilih tanggal ${dp.labels[0].toLowerCase()}`}</div>` : ""}
    <div class="cdate-months" style="--n:${n}">${months.map(monthHtml).join("")}</div>
    <div class="cdate-foot">${foot}</div>`;
  dpPaint();
}

function dpPaint() {
  const dp = DP.active;
  if (!dp) return;
  let s, e;
  if (dp.range) {
    s = dpVal(dp.start);
    e = DP.phase === "end" && DP.hover ? DP.hover : dpVal(dp.end);
  } else s = dpVal(dp.start);
  $$(".cdate-day", DP.panel).forEach((b) => {
    const d = parseISO(b.dataset.date);
    const isS = sameDay(d, s), isE = dp.range && sameDay(d, e);
    const inR = dp.range && s && e && d > s && d < e;
    b.classList.toggle("is-start", dp.range && isS);
    b.classList.toggle("is-end", isE);
    b.classList.toggle("is-selected", !dp.range && isS);
    b.classList.toggle("in-range", !!inR);
    b.classList.toggle("has-range", !!(dp.range && s && e && e > s && (isS || isE)));
    b.classList.toggle("is-preview", !!(DP.hover && (inR || isE)));
    b.classList.toggle("is-cursor", sameDay(d, DP.cursor));
    b.setAttribute("aria-pressed", String(isS || isE));
  });
}

function dpSet(input, d) {
  input.value = toISO(d);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function dpPick(d) {
  const dp = DP.active;
  if (!dp || !d || dpDisabled(d)) return;
  if (!dp.range) { dpSet(dp.start, d); dp.update(); dpClose(true); return; }
  if (DP.phase === "start") {
    dpSet(dp.start, d);
    const e = dpVal(dp.end);
    if (!e || e <= d) dpSet(dp.end, dayAdd(d, 1));
    DP.phase = "end";
    DP.cursor = dayAdd(d, 1);
  } else {
    dpSet(dp.end, d);
    dp.update();
    dpClose(true);
    return;
  }
  DP.hover = null;
  dp.update();
  dpRender();
  dpPosition();
}

function dpOpen(dp, phase) {
  if (CS.active) csClose();
  if (DP.active) dpClose();
  const p = dpPanel();
  DP.active = dp;
  DP.phase = dp.range ? phase : "single";
  DP.hover = null;
  const sel = (DP.phase === "end" ? dpVal(dp.end) : null) || dpVal(dp.start) || dpMin() || today0();
  DP.cursor = sel;
  DP.view = monthStart(DP.phase === "end" && dpMonthsCount() === 2 && dpVal(dp.start) ? dpVal(dp.start) : sel);
  DP.locked = document.body.style.overflow === "hidden";
  dp.setOpen(true);
  dpRender();
  dpPosition();
  ensureRoomBelow(p, dp.anchorFor(DP.phase), DP.locked, 640);
  requestAnimationFrame(() => p.classList.add("is-open"));
}

function dpClose(refocus = false) {
  const dp = DP.active;
  if (!dp) return;
  DP.panel.classList.remove("is-open");
  dp.setOpen(false);
  DP.active = null;
  if (refocus) dp.tStart.focus();
}

function dpKey(e, dp, phase) {
  const open = DP.active === dp;
  if (!open) {
    if (["Enter", " ", "ArrowDown"].includes(e.key)) { e.preventDefault(); dpOpen(dp, phase); }
    return;
  }
  const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
  if (move) {
    e.preventDefault();
    DP.cursor = dayAdd(DP.cursor, move);
  } else if (e.key === "PageUp" || e.key === "PageDown") {
    e.preventDefault();
    DP.cursor = new Date(DP.cursor.getFullYear(), DP.cursor.getMonth() + (e.key === "PageUp" ? -1 : 1), DP.cursor.getDate());
  } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); dpPick(DP.cursor); return; }
  else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); dpClose(); return; }
  else if (e.key === "Tab") { dpClose(); return; }
  else return;
  const last = addMonths(DP.view, dpMonthsCount() - 1);
  if (DP.cursor < DP.view) DP.view = monthStart(DP.cursor);
  else if (DP.cursor >= addMonths(last, 1)) DP.view = addMonths(monthStart(DP.cursor), -(dpMonthsCount() - 1));
  dpRender();
}

function enhanceDate(input) {
  if (input._dp || input.dataset.rangeRole === "end") return;
  // Default: tidak bisa pilih tanggal lampau (bisa digeser dengan data-min-offset="3" -> H+3)
  if (!input.min) input.min = toISO(dayAdd(today0(), +(input.dataset.minOffset || 0)));
  const end = input.dataset.rangeEnd ? document.getElementById(input.dataset.rangeEnd) : null;
  if (end) end.dataset.rangeRole = "end";
  const field = input.closest(".field-control");

  const makeTrigger = (inp) => {
    const t = document.createElement("button");
    t.type = "button";
    t.className = field ? "cdate-trigger" : `${inp.className} cdate-box`;
    t.setAttribute("aria-haspopup", "dialog");
    t.setAttribute("aria-expanded", "false");
    t.innerHTML = `<span class="cdate-value"></span>${field ? "" : icon("calendar")}`;
    inp.parentNode.insertBefore(t, inp);
    inp.classList.add("cselect-native");
    inp.tabIndex = -1;
    inp.setAttribute("aria-hidden", "true");
    const lab = (inp.id && document.querySelector(`label[for="${inp.id}"]`)) || (field ? null : inp.closest(".input-group")?.querySelector("label")) || null;
    lab?.addEventListener("click", (e) => { e.preventDefault(); t.focus(); });
    return t;
  };
  const tStart = makeTrigger(input);
  const tEnd = end ? makeTrigger(end) : null;
  const labelOf = (inp, fb) => ((inp.id && document.querySelector(`label[for="${inp.id}"]`)?.textContent) || inp.getAttribute("aria-label") || fb).replace("*", "").trim();

  const dp = {
    start: input, end, range: !!end, tStart, tEnd,
    labels: input.dataset.labels ? input.dataset.labels.split(",") : [end ? "Check-in" : labelOf(input, "Tanggal"), "Check-out"],
    host: field || { contains: (el) => tStart.contains(el) || !!tEnd?.contains(el) },
    anchorFor: (phase) => field || (phase === "end" ? tEnd : tStart),
    setOpen(open) {
      (field ? [field] : [tStart, tEnd].filter(Boolean)).forEach((el) => el.classList.toggle("is-open", open && (field || el === (DP.phase === "end" ? tEnd : tStart))));
      [tStart, tEnd].filter(Boolean).forEach((t) => {
        const active = open && t === (DP.phase === "end" ? tEnd : tStart);
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-expanded", String(open));
      });
    },
    update() {
      [[input, tStart], [end, tEnd]].forEach(([inp, t]) => {
        if (!inp) return;
        const v = dpVal(inp);
        t.querySelector(".cdate-value").textContent = v ? fmtShort(v) : "Pilih tanggal";
        t.classList.toggle("is-empty", !v);
      });
      if (DP.active === dp) dp.setOpen(true);
    },
  };
  input._dp = dp;
  if (end) end._dp = dp;
  dp.update();
  [input, end].filter(Boolean).forEach((inp) => inp.addEventListener("change", () => dp.update()));
  tStart.addEventListener("click", () => (DP.active === dp && DP.phase !== "end" ? dpClose() : dpOpen(dp, "start")));
  tStart.addEventListener("keydown", (e) => dpKey(e, dp, "start"));
  if (tEnd) {
    tEnd.addEventListener("click", () => (DP.active === dp && DP.phase === "end" ? dpClose() : dpOpen(dp, "end")));
    tEnd.addEventListener("keydown", (e) => dpKey(e, dp, "end"));
  }
}
const enhanceDates = (root = document) => $$("input[type='date']", root).forEach(enhanceDate);

/* ---------- Fallback gambar placeholder ---------- */
const IMG_FALLBACK = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#dcedde"/><path d="M150 190l40-50 30 35 20-22 40 37z" fill="#b9dbbd"/><circle cx="250" cy="115" r="16" fill="#b9dbbd"/></svg>');
document.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName === "IMG" && img.src !== IMG_FALLBACK) img.src = IMG_FALLBACK;
}, true);

/* ==========================================================================
   Konten Website (CMS ringan)
   Admin bisa mengubah WORDING & GAMBAR halaman, serta daftar partner.
   - Teks & gambar statis di <main> diberi kunci otomatis (urutan di halaman).
   - Override disimpan { o: teks/gambar asli, v: nilai baru }. Override hanya
     dipakai bila "o" masih cocok, jadi aman kalau HTML halaman berubah.
   - Mode edit (?cms=edit) hanya aktif di dalam iframe Panel Admin.
   Produksi: simpan ke database & upload gambar ke storage, bukan localStorage.
   ========================================================================== */
const CMS_KEY = "grh_cms";
const PARTNER_KEY = "grh_partners";
const CMS_SKIP = "form, select, textarea, .marquee, iframe, script, template, [data-config], [data-cms-skip], .quote__stars";
const CMS_INLINE_OK = new Set(["I", "SVG", "BR"]);
const cmsEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function getCMS() {
  try { const d = JSON.parse(localStorage.getItem(CMS_KEY)) || {}; return { text: d.text || {}, img: d.img || {} }; }
  catch { return { text: {}, img: {} }; }
}
function setCMS(d) { localStorage.setItem(CMS_KEY, JSON.stringify(d)); }

const DEFAULT_PARTNERS = ["Partner One", "Lorem Travel", "Ipsum Bank", "Dolor OTA", "Sit Corp", "Amet Group", "Consectetur"]
  .map((name, i) => ({ id: "p" + (i + 1), name, logo: "", url: "", show: true }));
function getPartners() {
  try { const d = JSON.parse(localStorage.getItem(PARTNER_KEY)); if (Array.isArray(d)) return d; } catch {}
  return DEFAULT_PARTNERS.map((p) => ({ ...p }));
}
function setPartners(list) { localStorage.setItem(PARTNER_KEY, JSON.stringify(list)); }

/* --- Kunci teks & gambar --- */
const cmsTextNodes = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
function cmsIndex() {
  const main = document.querySelector("main");
  if (!main) return { texts: [], imgs: [] };
  const texts = [], imgs = [];
  main.querySelectorAll("*").forEach((el) => {
    if (el.closest(CMS_SKIP)) return;
    if (el.tagName === "IMG" || (el.style && el.style.backgroundImage)) {
      el.dataset.cmsImg = "i" + imgs.length;
      el._cmsOrig = el.tagName === "IMG" ? el.getAttribute("src") : el.style.backgroundImage;
      imgs.push(el);
      return;
    }
    if (!cmsTextNodes(el).length) return;
    if ([...el.children].some((c) => !CMS_INLINE_OK.has(c.tagName.toUpperCase()))) return;
    el.dataset.cms = "t" + texts.length;
    el._cmsOrig = cmsGetText(el);
    texts.push(el);
  });
  return { texts, imgs };
}
// Bagian teks elemen: text node langsung, atau <span.cms-seg> saat mode edit (elemen ber-ikon / <br>)
function cmsParts(el) {
  const segs = [...el.children].filter((c) => c.classList.contains("cms-seg"));
  return segs.length ? segs : cmsTextNodes(el);
}
const cmsGetText = (el) => cmsParts(el).map((n) => n.textContent.trim().replace(/\s+/g, " ")).join("\n");
const cmsEmpty = (el) => !cmsGetText(el).replace(/\n/g, "").trim();
function cmsSetText(el, val) {
  const parts = cmsParts(el), vals = String(val).split("\n");
  if (!parts.length) { el.append(val); return; }
  parts.forEach((n, i) => {
    const v = i === parts.length - 1 ? vals.slice(i).join(" ") : vals[i] ?? "";
    if (n.nodeType === 1) { n.textContent = v; return; }
    const lead = n.textContent.match(/^\s*/)[0], trail = n.textContent.match(/\s*$/)[0];
    n.textContent = lead + v + (v ? trail : "");
  });
}
// Mode edit: bungkus teks di elemen ber-ikon agar ikon tidak ikut terhapus
function cmsWrap(el) {
  if (!el.children.length) return [el];
  return cmsTextNodes(el).map((n) => {
    const t = n.textContent, lead = t.match(/^\s*/)[0], trail = t.match(/\s*$/)[0];
    const seg = Object.assign(document.createElement("span"), { className: "cms-seg", textContent: t.trim() });
    n.replaceWith(...[lead && document.createTextNode(lead), seg, trail && document.createTextNode(trail)].filter(Boolean));
    return seg;
  });
}
function cmsSetImg(el, url) {
  if (el.tagName === "IMG") { el.removeAttribute("srcset"); el.setAttribute("src", url); }
  else el.style.backgroundImage = url.startsWith("url(") ? url : `url("${url}")`;
}

const CMS_PAGE = document.body?.dataset.page || "";
const CMS = { texts: [], imgs: [], ready: false };
function applyCMS() {
  if (!CMS_PAGE || CMS_PAGE === "admin") return;
  Object.assign(CMS, cmsIndex(), { ready: true });
  const d = getCMS(), t = d.text[CMS_PAGE] || {}, im = d.img[CMS_PAGE] || {};
  CMS.texts.forEach((el) => { const o = t[el.dataset.cms]; if (o && o.o === el._cmsOrig) cmsSetText(el, o.v); });
  CMS.imgs.forEach((el) => { const o = im[el.dataset.cmsImg]; if (o && o.o === el._cmsOrig) cmsSetImg(el, o.v); });
}

/* --- Partner (Beranda) --- */
// Markup jalur marquee partner (dipakai website & pratinjau di Panel Admin)
function partnerTrackHtml(list) {
  if (!list.length) return "";
  let half = [...list];
  while (half.length < 7) half = half.concat(list); // jalur cukup panjang agar marquee mulus
  const item = (p, dup) => {
    const inner = p.logo ? `<img src="${cmsEsc(p.logo)}" alt="${cmsEsc(p.name)}" loading="lazy">` : `<i></i>${cmsEsc(p.name)}`;
    const attrs = `class="partner${p.logo ? " partner--logo" : ""}" title="${cmsEsc(p.name)}"${dup ? ' aria-hidden="true" tabindex="-1"' : ""}`;
    return p.url ? `<a ${attrs} href="${cmsEsc(p.url)}" target="_blank" rel="noopener">${inner}</a>` : `<div ${attrs}>${inner}</div>`;
  };
  return half.map((p, i) => item(p, i >= list.length)).join("") + half.map((p) => item(p, true)).join("");
}
const visiblePartners = () => getPartners().filter((p) => p.show !== false && p.name);
function renderPartners() {
  const track = document.getElementById("partnerTrack");
  if (!track) return;
  const list = visiblePartners();
  const sec = document.getElementById("partner");
  if (sec) sec.hidden = !list.length;
  track.innerHTML = partnerTrackHtml(list);
}
addEventListener("storage", (e) => { if (e.key === PARTNER_KEY) renderPartners(); });

/* --- Mode edit (di dalam iframe Panel Admin) --- */
const CMS_EDIT = new URLSearchParams(location.search).get("cms") === "edit" && window.parent !== window;
async function cmsCompress(file, max = 1600, q = 0.82) {
  const src = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(file); });
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}

function initCMSEdit() {
  if (!CMS_EDIT || !CMS.ready) return;
  const post = (m) => parent.postMessage({ src: "grh-cms", ...m }, "*");
  if (!Auth.isAdmin()) { post({ type: "denied" }); return; }
  document.documentElement.classList.add("cms-edit");
  const draft = { text: {}, img: {} }; // perubahan belum disimpan
  const saved = getCMS();
  const sT = saved.text[CMS_PAGE] || {}, sI = saved.img[CMS_PAGE] || {};
  const current = (k, kind) => (kind === "t" ? (k in draft.text ? draft.text[k] : sT[k]?.v) : k in draft.img ? draft.img[k] : sI[k]?.v);
  const changed = (el) => el.dataset.cms ? cmsGetText(el) !== el._cmsOrig : (current(el.dataset.cmsImg, "i") ?? el._cmsOrig) !== el._cmsOrig;
  const dirty = () => Object.keys(draft.text).length + Object.keys(draft.img).length;
  const report = () => post({ type: "state", dirty: dirty(), edited: CMS.texts.filter(changed).length + CMS.imgs.filter(changed).length, texts: CMS.texts.length, imgs: CMS.imgs.length });

  // Teks: edit langsung di halaman
  CMS.texts.forEach((el) => {
    el.classList.add("cms-t");
    cmsWrap(el).forEach((t) => { t.setAttribute("contenteditable", "plaintext-only"); t.spellcheck = false; });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); document.activeElement.blur(); } if (e.key === "Escape") { cmsSetText(el, current(el.dataset.cms, "t") ?? el._cmsOrig); draft.text[el.dataset.cms] = cmsGetText(el); report(); document.activeElement.blur(); } });
    el.addEventListener("input", () => { draft.text[el.dataset.cms] = cmsGetText(el); el.classList.toggle("cms-changed", changed(el)); bar.show(el); report(); });
    el.addEventListener("focusout", () => {
      if (cmsEmpty(el)) { cmsSetText(el, el._cmsOrig); draft.text[el.dataset.cms] = el._cmsOrig; toast("Teks tidak boleh kosong — dikembalikan ke teks asli"); report(); }
      el.classList.toggle("cms-changed", changed(el));
    });
    el.classList.toggle("cms-changed", changed(el));
  });
  CMS.imgs.forEach((el) => el.classList.toggle("cms-changed", changed(el)));

  // Toolbar melayang
  const ui = document.createElement("div");
  ui.className = "cms-bar"; ui.hidden = true;
  document.body.appendChild(ui);
  const file = Object.assign(document.createElement("input"), { type: "file", accept: "image/*", hidden: true });
  document.body.appendChild(file);
  const bar = {
    el: null,
    show(el) {
      this.el = el;
      const isImg = !!el.dataset.cmsImg;
      ui.innerHTML = `<span class="cms-bar__kind">${isImg ? "Gambar" : "Teks"}</span>`
        + (isImg ? `<button type="button" data-cms-act="img">Ganti gambar</button>` : "")
        + (changed(el) ? `<button type="button" data-cms-act="reset">Kembalikan asli</button>` : "");
      ui.hidden = false;
      const r = el.getBoundingClientRect();
      const top = isImg ? Math.max(8, r.top + 10) : r.top - ui.offsetHeight - 6 < 4 ? r.bottom + 6 : r.top - ui.offsetHeight - 6;
      ui.style.top = top + scrollY + "px";
      ui.style.left = Math.max(8, Math.min(innerWidth - ui.offsetWidth - 8, isImg ? r.left + 10 : r.right - ui.offsetWidth)) + scrollX + "px"; // teks: rata kanan agar tidak menutupi label di atasnya
    },
    hide() { if (document.activeElement?.closest?.("[data-cms]")) return; ui.hidden = true; this.el = null; },
  };
  document.addEventListener("focusin", (e) => { const t = e.target.closest?.("[data-cms]"); if (t) bar.show(t); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!ui.matches(":hover")) bar.hide(); }, 120));
  document.addEventListener("mouseover", (e) => {
    if (e.target.closest(".cms-bar")) return;
    const im = e.target.closest("[data-cms-img]");
    if (im) bar.show(im);
    else if (bar.el?.dataset.cmsImg) bar.hide();
  });
  addEventListener("scroll", () => { if (bar.el && !ui.hidden) bar.show(bar.el); }, { passive: true });
  ui.addEventListener("mousedown", (e) => e.preventDefault()); // jangan hilangkan fokus teks
  ui.addEventListener("click", (e) => {
    const act = e.target.closest("[data-cms-act]")?.dataset.cmsAct, el = bar.el;
    if (!act || !el) return;
    if (act === "img") { file._target = el; file.value = ""; file.click(); }
    if (act === "reset") {
      if (el.dataset.cms) { cmsSetText(el, el._cmsOrig); draft.text[el.dataset.cms] = el._cmsOrig; }
      else { cmsSetImg(el, el._cmsOrig); draft.img[el.dataset.cmsImg] = el._cmsOrig; }
      el.classList.toggle("cms-changed", changed(el)); bar.show(el); report();
    }
  });
  file.addEventListener("change", async () => {
    const f = file.files[0], el = file._target;
    if (!f || !el) return;
    if (!f.type.startsWith("image/")) return toast("File harus berupa gambar (JPG / PNG / WebP)");
    if (f.size > 10 * 1024 * 1024) return toast("Ukuran gambar maksimal 10 MB");
    try {
      const url = await cmsCompress(f);
      cmsSetImg(el, url); draft.img[el.dataset.cmsImg] = url;
      el.classList.toggle("cms-changed", changed(el)); bar.show(el); report();
    } catch { toast("Gambar tidak bisa dibaca"); }
  });

  // Matikan navigasi, form & modal selama mengedit
  const block = (e) => {
    if (e.target.closest?.(".cms-bar")) return;
    if (e.target.closest?.(".marquee")) { e.preventDefault(); e.stopPropagation(); post({ type: "partners" }); return; }
    if (e.target.closest?.("[data-cms]")) { e.preventDefault(); return; } // tetap bisa diketik
    if (e.target.closest?.("a, button, [data-room-detail], label, .chip, .tab, summary")) { e.preventDefault(); e.stopPropagation(); }
  };
  document.addEventListener("click", block, true);
  document.addEventListener("submit", (e) => e.preventDefault(), true);

  // Perintah dari Panel Admin
  addEventListener("message", (e) => {
    if (e.source !== parent || e.data?.src !== "grh-cms") return;
    if (e.data.type === "save") {
      const d = getCMS();
      const t = (d.text[CMS_PAGE] ||= {}), im = (d.img[CMS_PAGE] ||= {});
      CMS.texts.forEach((el) => { const k = el.dataset.cms; if (!(k in draft.text)) return; const v = draft.text[k]; if (v === el._cmsOrig) delete t[k]; else t[k] = { o: el._cmsOrig, v }; });
      CMS.imgs.forEach((el) => { const k = el.dataset.cmsImg; if (!(k in draft.img)) return; const v = draft.img[k]; if (v === el._cmsOrig) delete im[k]; else im[k] = { o: el._cmsOrig, v }; });
      try { setCMS(d); } catch { post({ type: "error", msg: "Penyimpanan browser penuh. Gunakan gambar yang lebih kecil." }); return; }
      Object.keys(draft.text).forEach((k) => delete draft.text[k]);
      Object.keys(draft.img).forEach((k) => delete draft.img[k]);
      Object.assign(sT, d.text[CMS_PAGE]); Object.keys(sT).forEach((k) => { if (!d.text[CMS_PAGE][k]) delete sT[k]; });
      Object.assign(sI, d.img[CMS_PAGE]); Object.keys(sI).forEach((k) => { if (!d.img[CMS_PAGE][k]) delete sI[k]; });
      post({ type: "saved" }); report();
    }
  });
  report();
}
applyCMS(); // sebelum JS halaman merender konten dinamis

/* ---------- Boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  renderHeader();
  renderFooter();
  renderAuthModal();
  renderAccount();
  renderPartners();
  document.dispatchEvent(new Event("layout:ready"));
  renderIcons();
  initReveal();
  initTabs();
  initFilters();
  // Pesan singkat dari halaman sebelumnya (mis. setelah keluar dari Panel Admin)
  const flash = sessionStorage.getItem("grh_flash");
  if (flash) { sessionStorage.removeItem("grh_flash"); setTimeout(() => toast(flash), 300); }
  initCopy();
  initBooking();
  initWaForms();
  enhanceSelects();
  enhanceDates();
  initCMSEdit();
});
