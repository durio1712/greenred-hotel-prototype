/* =========================================================
   GreenRed Hotel — Panel Admin: Dashboard & Reservasi
   Alur: semua reservasi masuk via WhatsApp. Komunikasi & pembayaran
   dilakukan di WhatsApp, lalu admin memperbarui status MANUAL di sini.
   (Prototype: data di localStorage — di produksi pakai API/database.)
   ========================================================= */
const PAGE = 20; // jumlah baris yang dimuat per scroll
const ADM = { limit: PAGE, dateBy: "stay", dateFrom: "", dateTo: "", view: "dashboard", filter: "all", q: "", sort: "new", type: "all", open: null, form: null, roomDate: null, roomType: "all", roomView: "board", calDays: 14, unitDate: null, unitTab: "info", unitMonth: null, maintEdit: null, maintErr: "", maintForm: false, unitSched: "list" };
const TABS = [
  ["all", "Semua", (r) => r.status !== "done"], // order selesai hanya tampil di tab Selesai
  ["pending", "Perlu Konfirmasi", (r) => r.status === "pending"],
  ["awaiting_payment", "Menunggu Bayar", (r) => r.status === "awaiting_payment"],
  ["paid", "Pembayaran Terkonfirmasi", (r) => r.status === "paid"],
  ["checked_in", "Check In", (r) => r.status === "checked_in"],
  ["done", "Selesai", (r) => r.status === "done"],
  ["cancel", "Batal & Refund", (r) => RES_STATUS[r.status].group === "cancel"],
];
const VIEWS = { dashboard: "Dashboard", reservasi: "Hotel Order", kamar: "Manajemen Kamar", "kamar-harga": "Kamar & Harga", website: "Tampilan Website" };

/* ---------- Nomor kamar & okupansi ---------- */
const HOLD = ["pending", "awaiting_payment", "paid", "checked_in"]; // status yang "memegang" nomor kamar
const todayISO = () => toISO(today0());
const overlaps = (a, b) => a.checkin < b.checkout && b.checkin < a.checkout;
const unitConflict = (no, span, exceptCode, list = getReservations()) =>
  list.find((r) => r.code !== exceptCode && HOLD.includes(r.status) && (r.units || []).includes(no) && overlaps(r, span));
const freeUnits = (roomId, span, exceptCode, list = getReservations()) =>
  (ROOM_UNITS[roomId]?.nos || []).filter((no) => !maintHit(no, span) && !unitConflict(no, span, exceptCode, list));
const ASSIGNABLE = ["pending", "awaiting_payment", "paid", "checked_in"]; // nomor kamar bisa diatur sejak order masuk
const needsUnits = (r) => ASSIGNABLE.includes(r.status) && (r.units || []).length < r.rooms;
const shortDate = (iso) => { const d = parseISO(iso); return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const UNIT_LABEL = { occupied: "Terisi", reserved: "Dipesan", available: "Tersedia", maint: "Perbaikan" };

/* Status satu nomor kamar pada tanggal d */
function unitState(no, d, list) {
  const t = todayISO();
  const hit = list.filter((r) => HOLD.includes(r.status) && (r.units || []).includes(no));
  const occ = hit.find((r) => r.status === "checked_in" && r.checkin <= d && (d < r.checkout || d === t));
  if (occ) return { state: "occupied", r: occ, sub: occ.checkout <= d ? "Check-out hari ini" : `s/d ${shortDate(occ.checkout)}` };
  const m = maintLabel(maintOn(no, d));
  if (m) return { state: "maint", sub: m };
  const res = hit.find((r) => r.status !== "checked_in" && r.checkin <= d && d < r.checkout);
  if (res) return { state: "reserved", r: res, sub: res.checkin === d ? "Tiba hari ini" : `${shortDate(res.checkin)} – ${shortDate(res.checkout)}` };
  const next = hit.filter((r) => r.checkin > d).sort((a, b) => a.checkin.localeCompare(b.checkin))[0];
  return { state: "available", sub: next ? `Dipesan mulai ${shortDate(next.checkin)}` : "Siap dijual" };
}
function occupancy(d, list, type = "all") {
  const units = allUnits().filter((u) => type === "all" || u.roomId === type).map((u) => ({ ...u, ...unitState(u.no, d, list) }));
  const c = { occupied: 0, reserved: 0, available: 0, maint: 0 };
  units.forEach((u) => c[u.state]++);
  return { units, c, total: units.length };
}

/* ---------- Bukti pembayaran (lampiran) ----------
   Prototype: file disimpan sebagai data URL di localStorage (gambar dikompres).
   Produksi: upload ke storage server / S3, simpan URL-nya saja. */
const PROOF_MAX = 5 * 1024 * 1024;     // batas file asli 5 MB
const PDF_MAX = 1.5 * 1024 * 1024;     // PDF disimpan apa adanya (prototype)
const fmtSize = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB");
const readAsDataURL = (file) => new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(file); });
async function compressImage(file, max = 1400, q = 0.8) {
  const src = await readAsDataURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", q);
}
async function takeProof(file, form) {
  const box = $("[data-proof-box]", form);
  const say = (m) => { const e = $(".auth__error", form); e.textContent = m; e.hidden = false; };
  if (!file) return;
  const isImg = /^image\//.test(file.type), isPdf = file.type === "application/pdf";
  if (!isImg && !isPdf) return say("Format bukti harus JPG, PNG, atau PDF.");
  if (file.size > PROOF_MAX) return say("Ukuran file maksimal 5 MB.");
  if (isPdf && file.size > PDF_MAX) return say("Untuk prototype, PDF maksimal 1,5 MB. Gunakan foto/screenshot bukti transfer.");
  $(".auth__error", form).hidden = true;
  box.classList.add("is-loading");
  try {
    const data = isImg ? await compressImage(file) : await readAsDataURL(file);
    ADM.proof = { name: file.name, type: isImg ? "image/jpeg" : file.type, size: Math.round((data.length * 3) / 4), origSize: file.size, data, at: new Date().toISOString() };
    renderProofBox(form);
  } catch { say("File tidak bisa dibaca. Coba file lain."); }
  box.classList.remove("is-loading");
}
function renderProofBox(form) {
  const box = $("[data-proof-box]", form), p = ADM.proof;
  box.classList.toggle("has-file", !!p);
  $(".proof-drop__file", box).innerHTML = p ? `
    ${p.type.startsWith("image/") ? `<img src="${p.data}" alt="Pratinjau bukti">` : `<span class="proof-pdf">${icon("file")}PDF</span>`}
    <div><strong>${esc(p.name)}</strong><span>${fmtSize(p.origSize)}${p.type.startsWith("image/") ? ` → dikompres ${fmtSize(p.size)}` : ""}</span></div>
    <button type="button" class="linkbtn" data-proof-change>Ganti</button>
    <button type="button" class="linkbtn is-red" data-proof-remove>Hapus</button>` : "";
}
const proofHtml = (r) => {
  const p = r.payment?.proof;
  if (!p) return `<small>Tidak ada lampiran</small>`;
  return `<button type="button" class="proof-thumb" data-proof-view="${r.code}">
    ${p.type.startsWith("image/") ? `<img src="${p.data}" alt="Bukti pembayaran">` : `<span class="proof-pdf">${icon("file")}PDF</span>`}
    <span><b>${esc(p.name)}</b><small>${fmtSize(p.size)} · klik untuk lihat</small></span></button>`;
};
function viewProof(code) {
  const p = getReservations().find((x) => x.code === code)?.payment?.proof;
  if (!p) return;
  if (!p.type.startsWith("image/")) {   // PDF: buka lewat blob URL (data URL tidak bisa dibuka langsung di tab baru)
    const bin = atob(p.data.split(",")[1]), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    window.open(URL.createObjectURL(new Blob([u8], { type: p.type })), "_blank");
    return;
  }
  const lb = document.createElement("div");
  lb.className = "proof-lb";
  lb.innerHTML = `<div class="proof-lb__bar"><strong>${esc(p.name)}</strong><span>${code} · ${fmtSize(p.size)}</span>
      <a class="btn btn--outline btn--sm" href="${p.data}" download="bukti-${code}.jpg">Unduh</a>
      <button type="button" class="adm-drawer__close" data-proof-close aria-label="Tutup">${icon("close")}</button></div>
    <img src="${p.data}" alt="Bukti pembayaran ${code}">`;
  lb.addEventListener("click", (e) => { if (e.target === lb || e.target.closest("[data-proof-close]")) lb.remove(); });
  document.body.appendChild(lb);
}

/* Kartu info nomor kamar yang ditempatkan di sebuah reservasi */
function unitCards(r) {
  const room = roomOf(r);
  const stay = r.status === "checked_in" ? ["occupied", "Terisi"] : ASSIGNABLE.includes(r.status) || HOLD.includes(r.status) ? ["reserved", "Dipesan"] : null;
  return `<div class="unit-cards">${r.units.map((no) => `
    <div class="unit-card">
      <div class="unit-card__no"><small>Kamar</small><b>${no}</b></div>
      <div class="unit-card__info">
        <div class="unit-card__top"><strong>${esc(room.name)}</strong>${stay ? `<span class="spill spill--u-${stay[0]}"><i></i>${stay[1]}</span>` : ""}</div>
        <span>Lantai ${ROOM_UNITS[r.roomId]?.floor ?? "-"} · ${esc(room.bed)} · ${room.size} m² · maks. ${room.guest} tamu</span>
        <span>${shortDate(r.checkin)} – ${shortDate(r.checkout)} · ${r.nights} malam${maintHit(no, r) ? ` · <b class="t-warn">Perbaikan: ${esc(maintLabel(maintHit(no, r)))}</b>` : ""}</span>
        <div class="unit-card__amen">${room.amen.slice(0, 4).map((a) => `<em>${esc(a)}</em>`).join("")}${room.amen.length > 4 ? `<em>+${room.amen.length - 4}</em>` : ""}</div>
      </div>
    </div>`).join("")}</div>`;
}

/* Pilihan nomor kamar (checkbox) untuk sebuah reservasi */
function unitPicker(r, selected) {
  const list = getReservations();
  const jobs = getMaintJobs();
  const opts = ROOM_UNITS[r.roomId].nos.map((no) => ({ no, c: unitConflict(no, r, r.code, list), m: maintLabel(maintHit(no, r, jobs)) }));
  const free = opts.filter((o) => !o.c && !o.m).length;
  const optHtml = (cur) => `<option value="">Pilih nomor kamar</option>` + opts.map((o) => `<option value="${o.no}"${cur === o.no ? " selected" : ""}${o.c || o.m ? " disabled" : ""}>Kamar ${o.no} — ${
    o.c ? `Terisi (${esc(firstName(o.c.name))}, ${shortDate(o.c.checkin)}–${shortDate(o.c.checkout)})` : o.m ? `Perbaikan (${esc(o.m)})` : "Tersedia"}</option>`).join("");
  return `<div class="avail-box${free < r.rooms ? " is-short" : ""}">
      <b>${free} dari ${opts.length} kamar ${esc(r.room)} tersedia</b>
      <span>untuk ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)} (${r.nights} malam)${free < r.rooms ? ` · butuh ${r.rooms} kamar` : ""}</span>
    </div>
    <div class="form-grid">${Array.from({ length: r.rooms }, (_, i) => `
      <div class="input-group${r.rooms === 1 ? " full" : ""}"><label>${r.rooms > 1 ? `Kamar ${i + 1}` : "Nomor kamar"}</label>
        <select class="select" name="units">${optHtml(selected[i])}</select></div>`).join("")}
    </div>
    ${free ? `<button type="button" class="linkbtn" data-auto-units="${r.rooms}">Pilih otomatis kamar tersedia</button>` : ""}`;
}
const PAY_METHODS = ["Transfer BCA", "Transfer BRI", "Transfer Mandiri", "QRIS", "Tunai di Hotel"];
const REFUND_METHODS = ["Transfer BCA", "Transfer BRI", "Transfer Mandiri", "Transfer bank lain", "Tunai"];
const CANCEL_REASONS = ["Permintaan tamu", "Tidak ada pembayaran", "Kamar tidak tersedia", "Duplikat / salah input", "Lainnya"];
const NEED_ACTION = ["pending", "awaiting_payment", "refund_pending"];
const STEPS = ["Konfirmasi", "Pembayaran", "Pembayaran Terkonfirmasi", "Check In", "Selesai"];
const CAN_CHANGE = ["pending", "awaiting_payment", "paid"]; // boleh reschedule / batal (sebelum check-in)

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmtDT = (iso) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const roomOf = (r) => ROOMS.find((x) => x.id === r.roomId) || ROOMS[0];
const badge = (st) => `<span class="spill spill--${st}"><i></i>${RES_STATUS[st].label}</span>`;
const adminName = () => Auth.current()?.name || "Admin";
const addLog = (r, action, note = "") => { r.log = [...(r.log || []), { at: new Date().toISOString(), action, note, by: adminName() }]; };
const daysUntil = (iso) => Math.round((parseISO(iso) - today0()) / 86400000);
const opt = (list, sel) => list.map((o) => `<option${o === sel ? " selected" : ""}>${esc(o)}</option>`).join("");

/* ---------- Template pesan WhatsApp ke tamu ---------- */
function guestMsg(r, kind, x = {}) {
  const hi = `Assalamu'alaikum ${firstName(r.name)},\n\n`;
  const det = `Kode     : ${r.code}\nKamar    : ${r.room} (${r.rooms} kamar)\nTanggal  : ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)} (${r.nights} malam)`;
  const sign = "\n\nSalam,\nTim Reservasi GreenRed Hotel Syariah Jombang";
  switch (kind) {
    case "pending":
      return hi + `Permintaan reservasi Anda sudah kami catat dan sedang kami cek ketersediaannya.\n\n${det}\nEstimasi : ${rupiah(r.total)}` + sign;
    case "awaiting_payment":
      return hi + `Alhamdulillah, kamar untuk reservasi Anda TERSEDIA.\n\n${det}\nTotal    : ${rupiah(r.total)}\n\nSilakan lakukan pembayaran ke:\n${CONFIG.bank}\n\nMohon kirimkan bukti transfer di chat ini maksimal 1x24 jam agar reservasi tidak dibatalkan.` + sign;
    case "paid":
      return hi + `Pembayaran Anda sebesar ${rupiah(r.payment.amount)} (${r.payment.method}) telah kami terima. Reservasi Anda TERKONFIRMASI ✅\n\n${det}\n\nCheck-in mulai pukul 14.00 · Check-out maks. pukul 12.00.\nSampai jumpa di GreenRed Hotel!` + sign;
    case "checked_in":
      return hi + `Selamat datang di GreenRed Hotel Syariah Jombang.${r.units?.length ? `\nNomor kamar Anda: ${r.units.join(", ")}.` : ""}\nSemoga istirahat Anda nyaman.\nResepsionis siap membantu 24 jam bila Anda membutuhkan sesuatu.` + sign;
    case "done":
      return hi + `Terima kasih telah menginap di GreenRed Hotel Syariah Jombang (${r.code}).${x.points ? `\nAnda mendapatkan ${x.points.toLocaleString("id-ID")} poin Loyalty Card.` : ""}\n\nSemoga berkenan kembali. Kami tunggu ulasan Anda 🙏` + sign;
    case "cancelled":
      return hi + `Reservasi Anda telah DIBATALKAN.\n\n${det}\nAlasan   : ${r.cancel.reason}${r.cancel.note ? ` — ${r.cancel.note}` : ""}\n\nSilakan hubungi kami bila ingin melakukan reservasi kembali.` + sign;
    case "refund_pending":
      return hi + `Reservasi Anda telah dibatalkan.\n\n${det}\nAlasan   : ${r.cancel.reason}\n\nRefund sebesar ${rupiah(r.refund.amount)} sedang kami proses (estimasi 3–7 hari kerja).\nMohon kirimkan nomor rekening & nama pemilik rekening untuk refund di chat ini.` + sign;
    case "refunded":
      return hi + `Refund sebesar ${rupiah(r.refund.amount)} untuk reservasi ${r.code} telah kami transfer (${r.refund.method}${r.refund.ref ? `, ref ${r.refund.ref}` : ""}).\nMohon cek rekening Anda. Terima kasih atas pengertiannya.` + sign;
    case "reschedule": {
      const last = r.reschedules[r.reschedules.length - 1];
      const d = last.diff;
      const diffTxt = !d ? "Tidak ada selisih biaya." : d > 0
        ? (r.payment ? `Terdapat selisih biaya ${rupiah(d)}. Mohon lakukan pembayaran selisih ke:\n${CONFIG.bank}` : `Total baru: ${rupiah(r.total)}.`)
        : (r.payment ? `Terdapat kelebihan bayar ${rupiah(-d)} yang akan kami kembalikan / jadikan kredit menginap.` : `Total baru: ${rupiah(r.total)}.`);
      return hi + `Reservasi ${r.code} telah DIJADWALKAN ULANG.\n\nJadwal lama : ${fmtDate(last.from.checkin)} – ${fmtDate(last.from.checkout)}\nJadwal baru : ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)} (${r.nights} malam)\n\n${diffTxt}` + sign;
    }
    default:
      return hi + `Terkait reservasi ${r.code} (${r.room}, ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)}), ` + sign;
  }
}

/* ---------- Guard & routing ---------- */
function renderAdmin() {
  if (ADM.leaving) return; // sedang keluar -> langsung ke website, tanpa modal login
  const u = Auth.current();
  const isAdmin = u?.role === "admin";
  $("#admPanel").hidden = !isAdmin;
  $("#admDenied").hidden = !u || isAdmin;
  const set = (k, v) => $$(`[data-adm="${k}"]`).forEach((el) => (el.textContent = v));
  if (!u) {
    closeDrawer();
    openAuth("signin", { locked: true, reason: "Masuk dengan akun <b>admin / master hotel</b> untuk membuka Panel Admin." });
    return;
  }
  set("email", u.email);
  if (!isAdmin) return;
  set("name", u.name);
  set("first", firstName(u.name));
  set("initials", initials(u.name));
  go((location.hash || "#dashboard").slice(1));
}

function go(view) {
  const next = VIEWS[view] ? view : "dashboard";
  if (ADM.view === "website" && next !== "website" && ADM.cms?.dirty) {
    if (!cmsConfirmLeave()) { history.replaceState(null, "", location.href.split("#")[0] + "#website"); return; }
    cmsLoad(); // buang draf
  }
  ADM.view = next;
  $$("[data-view].adm__nav").forEach((a) => a.classList.toggle("is-active", a.dataset.view === ADM.view));
  $$("[data-view-panel]").forEach((p) => (p.hidden = p.dataset.viewPanel !== ADM.view));
  document.title = `${VIEWS[ADM.view]} — Panel Admin GreenRed Hotel`;
  document.body.classList.toggle("adm-fit", ADM.view === "reservasi"); // halaman 1 layar, hanya tabel yang scroll
  renderAll();
}

function renderAll() {
  if (!Auth.isAdmin()) return;
  const list = getReservations();
  const need = list.filter((r) => NEED_ACTION.includes(r.status)).length;
  $$('[data-adm="needAction"]').forEach((el) => (el.textContent = need || ""));
  if (ADM.view === "dashboard") renderDashboard(list);
  else if (ADM.view === "kamar") renderRooms(list);
  else if (ADM.view === "kamar-harga") renderRoomTypes();
  else if (ADM.view === "website") renderWebsite();
  else renderList(list);
}

/* ---------- Dashboard ---------- */
function renderDashboard(list) {
  const t = toISO(today0());
  const n = (st) => list.filter((r) => r.status === st).length;
  const revenue = list.filter((r) => ["paid", "checked_in", "done"].includes(r.status)).reduce((a, r) => a + (r.payment?.amount || 0), 0);
  const arrivals = list.filter((r) => r.checkin === t && ["paid", "awaiting_payment"].includes(r.status)).length;
  const kpis = [
    ["pending", "Menunggu Konfirmasi", n("pending"), "Cek ketersediaan", "var(--warn)"],
    ["awaiting_payment", "Menunggu Pembayaran", n("awaiting_payment"), "Tunggu bukti transfer", "var(--info)"],
    ["paid", "Pembayaran Terkonfirmasi", n("paid"), `${arrivals} tamu tiba hari ini`, "var(--green)"],
    ["refund_pending", "Refund Diproses", n("refund_pending"), "Perlu ditransfer", "var(--red)"],
    ["all", "Pendapatan Terkonfirmasi", rupiah(revenue), "Pembayaran diterima", "var(--green-700)"],
  ];
  $("#dashKpis").innerHTML = kpis.map(([f, label, val, sub, dot]) =>
    `<button class="adm-kpi${f === "all" ? " adm-kpi--money" : ""}" type="button" data-kpi="${f}" style="--dot:${dot}"><small><i></i>${label}</small><strong>${val}</strong><span>${sub}</span></button>`).join("");

  const todo = list.filter((r) => NEED_ACTION.includes(r.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  $("#dashTodo").innerHTML = todo.length ? todo.map((r) => `
    <button type="button" data-open="${r.code}">
      <strong>${esc(r.name)} · ${r.code}</strong>
      <span class="sub">${esc(r.room)} · ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)} · ${rupiah(r.total)}</span>
      ${badge(r.status)}
    </button>`).join("")
    : `<div class="adm-empty">Alhamdulillah, tidak ada reservasi yang perlu ditindaklanjuti.</div>`;

  const { c, total } = occupancy(t, list);
  const arrive = list.filter((r) => r.checkin === t && ["paid", "awaiting_payment", "pending"].includes(r.status)).length;
  const leave = list.filter((r) => r.status === "checked_in" && r.checkout <= t).length;
  const noUnit = list.filter((r) => needsUnits(r) && r.checkin <= t && t < r.checkout).length;
  $("#dashOcc").innerHTML = `
    <div class="occ-head"><strong>${Math.round(((c.occupied + c.reserved) / total) * 100)}%</strong><span>${c.occupied + c.reserved} dari ${total} kamar terpakai</span></div>
    <div class="occ-bar occ-bar--lg">${["occupied", "reserved", "maint"].map((k) => `<span class="occ-bar__${k}" style="width:${(c[k] / total) * 100}%"></span>`).join("")}</div>
    <ul class="occ-legend">${["occupied", "reserved", "available", "maint"].map((k) => `<li class="is-${k}"><i></i>${UNIT_LABEL[k]}<b>${c[k]}</b></li>`).join("")}</ul>
    <div class="occ-today"><span>Tiba hari ini <b>${arrive}</b></span><span>Check-out <b>${leave}</b></span><span${noUnit ? ' class="is-warn"' : ""}>Belum dapat kamar <b>${noUnit}</b></span></div>
    <div class="occ-types"><h4>Sisa kamar malam ini</h4>${Object.keys(ROOM_UNITS).map((id) => {
      const room = ROOMS.find((x) => x.id === id), av = roomAvail(id, t, toISO(dayAdd(today0(), 1)), { list });
      return `<div class="occ-type"><span>${esc(room?.name || id)}</span><div class="occ-type__track"><i style="width:${av.total ? (av.free / av.total) * 100 : 0}%"></i></div><b class="${av.free ? "" : "is-full"}">${av.free ? `${av.free}/${av.total}` : "Penuh"}</b></div>`;
    }).join("")}</div>`;
  renderDashExtra(list);
}

/* ---------- Daftar reservasi ---------- */
const statusPill = (st) => `<span class="spill spill--${st}"><i></i>${RES_STATUS[st].label}</span>`;
const unitTags = (r) => (r.units || []).length
  ? r.units.map((no) => `<span class="unit-tag">${no}</span>`).join("") + (needsUnits(r) ? `<span class="unit-tag unit-tag--empty">+${r.rooms - r.units.length}</span>` : "")
  : ASSIGNABLE.includes(r.status) ? `<span class="unit-tag unit-tag--empty">Belum diatur</span>`
  : HOLD.includes(r.status) ? `<span class="unit-tag unit-tag--wait">Setelah bayar</span>` : `<span class="unit-tag unit-tag--none">—</span>`;

/* Filter tanggal: menginap (rentang beririsan, termasuk hari check-out) atau tanggal order masuk */
function matchDate(r) {
  const from = ADM.dateFrom || "0000-01-01", to = ADM.dateTo || "9999-12-31";
  if (!ADM.dateFrom && !ADM.dateTo) return true;
  if (ADM.dateBy === "created") { const d = toISO(new Date(r.createdAt)); return d >= from && d <= to; }
  return r.checkin <= to && r.checkout >= from;
}
function dateSummary() {
  if (!ADM.dateFrom && !ADM.dateTo) return "";
  const by = ADM.dateBy === "created" ? "order masuk" : "menginap";
  const a = ADM.dateFrom ? shortDate(ADM.dateFrom) : "awal", b = ADM.dateTo ? shortDate(ADM.dateTo) : "seterusnya";
  return ` · ${by} ${ADM.dateFrom === ADM.dateTo ? a : `${a} – ${b}`}`;
}
function renderList(all) {
  const q0 = ADM.q.trim().toLowerCase();
  const list = all.filter((r) => matchDate(r) && (ADM.type === "all" || r.roomId === ADM.type)
    && (!q0 || [r.code, r.name, r.phone, r.room, ...(r.units || [])].some((v) => String(v || "").toLowerCase().includes(q0))));
  $("#statusChips").innerHTML = TABS.map(([k, l, fn]) => {
    const n = list.filter(fn).length;
    return `<button class="seg-tab${ADM.filter === k ? " is-active" : ""}" type="button" role="tab" aria-selected="${ADM.filter === k}" data-filter-status="${k}">${l} <em>(${n})</em></button>`;
  }).join("");

  const tab = TABS.find((t) => t[0] === ADM.filter) || TABS[0];
  let rows = list.filter(tab[2]);
  rows.sort((a, b) => ADM.sort === "checkin" ? a.checkin.localeCompare(b.checkin)
    : ADM.sort === "total" ? b.total - a.total : b.createdAt.localeCompare(a.createdAt));
  const t = todayISO();
  const shown = rows.slice(0, ADM.limit);
  ADM.more = rows.length > shown.length;

  $("#resRows").innerHTML = rows.length ? shown.map((r) => `
    <tr data-open="${r.code}" tabindex="0">
      <td><div class="guest"><span class="avatar avatar--sm">${initials(r.name)}</span>
        <div><strong>${esc(r.name)}</strong><span class="sub">${r.code} · ${esc(r.phone || "—")}</span></div></div></td>
      <td><strong>${esc(r.room)}</strong><span class="sub tags">${unitTags(r)}</span></td>
      <td><strong>${shortDate(r.checkin)} → ${shortDate(r.checkout)}</strong>
        <span class="sub">${r.nights} malam · ${r.rooms} kamar${r.checkin === t && HOLD.includes(r.status) && r.status !== "checked_in" ? ` · <b class="t-green">tiba hari ini</b>` : ""}${r.status === "checked_in" && r.checkout <= t ? ` · <b class="t-warn">check-out hari ini</b>` : ""}</span></td>
      <td><strong>${rupiah(r.total)}</strong><span class="sub pay${r.payment ? " is-paid" : ""}">${r.payment ? "Lunas" : RES_STATUS[r.status].group === "cancel" ? "—" : "Belum bayar"}</span></td>
      <td>${statusPill(r.status)}${r.reschedules?.length ? `<span class="sub">Dijadwalkan ulang</span>` : ""}</td>
      <td class="chev">${icon("chevron")}</td>
    </tr>`).join("")
    : `<tr><td colspan="6"><div class="adm-empty">Tidak ada order yang cocok dengan filter ini.${ADM.dateFrom || ADM.dateTo ? ` <button type="button" class="linkbtn" data-date-reset>Reset filter tanggal</button>` : ""}</div></td></tr>`;
  if (ADM.more) $("#resRows").insertAdjacentHTML("beforeend", `<tr class="adm-more"><td colspan="6"><span class="adm-spin"></span>Memuat order lainnya…</td></tr>`);
  $("#resFoot").textContent = `Menampilkan ${shown.length} dari ${rows.length} order${rows.length !== all.length ? ` (total ${all.length})` : ""}${dateSummary()}`;
  $("[data-date-reset]").hidden = !ADM.dateFrom && !ADM.dateTo;
  // Tombol "Filter tanggal": tampilkan rentang aktif
  const on = !!(ADM.dateFrom || ADM.dateTo), tg = $("#dateToggle");
  tg.classList.toggle("is-active", on);
  $("span", tg).textContent = on ? dateSummary().replace(/^ · /, "").replace(/^./, (c) => c.toUpperCase()) : "Filter tanggal";
  $(".btn-filter__dot", tg).hidden = !on;
  const p = activePreset();
  $$("[data-date-preset]").forEach((b) => b.classList.toggle("is-active", b.dataset.datePreset === p));
  // isi layar: jika baris belum memenuhi tinggi tabel, muat lagi
  const wrap = $(".adm-table-wrap");
  if (ADM.more && wrap && wrap.scrollHeight <= wrap.clientHeight + 4) requestAnimationFrame(loadMore);
}
/* Preset tanggal */
function presetRange(k) {
  const t = today0();
  if (k === "today") return [toISO(t), toISO(t)];
  if (k === "7") return ADM.dateBy === "created" ? [toISO(dayAdd(t, -6)), toISO(t)] : [toISO(t), toISO(dayAdd(t, 6))];
  if (k === "month") return [toISO(new Date(t.getFullYear(), t.getMonth(), 1)), toISO(new Date(t.getFullYear(), t.getMonth() + 1, 0))];
  return ["", ""];
}
const activePreset = () => ["today", "7", "month"].find((k) => { const [a, b] = presetRange(k); return a === ADM.dateFrom && b === ADM.dateTo; }) || "";
function setDateRange(from, to) {
  const f = $("#resFrom"), t = $("#resTo");
  ADM.dateFrom = f.value = from; ADM.dateTo = t.value = to;
  [f, t].forEach((el) => el._dp?.update());
  resetList(); renderAll();
}
function loadMore() {
  if (!ADM.more || ADM.view !== "reservasi") return;
  ADM.limit += PAGE;
  renderList(getReservations());
}
/* Filter berubah -> mulai lagi dari atas */
function resetList() {
  ADM.limit = PAGE;
  const wrap = $(".adm-table-wrap");
  if (wrap) wrap.scrollTop = 0;
}

/* ---------- Status kamar ---------- */
function renderRooms(list) {
  const cal = ADM.roomView === "cal";
  $$("[data-room-view]").forEach((b) => { const on = b.dataset.roomView === ADM.roomView; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", String(on)); });
  $$("[data-room-pane]").forEach((p) => (p.hidden = p.dataset.roomPane !== ADM.roomView));
  $("#roomDateLabel").textContent = cal ? "Mulai tanggal" : "Tanggal";
  if (cal) return renderRoomCal(list);
  const d = ADM.roomDate || todayISO();
  const { units, c, total } = occupancy(d, list, ADM.roomType);
  const pct = total ? Math.round(((c.occupied + c.reserved) / total) * 100) : 0;
  const waiting = list.filter((r) => needsUnits(r) && r.checkin <= d && d < r.checkout && (ADM.roomType === "all" || r.roomId === ADM.roomType));
  $("#roomStats").innerHTML = `
    ${[["occupied", "Terisi", "Tamu sedang menginap"], ["reserved", "Dipesan", "Sudah ada reservasi"], ["available", "Tersedia", "Siap dijual"], ["maint", "Perbaikan", "Tidak bisa dijual"]]
      .map(([k, l, s]) => `<div class="room-stat room-stat--${k}"><small><i></i>${l}</small><strong>${c[k]}</strong><span>${s}</span></div>`).join("")}
    <div class="room-stat room-stat--occ"><small>Okupansi ${d === todayISO() ? "hari ini" : shortDate(d)}</small><strong>${pct}%</strong>
      <div class="occ-bar">${["occupied", "reserved", "maint"].map((k) => `<span class="occ-bar__${k}" style="width:${total ? (c[k] / total) * 100 : 0}%"></span>`).join("")}</div></div>
    ${waiting.length ? `<div class="room-alert">${icon("bed")}<div><b>${waiting.length} reservasi belum mendapat nomor kamar</b>
      <span>${waiting.map((r) => `<button type="button" class="linkbtn" data-open-res="${r.code}">${esc(firstName(r.name))} · ${esc(r.room)} (${r.code})</button>`).join(" · ")}</span></div></div>` : ""}`;

  const groups = Object.keys(ROOM_UNITS).filter((id) => ADM.roomType === "all" || id === ADM.roomType);
  $("#roomBoard").innerHTML = groups.map((id) => {
    const room = ROOMS.find((x) => x.id === id);
    const us = units.filter((u) => u.roomId === id);
    const free = us.filter((u) => u.state === "available").length;
    return `<div class="room-group">
      <div class="room-group__head"><div><h3>${room.name}</h3><span>Lantai ${ROOM_UNITS[id].floor} · ${rupiah(room.price)} / malam</span></div>
        <span class="room-group__free${free ? "" : " is-full"}">${free ? `${free} dari ${us.length} tersedia` : "Penuh"}</span></div>
      <div class="room-grid">${us.map((u) => `
        <button type="button" class="unit unit--${u.state}" data-unit="${u.no}">
          <span class="unit__top"><b>${u.no}</b><span class="unit__state">${UNIT_LABEL[u.state]}</span></span>
          <span class="unit__guest">${u.r ? esc(u.r.name) : u.state === "maint" ? "Tidak dijual" : "Kosong"}</span>
          <span class="unit__sub">${esc(u.sub)}</span>
        </button>`).join("")}</div></div>`;
  }).join("");
}

/* ---------- Kalender penggunaan kamar (timeline per nomor kamar) ----------
   Baris = nomor kamar, kolom = tanggal (malam). Bar reservasi dimulai di
   tengah kolom check-in & berakhir di tengah kolom check-out, sehingga
   pergantian tamu di hari yang sama terlihat jelas. */
const CAL_SHOW = [...HOLD, "done"];
const calKind = (r) => (r.status === "checked_in" ? "in" : r.status === "done" ? "done" : r.status === "paid" ? "paid" : "hold");
const CAL_LEGEND = [["in", "Check In (terisi)"], ["paid", "Dipesan · lunas"], ["hold", "Dipesan · belum bayar"], ["done", "Selesai"], ["maint", "Perbaikan"]];
function calShift(n) {
  const d = toISO(dayAdd(parseISO(ADM.roomDate || todayISO()), n));
  ADM.roomDate = $("#roomDate").value = d; $("#roomDate")._dp?.update();
  renderAll();
}
function renderRoomCal(list) {
  const N = ADM.calDays, t = todayISO();
  const start = parseISO(ADM.roomDate || t), s0 = toISO(start), endISO = toISO(dayAdd(start, N));
  const days = Array.from({ length: N }, (_, i) => { const dt = dayAdd(start, i); return { iso: toISO(dt), dt }; });
  const idx = (iso) => Math.round((parseISO(iso) - start) / 86400000);
  const jobs = getMaintJobs();
  const inRange = list.filter((r) => CAL_SHOW.includes(r.status) && r.checkin < endISO && r.checkout >= s0); // >= : tamu yang check-out di hari pertama tetap terlihat
  const nightOf = (r, d) => r.checkin <= d && d < r.checkout;
  const groups = Object.keys(ROOM_UNITS).filter((id) => ADM.roomType === "all" || id === ADM.roomType);
  const dayCls = (d) => [d.iso === t && "is-today", [0, 6].includes(d.dt.getDay()) && "is-weekend", d.iso < t && "is-past"].filter(Boolean).join(" ");
  const fmtD = (d) => d.dt.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
  let usedNights = 0, totalNights = 0;

  const head = `<div class="cal-row cal-row--head"><div class="cal-label">Kamar</div><div class="cal-track">${days.map((d, i) => `
      <div class="cal-day ${dayCls(d)}" style="grid-column:${2 * i + 1} / span 2">
        <small>${d.dt.toLocaleDateString("id-ID", { weekday: "short" })}</small><b>${d.dt.getDate()}</b>
        ${i === 0 || d.dt.getDate() === 1 ? `<em>${d.dt.toLocaleDateString("id-ID", { month: "short" })}</em>` : ""}</div>`).join("")}</div></div>`;

  const body = groups.map((id) => {
    const room = ROOMS.find((x) => x.id === id), nos = ROOM_UNITS[id].nos;
    const typeRes = inRange.filter((r) => r.roomId === id && HOLD.includes(r.status));
    // sisa kamar per malam = total - perbaikan - yang sudah dipakai/dipesan (termasuk yang belum dapat nomor)
    const free = days.map((d) => {
      const assigned = new Set(typeRes.filter((r) => nightOf(r, d.iso)).flatMap((r) => r.units || []));
      const unassigned = typeRes.filter((r) => nightOf(r, d.iso)).reduce((a, r) => a + Math.max(0, r.rooms - (r.units || []).length), 0);
      const mt = nos.filter((no) => maintOn(no, d.iso, jobs) && !assigned.has(no)).length;
      const used = assigned.size + unassigned;
      usedNights += Math.min(nos.length, used); totalNights += nos.length - mt;
      return { n: Math.max(0, nos.length - mt - used), unassigned };
    });
    const sumRow = `<div class="cal-row cal-row--type"><div class="cal-label"><b>${esc(room.name)}</b><span>${nos.length} kamar · ${rupiah(room.price)}</span></div>
      <div class="cal-track">${free.map((f, i) => {
        const cls = f.n === 0 ? "is-full" : f.n / nos.length <= 0.25 ? "is-low" : "";
        return `<div class="cal-free ${cls} ${dayCls(days[i])}" style="grid-column:${2 * i + 1} / span 2" title="${esc(room.name)} · ${fmtD(days[i])}: ${f.n ? `${f.n} kamar kosong` : "penuh"}${f.unassigned ? ` · ${f.unassigned} pesanan belum dapat nomor` : ""}">${f.n ? f.n : "Penuh"}${f.unassigned ? "<i></i>" : ""}</div>`;
      }).join("")}</div></div>`;
    const rows = nos.map((no) => {
      const st = unitState(no, t, list);
      const cells = days.map((d, i) => {
        const mj = maintOn(no, d.iso, jobs), m = !!mj;
        return `<button type="button" class="cal-cell ${dayCls(d)}${m ? " is-maint" : ""}" style="grid-column:${2 * i + 1} / span 2" data-cal-cell="${no}" data-d="${d.iso}"
          title="Kamar ${no} · ${fmtD(d)}${m ? ` · Perbaikan: ${esc(maintLabel(mj))}` : ""}" aria-label="Kamar ${no}, ${fmtD(d)}"></button>`;
      }).join("");
      const bars = inRange.filter((r) => (r.units || []).includes(no)).map((r) => {
        const s = idx(r.checkin), e = idx(r.checkout);
        const a = s < 0 ? 1 : 2 * s + 2, b = e >= N ? 2 * N + 1 : 2 * e + 2;
        const nights = nightsBetween(r.checkin, r.checkout);
        return `<button type="button" class="cal-bar cal-bar--${calKind(r)}${s < 0 ? " is-cut-l" : ""}${e >= N ? " is-cut-r" : ""}" style="grid-column:${a} / ${b}" data-open-res="${r.code}"
          title="${esc(r.name)} · ${r.code}\n${shortDate(r.checkin)} → ${shortDate(r.checkout)} (${nights} malam)\n${RES_STATUS[r.status].label}"><span>${esc(firstName(r.name))}</span><small>${nights}m</small></button>`;
      }).join("");
      return `<div class="cal-row"><button type="button" class="cal-label cal-label--unit" data-unit="${no}"><b>${no}</b><span class="dot dot--${st.state}"></span><small>${UNIT_LABEL[st.state]}</small></button>
        <div class="cal-track">${cells}${bars}</div></div>`;
    }).join("");
    return sumRow + rows;
  }).join("");

  const pct = totalNights ? Math.round((usedNights / totalNights) * 100) : 0;
  const last = days[N - 1].dt;
  const range = `${start.toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(start.getFullYear() !== last.getFullYear() ? { year: "numeric" } : {}) })} – ${last.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;
  $("#roomCal").innerHTML = `
    <div class="cal-bar-top">
      <div class="cal-nav">
        <button type="button" class="cal-navbtn" data-cal-shift="-1" aria-label="Periode sebelumnya">${icon("chevron")}</button>
        <button type="button" class="cal-navbtn cal-navbtn--txt" data-cal-today${s0 === t ? " disabled" : ""}>Hari ini</button>
        <button type="button" class="cal-navbtn" data-cal-shift="1" aria-label="Periode berikutnya">${icon("chevron")}</button>
        <strong>${range}</strong>
      </div>
      <div class="cal-tools">
        <span class="cal-occ">Okupansi periode <b>${pct}%</b></span>
        <div class="cal-range">${[7, 14, 30].map((n) => `<button type="button" class="dp-chip${N === n ? " is-active" : ""}" data-cal-days="${n}">${n} hari</button>`).join("")}</div>
      </div>
    </div>
    <div class="cal-scroll" style="--cal-n:${N}"><div class="cal-grid${N > 14 ? " is-dense" : ""}">${head}${body || `<div class="cal-empty">Belum ada kamar untuk tipe ini.</div>`}</div></div>
    <div class="cal-legend">${CAL_LEGEND.map(([k, l]) => `<span><i class="lg lg--${k}"></i>${l}</span>`).join("")}
      <span><i class="lg lg--free"></i>Angka = sisa kamar kosong per malam</span><span><i class="lg lg--wait"></i>Ada pesanan belum dapat nomor</span></div>`;
}

/* Tab "Kalender" di drawer kamar: kalender bulanan satu nomor kamar */
function unitMonthCal(no, list, d) {
  const t = todayISO();
  const first = monthStart(parseISO(ADM.unitMonth || d));
  const y = first.getFullYear(), m = first.getMonth(), nDays = new Date(y, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // minggu dimulai Senin
  const stays = list.filter((r) => CAL_SHOW.includes(r.status) && (r.units || []).includes(no)).sort((a, b) => a.checkin.localeCompare(b.checkin));
  const nightOf = (r, iso) => r.checkin <= iso && iso < r.checkout;
  const cells = [], free = [];
  let used = 0, open = 0;
  for (let i = 1; i <= nDays; i++) {
    const dt = new Date(y, m, i), iso = toISO(dt), next = toISO(dayAdd(dt, 1));
    const r = stays.find((x) => nightOf(x, iso));
    const kind = r ? "busy" : "free"; // hanya terisi / kosong
    if (r) used++; else open++;
    if (kind === "free" && iso >= t) {
      const last = free[free.length - 1];
      if (last && last.to === iso) last.to = next; else free.push({ from: iso, to: next });
    }
    const cls = [`mc-day--${kind}`, iso === t && "is-today", iso < t && "is-past", r && r.checkin === iso && "is-start", r && r.checkout === next && "is-end"].filter(Boolean).join(" ");
    const tip = r ? `Terisi · ${r.name} (${r.code})\n${shortDate(r.checkin)} → ${shortDate(r.checkout)}` : "Kosong";
    cells.push(`<${r ? "button type=\"button\"" : "div"} class="mc-day ${cls}"${r ? ` data-open-res="${r.code}"` : ""} title="${esc(tip)}">
      <b>${i}</b>${r && (r.checkin === iso || i === 1 || dt.getDay() === 1) ? `<small>${esc(firstName(r.name))}</small>` : ""}</${r ? "button" : "div"}>`);
  }
  const inMonth = stays.filter((r) => r.checkin < toISO(new Date(y, m + 1, 1)) && r.checkout > toISO(first));
  const span = (a, b) => { const n = nightsBetween(a, b); return `${shortDate(a)}${n > 1 ? ` – ${shortDate(toISO(dayAdd(parseISO(b), -1)))}` : ""} <em>${n} malam</em>`; };
  return `
    <div class="dsec">
      <div class="mc-head">
        <button type="button" class="cal-navbtn" data-um-shift="-1" aria-label="Bulan sebelumnya">${icon("chevron")}</button>
        <strong>${first.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</strong>
        <button type="button" class="cal-navbtn" data-um-shift="1" aria-label="Bulan berikutnya">${icon("chevron")}</button>
      </div>
      <div class="mc-stats"><span><b>${used}</b> malam terisi</span><span><b>${open}</b> malam kosong</span><span><b>${nDays ? Math.round((used / nDays) * 100) : 0}%</b> okupansi</span></div>
      <div class="mc-grid">${["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((w) => `<span class="mc-wd">${w}</span>`).join("")}
        ${"<span></span>".repeat(lead)}${cells.join("")}</div>
      <div class="cal-legend mc-legend"><span><i class="lg lg--in"></i>Terisi</span><span><i class="lg lg--free"></i>Kosong</span></div>
    </div>
    <div class="dsec"><h4>Tanggal kosong ${first < monthStart(today0()) ? "" : "(mulai hari ini)"}</h4>
      ${free.length ? `<div class="mc-free">${free.map((f) => `<span>${span(f.from, f.to)}</span>`).join("")}</div>`
        : `<p class="act-hint" style="margin:0">${first < monthStart(today0()) ? "Bulan ini sudah lewat." : "Tidak ada tanggal kosong di bulan ini."}</p>`}
    </div>
    <div class="dsec"><h4>Terisi bulan ini</h4>
      ${inMonth.length ? `<div class="res-minis">${inMonth.map((r) => `<div class="res-mini"><div><strong>${esc(r.name)}</strong><span>${r.code} · ${span(r.checkin, r.checkout)}</span></div><button class="btn btn--outline btn--sm" type="button" data-open-res="${r.code}">Buka</button></div>`).join("")}</div>`
        : `<p class="act-hint" style="margin:0">Kamar ${no} kosong sepanjang bulan ini.</p>`}
    </div>`;
}

/* Informasi kamar (data dari menu Kamar & Harga) di tab Detail Kamar */
function unitInfoHtml(no, room, list) {
  const t = todayISO(), m0 = toISO(monthStart(today0())), m1 = toISO(addMonths(today0(), 1));
  const stays = list.filter((r) => CAL_SHOW.includes(r.status) && (r.units || []).includes(no));
  let nightsMonth = 0;
  for (let d = parseISO(m0); toISO(d) < m1; d = dayAdd(d, 1)) { const iso = toISO(d); if (stays.some((r) => r.checkin <= iso && iso < r.checkout)) nightsMonth++; }
  const daysMonth = nightsBetween(m0, m1);
  const next = stays.filter((r) => r.checkin > t && HOLD.includes(r.status)).sort((a, b) => a.checkin.localeCompare(b.checkin))[0];
  const total = stays.filter((r) => ["checked_in", "done"].includes(r.status)).length;
  const gal = room.gallery || [], more = gal.length - 4;
  const save = room.was > room.price ? Math.round((1 - room.price / room.was) * 100) : 0;
  const spec = [["door", "Nomor kamar", no], ["layout", "Lantai", ROOM_UNITS[room.id]?.floor ?? room.floor], ["ruler", "Ukuran", `${room.size} m²`], ["users", "Maks. tamu", `${room.guest} tamu / kamar`], ["bed", "Tipe kasur", room.bed]];
  return `<div class="dsec ui-info">
    ${gal.length ? `<div class="ui-gal${gal.length === 1 ? " is-one" : ""}">${gal.slice(0, 4).map((src, i) => `<img src="${esc(src)}" alt="${esc(room.name)} ${i + 1}" loading="lazy">`).join("")}${more > 0 ? `<span class="ui-gal__more">+${more} foto</span>` : ""}</div>` : ""}
    <div class="ui-head">
      <div><h3>${esc(room.name)}${room.tag ? ` <span class="ui-tag">${esc(room.tag)}</span>` : ""}</h3>
        <span class="ui-web${room.active === false ? " is-off" : ""}"><i></i>${room.active === false ? "Disembunyikan dari website" : "Tampil di website"}</span></div>
      <div class="ui-price">${room.was > room.price ? `<s>${rupiah(room.was)}</s>` : ""}<b>${rupiah(room.price)}</b><small>/ malam${save ? ` · hemat ${save}%` : ""}</small></div>
    </div>
    <div class="ui-spec">${spec.map(([ic, l, v]) => `<div>${icon(ic)}<span><small>${l}</small><b>${esc(String(v))}</b></span></div>`).join("")}</div>
    ${room.desc ? `<p class="ui-desc">${esc(room.desc)}</p>` : ""}
    ${room.amen?.length ? `<div class="ui-amen"><small>Fasilitas (${room.amen.length})</small><div>${room.amen.map((a) => `<em>${icon("check")}${esc(a)}</em>`).join("")}</div></div>` : ""}
    <div class="ui-stats">
      <div><small>Okupansi bulan ini</small><b>${Math.round((nightsMonth / daysMonth) * 100)}%</b><span>${nightsMonth} dari ${daysMonth} malam</span></div>
      <div><small>Tamu berikutnya</small><b>${next ? esc(firstName(next.name)) : "—"}</b><span>${next ? `${shortDate(next.checkin)} · ${next.code}` : "Belum ada reservasi"}</span></div>
      <div><small>Total menginap</small><b>${total}×</b><span>tercatat di sistem</span></div>
    </div>
    <div class="act-row"><button class="btn btn--outline btn--sm" type="button" data-room-edit="${room.id}">Edit tipe kamar di Kamar &amp; Harga</button></div>
  </div>`;
}

/* Drawer khusus satu nomor kamar */
function renderUnitDrawer(no) {
  const list = getReservations();
  const roomId = unitRoom(no), room = ROOMS.find((x) => x.id === roomId);
  const d = ADM.unitDate || ADM.roomDate || todayISO(), t = todayISO();
  const st = unitState(no, d, list), maint = maintLabel(maintOn(no, d));
  const myJobs = getMaintJobs().filter((j) => j.no === no && ["active", "scheduled"].includes(jobStatus(j)));
  $("#drawerTitle").innerHTML = `Kamar ${no} <span class="spill spill--u-${st.state}"><i></i>${UNIT_LABEL[st.state]}</span>`;
  $("#drawerSub").textContent = `${room.name} · Lantai ${ROOM_UNITS[roomId].floor} · status per ${fmtDate(d)}`;
  const resRow = (r, btn) => `<div class="res-mini"><div><strong>${esc(r.name)}</strong><span>${r.code} · ${shortDate(r.checkin)} – ${shortDate(r.checkout)} · ${r.rooms} kamar</span></div>${statusPill(r.status)}${btn}</div>`;
  const candidates = list.filter((r) => r.roomId === roomId && needsUnits(r) && r.checkout > t && !unitConflict(no, r, r.code, list))
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
  const schedule = list.filter((r) => HOLD.includes(r.status) && (r.units || []).includes(no) && r.checkout >= t)
    .sort((a, b) => a.checkin.localeCompare(b.checkin));
  const nFuture = schedule.length;
  const tabs = `<div class="seg-tabs dtabs" role="tablist">${[["info", "Detail Kamar", ""], ["jadwal", "Jadwal", nFuture], ["maint", "Perbaikan", myJobs.length]]
    .map(([k, l, n]) => `<button type="button" role="tab" class="seg-tab${ADM.unitTab === k ? " is-active" : ""}" aria-selected="${ADM.unitTab === k}" data-unit-tab="${k}">${l}${n !== "" ? ` <em>(${n})</em>` : ""}</button>`).join("")}</div>`;
  const schedHtml = `<div class="dsec"><h4>Jadwal kamar ${no}</h4>
      ${schedule.length ? `<div class="res-minis">${schedule.map((r) => resRow(r, `<button class="btn btn--outline btn--sm" type="button" data-open-res="${r.code}">Buka</button>`)).join("")}</div>`
        : `<p class="act-hint" style="margin:0">Belum ada reservasi mendatang di kamar ini.</p>`}
    </div>`;
  if (ADM.unitTab === "jadwal") {
    const sw = `<div class="view-switch view-switch--sm" role="tablist" aria-label="Tampilan jadwal">${[["list", "layout", "List"], ["cal", "calendar", "Kalender"]]
      .map(([k, ic, l]) => `<button type="button" role="tab" class="${ADM.unitSched === k ? "is-active" : ""}" aria-selected="${ADM.unitSched === k}" data-unit-sched="${k}">${icon(ic)}${l}</button>`).join("")}</div>`;
    $("#drawerBody").innerHTML = tabs + sw + (ADM.unitSched === "cal" ? unitMonthCal(no, list, d) : schedHtml);
    return;
  }
  if (ADM.unitTab === "maint") { $("#drawerBody").innerHTML = tabs + maintTabHtml(no); return; }
  $("#drawerBody").innerHTML = tabs + unitInfoHtml(no, room, list) + `
    ${st.r ? `<div class="dsec"><h4>${st.state === "occupied" ? "Tamu saat ini" : "Reservasi pada tanggal ini"}</h4>${resRow(st.r, `<button class="btn btn--outline btn--sm" type="button" data-open-res="${st.r.code}">Buka</button>`)}</div>` : ""}
    <div class="dsec"><h4>Tempatkan tamu di kamar ${no}</h4>
      ${maint ? `<p class="act-hint" style="margin:0">Kamar sedang perbaikan. Selesaikan perbaikan dulu untuk menempatkan tamu.</p>`
        : candidates.length ? `<div class="res-minis">${candidates.map((r) => resRow(r, `<button class="btn btn--primary btn--sm" type="button" data-place="${r.code}" data-no="${no}">Tempatkan</button>`)).join("")}</div>`
        : `<p class="act-hint" style="margin:0">Tidak ada reservasi ${esc(room.name)} yang menunggu nomor kamar &amp; jadwalnya cocok.</p>`}
    </div>
`;
}

/* ---------- Tab "Perbaikan" di drawer kamar: jadwal + log ---------- */
const fmtDT2 = (iso) => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const jobRange = (j) => `${shortDate(j.from)} → ${j.until ? `siap ${shortDate(j.until)}` : "sampai selesai"}${j.until ? ` <em>${nightsBetween(j.from, j.until)} hari</em>` : ""}`;
const jobPill = (j) => { const [l, c] = JOB_STATUS[jobStatus(j)]; return `<span class="spill spill--${c}"><i></i>${l}</span>`; };
const jobAddLog = (j, action, note = "") => { j.log = [...(j.log || []), { at: new Date().toISOString(), action, note, by: adminName() }]; };
const updateJob = (id, fn) => setMaintJobs(getMaintJobs().map((j) => (j.id === id ? fn({ ...j }) : j)));
/* bentrok jadwal perbaikan dengan reservasi / perbaikan lain pada kamar yang sama */
function maintClash(no, from, until, exceptId) {
  const end = until || "9999-12-31";
  const res = getReservations().find((r) => HOLD.includes(r.status) && (r.units || []).includes(no) && r.checkin < end && from < r.checkout);
  if (res) return `Bentrok dengan reservasi ${res.name} (${res.code}, ${shortDate(res.checkin)} – ${shortDate(res.checkout)}). Pindahkan tamu ke kamar lain dulu.`;
  const job = getMaintJobs().find((j) => j.no === no && j.id !== exceptId && jobHits(j, from, end));
  if (job) return `Sudah ada perbaikan "${job.kind}" pada ${shortDate(job.from)}${job.until ? ` – ${shortDate(job.until)}` : ""}.`;
  return "";
}
function maintTabHtml(no) {
  const t = todayISO(), jobs = getMaintJobs().filter((j) => j.no === no);
  const active = jobs.filter((j) => jobStatus(j) === "active");
  const upcoming = jobs.filter((j) => jobStatus(j) === "scheduled").sort((a, b) => a.from.localeCompare(b.from));
  const edit = ADM.maintEdit ? jobs.find((j) => j.id === ADM.maintEdit) : null;
  const card = (j, btns) => `<div class="mt-job mt-job--${jobStatus(j)}">
      <div class="mt-job__top"><strong>${esc(j.kind)}</strong>${jobPill(j)}</div>
      <span class="mt-job__date">${icon("calendar")}${jobRange(j)}</span>
      ${j.note ? `<p>${esc(j.note)}</p>` : ""}${j.pic ? `<span class="mt-job__pic">${icon("user")}${esc(j.pic)}</span>` : ""}
      ${btns ? `<div class="act-row">${btns}</div>` : ""}</div>`;
  const log = jobs.flatMap((j) => (j.log || []).map((l, i) => ({ ...l, j, i }))).sort((a, b) => b.at.localeCompare(a.at) || b.i - a.i);
  const f = edit || { kind: MAINT_KINDS[0], from: t, until: toISO(dayAdd(today0(), 1)), note: "", pic: "" };
  return `
    <div class="dsec"><h4>Sedang berlangsung</h4>
      ${active.length ? active.map((j) => card(j, `<button class="btn btn--primary btn--sm" type="button" data-maint-done="${j.id}">${icon("check")}Selesai — Kamar Siap</button>
        <button class="btn btn--outline btn--sm" type="button" data-maint-edit="${j.id}">Ubah jadwal</button>`)).join("")
        : `<p class="act-hint" style="margin:0">Tidak ada perbaikan hari ini — kamar ${no} bisa dijual.</p>`}
    </div>
    <div class="dsec"><h4>Jadwal perbaikan mendatang</h4>
      ${upcoming.length ? `<div class="mt-jobs">${upcoming.map((j) => card(j, `<button class="btn btn--outline btn--sm" type="button" data-maint-edit="${j.id}">Ubah jadwal</button>
        <button class="btn btn--ghost-danger btn--sm" type="button" data-maint-cancel="${j.id}">Batalkan</button>`)).join("")}</div>`
        : `<p class="act-hint" style="margin:0">Belum ada perbaikan terjadwal.</p>`}
    </div>
    ${!edit && !ADM.maintForm ? `<button type="button" class="mt-add" data-maint-new>${icon("calendar")}<span><b>Jadwalkan Perbaikan</b><small>Tutup kamar ${no} sementara untuk perbaikan / housekeeping</small></span></button>` : `
    <div class="dsec" id="maintFormSec"><h4>${edit ? `Ubah jadwal — ${esc(edit.kind)}` : "Jadwalkan perbaikan"}</h4>
      <form class="adm-form" data-maint-form="${no}" novalidate>
        <div class="form-grid">
          <div class="input-group full"><label>Jenis perbaikan</label>
            <select class="select" name="kind">${MAINT_KINDS.map((k) => `<option${k === f.kind ? " selected" : ""}>${k}</option>`).join("")}</select></div>
          <div class="input-group full"><label>Tanggal</label>
            <div class="date-range mt-range${f.until ? "" : " is-open-end"}">
              <input class="input" id="mt-from" name="from" type="date" value="${f.from}" data-range-end="mt-until" data-labels="Mulai,Kamar siap" data-count="hari"${edit && edit.from < t ? ` data-min-offset="${-nightsBetween(edit.from, t)}"` : ""}>
              <span class="date-range__sep">–</span>
              <span class="mt-until"><input class="input" id="mt-until" name="until" type="date" value="${f.until || toISO(dayAdd(parseISO(f.from), 1))}"></span>
            </div>
            <label class="switch mt-open"><input type="checkbox" name="openEnd"${f.until ? "" : " checked"}><span class="switch__ui"></span>
              <span><b>Belum tahu kapan selesai</b><small>Kamar ditutup sampai ditandai "Selesai — Kamar Siap".</small></span></label>
          </div>
          <div class="input-group full"><label>Keterangan</label><input class="input" name="note" value="${esc(f.note)}" placeholder="mis. AC bocor, ganti lampu kamar mandi"></div>
          <div class="input-group full"><label>PIC / teknisi <span class="opt">(opsional)</span></label><input class="input" name="pic" value="${esc(f.pic)}" placeholder="mis. Tim Engineering, CV Sejuk Teknik"></div>
        </div>
        <p class="act-hint" style="margin:0">Selama perbaikan, kamar ${no} tidak bisa dipilih untuk order. Tanggal "kamar siap" = kamar bisa dijual lagi.</p>
        <p class="auth__error" role="alert"${ADM.maintErr ? "" : " hidden"}>${esc(ADM.maintErr || "")}</p>
        <div class="act-row">
          <button class="btn btn--primary" type="submit">${edit ? "Simpan Perubahan" : "Jadwalkan Perbaikan"}</button>
          <button class="btn btn--outline" type="button" data-maint-edit-cancel>Batal</button>
        </div>
      </form>
    </div>`}
    <div class="dsec"><h4>Log perbaikan</h4>
      ${log.length ? `<ul class="log">${log.map((l) => `<li>${esc(l.action)} <b class="log-kind">${esc(l.j.kind)}</b>${l.note ? `<em>${esc(l.note)}</em>` : ""}<span>${fmtDT2(l.at)} · ${esc(l.by || "Sistem")}</span></li>`).join("")}</ul>`
        : `<p class="act-hint" style="margin:0">Belum ada riwayat perbaikan untuk kamar ini.</p>`}
    </div>`;
}
function saveMaint(form) {
  const no = form.dataset.maintForm, v = Object.fromEntries(new FormData(form));
  const openEnd = form.openEnd.checked, from = v.from, until = openEnd ? "" : v.until, t = todayISO();
  const edit = ADM.maintEdit ? getMaintJobs().find((j) => j.id === ADM.maintEdit) : null;
  const fail = (m) => { ADM.maintErr = m; const e = $(".auth__error", form); e.textContent = m; e.hidden = false; };
  if (!from) return fail("Pilih tanggal mulai perbaikan.");
  if (!edit && from < t) return fail("Tanggal mulai tidak boleh sebelum hari ini.");
  if (!openEnd && (!until || until <= from)) return fail("Tanggal kamar siap harus setelah tanggal mulai.");
  if (!openEnd && until <= t) return fail("Tanggal kamar siap harus setelah hari ini.");
  const clash = maintClash(no, from, until, edit?.id);
  if (clash) return fail(clash);
  const note = v.note.trim(), pic = v.pic.trim(), when = `${fmtDate(from)} – ${until ? `kamar siap ${fmtDate(until)}` : "sampai selesai"}`;
  if (edit) {
    updateJob(edit.id, (j) => {
      const changed = j.from !== from || (j.until || "") !== until;
      Object.assign(j, { kind: v.kind, note, pic, from, until });
      jobAddLog(j, changed ? "Jadwal perbaikan diubah" : "Detail perbaikan diubah", changed ? when : note);
      return j;
    });
    toast(`Jadwal perbaikan kamar ${no} diperbarui`);
  } else {
    const j = { id: "MT-" + Date.now().toString(36).toUpperCase(), no, kind: v.kind, note, pic, from, until, state: "open", createdAt: new Date().toISOString(), log: [] };
    jobAddLog(j, from <= t ? "Kamar ditandai perbaikan" : "Perbaikan dijadwalkan", when + (note ? ` · ${note}` : ""));
    setMaintJobs([...getMaintJobs(), j]);
    toast(from <= t ? `Kamar ${no} ditutup untuk perbaikan` : `Perbaikan kamar ${no} dijadwalkan ${shortDate(from)}`);
  }
  ADM.maintEdit = null; ADM.maintErr = ""; ADM.maintForm = false;
  renderAll(); renderDrawer();
}

/* ---------- Drawer ---------- */
function openDrawer(code) {
  ADM.open = code;
  ADM.form = code === "__new" ? "new" : null;
  if (String(code).startsWith("unit:")) { ADM.unitTab = "info"; ADM.unitMonth = null; ADM.unitSched = "list"; ADM.maintEdit = null; ADM.maintErr = ""; ADM.maintForm = false; }
  renderDrawer();
  $("#resDrawer").classList.add("is-open");
  $("#resDrawer").setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}
function closeDrawer() {
  const d = $("#resDrawer");
  if (!d?.classList.contains("is-open")) return;
  ADM.proof = null; ADM.roomDraft = null;
  csClose(); dpClose();
  d.classList.remove("is-open");
  d.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
  ADM.open = null; ADM.form = null;
}

function renderDrawer(notice) {
  const body = $("#drawerBody");
  if (ADM.open === "__new") {
    $("#drawerTitle").textContent = "Tambah Order Manual";
    $("#drawerSub").textContent = "Untuk reservasi yang masuk langsung lewat chat/telepon WhatsApp.";
    body.innerHTML = `<div class="dsec">${formHtml("new")}</div>`;
    return afterRender(body);
  }
  if (String(ADM.open).startsWith("room:")) { renderRoomEditor(); return afterRender(body); }
  if (String(ADM.open).startsWith("unit:")) { renderUnitDrawer(ADM.open.slice(5)); return afterRender(body); }
  const r = getReservations().find((x) => x.code === ADM.open);
  if (!r) return closeDrawer();
  const st = RES_STATUS[r.status];
  $("#drawerTitle").innerHTML = `${r.code} ${badge(r.status)}`;
  $("#drawerSub").textContent = `Masuk ${fmtDT(r.createdAt)} · via WhatsApp`;

  const progress = st.group === "cancel"
    ? `<div class="cancel-banner">${icon("close")}<div><b>${st.label}</b><br>${esc(r.cancel?.reason || "")}${r.cancel?.note ? ` — ${esc(r.cancel.note)}` : ""}</div></div>`
    : `<ol class="stepper">${STEPS.map((s, i) => `<li data-n="${i + 1}" class="${i + 1 < st.step || st.step === 5 ? "is-done" : i + 1 === st.step ? "is-current" : ""}">${s}</li>`).join("")}</ol>`;

  const noticeHtml = notice ? `
    <div class="notice-wa">
      <strong>${WA_SVG} Beritahu tamu via WhatsApp</strong>
      <pre>${esc(notice)}</pre>
      <div class="act-row">
        ${r.phone ? `<a class="btn btn--wa" target="_blank" rel="noopener" href="${waLink(notice, waPhone(r.phone))}">${WA_SVG} Kirim ke ${esc(r.phone)}</a>` : `<span class="text-muted" style="font-size:11.5px">No. WhatsApp tamu tidak tersedia.</span>`}
        <button class="btn btn--outline" type="button" data-notice-dismiss>Nanti saja</button>
      </div>
    </div>` : "";

  const actions = ADM.form ? formHtml(ADM.form, r) : actionsHtml(r);
  const pay = r.payment;
  const lastRs = r.reschedules || [];

  body.innerHTML = `
    ${progress}
    ${noticeHtml}
    <div class="dsec"><h4>${ADM.form ? FORM_TITLE[ADM.form] : "Tindakan"}</h4>${actions}</div>
    ${["units", "checkin"].includes(ADM.form) ? "" : `<div class="dsec"><h4>Nomor kamar
      ${ASSIGNABLE.includes(r.status) && !ADM.form ? `<button class="btn btn--outline btn--sm" type="button" data-act="units">${(r.units || []).length ? "Ubah" : "Atur Kamar"}</button>` : ""}</h4>
      ${(r.units || []).length ? unitCards(r) : `<div class="tags tags--lg">${unitTags(r)}</div>`}
      ${needsUnits(r) ? `<p class="act-hint">Tentukan ${r.rooms} nomor kamar sebelum tamu check-in. Tersedia ${fmtDate(r.checkin)} – ${fmtDate(r.checkout)}: ${freeUnits(r.roomId, r, r.code).join(", ") || "<b>tidak ada</b>"}.</p>`
 : ""}
    </div>`}
    <div class="dsec"><h4>Tamu
      ${r.phone ? `<a class="btn btn--wa btn--sm" target="_blank" rel="noopener" href="${waLink(guestMsg(r, "chat"), waPhone(r.phone))}">${WA_SVG} Chat Tamu</a>` : ""}</h4>
      <dl class="kv">
        <dt>Nama</dt><dd>${esc(r.name)}</dd>
        <dt>No. WhatsApp</dt><dd>${esc(r.phone || "—")}</dd>
        <dt>Akun website</dt><dd>${r.userEmail ? esc(r.userEmail) : "<small>Tanpa akun (input manual / tamu langsung)</small>"}</dd>
      </dl>
    </div>
    <div class="dsec"><h4>Detail menginap</h4>
      <dl class="kv">
        <dt>Kamar</dt><dd>${esc(r.room)}<small>${rupiah(roomOf(r).price)} / malam</small></dd>
        <dt>Check-in</dt><dd>${fmtDate(r.checkin)}<small>${daysUntil(r.checkin) > 0 ? `${daysUntil(r.checkin)} hari lagi` : daysUntil(r.checkin) === 0 ? "Hari ini" : "Sudah lewat"}</small></dd>
        <dt>Check-out</dt><dd>${fmtDate(r.checkout)}<small>${r.nights} malam</small></dd>
        <dt>Kamar &amp; tamu</dt><dd>${r.rooms} kamar · ${esc(guestLabel(r.guests))}</dd>
        <dt>Catatan tamu</dt><dd>${r.note ? esc(r.note) : "<small>—</small>"}</dd>
      </dl>
    </div>
    <div class="dsec"><h4>Pembayaran</h4>
      <dl class="kv">
        <dt>Total tagihan</dt><dd>${rupiah(r.total)}</dd>
        <dt>Status bayar</dt><dd>${pay ? `<span class="badge">Lunas / diterima</span>` : `<span class="badge badge--warn">Belum dibayar</span>`}</dd>
        ${pay ? `<dt>Diterima</dt><dd>${rupiah(pay.amount)}<small>${esc(pay.method)} · ${fmtDate(pay.date)}${pay.ref ? ` · ref ${esc(pay.ref)}` : ""}</small></dd>
        <dt>Bukti bayar</dt><dd>${proofHtml(r)}</dd>` : ""}
        ${r.refund ? `<dt>Refund</dt><dd>${rupiah(r.refund.amount)}<small>${r.refund.status === "done" ? `Selesai · ${esc(r.refund.method)} · ${fmtDate(r.refund.date)}${r.refund.ref ? ` · ref ${esc(r.refund.ref)}` : ""}` : "Sedang diproses"}</small></dd>` : ""}
      </dl>
    </div>
    ${lastRs.length ? `<div class="dsec"><h4>Riwayat reschedule</h4><ul class="log">${lastRs.map((x) => `
      <li>${fmtDate(x.from.checkin)} – ${fmtDate(x.from.checkout)} → <b>${fmtDate(x.to.checkin)} – ${fmtDate(x.to.checkout)}</b>
        <em>${esc(x.reason)}${x.diff ? ` · selisih ${x.diff > 0 ? "+" : "−"}${rupiah(Math.abs(x.diff))}` : ""}</em><span>${fmtDT(x.at)} · ${esc(x.by)}</span></li>`).join("")}</ul></div>` : ""}
    <div class="dsec"><h4>Riwayat aktivitas</h4>
      <ul class="log">${[...(r.log || [])].reverse().map((l) => `<li>${esc(l.action)}${l.note ? `<em>${esc(l.note)}</em>` : ""}<span>${fmtDT(l.at)} · ${esc(l.by || "Sistem")}</span></li>`).join("")}</ul>
    </div>`;
  afterRender(body);
}

function afterRender(body) {
  enhanceSelects(body);
  enhanceDates(body);
  const rsIn = $("#rs-in", body), rsOut = $("#rs-out", body);
  if (rsIn && rsOut) {
    const r = getReservations().find((x) => x.code === ADM.open);
    const upd = () => {
      const n = nightsBetween(rsIn.value, rsOut.value);
      const rooms = r ? r.rooms : +($("[name=rooms]", body)?.value || 1);
      const room = r ? roomOf(r) : ROOMS.find((x) => x.id === $("[name=roomId]", body)?.value) || ROOMS[0];
      const total = room.price * n * rooms;
      const box = $("#rsCalc", body);
      if (!box) return;
      const av = roomAvail(room.id, rsIn.value, rsOut.value, { except: r?.code });
      const avRow = `<div><span>Ketersediaan ${esc(room.name)}</span><b class="av-${availCls(av)}">${availText(av)}${av.free < rooms && av.free > 0 ? ` (butuh ${rooms})` : ""}</b></div>`;
      const gc = guestCheck(room, $("[name=guests]", body)?.value || "1", rooms);
      const gRow = !r && gc.over ? `<small class="t-warn">Jumlah tamu melebihi kapasitas — ${esc(room.name)} maks. ${room.guest} tamu/kamar, butuh minimal ${gc.need} kamar.</small>` : "";
      if (!r) { box.innerHTML = `<div><span>${n} malam × ${rooms} kamar</span><b>${rupiah(total)}</b></div>${avRow}${gRow}`; return; }
      const diff = total - r.total;
      box.innerHTML = `<div><span>Total lama</span><span>${rupiah(r.total)}</span></div>
        <div><span>Total baru (${n} malam)</span><b>${rupiah(total)}</b></div>
        ${avRow}
        <div><span>Selisih</span><span class="${diff > 0 ? "pos" : diff < 0 ? "neg" : ""}">${diff ? `${diff > 0 ? "+" : "−"}${rupiah(Math.abs(diff))}` : "Tidak ada"}</span></div>
        ${r.payment && diff > 0 ? `<small class="text-muted">Tamu sudah membayar — selisih akan ditagihkan via WhatsApp.</small>` : ""}
        ${r.payment && diff < 0 ? `<small class="text-muted">Kelebihan bayar dikembalikan / dijadikan kredit menginap.</small>` : ""}`;
    };
    [rsIn, rsOut].forEach((i) => i.addEventListener("change", upd));
    $$("[name=roomId], [name=rooms], [name=guests]", body).forEach((s) => s.addEventListener("change", upd));
    upd();
  }
  const refundType = $$("[name=refundType]", body);
  if (refundType.length) {
    const amt = $("[name=refundAmount]", body);
    const r = getReservations().find((x) => x.code === ADM.open);
    const paid = r.payment?.amount || 0;
    refundType.forEach((rb) => rb.addEventListener("change", () => {
      amt.value = rb.value === "full" ? paid : rb.value === "half" ? Math.round(paid / 2) : 0;
      amt.readOnly = rb.value !== "custom";
    }));
  }
}

const FORM_TITLE = {
  units: "Atur nomor kamar", confirm: "Konfirmasi ketersediaan", pay: "Konfirmasi pembayaran", checkin: "Check-in tamu", checkout: "Check-out tamu",
  reschedule: "Reschedule reservasi", cancel: "Pembatalan reservasi", refund: "Selesaikan refund", new: "Data reservasi",
};

function actionsHtml(r) {
  const A = (k, label, cls = "btn--outline", ic = "") => `<button class="btn ${cls}" type="button" data-act="${k}">${ic ? icon(ic) : ""}${label}</button>`;
  const map = {
    pending: [A("confirm", "Konfirmasi Ketersediaan", "btn--primary", "check"), A("reschedule", "Ubah Jadwal", "btn--outline", "calendar"), A("cancel", "Batalkan", "btn--danger", "close")],
    awaiting_payment: [A("pay", "Konfirmasi Pembayaran", "btn--primary", "check"), A("reschedule", "Reschedule", "btn--outline", "calendar"), A("cancel", "Batalkan", "btn--danger", "close")],
    paid: [A("checkin", "Check-in Tamu", "btn--primary", "door"), A("reschedule", "Reschedule", "btn--outline", "calendar"), A("cancel", "Batalkan & Refund", "btn--danger", "close")],
    checked_in: [A("checkout", "Check-out Tamu", "btn--primary", "check")],
    refund_pending: [A("refund", "Tandai Refund Selesai", "btn--primary", "check")],
  };
  const hints = {
    pending: "Cek ketersediaan kamar. Setelah dikonfirmasi, kirim instruksi pembayaran ke tamu via WhatsApp.",
    awaiting_payment: "Konfirmasi hanya setelah bukti transfer diterima & dicek di mutasi rekening.",
    paid: "Pembayaran sudah diterima. Reschedule / pembatalan masih bisa diproses sebelum check-in.",
    checked_in: "Tamu sedang menginap. Check-out akan menambahkan poin loyalty bila tamu punya akun.",
    refund_pending: "Transfer dana refund ke rekening tamu, lalu catat di sini.",
    done: "Reservasi selesai. Tidak ada tindakan lanjutan.",
    cancelled: "Reservasi dibatalkan. Tidak ada tindakan lanjutan.",
    refunded: "Refund sudah selesai. Tidak ada tindakan lanjutan.",
  };
  return `${map[r.status] ? `<div class="act-row">${map[r.status].join("")}</div>` : ""}<p class="act-hint">${hints[r.status]}</p>`;
}

function formHtml(kind, r) {
  const today = toISO(today0());
  const foot = (label, cls = "btn--primary") => `<div class="act-row"><button class="btn ${cls}" type="submit">${label}</button>${kind === "new" ? "" : `<button class="btn btn--outline" type="button" data-form-cancel>Kembali</button>`}</div>`;
  const note = (ph) => `<div class="input-group full"><label>Catatan internal</label><textarea class="textarea" name="note" placeholder="${ph}"></textarea></div>`;
  switch (kind) {
    case "confirm":
      return `<form class="adm-form" data-adm-form="confirm" novalidate>
        <p class="text-muted" style="font-size:12px">Kamar tersedia? Status akan menjadi <b>Menunggu Pembayaran</b> dan Anda bisa langsung mengirim instruksi pembayaran (${esc(CONFIG.bank)}) ke tamu.</p>
        ${note("mis. kamar 203 di-hold sampai besok 12.00")}
        ${foot("Konfirmasi & Minta Pembayaran")}</form>`;
    case "pay":
      return `<form class="adm-form" data-adm-form="pay" novalidate>
        <div class="form-grid">
          <div class="input-group"><label>Jumlah diterima *</label><input class="input" name="amount" type="number" min="1" value="${r.total}"></div>
          <div class="input-group"><label>Metode pembayaran</label><select class="select" name="method">${opt(PAY_METHODS)}</select></div>
          <div class="input-group"><label>Tanggal bayar</label><input class="input" name="date" type="date" value="${today}" min="${r.createdAt.slice(0, 10)}" max="${today}"></div>
          <div class="input-group"><label>No. referensi / bukti</label><input class="input" name="ref" placeholder="mis. no. transaksi"></div>
          <div class="input-group full"><label>Bukti pembayaran <span class="req-mark">* wajib untuk transfer / QRIS</span></label>
            <div class="proof-drop" data-proof-box>
              <label class="proof-drop__empty">
                <input type="file" name="proofFile" accept="image/jpeg,image/png,image/webp,application/pdf" hidden>
                <span class="proof-drop__ic">${icon("upload")}</span>
                <span><b>Klik untuk unggah</b> atau seret file ke sini<small>Screenshot / foto bukti transfer dari WhatsApp · JPG, PNG, PDF · maks. 5 MB</small></span>
              </label>
              <div class="proof-drop__file"></div>
            </div>
          </div>
          ${note("mis. bukti transfer diterima via WhatsApp 10.32")}
        </div>
        <p class="auth__error" role="alert" hidden></p>
        ${foot("Simpan — Pembayaran Terkonfirmasi")}</form>`;
    case "checkin": {
      const sel = (r.units || []).length ? r.units : freeUnits(r.roomId, r, r.code).slice(0, r.rooms);
      return `<form class="adm-form" data-adm-form="checkin" novalidate>${unitPicker(r, sel)}${note("mis. deposit kunci, jumlah tamu sesuai")}
        <p class="auth__error" role="alert" hidden></p>${foot("Konfirmasi Check-in")}</form>`;
    }
    case "units":
      return `<form class="adm-form" data-adm-form="units" novalidate>${unitPicker(r, r.units || [])}
        <p class="auth__error" role="alert" hidden></p>${foot("Simpan Nomor Kamar")}</form>`;
    case "checkout": {
      const pts = Math.floor((r.payment?.amount || r.total) / 1000);
      return `<form class="adm-form" data-adm-form="checkout" novalidate>
        <p class="text-muted" style="font-size:12px">${r.userEmail ? `Tamu akan mendapat <b>${pts.toLocaleString("id-ID")} poin</b> Loyalty Card (${esc(r.userEmail)}).` : "Tamu tidak memiliki akun website, poin loyalty tidak ditambahkan."}</p>
        ${note("mis. kondisi kamar baik")}${foot("Check-out & Selesaikan")}</form>`;
    }
    case "reschedule":
      return `<form class="adm-form" data-adm-form="reschedule" novalidate>
        <div class="form-grid">
          <div class="input-group"><label for="rs-in">Check-in baru</label><input class="input" id="rs-in" name="checkin" type="date" value="${r.checkin}" data-range-end="rs-out"></div>
          <div class="input-group"><label for="rs-out">Check-out baru</label><input class="input" id="rs-out" name="checkout" type="date" value="${r.checkout}"></div>
          <div class="input-group full"><label>Alasan reschedule *</label><input class="input" name="reason" placeholder="mis. jadwal tamu berubah"></div>
        </div>
        <div class="calc-box" id="rsCalc"></div>
        <p class="auth__error" role="alert" hidden></p>
        ${foot("Simpan Jadwal Baru")}</form>`;
    case "cancel": {
      const paid = r.payment?.amount || 0;
      const d = daysUntil(r.checkin);
      const suggest = d >= 3 ? "full" : "half";
      return `<form class="adm-form" data-adm-form="cancel" novalidate>
        <div class="form-grid">
          <div class="input-group full"><label>Alasan pembatalan</label><select class="select" name="reason">${opt(CANCEL_REASONS)}</select></div>
          <div class="input-group full"><label>Keterangan</label><input class="input" name="cancelNote" placeholder="mis. tamu ada keperluan mendadak"></div>
        </div>
        ${paid ? `
          <div class="input-group"><label>Refund (sudah dibayar ${rupiah(paid)})</label>
            <div class="radio-cards">
              <label><input type="radio" name="refundType" value="full"${suggest === "full" ? " checked" : ""}>100%<small>${rupiah(paid)}</small></label>
              <label><input type="radio" name="refundType" value="half"${suggest === "half" ? " checked" : ""}>50%<small>${rupiah(Math.round(paid / 2))}</small></label>
              <label><input type="radio" name="refundType" value="none">Tanpa refund<small>Rp 0</small></label>
            </div></div>
          <div class="input-group"><label>Jumlah refund</label><input class="input" name="refundAmount" type="number" min="0" value="${suggest === "full" ? paid : Math.round(paid / 2)}" readonly></div>
          <p class="text-muted" style="font-size:11.5px">Kebijakan (contoh): batal ≥ 3 hari sebelum check-in refund 100%, &lt; 3 hari refund 50%. Check-in ${d > 0 ? `${d} hari lagi` : "hari ini / sudah lewat"} → disarankan ${suggest === "full" ? "100%" : "50%"}.</p>`
        : `<p class="text-muted" style="font-size:11.5px">Belum ada pembayaran, reservasi langsung dibatalkan tanpa refund.</p>`}
        ${foot(paid ? "Batalkan & Proses Refund" : "Batalkan Reservasi", "btn--danger")}</form>`;
    }
    case "refund":
      return `<form class="adm-form" data-adm-form="refund" novalidate>
        <div class="form-grid">
          <div class="input-group"><label>Jumlah ditransfer</label><input class="input" name="amount" type="number" min="0" value="${r.refund?.amount || 0}"></div>
          <div class="input-group"><label>Metode</label><select class="select" name="method">${opt(REFUND_METHODS)}</select></div>
          <div class="input-group"><label>Tanggal transfer</label><input class="input" name="date" type="date" value="${today}" min="${r.createdAt.slice(0, 10)}" max="${today}"></div>
          <div class="input-group"><label>No. referensi</label><input class="input" name="ref" placeholder="mis. no. transaksi"></div>
        </div>
        ${foot("Simpan — Refund Selesai")}</form>`;
    case "new":
      return `<form class="adm-form" data-adm-form="new" novalidate>
        <div class="form-grid">
          <div class="input-group"><label>Nama tamu *</label><input class="input" name="name" placeholder="Nama lengkap"></div>
          <div class="input-group"><label>No. WhatsApp *</label><input class="input" name="phone" type="tel" placeholder="08xxxxxxxxxx"></div>
          <div class="input-group"><label>Tipe kamar</label><select class="select" name="roomId">${ROOMS.map((x) => `<option value="${x.id}">${x.name} — ${rupiah(x.price)}</option>`).join("")}</select></div>
          <div class="input-group"><label>Jumlah kamar</label><select class="select" name="rooms">${[1, 2, 3, 4, 5].map((x) => `<option>${x}</option>`).join("")}</select></div>
          <div class="input-group"><label for="rs-in">Check-in</label><input class="input" id="rs-in" name="checkin" type="date" value="${toISO(dayAdd(today0(), 1))}" data-range-end="rs-out"></div>
          <div class="input-group"><label for="rs-out">Check-out</label><input class="input" id="rs-out" name="checkout" type="date" value="${toISO(dayAdd(today0(), 2))}"></div>
          <div class="input-group"><label>Jumlah tamu</label><select class="select" name="guests"><option>1 Tamu</option><option selected>2 Tamu</option><option>3 Tamu</option><option>4 Tamu</option><option>5 Tamu</option><option>6 Tamu</option><option>7 Tamu</option><option>8 Tamu</option><option>9 Tamu</option><option>10 Tamu</option><option>Lebih dari 10 Tamu</option></select></div>
          <div class="input-group"><label>Status awal</label><select class="select" name="status"><option value="pending">Menunggu Konfirmasi</option><option value="awaiting_payment">Menunggu Pembayaran</option></select></div>
          <div class="input-group full"><label>Catatan tamu</label><textarea class="textarea" name="note" placeholder="Permintaan khusus"></textarea></div>
        </div>
        <div class="calc-box" id="rsCalc"></div>
        <p class="auth__error" role="alert" hidden></p>
        <div class="act-row"><button class="btn btn--primary" type="submit">Simpan Reservasi</button><button class="btn btn--outline" type="button" data-drawer-close>Batal</button></div></form>`;
  }
  return "";
}

/* ---------- Simpan aksi ---------- */
function submitForm(form) {
  const kind = form.dataset.admForm;
  const v = Object.fromEntries(new FormData(form));
  const err = (m) => { const e = $(".auth__error", form); if (e) { e.textContent = m; e.hidden = false; } else toast(m); };
  let msgKind = null, extra = {}, toastMsg = "";

  if (kind === "new") {
    if (v.name.trim().length < 3) return err("Nama tamu minimal 3 karakter.");
    if (!/^(\+62|62|0)8\d{7,12}$/.test(v.phone.replace(/[\s-]/g, ""))) return err("No. WhatsApp tidak valid (contoh 0812xxxxxxx).");
    const room = ROOMS.find((x) => x.id === v.roomId);
    const nights = nightsBetween(v.checkin, v.checkout), rooms = +v.rooms;
    const av = roomAvail(room.id, v.checkin, v.checkout);
    if (av.free < rooms) return err(av.free ? `${room.name} hanya tersisa ${av.free} kamar di tanggal tersebut.` : `${room.name} penuh di tanggal tersebut.`);
    const now = new Date().toISOString();
    const r = { code: newResCode(), userEmail: null, name: v.name.trim(), phone: v.phone.trim(), roomId: room.id, room: room.name, img: room.img,
      checkin: v.checkin, checkout: v.checkout, nights, rooms, guests: v.guests, total: room.price * nights * rooms, note: v.note || "",
      channel: "whatsapp", status: v.status, createdAt: now, payment: null, reschedules: [],
      log: [{ at: now, action: "Reservasi dibuat manual oleh admin (dari WhatsApp)", by: adminName() }] };
    if (v.status === "awaiting_payment") r.log.push({ at: now, action: "Ketersediaan dikonfirmasi, menunggu pembayaran", by: adminName() });
    saveReservation(r);
    ADM.open = r.code; ADM.form = null;
    renderAll();
    renderDrawer(guestMsg(r, v.status));
    return toast(`Reservasi ${r.code} ditambahkan`);
  }

  const cur = getReservations().find((x) => x.code === ADM.open);
  if (kind === "pay" && !(+v.amount > 0)) return err("Masukkan jumlah pembayaran yang diterima.");
  if (kind === "pay" && v.method !== "Tunai di Hotel" && !ADM.proof) return err("Lampirkan bukti pembayaran (screenshot / foto bukti transfer).");
  const selUnits = new FormData(form).getAll("units").filter(Boolean);
  if (kind === "units" && !selUnits.length && !(cur.units || []).length) return err("Pilih nomor kamar terlebih dahulu.");
  if (["units", "checkin"].includes(kind) && new Set(selUnits).size !== selUnits.length) return err("Nomor kamar yang sama dipilih lebih dari sekali.");
  if (["units", "checkin"].includes(kind) && selUnits.some((no) => unitConflict(no, cur, cur.code))) return err("Kamar yang dipilih sudah terisi pada tanggal tersebut.");
  if (kind === "checkin" && selUnits.length !== cur.rooms) return err(`Pilih ${cur.rooms} nomor kamar untuk check-in.`);
  if (kind === "reschedule") {
    if (!v.reason.trim()) return err("Isi alasan reschedule.");
    if (v.checkin === cur.checkin && v.checkout === cur.checkout) return err("Tanggal baru masih sama dengan jadwal sekarang.");
    if (BOOK_HOLD.includes(cur.status)) {
      const av = roomAvail(cur.roomId, v.checkin, v.checkout, { except: cur.code });
      if (av.free < cur.rooms) return err(av.free ? `Hanya tersisa ${av.free} kamar ${cur.room} di tanggal baru (butuh ${cur.rooms}).` : `${cur.room} penuh di tanggal baru.`);
    }
  }

  const r = updateReservation(ADM.open, (r) => {
    switch (kind) {
      case "confirm":
        r.status = "awaiting_payment"; msgKind = "awaiting_payment"; toastMsg = "Menunggu pembayaran dari tamu";
        addLog(r, "Ketersediaan dikonfirmasi, instruksi pembayaran dikirim via WhatsApp", v.note); break;
      case "pay":
        r.payment = { amount: +v.amount, method: v.method, date: v.date, ref: v.ref || "", note: v.note || "", proof: ADM.proof || null };
        r.status = "paid"; msgKind = "paid"; toastMsg = "Pembayaran terkonfirmasi";
        addLog(r, "Pembayaran terkonfirmasi", [`${rupiah(+v.amount)} · ${v.method}`, +v.amount < r.total ? `kurang ${rupiah(r.total - +v.amount)}` : "", ADM.proof ? `bukti: ${ADM.proof.name}` : "", v.note].filter(Boolean).join(" · ")); break;
      case "units": {
        const before = (r.units || []).join(", ");
        r.units = selUnits; toastMsg = selUnits.length ? `Kamar ${selUnits.join(", ")} ditempatkan` : "Nomor kamar dilepas";
        addLog(r, selUnits.length ? `Nomor kamar diatur: ${selUnits.join(", ")}` : "Nomor kamar dilepas", before ? `Sebelumnya: ${before}` : ""); break;
      }
      case "checkin":
        r.units = selUnits;
        r.status = "checked_in"; msgKind = "checked_in"; toastMsg = "Tamu check-in";
        addLog(r, "Tamu check-in", [`Kamar ${selUnits.join(", ")}`, v.note].filter(Boolean).join(" · ")); break;
      case "checkout": {
        r.status = "done"; msgKind = "done"; toastMsg = "Reservasi selesai";
        const pts = r.userEmail ? Math.floor((r.payment?.amount || r.total) / 1000) : 0;
        if (pts) { const users = Auth.users(); const u = users.find((x) => x.email === r.userEmail); if (u) { u.points = (u.points || 0) + pts; Auth.save(users); } }
        extra.points = pts;
        addLog(r, "Tamu check-out, reservasi selesai", [pts ? `+${pts.toLocaleString("id-ID")} poin loyalty` : "", v.note].filter(Boolean).join(" · ")); break;
      }
      case "reschedule": {
        const nights = nightsBetween(v.checkin, v.checkout);
        const total = roomOf(r).price * nights * r.rooms;
        const diff = total - r.total;
        r.reschedules = [...(r.reschedules || []), { from: { checkin: r.checkin, checkout: r.checkout }, to: { checkin: v.checkin, checkout: v.checkout }, reason: v.reason.trim(), diff, at: new Date().toISOString(), by: adminName() }];
        addLog(r, "Reschedule", `${fmtDate(r.checkin)} – ${fmtDate(r.checkout)} → ${fmtDate(v.checkin)} – ${fmtDate(v.checkout)} · ${v.reason.trim()}${diff ? ` · selisih ${diff > 0 ? "+" : "−"}${rupiah(Math.abs(diff))}` : ""}`);
        Object.assign(r, { checkin: v.checkin, checkout: v.checkout, nights, total });
        const lost = (r.units || []).filter((no) => unitConflict(no, r, r.code));
        if (lost.length) { r.units = r.units.filter((no) => !lost.includes(no)); addLog(r, `Kamar ${lost.join(", ")} dilepas`, "Bentrok dengan reservasi lain di jadwal baru"); }
        msgKind = "reschedule"; toastMsg = "Jadwal reservasi diperbarui"; break;
      }
      case "cancel": {
        const amount = r.payment ? +(v.refundAmount || 0) : 0;
        r.cancel = { reason: v.reason, note: v.cancelNote || "", date: new Date().toISOString() };
        if (amount > 0) { r.refund = { amount, status: "pending" }; r.status = "refund_pending"; msgKind = "refund_pending"; toastMsg = "Dibatalkan — refund diproses"; }
        else { r.status = "cancelled"; msgKind = "cancelled"; toastMsg = "Reservasi dibatalkan"; }
        addLog(r, `Dibatalkan — ${v.reason}`, [v.cancelNote, amount > 0 ? `Refund ${rupiah(amount)} diproses` : r.payment ? "Tanpa refund" : ""].filter(Boolean).join(" · ")); break;
      }
      case "refund":
        r.refund = { ...r.refund, amount: +v.amount, method: v.method, date: v.date, ref: v.ref || "", status: "done" };
        r.status = "refunded"; msgKind = "refunded"; toastMsg = "Refund selesai";
        addLog(r, "Refund selesai", `${rupiah(+v.amount)} · ${v.method}${v.ref ? ` · ref ${v.ref}` : ""}`); break;
    }
    return r;
  });
  ADM.form = null;
  renderAll();
  renderDrawer(msgKind ? guestMsg(r, msgKind, extra) : null);
  $("#drawerBody").scrollTop = 0;
  toast(toastMsg || "Tersimpan");
}

/* ---------- Event ---------- */
document.addEventListener("click", (e) => {
  if (!Auth.isAdmin()) return;
  const t = e.target;
  const kpi = t.closest("[data-kpi]");
  if (kpi) { ADM.filter = kpi.dataset.kpi === "refund_pending" ? "cancel" : kpi.dataset.kpi; resetList(); location.hash = "reservasi"; go("reservasi"); return; }
  const usw = t.closest("[data-unit-sched]");
  if (usw) { ADM.unitSched = usw.dataset.unitSched; renderDrawer(); return; }
  const ut = t.closest("[data-unit-tab]");
  if (ut) { ADM.unitTab = ut.dataset.unitTab; ADM.maintEdit = null; ADM.maintErr = ""; ADM.maintForm = false; renderDrawer(); $("#drawerBody").scrollTop = 0; return; }
  const md = t.closest("[data-maint-done]");
  if (md) { updateJob(md.dataset.maintDone, (j) => { const late = j.until && toISO(today0()) > j.until; j.state = "done"; j.doneAt = new Date().toISOString(); jobAddLog(j, "Selesai — kamar siap dijual", j.until ? (toISO(today0()) < toISO(dayAdd(parseISO(j.until), -1)) ? "Lebih cepat dari jadwal" : late ? "Melewati jadwal" : "Sesuai jadwal") : ""); return j; });
    toast("Perbaikan selesai — kamar siap dijual"); renderAll(); renderDrawer(); return; }
  const mc = t.closest("[data-maint-cancel]");
  if (mc) { if (!confirm("Batalkan jadwal perbaikan ini?")) return; updateJob(mc.dataset.maintCancel, (j) => { j.state = "cancelled"; jobAddLog(j, "Jadwal perbaikan dibatalkan", `${fmtDate(j.from)}${j.until ? ` – ${fmtDate(j.until)}` : ""}`); return j; });
    toast("Jadwal perbaikan dibatalkan"); renderAll(); renderDrawer(); return; }
  const me = t.closest("[data-maint-edit]");
  if (me) { ADM.maintEdit = me.dataset.maintEdit; ADM.maintErr = ""; renderDrawer(); $("#maintFormSec")?.scrollIntoView({ block: "start" }); return; }
  if (t.closest("[data-maint-edit-cancel]")) { ADM.maintEdit = null; ADM.maintErr = ""; ADM.maintForm = false; renderDrawer(); return; }
  if (t.closest("[data-maint-new]")) { ADM.maintForm = true; ADM.maintErr = ""; renderDrawer(); $("#maintFormSec")?.scrollIntoView({ block: "start" }); return; }
  const um = t.closest("[data-um-shift]");
  if (um) { const base = monthStart(parseISO(ADM.unitMonth || ADM.unitDate || ADM.roomDate || todayISO())); ADM.unitMonth = toISO(addMonths(base, +um.dataset.umShift)); renderDrawer(); return; }
  const rv = t.closest("[data-room-view]");
  if (rv) { ADM.roomView = rv.dataset.roomView; renderAll(); return; }
  const cd = t.closest("[data-cal-days]");
  if (cd) { ADM.calDays = +cd.dataset.calDays; renderAll(); return; }
  const cs = t.closest("[data-cal-shift]");
  if (cs) { calShift(+cs.dataset.calShift * ADM.calDays); return; }
  if (t.closest("[data-cal-today]")) { calShift(Math.round((today0() - parseISO(ADM.roomDate || todayISO())) / 86400000)); return; }
  const cc = t.closest("[data-cal-cell]");
  if (cc) { ADM.unitDate = cc.dataset.d; openDrawer("unit:" + cc.dataset.calCell); return; }
  const unit = t.closest("[data-unit]");
  if (unit) { ADM.unitDate = null; openDrawer("unit:" + unit.dataset.unit); return; }
  const or = t.closest("[data-open-res]");
  if (or) { if ($("#resDrawer").classList.contains("is-open")) { ADM.open = or.dataset.openRes; ADM.form = null; renderDrawer(); $("#drawerBody").scrollTop = 0; } else openDrawer(or.dataset.openRes); return; }
  const place = t.closest("[data-place]");
  if (place) {
    const no = place.dataset.no;
    updateReservation(place.dataset.place, (r) => { r.units = [...(r.units || []), no]; addLog(r, `Kamar ${no} ditempatkan`); return r; });
    toast(`Kamar ${no} ditempatkan`); renderAll(); renderDrawer(); return;
  }
  const auto = t.closest("[data-auto-units]");
  if (auto) {
    const sels = $$("select[name=units]", auto.closest("form"));
    const taken = new Set();
    sels.forEach((s) => {
      const o = [...s.options].find((x) => x.value && !x.disabled && !taken.has(x.value));
      if (o) { s.value = o.value; taken.add(o.value); s.dispatchEvent(new Event("change", { bubbles: true })); }
    });
    return;
  }
  const chip = t.closest("[data-filter-status]");
  if (chip) { ADM.filter = chip.dataset.filterStatus; resetList(); renderAll(); return; }
  if (t.closest("[data-new-res]")) { openDrawer("__new"); return; }
  const op = t.closest("[data-open]");
  if (op && !t.closest("#resDrawer")) { openDrawer(op.dataset.open); return; }
  if (t.closest("[data-drawer-close]")) { closeDrawer(); return; }
  const act = t.closest("[data-act]");
  if (t.closest("[data-proof-view]")) { viewProof(t.closest("[data-proof-view]").dataset.proofView); return; }
  if (t.closest("[data-proof-remove]")) { ADM.proof = null; const f = t.closest("form"); $("[name=proofFile]", f).value = ""; renderProofBox(f); return; }
  if (t.closest("[data-proof-change]")) { $("[name=proofFile]", t.closest("form")).click(); return; }
  if (act && t.closest("#resDrawer")) { ADM.proof = null; ADM.form = act.dataset.act; renderDrawer(); $("#drawerBody").scrollTop = 0; return; }
  if (t.closest("[data-form-cancel]")) { ADM.form = null; renderDrawer(); return; }
  if (t.closest("[data-notice-dismiss]")) { t.closest(".notice-wa").remove(); return; }
});
document.addEventListener("submit", (e) => {
  const mf = e.target.closest("[data-maint-form]");
  if (mf) { e.preventDefault(); saveMaint(mf); return; }
  const f = e.target.closest("[data-adm-form]");
  if (!f) return;
  e.preventDefault();
  submitForm(f);
});
document.addEventListener("keydown", (e) => {
  const lb = $(".proof-lb");
  if (e.key === "Escape" && lb) { lb.remove(); return; }
  if (e.key === "Escape" && !CS.active && !DP.active && !$("#authModal.is-open")) closeDrawer();
});
addEventListener("hashchange", () => { if (Auth.isAdmin()) go(location.hash.slice(1)); });

document.addEventListener("layout:ready", () => {
  $("#resSearch").addEventListener("input", (e) => { ADM.q = e.target.value; resetList(); renderAll(); });
  $("#resSearchForm").addEventListener("submit", (e) => { e.preventDefault(); ADM.q = $("#resSearch").value; resetList(); renderAll(); });
  $("#resSort").addEventListener("change", (e) => { ADM.sort = e.target.value; resetList(); renderAll(); });
  $(".adm-table-wrap").addEventListener("scroll", (e) => {
    const w = e.currentTarget;
    if (w.scrollTop + w.clientHeight >= w.scrollHeight - 120) loadMore();
  }, { passive: true });
  addEventListener("resize", () => { if (ADM.view === "reservasi") renderAll(); });
  fillTypeSelects();
  ADM.roomDate = $("#roomDate").value = todayISO();
  $("#resType").addEventListener("change", (e) => { ADM.type = e.target.value; resetList(); renderAll(); });
  $("#dateToggle").addEventListener("click", () => {
    const row = $("#dateFilters"), open = row.hidden;
    row.hidden = !open;
    $("#dateToggle").setAttribute("aria-expanded", String(open));
    $("#dateToggle").classList.toggle("is-open", open);
    if (!open) { dpClose(); csClose(); }
    renderAll(); // tinggi tabel berubah -> isi ulang baris bila perlu
  });
  const onDate = () => {
    ADM.dateFrom = $("#resFrom").value; ADM.dateTo = $("#resTo").value;
    if (ADM.dateFrom && ADM.dateTo && ADM.dateTo < ADM.dateFrom) ADM.dateTo = $("#resTo").value = ADM.dateFrom;
    resetList(); renderAll();
  };
  $("#resFrom").addEventListener("change", onDate);
  $("#resTo").addEventListener("change", onDate);
  $("#resDateBy").addEventListener("change", (e) => {
    const p = activePreset();
    ADM.dateBy = e.target.value;
    $('[data-date-preset="7"]').textContent = ADM.dateBy === "created" ? "7 hari terakhir" : "7 hari ke depan";
    if (p) { const [a, b] = presetRange(p); setDateRange(a, b); } else { resetList(); renderAll(); }
  });
  document.addEventListener("click", (e) => {
    const pr = e.target.closest("[data-date-preset]");
    if (pr) { const k = pr.dataset.datePreset; if (activePreset() === k) setDateRange("", ""); else setDateRange(...presetRange(k)); return; }
    if (e.target.closest("[data-date-reset]")) setDateRange("", "");
  });
  $("#roomType").addEventListener("change", (e) => { ADM.roomType = e.target.value; renderAll(); });
  $("#roomDate").addEventListener("change", (e) => { ADM.roomDate = e.target.value || todayISO(); renderAll(); });
  renderAdmin();
});
document.addEventListener("auth:change", () => { if (document.readyState !== "loading") renderAdmin(); });
// Sinkron bila reservasi baru dibuat dari tab website lain
addEventListener("storage", (e) => { if (e.key === STORE_KEY) { renderAll(); if (ADM.open && !ADM.form) renderDrawer(); } });

/* Upload bukti pembayaran: pilih file / drag & drop */
document.addEventListener("change", (e) => {
  if (e.target.matches("[name=proofFile]")) takeProof(e.target.files[0], e.target.closest("form"));
});
["dragenter", "dragover"].forEach((ev) => document.addEventListener(ev, (e) => {
  const box = e.target.closest?.("[data-proof-box]");
  if (box) { e.preventDefault(); box.classList.add("is-over"); }
}));
["dragleave", "drop"].forEach((ev) => document.addEventListener(ev, (e) => {
  const box = e.target.closest?.("[data-proof-box]");
  if (!box) return;
  e.preventDefault(); box.classList.remove("is-over");
  if (ev === "drop") takeProof(e.dataTransfer.files[0], box.closest("form"));
}));

/* =========================================================
   KAMAR & HARGA — kelola tipe kamar (tampil di website & dipakai atur kamar)
   ========================================================= */
const MAX_PHOTOS = 8;
const roomBusyUnits = (roomId) => {        // nomor kamar yang sedang dipegang order aktif
  const m = {};
  getReservations().filter((r) => r.roomId === roomId && HOLD.includes(r.status)).forEach((r) => (r.units || []).forEach((no) => (m[no] = r.code)));
  return m;
};
const roomActiveOrders = (roomId) => getReservations().filter((r) => r.roomId === roomId && HOLD.includes(r.status));
const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "kamar";

function fillTypeSelects() {
  [["#resType", "Semua tipe kamar"], ["#roomType", "Semua tipe"]].forEach(([sel, all]) => {
    const el = $(sel);
    if (!el) return;
    const cur = el.value;
    el.innerHTML = `<option value="all">${all}</option>` + ROOMS.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join("");
    el.value = ROOMS.some((r) => r.id === cur) ? cur : "all";
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

function renderRoomTypes() {
  const list = getReservations(), t = todayISO();
  const active = ROOMS.filter((r) => r.active !== false);
  const units = ROOMS.reduce((a, r) => a + r.units.length, 0);
  const prices = active.map((r) => r.price);
  $("#rtStats").innerHTML = [
    ["Tipe kamar", ROOMS.length, `${active.length} tampil di website`],
    ["Total nomor kamar", units, "Dipakai untuk atur kamar order"],
    ["Harga mulai", prices.length ? rupiah(Math.min(...prices)) : "—", prices.length ? `s/d ${rupiah(Math.max(...prices))} / malam` : ""],
    ["Kamar terisi hari ini", occupancy(t, list).c.occupied, `dari ${units} kamar`],
  ].map(([l, v, s]) => `<div class="room-stat"><small>${l}</small><strong>${v}</strong><span>${s}</span></div>`).join("");

  $("#rtList").innerHTML = ROOMS.map((r) => {
    const occ = occupancy(t, list, r.id);
    const orders = roomActiveOrders(r.id).length;
    const save = r.was > r.price ? Math.round((1 - r.price / r.was) * 100) : 0;
    return `<article class="rt-card${r.active === false ? " is-off" : ""}" data-room-edit="${r.id}" tabindex="0">
      <div class="rt-card__media"><img src="${r.img}" alt="${esc(r.name)}" loading="lazy">
        <span class="spill ${r.active === false ? "spill--done" : "spill--paid"}"><i></i>${r.active === false ? "Disembunyikan" : "Tampil di website"}</span>
        <span class="rt-card__count">${icon("eye")}${r.gallery.length} foto</span></div>
      <div class="rt-card__body">
        <div class="rt-card__top"><strong>${esc(r.name)}</strong>${r.tag ? `<span class="unit-tag">${esc(r.tag)}</span>` : ""}</div>
        <div class="rt-card__meta">${r.size} m² · maks. ${r.guest} tamu · ${esc(r.bed)} · Lantai ${r.floor}</div>
        <div class="rt-card__price"><b>${rupiah(r.price)}</b><span>/ malam</span>${save ? `<s>${rupiah(r.was)}</s><em>-${save}%</em>` : ""}</div>
        <div class="rt-card__units">${r.units.slice(0, 8).map((no) => `<span class="unit-tag">${no}</span>`).join("")}${r.units.length > 8 ? `<span class="unit-tag unit-tag--wait">+${r.units.length - 8}</span>` : ""}${r.units.length ? "" : `<span class="unit-tag unit-tag--empty">Belum ada nomor kamar</span>`}</div>
        <div class="rt-card__foot">
          <span><b>${occ.c.available}</b> tersedia</span><span><b>${occ.c.occupied}</b> terisi</span><span><b>${orders}</b> order aktif</span><span><b>${r.amen.length}</b> fasilitas</span>
          <span class="rt-card__edit">Edit ${icon("arrow")}</span>
        </div>
      </div>
    </article>`;
  }).join("") + `<button type="button" class="rt-add" data-new-room>${icon("bed")}<b>Tambah Tipe Kamar</b><span>Harga, foto, fasilitas &amp; nomor kamar</span></button>`;
}

/* ---------- Editor tipe kamar (drawer) ---------- */
function openRoomEditor(id) {
  const base = id ? roomById(id) : { id: "", name: "", tag: "", desc: "", price: "", was: "", size: 20, guest: 2, bed: "Double / Twin", floor: 1, units: [], amen: ["Wi-Fi", "AC", "Perlengkapan Sholat"], gallery: [], active: true };
  ADM.roomDraft = JSON.parse(JSON.stringify(base));
  ADM.roomErr = "";
  openDrawer("room:" + (id || "__new"));
}
function syncRoomDraft(form = $("[data-room-form]")) {
  if (!form || !ADM.roomDraft) return;
  const d = ADM.roomDraft, f = new FormData(form);
  ["name", "tag", "desc", "bed"].forEach((k) => (d[k] = String(f.get(k) || "").trim()));
  ["price", "was", "size", "guest", "floor"].forEach((k) => (d[k] = f.get(k) === "" ? "" : +f.get(k)));
  d.amen = f.getAll("amen");
  d.active = !!f.get("active");
}
function rerenderRoomEditor(msg = "") {
  const body = $("#drawerBody"), y = body.scrollTop;
  ADM.roomErr = msg;
  renderDrawer();
  body.scrollTop = y;
}
function renderRoomEditor() {
  const d = ADM.roomDraft, isNew = ADM.open === "room:__new";
  const busy = isNew ? {} : roomBusyUnits(d.id);
  const save = d.was > d.price && d.price > 0 ? Math.round((1 - d.price / d.was) * 100) : 0;
  const amenAll = [...new Set([...AMENITY_PRESETS, ...d.amen])];
  $("#drawerTitle").innerHTML = isNew ? "Tambah Tipe Kamar" : `Edit ${esc(d.name)}`;
  $("#drawerSub").textContent = "Data ini tampil di website (katalog & detail kamar) dan dipakai untuk mengatur kamar order.";
  $("#drawerBody").innerHTML = `<form class="adm-form room-form" data-room-form novalidate>
    <div class="dsec"><h4>Foto kamar <small class="h4-note">${d.gallery.length}/${MAX_PHOTOS} · foto pertama jadi sampul</small></h4>
      <div class="ph-grid">
        ${d.gallery.map((src, i) => `<div class="ph-item${i ? "" : " is-cover"}">
          <img src="${src}" alt="Foto ${i + 1}">
          ${i ? "" : `<span class="ph-cover">Sampul</span>`}
          <div class="ph-actions">
            ${i ? `<button type="button" data-ph-cover="${i}" title="Jadikan sampul">${icon("star")}</button>` : ""}
            <button type="button" data-ph-del="${i}" title="Hapus foto">${icon("close")}</button>
          </div></div>`).join("")}
        ${d.gallery.length < MAX_PHOTOS ? `<label class="ph-add" data-ph-drop>
          <input type="file" name="roomPhotos" accept="image/jpeg,image/png,image/webp" multiple hidden>
          ${icon("upload")}<b>Tambah foto</b><span>JPG / PNG · dikompres otomatis</span></label>` : ""}
      </div>
    </div>

    <div class="dsec"><h4>Informasi kamar</h4>
      <div class="form-grid">
        <div class="input-group full"><label>Nama tipe kamar *</label><input class="input" name="name" value="${esc(d.name)}" placeholder="mis. Deluxe Room"></div>
        <div class="input-group full"><label>Label <small class="h4-note">opsional, tampil di foto (mis. Terlaris, Premium)</small></label><input class="input" name="tag" value="${esc(d.tag)}" maxlength="18"></div>
        <div class="input-group full"><label>Deskripsi</label><textarea class="textarea" name="desc" placeholder="Ceritakan keunggulan kamar ini">${esc(d.desc)}</textarea></div>
      </div>
    </div>

    <div class="dsec"><h4>Harga</h4>
      <div class="form-grid">
        <div class="input-group"><label>Harga jual / malam *</label><div class="input-rp"><span>Rp</span><input class="input" name="price" type="number" min="0" step="1000" value="${d.price}"></div></div>
        <div class="input-group"><label>Harga normal (coret) <small class="h4-note">opsional</small></label><div class="input-rp"><span>Rp</span><input class="input" name="was" type="number" min="0" step="1000" value="${d.was || ""}"></div></div>
      </div>
      <p class="act-hint" id="rtSave">${save ? `Tampil di website: <s>${rupiah(d.was)}</s> <b>${rupiah(d.price)}</b> · <b class="t-green">Hemat ${save}%</b>` : "Isi harga normal lebih tinggi dari harga jual untuk menampilkan label hemat."}</p>
    </div>

    <div class="dsec"><h4>Spesifikasi</h4>
      <div class="form-grid">
        <div class="input-group"><label>Luas kamar (m²)</label><input class="input" name="size" type="number" min="1" value="${d.size}"></div>
        <div class="input-group"><label>Maks. tamu per kamar</label><input class="input" name="guest" type="number" min="1" max="10" value="${d.guest}"><small class="field-hint">Tamu diberi catatan bila jumlah tamu melebihi kapasitas ini.</small></div>
        <div class="input-group"><label>Tipe kasur</label><input class="input" name="bed" value="${esc(d.bed)}" placeholder="mis. King / Twin"></div>
        <div class="input-group"><label>Lantai</label><input class="input" name="floor" type="number" min="1" value="${d.floor}"></div>
      </div>
    </div>

    <div class="dsec"><h4>Fasilitas <small class="h4-note">${d.amen.length} dipilih</small></h4>
      <div class="amen-pick">${amenAll.map((a) => `<label><input type="checkbox" name="amen" value="${esc(a)}"${d.amen.includes(a) ? " checked" : ""}><span>${icon("check")}${esc(a)}</span></label>`).join("")}</div>
      <div class="inline-add"><input class="input" data-amen-input placeholder="Fasilitas lain, mis. Balkon"><button class="btn btn--outline btn--sm" type="button" data-amen-add>Tambah</button></div>
    </div>

    <div class="dsec"><h4>Nomor kamar <small class="h4-note">${d.units.length} kamar · dipakai saat atur kamar order</small></h4>
      <div class="unit-chips">${d.units.length ? d.units.map((no) => `<span class="unit-chip${busy[no] ? " is-busy" : ""}" title="${busy[no] ? `Dipakai order ${busy[no]}` : ""}">${no}
        ${busy[no] ? icon("lock") : `<button type="button" data-unit-del="${no}" aria-label="Hapus ${no}">${icon("close")}</button>`}</span>`).join("") : `<span class="act-hint" style="margin:0">Belum ada nomor kamar.</span>`}</div>
      <div class="inline-add"><input class="input" data-unit-input placeholder="mis. 109, atau rentang 109-112"><button class="btn btn--outline btn--sm" type="button" data-unit-add>Tambah</button></div>
      ${Object.keys(busy).length ? `<p class="act-hint">${icon("lock")} Nomor kamar yang sedang dipakai order aktif tidak bisa dihapus.</p>` : ""}
    </div>

    <div class="dsec"><h4>Tampilan</h4>
      <label class="switch"><input type="checkbox" name="active"${d.active !== false ? " checked" : ""}><span class="switch__ui"></span>
        <span><b>Tampilkan di website</b><small>Jika dimatikan, kamar tidak muncul di katalog & tidak bisa dipesan tamu.</small></span></label>
    </div>

    <p class="auth__error" role="alert"${ADM.roomErr ? "" : " hidden"}>${esc(ADM.roomErr)}</p>
    <div class="act-row room-form__foot">
      <button class="btn btn--primary" type="submit">${icon("check")}${isNew ? "Simpan Tipe Kamar" : "Simpan Perubahan"}</button>
      <button class="btn btn--outline" type="button" data-drawer-close>Batal</button>
      ${isNew ? "" : `<button class="btn btn--danger" type="button" data-room-delete>${icon("close")}Hapus</button>`}
    </div>
  </form>`;
}

function parseUnits(txt) {
  const out = [];
  txt.split(/[,\s]+/).filter(Boolean).forEach((part) => {
    const m = part.match(/^(\d+)-(\d+)$/);
    if (m && +m[2] >= +m[1] && +m[2] - +m[1] <= 50) for (let n = +m[1]; n <= +m[2]; n++) out.push(String(n).padStart(m[1].length, "0"));
    else out.push(part.toUpperCase());
  });
  return out;
}
function addUnits() {
  syncRoomDraft();
  const d = ADM.roomDraft, inp = $("[data-unit-input]");
  const items = parseUnits(inp.value);
  if (!items.length) return rerenderRoomEditor("Ketik nomor kamar, mis. 109 atau 109-112.");
  const bad = items.find((no) => !/^[A-Z0-9-]{1,6}$/.test(no));
  if (bad) return rerenderRoomEditor(`Nomor kamar "${bad}" tidak valid (huruf/angka, maks. 6 karakter).`);
  const other = items.find((no) => ROOMS.some((r) => r.id !== d.id && r.units.includes(no)));
  if (other) return rerenderRoomEditor(`Nomor kamar ${other} sudah dipakai tipe ${ROOMS.find((r) => r.units.includes(other)).name}.`);
  d.units = [...new Set([...d.units, ...items])].sort((a, b) => a.localeCompare(b, "id", { numeric: true }));
  rerenderRoomEditor();
  $("[data-unit-input]")?.focus();
}
function addAmenity() {
  syncRoomDraft();
  const v = $("[data-amen-input]").value.trim();
  if (!v) return;
  if (!ADM.roomDraft.amen.includes(v)) ADM.roomDraft.amen.push(v);
  rerenderRoomEditor();
}
async function addRoomPhotos(files) {
  syncRoomDraft();
  const d = ADM.roomDraft;
  const imgs = [...files].filter((f) => /^image\//.test(f.type)).slice(0, MAX_PHOTOS - d.gallery.length);
  if (!imgs.length) return rerenderRoomEditor("Pilih file gambar (JPG / PNG).");
  const tooBig = imgs.find((f) => f.size > 10 * 1024 * 1024);
  if (tooBig) return rerenderRoomEditor(`${tooBig.name} lebih dari 10 MB.`);
  $(".ph-add")?.classList.add("is-loading");
  for (const f of imgs) d.gallery.push(await compressImage(f, 1280, 0.75));
  rerenderRoomEditor();
}
function saveRoomType() {
  syncRoomDraft();
  const d = ADM.roomDraft, isNew = ADM.open === "room:__new";
  if (d.name.length < 3) return rerenderRoomEditor("Nama tipe kamar minimal 3 karakter.");
  if (ROOMS.some((r) => r.id !== d.id && r.name.toLowerCase() === d.name.toLowerCase())) return rerenderRoomEditor("Nama tipe kamar sudah ada.");
  if (!(d.price > 0)) return rerenderRoomEditor("Isi harga jual per malam.");
  if (d.was && d.was <= d.price) return rerenderRoomEditor("Harga normal (coret) harus lebih tinggi dari harga jual, atau kosongkan.");
  if (!(d.size > 0) || !(d.guest > 0) || !(d.floor > 0)) return rerenderRoomEditor("Luas, maks. tamu per kamar, dan lantai harus diisi.");
  if (d.active && !d.gallery.length) return rerenderRoomEditor("Tambahkan minimal 1 foto agar kamar bisa tampil di website.");
  if (d.active && !d.units.length) return rerenderRoomEditor("Tambahkan minimal 1 nomor kamar agar kamar bisa dipesan.");
  if (isNew) { let id = slugify(d.name), k = 2; while (roomById(id)) id = `${slugify(d.name)}-${k++}`; d.id = id; }
  const room = { id: d.id, name: d.name, tag: d.tag, desc: d.desc, price: d.price, was: d.was || 0, size: d.size, guest: d.guest, bed: d.bed || "-",
    floor: d.floor, units: d.units, amen: d.amen, gallery: d.gallery, active: d.active };
  const list = isNew ? [...ROOMS, room] : ROOMS.map((r) => (r.id === d.id ? room : r));
  try { saveRooms(list); } catch (e) { return rerenderRoomEditor(e.message); }
  closeDrawer();
  fillTypeSelects();
  renderAll();
  toast(isNew ? `${room.name} ditambahkan${room.active ? " & tampil di website" : ""}` : `${room.name} disimpan`);
}
function deleteRoomType() {
  const d = ADM.roomDraft, orders = roomActiveOrders(d.id);
  if (orders.length) return rerenderRoomEditor(`Tidak bisa dihapus: masih ada ${orders.length} order aktif (${orders.slice(0, 3).map((r) => r.code).join(", ")}). Matikan "Tampilkan di website" untuk menyembunyikan.`);
  if (!confirm(`Hapus tipe kamar ${d.name}? Kamar ini akan hilang dari website.`)) return;
  try { saveRooms(ROOMS.filter((r) => r.id !== d.id)); } catch (e) { return rerenderRoomEditor(e.message); }
  closeDrawer(); fillTypeSelects(); renderAll(); toast(`${d.name} dihapus`);
}

/* Event editor kamar */
document.addEventListener("click", (e) => {
  if (!Auth.isAdmin()) return;
  const t = e.target;
  const ed = t.closest("[data-room-edit]");
  if (ed) { openRoomEditor(ed.dataset.roomEdit); return; }
  if (t.closest("[data-new-room]")) { openRoomEditor(null); return; }
  if (!t.closest("[data-room-form]")) return;
  const c = t.closest("[data-ph-cover]"), dl = t.closest("[data-ph-del]");
  if (c) { syncRoomDraft(); const g = ADM.roomDraft.gallery; g.unshift(...g.splice(+c.dataset.phCover, 1)); rerenderRoomEditor(); return; }
  if (dl) { syncRoomDraft(); ADM.roomDraft.gallery.splice(+dl.dataset.phDel, 1); rerenderRoomEditor(); return; }
  const ud = t.closest("[data-unit-del]");
  if (ud) { syncRoomDraft(); ADM.roomDraft.units = ADM.roomDraft.units.filter((n) => n !== ud.dataset.unitDel); rerenderRoomEditor(); return; }
  if (t.closest("[data-unit-add]")) { addUnits(); return; }
  if (t.closest("[data-amen-add]")) { addAmenity(); return; }
  if (t.closest("[data-room-delete]")) { syncRoomDraft(); deleteRoomType(); return; }
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  if (e.target.matches("[data-unit-input]")) { e.preventDefault(); addUnits(); }
  if (e.target.matches("[data-amen-input]")) { e.preventDefault(); addAmenity(); }
});
document.addEventListener("submit", (e) => {
  if (!e.target.matches("[data-room-form]")) return;
  e.preventDefault();
  saveRoomType();
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[name=roomPhotos]")) addRoomPhotos(e.target.files);
  if (e.target.closest("[data-room-form]") && e.target.name === "amen") { syncRoomDraft(); const n = $(".room-form .dsec:nth-child(5) .h4-note"); if (n) n.textContent = `${ADM.roomDraft.amen.length} dipilih`; }
});
document.addEventListener("input", (e) => {
  const f = e.target.closest("[data-room-form]");
  if (!f || !["price", "was"].includes(e.target.name)) return;
  const p = +f.price.value, w = +f.was.value, s = w > p && p > 0 ? Math.round((1 - p / w) * 100) : 0;
  $("#rtSave").innerHTML = s ? `Tampil di website: <s>${rupiah(w)}</s> <b>${rupiah(p)}</b> · <b class="t-green">Hemat ${s}%</b>` : "Isi harga normal lebih tinggi dari harga jual untuk menampilkan label hemat.";
});
["dragover", "drop"].forEach((ev) => document.addEventListener(ev, (e) => {
  const z = e.target.closest?.("[data-ph-drop]");
  if (!z) return;
  e.preventDefault();
  if (ev === "drop") addRoomPhotos(e.dataTransfer.files);
}));
addEventListener("storage", (e) => { if (e.key === ROOMS_KEY && Auth.isAdmin()) { fillTypeSelects(); renderAll(); } });

/* Form perbaikan: sembunyikan tanggal "kamar siap" bila belum tahu kapan selesai */
document.addEventListener("change", (e) => {
  if (e.target.name === "openEnd" && e.target.closest("[data-maint-form]")) {
    e.target.closest(".input-group").querySelector(".mt-range").classList.toggle("is-open-end", e.target.checked);
  }
});
addEventListener("storage", (e) => { if (e.key === MJOBS_KEY) { renderAll(); if (String(ADM.open).startsWith("unit:")) renderDrawer(); } });

/* ---------- Dashboard: statistik & grafik tambahan (semua dari data panel) ---------- */
const PAID_ST = ["paid", "checked_in", "done"];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const tipAttr = (t) => `data-tip="${esc(t)}"`;
function renderDashExtra(list) {
  const t = todayISO(), t0 = today0();
  const active = list.filter((r) => RES_STATUS[r.status].group !== "cancel");
  const cancelled = list.filter((r) => RES_STATUS[r.status].group === "cancel");
  const paid = list.filter((r) => PAID_ST.includes(r.status) && r.payment);
  const avgNights = active.length ? active.reduce((a, r) => a + (r.nights || nightsBetween(r.checkin, r.checkout)), 0) / active.length : 0;
  const avgValue = active.length ? active.reduce((a, r) => a + r.total, 0) / active.length : 0;
  const m0 = toISO(monthStart(t0));
  const newMonth = list.filter((r) => toISO(new Date(r.createdAt)) >= m0).length;
  const stats = [
    ["Total order", list.length, `${newMonth} order masuk bulan ini`],
    ["Rata-rata menginap", `${avgNights.toFixed(1).replace(".", ",")} malam`, "per order aktif & selesai"],
    ["Rata-rata nilai order", rupiah(Math.round(avgValue / 1000) * 1000), "per order aktif & selesai"],
    ["Tingkat pembatalan", `${pct(cancelled.length, list.length)}%`, `${cancelled.length} order batal / refund`],
  ];
  $("#dashStats").innerHTML = stats.map(([l, v, s]) => `<div class="dash-stat"><small>${l}</small><b>${v}</b><span>${s}</span></div>`).join("");

  // Order terbaru
  const ago = (iso) => { const m = Math.round((Date.now() - new Date(iso)) / 60000); return m < 60 ? `${Math.max(1, m)} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : m < 2880 ? "Kemarin" : shortDate(toISO(new Date(iso))); };
  const recent = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6);
  $("#dashRecent").innerHTML = `<table class="recent"><thead><tr><th>Tamu</th><th>Kamar</th><th>Menginap</th><th>Total</th><th>Status</th></tr></thead><tbody>
    ${recent.map((r) => `<tr data-open="${r.code}"><td><b>${esc(r.name)}</b><small>${r.code} · ${ago(r.createdAt)}</small></td><td>${esc(r.room)}<small>${r.rooms} kamar</small></td>
      <td>${shortDate(r.checkin)} – ${shortDate(r.checkout)}<small>${r.nights || nightsBetween(r.checkin, r.checkout)} malam</small></td><td><b>${rupiah(r.total)}</b></td><td>${statusPill(r.status)}</td></tr>`).join("")}</tbody></table>`;

  // Pendapatan per bulan (6 bulan)
  const months = Array.from({ length: 6 }, (_, i) => addMonths(t0, i - 5));
  const rev = months.map((m) => {
    const a = toISO(m), b = toISO(addMonths(m, 1));
    const rs = paid.filter((r) => r.payment.date >= a && r.payment.date < b);
    return { m, sum: rs.reduce((x, r) => x + (r.payment.amount || 0), 0), n: rs.length };
  });
  const maxRev = Math.max(1, ...rev.map((x) => x.sum));
  const cur = rev[5], prev = rev[4];
  const diff = prev.sum ? Math.round(((cur.sum - prev.sum) / prev.sum) * 100) : null;
  const short = (n) => (n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",") + " jt" : n >= 1e3 ? Math.round(n / 1e3) + " rb" : String(n));
  $("#dashRevenue").innerHTML = `
    <div class="chart-head"><strong>${rupiah(cur.sum)}</strong><span>bulan ini · ${cur.n} pembayaran${diff === null ? "" : Math.abs(diff) > 300 ? ` · bulan lalu ${rupiah(prev.sum)}` : ` · <b class="${diff >= 0 ? "up" : "down"}">${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}%</b> vs bulan lalu`}</span></div>
    <div class="vbars" role="img" aria-label="Pendapatan 6 bulan terakhir">
      ${rev.map((x, i) => { const lbl = x.m.toLocaleDateString("id-ID", { month: "short" }); return `
        <div class="vbar${i === 5 ? " is-cur" : ""}" ${tipAttr(`${x.m.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}\n${rupiah(x.sum)} · ${x.n} pembayaran`)}>
          <span class="vbar__val">${x.sum ? short(x.sum) : ""}</span>
          <span class="vbar__bar" style="height:${x.sum ? Math.max(3, (x.sum / maxRev) * 100) : 0}%"></span>
          <span class="vbar__lbl">${lbl}</span></div>`; }).join("")}
    </div>
    <details class="chart-table"><summary>Lihat tabel</summary><table><thead><tr><th>Bulan</th><th>Pembayaran</th><th>Pendapatan</th></tr></thead><tbody>
      ${rev.map((x) => `<tr><td>${x.m.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}</td><td>${x.n}</td><td>${rupiah(x.sum)}</td></tr>`).join("")}</tbody></table></details>`;

  // Okupansi 14 hari ke depan (semua tipe)
  const total = allUnits().length;
  const days = Array.from({ length: 14 }, (_, i) => dayAdd(t0, i));
  const fc = days.map((d) => {
    const a = toISO(d), b = toISO(dayAdd(d, 1));
    const free = Object.keys(ROOM_UNITS).reduce((x, id) => x + roomAvail(id, a, b, { list }).free, 0);
    return { d, used: total - free, p: pct(total - free, total) };
  });
  const peak = fc.reduce((a, x) => (x.p > a.p ? x : a), fc[0]);
  const avgFc = Math.round(fc.reduce((a, x) => a + x.p, 0) / fc.length);
  $("#dashForecast").innerHTML = `
    <div class="chart-head"><strong>${avgFc}%</strong><span>rata-rata · tertinggi <b>${peak.p}%</b> pada ${peak.d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })}</span></div>
    <div class="vbars vbars--dense vbars--pct" role="img" aria-label="Okupansi 14 hari ke depan">
      <div class="vbars__grid" aria-hidden="true"><span>100%</span><span>75%</span><span>50%</span><span>25%</span></div>
      ${fc.map((x, i) => `
        <div class="vbar${x === peak ? " is-cur" : ""}${[0, 6].includes(x.d.getDay()) ? " is-wkd" : ""}" ${tipAttr(`${x.d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" })}\n${x.p}% · ${x.used} dari ${total} kamar terpakai`)}>
          <span class="vbar__val">${x === peak || i === 0 ? x.p + "%" : ""}</span>
          <span class="vbar__bar" style="height:${x.p ? Math.max(3, x.p) : 0}%"></span>
          <span class="vbar__lbl">${i === 0 ? "Hari ini" : x.d.getDate()}</span></div>`).join("")}
    </div>
    <details class="chart-table"><summary>Lihat tabel</summary><table><thead><tr><th>Tanggal</th><th>Terpakai</th><th>Okupansi</th></tr></thead><tbody>
      ${fc.map((x) => `<tr><td>${fmtDate(x.d)}</td><td>${x.used} / ${total}</td><td>${x.p}%</td></tr>`).join("")}</tbody></table></details>`;

  // Tamu hari ini: check-in & check-out
  const ins = list.filter((r) => r.checkin === t && ["pending", "awaiting_payment", "paid", "checked_in"].includes(r.status));
  const outs = list.filter((r) => r.checkout === t && ["checked_in", "done"].includes(r.status));
  const row = (r, kind) => `<button type="button" class="move" data-open="${r.code}">
      <span class="move__ic move__ic--${kind}">${icon(kind === "in" ? "arrow" : "logout")}</span>
      <span class="move__txt"><b>${esc(r.name)}</b><small>${esc(r.room)} · ${(r.units || []).length ? `Kamar ${r.units.join(", ")}` : '<em class="t-warn">belum dapat kamar</em>'} · ${RES_STATUS[r.status].label}</small></span></button>`;
  $("#dashMoves").innerHTML = `
    <div class="moves-group"><h4>Check-in <em>${ins.length}</em></h4>${ins.length ? ins.map((r) => row(r, "in")).join("") : `<p class="act-hint" style="margin:0">Tidak ada tamu tiba hari ini.</p>`}</div>
    <div class="moves-group"><h4>Check-out <em>${outs.length}</em></h4>${outs.length ? outs.map((r) => row(r, "out")).join("") : `<p class="act-hint" style="margin:0">Tidak ada tamu check-out hari ini.</p>`}</div>`;

  // Performa tipe kamar
  const types = ROOMS.map((room) => {
    const rs = active.filter((r) => r.roomId === room.id);
    return { room, n: rs.length, nights: rs.reduce((a, r) => a + (r.nights || 1) * (r.rooms || 1), 0), rev: rs.filter((r) => r.payment).reduce((a, r) => a + (r.payment.amount || 0), 0) };
  }).sort((a, b) => b.rev - a.rev || b.n - a.n);
  const maxT = Math.max(1, ...types.map((x) => x.rev));
  $("#dashTypes").innerHTML = `<ul class="hbars">${types.map((x) => `
    <li ${tipAttr(`${x.room.name}\n${x.n} order · ${x.nights} malam-kamar · ${rupiah(x.rev)}`)}>
      <div class="hbars__top"><b>${esc(x.room.name)}</b><span>${rupiah(x.rev)}</span></div>
      <div class="hbars__track"><span style="width:${x.rev ? Math.max(2, (x.rev / maxT) * 100) : 0}%"></span></div>
      <small>${x.n} order · ${x.nights} malam-kamar</small></li>`).join("")}</ul>`;

  // Perbaikan kamar
  const jobs = getMaintJobs().filter((j) => ["active", "scheduled"].includes(jobStatus(j))).sort((a, b) => a.from.localeCompare(b.from));
  const hist = getMaintJobs().filter((j) => ["done", "cancelled"].includes(j.state)).sort((a, b) => String(b.doneAt || b.createdAt).localeCompare(String(a.doneAt || a.createdAt))).slice(0, 3);
  const doneMonth = getMaintJobs().filter((j) => j.state === "done" && toISO(new Date(j.doneAt)) >= m0).length;
  $("#dashMaint").innerHTML = `
    <div class="maint-sum"><div><b>${jobs.filter((j) => jobStatus(j) === "active").length}</b><span>Berlangsung</span></div><div><b>${jobs.filter((j) => jobStatus(j) === "scheduled").length}</b><span>Terjadwal</span></div><div><b>${doneMonth}</b><span>Selesai bulan ini</span></div></div>
    ${jobs.length ? `<div class="mt-jobs">${jobs.slice(0, 4).map((j) => `<button type="button" class="mt-mini mt-mini--btn" data-maint-open="${j.no}"><div><strong>Kamar ${j.no} · ${esc(j.kind)}</strong><span>${jobRange(j)}</span></div>${jobPill(j)}</button>`).join("")}</div>`
      : `<p class="act-hint" style="margin:0">Tidak ada perbaikan berlangsung atau terjadwal.</p>`}
    ${hist.length ? `<div class="maint-hist"><h4>Riwayat terakhir</h4><ul>${hist.map((j) => `<li><button type="button" data-maint-open="${j.no}"><span class="maint-hist__dot${j.state === "cancelled" ? " is-x" : ""}"></span><span><b>Kamar ${j.no} · ${esc(j.kind)}</b><small>${j.state === "cancelled" ? "Dibatalkan" : "Selesai"} · ${fmtDate(new Date(j.doneAt || j.createdAt))}${j.pic ? " · " + esc(j.pic) : ""}</small></span></button></li>`).join("")}</ul></div>` : ""}`;
}

/* Tooltip ringan untuk grafik dashboard */
(() => {
  let tip = null;
  const hide = () => tip && (tip.hidden = true);
  document.addEventListener("pointerover", (e) => {
    const el = e.target.closest("[data-tip]");
    if (!el || !el.closest("[data-view-panel='dashboard']")) return hide();
    if (!tip) { tip = document.createElement("div"); tip.className = "chart-tip"; document.body.appendChild(tip); }
    const [h, ...rest] = el.dataset.tip.split("\n");
    tip.innerHTML = `<b>${esc(h)}</b>${rest.map((x) => `<span>${esc(x)}</span>`).join("")}`;
    tip.hidden = false;
    const r = el.getBoundingClientRect(), w = tip.offsetWidth;
    tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)) + "px";
    tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + "px";
  });
  document.addEventListener("scroll", hide, true);
})();
document.addEventListener("click", (e) => {
  const mo = e.target.closest("[data-maint-open]");
  if (!mo || !Auth.isAdmin()) return;
  openDrawer("unit:" + mo.dataset.maintOpen); ADM.unitTab = "maint"; renderDrawer();
});

/* Keluar dari Panel Admin: langsung kembali ke website (tanpa modal login) */
document.addEventListener("click", (e) => {
  const b = e.target.closest("#admPanel [data-logout]");
  if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation();
  ADM.leaving = true;
  closeDrawer();
  Auth.signOut();
  sessionStorage.setItem("grh_flash", "Anda telah keluar dari Panel Admin");
  location.href = "index.html";
}, true);

/* ==========================================================================
   Tampilan Website — editor halaman (iframe ?cms=edit) & partner
   ========================================================================== */
const CMS_PAGES = [
  { file: "index", id: "beranda", name: "Beranda" },
  { file: "reservasi", id: "reservasi", name: "Hotel" },
  { file: "omah-kebon", id: "omah-kebon", name: "Omah Kebon" },
  { file: "meeting-event", id: "meeting", name: "Meeting & Event" },
  { file: "promo", id: "promo", name: "Promo & Voucher" },
  { file: "blog", id: "blog", name: "Blog" },
];
ADM.cms = { tab: "editor", page: "index", device: "desktop", dirty: 0, edited: 0, ready: false };
const cmsPage = () => CMS_PAGES.find((p) => p.file === ADM.cms.page) || CMS_PAGES[0];
const cmsFrame = () => $("#cmsFrame");
const cmsSend = (type, extra = {}) => cmsFrame()?.contentWindow?.postMessage({ src: "grh-cms", type, ...extra }, "*");
const cmsConfirmLeave = () => !ADM.cms.dirty || confirm(`Ada ${ADM.cms.dirty} perubahan di halaman ${cmsPage().name} yang belum disimpan. Buang perubahan?`);

function renderWebsite() {
  const c = ADM.cms;
  $$("[data-cms-tab]").forEach((b) => { const on = b.dataset.cmsTab === c.tab; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });
  $$("[data-cms-pane]").forEach((p) => (p.hidden = p.dataset.cmsPane !== c.tab));
  $("#ptCount").textContent = getPartners().length;
  document.body.classList.toggle("adm-fit", c.tab === "editor");
  if (c.tab === "editor") renderCmsEditor(); else renderPartnerPane();
}

function renderCmsEditor() {
  const c = ADM.cms, sel = $("#cmsPage");
  if (!sel.options.length) {
    sel.innerHTML = CMS_PAGES.map((p) => `<option value="${p.file}">${esc(p.name)}</option>`).join("");
    sel.value = c.page; sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  if (sel.value !== c.page) { sel.value = c.page; sel.dispatchEvent(new Event("change", { bubbles: true })); }
  $$("[data-cms-device]").forEach((b) => { const on = b.dataset.cmsDevice === c.device; b.classList.toggle("is-active", on); b.setAttribute("aria-selected", on); });
  $("#cmsFrameBox").classList.toggle("is-mobile", c.device === "mobile");
  const f = cmsFrame();
  if (f.dataset.page !== c.page) cmsLoad();
  cmsStatus();
}
function cmsLoad() {
  const c = ADM.cms, f = cmsFrame(), p = cmsPage();
  c.dirty = 0; c.edited = 0; c.ready = false;
  f.dataset.page = c.page;
  $("#cmsLoading").hidden = false;
  $("#cmsUrl").textContent = `greenredhotel.com/${p.file === "index" ? "" : p.file + ".html"}`;
  $("#cmsOpen").href = `${p.file}.html`;
  f.src = `${p.file}.html?cms=edit&t=${Date.now()}`;
  cmsStatus();
}
function cmsStatus() {
  const c = ADM.cms, saved = getCMS(), id = cmsPage().id;
  const stored = Object.keys(saved.text[id] || {}).length + Object.keys(saved.img[id] || {}).length;
  const st = $("#cmsStatus");
  if (!c.ready) st.innerHTML = `<span class="cms-dot"></span>Memuat…`;
  else if (c.dirty) st.innerHTML = `<span class="cms-dot is-warn"></span><b>${c.dirty} perubahan</b> belum disimpan`;
  else st.innerHTML = `<span class="cms-dot is-ok"></span>Tersimpan${stored ? ` · ${stored} bagian diubah` : " · sesuai template"}`;
  $("[data-cms-save]").disabled = !c.dirty;
  $("[data-cms-discard]").disabled = !c.dirty;
  $("[data-cms-reset]").disabled = !c.ready || (!stored && !c.dirty);
}

addEventListener("message", (e) => {
  const f = cmsFrame();
  if (!f || e.source !== f.contentWindow || e.data?.src !== "grh-cms") return;
  const m = e.data, c = ADM.cms;
  if (m.type === "state") { c.ready = true; c.dirty = m.dirty; c.edited = m.edited; $("#cmsLoading").hidden = true; cmsStatus(); }
  if (m.type === "saved") toast(`Perubahan halaman ${cmsPage().name} disimpan & sudah tampil di website`);
  if (m.type === "error") toast(m.msg);
  if (m.type === "partners") { c.tab = "partner"; renderWebsite(); }
  if (m.type === "denied") { $("#cmsLoading").hidden = true; toast("Sesi admin tidak terbaca di halaman. Muat ulang Panel Admin."); }
});
// Halaman tanpa mode edit (mis. gagal muat) tetap menutup loader
document.addEventListener("load", (e) => { if (e.target.id === "cmsFrame") setTimeout(() => { if (!ADM.cms.ready) { $("#cmsLoading").hidden = true; } }, 1500); }, true);
addEventListener("beforeunload", (e) => { if (ADM.view === "website" && ADM.cms.dirty) { e.preventDefault(); e.returnValue = ""; } });

document.addEventListener("change", (e) => {
  if (e.target.id !== "cmsPage") return;
  const v = e.target.value, c = ADM.cms;
  if (v === c.page || !v) return;
  if (!cmsConfirmLeave()) { e.target.value = c.page; e.target.dispatchEvent(new Event("change", { bubbles: true })); return; }
  c.page = v; renderCmsEditor();
});

document.addEventListener("click", (e) => {
  const t = e.target;
  const tab = t.closest("[data-cms-tab]");
  if (tab) { ADM.cms.tab = tab.dataset.cmsTab; renderWebsite(); return; }
  const dev = t.closest("[data-cms-device]");
  if (dev) { ADM.cms.device = dev.dataset.cmsDevice; renderCmsEditor(); return; }
  if (t.closest("[data-cms-save]")) { cmsSend("save"); return; }
  if (t.closest("[data-cms-discard]")) { if (confirm("Buang semua perubahan yang belum disimpan?")) cmsLoad(); return; }
  if (t.closest("[data-cms-reset]")) {
    const p = cmsPage();
    if (!confirm(`Kembalikan semua teks & gambar halaman ${p.name} ke bawaan template? Tindakan ini tidak bisa dibatalkan.`)) return;
    const d = getCMS(); delete d.text[p.id]; delete d.img[p.id]; setCMS(d);
    cmsLoad(); toast(`Halaman ${p.name} dikembalikan ke template`);
  }
});

/* ---------- Partner ---------- */
const ptInitials = (n) => String(n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
async function compressLogo(file, max = 480) {
  if (file.type === "image/svg+xml") { if (file.size > 300 * 1024) throw new Error("big"); return readAsDataURL(file); }
  const src = await readAsDataURL(file);
  const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/png"); // PNG agar latar transparan tetap terjaga
}
function savePartners(list, msg) {
  try { setPartners(list); } catch { toast("Penyimpanan browser penuh. Gunakan logo yang lebih kecil."); return false; }
  $("#ptCount").textContent = list.length;
  ptPreview();
  if (msg) toast(msg);
  return true;
}
function ptPreview() {
  const box = $("#ptPreview");
  if (!box) return;
  const vis = visiblePartners();
  $("#ptVis").textContent = `${vis.length} dari ${getPartners().length} partner tampil`;
  box.innerHTML = vis.length ? `<div class="marquee"><div class="marquee__track">${partnerTrackHtml(vis)}</div></div>`
    : `<p class="pt-empty-prev">Tidak ada partner yang ditampilkan — bagian Partner disembunyikan dari Beranda.</p>`;
}
function ptRow(p, i, n) {
  return `<li class="pt-row${p.show === false ? " is-off" : ""}" data-pt="${p.id}">
    <span class="pt-no">${i + 1}</span>
    <button type="button" class="pt-logo${p.logo ? " has-logo" : ""}" data-pt-logo title="${p.logo ? "Ganti logo" : "Unggah logo"}">
      ${p.logo ? `<img src="${esc(p.logo)}" alt="">` : `<b>${esc(ptInitials(p.name))}</b>`}
      <span class="pt-logo__act">${icon("upload")}${p.logo ? "Ganti" : "Logo"}</span>
    </button>
    <div class="pt-fields">
      <label class="pt-f"><span>Nama partner</span><input class="input" data-pt-f="name" value="${esc(p.name)}" maxlength="60" placeholder="Nama perusahaan / mitra" required></label>
      <label class="pt-f"><span>Link website <em>(opsional)</em></span><input class="input" data-pt-f="url" value="${esc(p.url || "")}" maxlength="200" placeholder="https://"></label>
    </div>
    <label class="switch pt-show"><input type="checkbox" data-pt-f="show"${p.show !== false ? " checked" : ""}><span class="switch__ui"></span><span><b>Tampil</b><small>${p.show !== false ? "di Beranda" : "disembunyikan"}</small></span></label>
    <div class="pt-act">
      ${p.logo ? `<button type="button" class="pt-ibtn" data-pt-unlogo title="Hapus logo">${icon("image")}</button>` : ""}
      <button type="button" class="pt-ibtn pt-up" data-pt-move="-1" title="Naikkan"${i === 0 ? " disabled" : ""}>${icon("chevron")}</button>
      <button type="button" class="pt-ibtn" data-pt-move="1" title="Turunkan"${i === n - 1 ? " disabled" : ""}>${icon("chevron")}</button>
      <button type="button" class="pt-ibtn is-red" data-pt-del title="Hapus partner">${icon("trash")}</button>
    </div>
  </li>`;
}
function renderPartnerPane() {
  const list = getPartners();
  $("#ptPane").innerHTML = `
    <div class="adm-card pt-prev-card">
      <div class="adm-card__title"><div><h3>Pratinjau di Beranda</h3><p class="card-sub" id="ptVis"></p></div><a class="link-arrow" href="index.html#partner" target="_blank" rel="noopener" style="font-size:12px">Lihat di website <i data-icon="arrow"></i></a></div>
      <div class="pt-prev" id="ptPreview"></div>
    </div>
    <div class="adm-card mt-24">
      <div class="adm-card__title"><div><h3>Daftar partner</h3><p class="card-sub">Urutan di sini = urutan di website. Logo PNG/SVG berlatar transparan, maks. 2 MB. Tersimpan otomatis.</p></div>
        <button type="button" class="btn btn--primary btn--sm" data-pt-add>${icon("plus")}Tambah partner</button></div>
      ${list.length ? `<ol class="pt-list">${list.map((p, i) => ptRow(p, i, list.length)).join("")}</ol>`
        : `<div class="pt-empty">${icon("handshake")}<b>Belum ada partner</b><span>Tambahkan logo mitra, travel agent, OTA atau perusahaan rekanan hotel.</span><button type="button" class="btn btn--outline btn--sm" data-pt-add>${icon("plus")}Tambah partner pertama</button></div>`}
      <input type="file" id="ptFile" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
    </div>`;
  renderIcons($("#ptPane"));
  ptPreview();
}
const ptFind = (el) => el.closest("[data-pt]")?.dataset.pt;
document.addEventListener("click", (e) => {
  const t = e.target;
  if (!t.closest("#ptPane")) return;
  if (t.closest("[data-pt-add]")) {
    const list = getPartners(), p = { id: "p" + Date.now().toString(36), name: "Partner baru", logo: "", url: "", show: true };
    list.push(p);
    if (!savePartners(list)) return;
    renderPartnerPane();
    const inp = $(`[data-pt="${p.id}"] [data-pt-f="name"]`); inp?.focus(); inp?.select();
    inp?.scrollIntoView({ block: "center", behavior: "smooth" });
    return;
  }
  const id = ptFind(t);
  if (!id) return;
  const list = getPartners(), i = list.findIndex((p) => p.id === id);
  if (i < 0) return;
  if (t.closest("[data-pt-logo]")) { const f = $("#ptFile"); f._id = id; f.value = ""; f.click(); return; }
  if (t.closest("[data-pt-unlogo]")) { list[i].logo = ""; savePartners(list, "Logo dihapus — nama partner ditampilkan"); renderPartnerPane(); return; }
  const mv = t.closest("[data-pt-move]");
  if (mv) {
    const j = i + Number(mv.dataset.ptMove);
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    savePartners(list); renderPartnerPane();
    $(`[data-pt="${id}"] [data-pt-move="${mv.dataset.ptMove}"]`)?.focus();
    return;
  }
  if (t.closest("[data-pt-del]")) {
    if (!confirm(`Hapus partner "${list[i].name}" dari website?`)) return;
    const [gone] = list.splice(i, 1);
    savePartners(list, `${gone.name} dihapus`); renderPartnerPane();
  }
});
document.addEventListener("change", async (e) => {
  const t = e.target;
  if (t.id === "ptFile") {
    const f = t.files[0], id = t._id;
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast("Logo harus berupa gambar (PNG, JPG, WebP atau SVG)");
    if (f.size > 2 * 1024 * 1024) return toast("Ukuran logo maksimal 2 MB");
    try {
      const logo = await compressLogo(f);
      const list = getPartners(), p = list.find((x) => x.id === id);
      if (!p) return;
      p.logo = logo;
      if (savePartners(list, `Logo ${p.name} diperbarui`)) renderPartnerPane();
    } catch { toast("Logo tidak bisa dibaca. Coba file lain (SVG maks. 300 KB)."); }
    return;
  }
  const fld = t.closest?.("[data-pt-f]");
  if (!fld || !t.closest("#ptPane")) return;
  const id = ptFind(t), list = getPartners(), p = list.find((x) => x.id === id);
  if (!p) return;
  const k = fld.dataset.ptF;
  if (k === "name") {
    const v = t.value.trim();
    if (!v) { t.value = p.name; toast("Nama partner wajib diisi"); return; }
    p.name = v;
    const b = $(`[data-pt="${id}"] .pt-logo b`); if (b) b.textContent = ptInitials(v);
  }
  if (k === "url") {
    let v = t.value.trim();
    if (v && !/^https?:\/\//i.test(v)) v = "https://" + v;
    if (v && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v)) { toast("Format link tidak valid, contoh: https://namapartner.com"); t.value = p.url || ""; return; }
    p.url = v; t.value = v;
  }
  if (k === "show") {
    p.show = t.checked;
    const row = t.closest(".pt-row"); row.classList.toggle("is-off", !t.checked);
    $("small", t.closest(".switch")).textContent = t.checked ? "di Beranda" : "disembunyikan";
  }
  savePartners(list, k === "show" ? `${p.name} ${p.show ? "ditampilkan" : "disembunyikan"}` : "Partner disimpan");
});
addEventListener("storage", (e) => { if (e.key === PARTNER_KEY && ADM.view === "website" && ADM.cms.tab === "partner") renderPartnerPane(); });
