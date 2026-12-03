const SAMPLE = [
  { kode: "CRR4A01", bosnet: 25, fisik: 25, rak: "2A10", tipe: "BECERAN", sudahInput: true },
  { kode: "CRR4A02", bosnet: 13, fisik: 0,  rak: "2A09", tipe: "BECERAN", sudahInput: false },
  { kode: "CRR4A03", bosnet: 10, fisik: 10, rak: "2A04", tipe: "BECERAN", sudahInput: true },
  { kode: "CRR4A04", bosnet: 10, fisik: 0,  rak: "2A04", tipe: "BECERAN", sudahInput: false },
  { kode: "CRR4C05", bosnet: 123, fisik: 123, rak: "2A06", tipe: "UTUHAN", sudahInput: true },
  { kode: "CRR4A06", bosnet: 60, fisik: 0,  rak: "2A05", tipe: "BECERAN", sudahInput: false }
];

let rows = JSON.parse(JSON.stringify(SAMPLE));
let mode = "BECERAN";
let chip = "ALL";
let riwayatInput = [];

function toast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("show"), 2000);
}

function kembaliKeMenuUtama() {
  if (typeof window.parent?.tutupSubPageStomo === "function") {
    window.parent.tutupSubPageStomo();
    return;
  }
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: "CLOSE_SUBAPP" }, "*");
    return;
  }
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "../index.html";
  }
}

function pindahTab(id) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.getElementById("panel-" + id)?.classList.add("active");

  document.querySelectorAll(".f-nav-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === id);
  });

  if (id === "review") renderReview();
  if (id === "selisih") renderSelisih();
}

function setMode(nextMode) {
  mode = nextMode;
  const isBeceran = mode === "BECERAN";

  document.getElementById("mode-beceran")?.classList.toggle("active", isBeceran);
  document.getElementById("mode-utuhan")?.classList.toggle("active", !isBeceran);

  const subBeceran = document.getElementById("subform-beceran");
  const subUtuhan = document.getElementById("subform-utuhan");
  const qtyInput = document.getElementById("f-qty");

  if (subBeceran) subBeceran.style.display = isBeceran ? "block" : "none";
  if (subUtuhan) subUtuhan.style.display = isBeceran ? "none" : "block";

  if (qtyInput) {
    qtyInput.required = isBeceran;
    if (!isBeceran) qtyInput.value = "";
  }
}

function resetForm() {
  document.getElementById("form-lapangan")?.reset();
  const saranEl = document.getElementById("hp-saran-container");
  if (saranEl) saranEl.style.display = "none";
  const infoEl = document.getElementById("label-info-kode-terpilih");
  if (infoEl) infoEl.textContent = "";
  setMode("BECERAN");
}

function onKodeInput(val) {
  const kode = String(val || "").toUpperCase();
  const inputEl = document.getElementById("f-kode");
  if (inputEl) inputEl.value = kode;

  const infoEl = document.getElementById("label-info-kode-terpilih");
  const saranEl = document.getElementById("hp-saran-container");
  const ketemu = rows.find(r => r.kode === kode);

  if (infoEl) {
    infoEl.textContent = ketemu ? `BOS: ${ketemu.bosnet} • RAK: ${ketemu.rak}` : "";
  }

  if (!saranEl) return;
  if (!kode) {
    saranEl.style.display = "none";
    saranEl.innerHTML = "";
    return;
  }

  const cocok = rows.filter(r => r.kode.includes(kode)).slice(0, 6);
  if (!cocok.length) {
    saranEl.style.display = "none";
    return;
  }

  saranEl.innerHTML = cocok.map(r => `
    <div class="saran-item" onclick="pilihSaranKode('${r.kode}')">
      <span>${r.kode}</span>
      <span style="color:var(--text-sub);">BOS ${r.bosnet} • ${r.rak}</span>
    </div>
  `).join("");
  saranEl.style.display = "block";
}

function pilihSaranKode(kode) {
  const inputEl = document.getElementById("f-kode");
  if (inputEl) inputEl.value = kode;
  const saranEl = document.getElementById("hp-saran-container");
  if (saranEl) saranEl.style.display = "none";
  onKodeInput(kode);
}

function bukaKalkulatorHP() {
  const elQty = document.getElementById("f-qty");
  const ekspresi = prompt("Kalkulator Qty (contoh: 12+6 atau 2*24):", elQty?.value || "");
  if (ekspresi === null || !ekspresi.trim() || !elQty) return;

  const bersih = ekspresi.replace(/[^0-9+\-*/().\s]/g, "");
  try {
    const hasil = Function(`"use strict"; return (${bersih});`)();
    if (typeof hasil === "number" && Number.isFinite(hasil)) {
      elQty.value = Math.max(0, Math.round(hasil));
      toast(`Hasil kalkulator: ${elQty.value}`);
    }
  } catch (_) {
    toast("Format hitungan belum valid.");
  }
}

function bukaScannerQRHP(jenisRak) {
  const targetId = jenisRak === "utuhan" ? "f-rak-utuhan" : "f-rak-beceran";
  const elRak = document.getElementById(targetId);
  const hasil = prompt(`Scan / Input QR Rak (${jenisRak.toUpperCase()}):`, elRak?.value || "");
  if (hasil !== null && hasil.trim() && elRak) {
    elRak.value = hasil.trim().toUpperCase();
    toast(`Rak ${jenisRak}: ${elRak.value}`);
  }
}

function fokusKeRiwayatTerbaru() {
  const container = document.getElementById("history-list");
  if (!container) return;

  const scrollKeBawah = () => {
    container.scrollTop = container.scrollHeight;
  };

  scrollKeBawah();
  requestAnimationFrame(() => {
    scrollKeBawah();
    setTimeout(scrollKeBawah, 50);
  });
}

function renderRiwayatInput() {
  const container = document.getElementById("history-list");
  const counter = document.getElementById("history-count");
  if (!container) return;

  const totalRiwayat = riwayatInput.length;
  if (counter) {
    counter.textContent = totalRiwayat <= 3 ? `${totalRiwayat} / 3` : `${totalRiwayat} Riwayat`;
  }

  if (!totalRiwayat) {
    container.innerHTML = `
      <div class="history-meta" style="text-align:center;padding:8px 0;">
        Belum ada riwayat input terbaru pada sesi ini.
      </div>
    `;
    return;
  }

  container.innerHTML = riwayatInput.map((item, index) => {
    const isNewest = index === totalRiwayat - 1;
    return `
      <div class="history-entry ${isNewest ? "is-newest" : ""}">
        <div class="history-main">
          <div class="history-title">${index + 1}. ${item.kode} • Qty ${item.qty} (${item.tipe})</div>
          <div class="history-meta">Lokasi: ${item.rak}</div>
        </div>
        <div class="history-time">${item.jam}</div>
      </div>
    `;
  }).join("");

  fokusKeRiwayatTerbaru();
}

function submitLapangan(e) {
  e.preventDefault();
  const kode = document.getElementById("f-kode").value.trim().toUpperCase();
  const rak = (mode === "BECERAN"
    ? document.getElementById("f-rak-beceran").value
    : document.getElementById("f-rak-utuhan").value
  ).trim().toUpperCase() || "-";

  if (!kode) return;

  const idx = rows.findIndex(r => r.kode === kode);
  const qty = mode === "BECERAN"
    ? Number(document.getElementById("f-qty").value || 0)
    : Number(idx >= 0 ? rows[idx].bosnet : 0);

  if (idx >= 0) {
    rows[idx].fisik = qty;
    rows[idx].rak = rak;
    rows[idx].tipe = mode;
    rows[idx].sudahInput = true;
  } else {
    rows.unshift({ kode, bosnet: qty, fisik: qty, rak, tipe: mode, sudahInput: true });
  }

  const jam = new Date().toTimeString().slice(0, 8);
  riwayatInput.push({ kode, qty, rak, tipe: mode, jam });

  renderRiwayatInput();
  refreshStats();
  renderReview();
  renderSelisih();
  resetForm();
  toast(`Tersimpan: ${kode} (${mode === "UTUHAN" ? "Utuhan • " + qty : qty})`);
}

function refreshStats() {
  let ok = 0, diffCount = 0, sumDiff = 0;
  let belumInputUnit = 0, belumInputItem = 0;

  rows.forEach(r => {
    if (!r.sudahInput) {
      belumInputItem++;
      belumInputUnit += Number(r.bosnet || 0);
    }

    const d = r.fisik - r.bosnet;
    if (d === 0) ok++;
    else {
      diffCount++;
      sumDiff += d;
    }
  });

  document.getElementById("m-total").textContent = rows.length;
  document.getElementById("m-ok").textContent = ok;
  document.getElementById("m-diff").textContent = diffCount;

  const elUninputTotal = document.getElementById("card-uninput-total");
  if (elUninputTotal) {
    elUninputTotal.innerHTML = `${belumInputUnit} <span>UNIT</span>`;
  }
  const elUninputItems = document.getElementById("card-uninput-items");
  if (elUninputItems) {
    elUninputItems.textContent = `${belumInputItem} item belum diinput`;
  }

  const sign = sumDiff > 0 ? "+" : "";
  const elSelisihBig = document.getElementById("selisih-big");
  if (elSelisihBig) {
    elSelisihBig.innerHTML = `${sign}${sumDiff} <span>UNIT</span>`;
  }
}

function setChip(nextChip, el) {
  chip = nextChip;
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
  if (el) el.classList.add("active");
  renderReview();
}

function renderReview() {
  const q = (document.getElementById("q-review")?.value || "").trim().toUpperCase();
  const list = document.getElementById("list-review");
  if (!list) return;

  const items = rows.filter(r => {
    const d = r.fisik - r.bosnet;
    const okChip = chip === "ALL" || (chip === "SESUAI" && d === 0) || (chip === "SELISIH" && d !== 0);
    const okQ = !q || r.kode.includes(q) || r.rak.toUpperCase().includes(q);
    return okChip && okQ;
  });

  if (!items.length) {
    list.innerHTML = `<div class="row-sub" style="text-align:center;padding:14px;">Tidak ada data cocok.</div>`;
    return;
  }

  list.innerHTML = items.map(r => {
    const d = r.fisik - r.bosnet;
    const isOk = d === 0;
    const dTxt = d > 0 ? `+${d}` : `${d}`;
    return `
      <div class="row-card">
        <div>
          <div class="row-code">${r.kode}</div>
          <div class="row-sub">Rak ${r.rak} • ${r.tipe} • BOS ${r.bosnet}</div>
        </div>
        <div class="row-right">
          <div class="row-qty">Fisik ${r.fisik}</div>
          <span class="pill-badge ${isOk ? "pill-ok" : "pill-diff"}">
            ${isOk ? "SESUAI" : `SELISIH ${dTxt}`}
          </span>
        </div>
      </div>
    `;
  }).join("");
}

function renderSelisih() {
  const list = document.getElementById("list-selisih");
  if (!list) return;

  const items = rows.filter(r => (r.fisik - r.bosnet) !== 0);
  if (!items.length) {
    list.innerHTML = `<div class="row-sub" style="text-align:center;padding:14px;">Semua item sesuai.</div>`;
    return;
  }

  list.innerHTML = items.map(r => {
    const d = r.fisik - r.bosnet;
    const dTxt = d > 0 ? `+${d}` : `${d}`;
    return `
      <div class="row-card">
        <div>
          <div class="row-code">${r.kode}</div>
          <div class="row-sub">Rak ${r.rak} • BOS ${r.bosnet} → Fisik ${r.fisik}</div>
        </div>
        <div class="row-right">
          <div class="row-qty" style="color:var(--warn-text);">${dTxt}</div>
          <span class="pill-badge pill-diff">SELISIH</span>
        </div>
      </div>
    `;
  }).join("");
}

function changeDate(v) {
  if (!v) return;
  const elPeriod = document.getElementById("card-period");
  if (elPeriod) elPeriod.textContent = `Master Stok: ${v}`;
  toast(`Tanggal: ${v}`);
}

function resetSample() {
  rows = JSON.parse(JSON.stringify(SAMPLE));
  riwayatInput = [];
  renderRiwayatInput();
  refreshStats();
  renderReview();
  renderSelisih();
  toast("Data contoh direset");
}

refreshStats();
renderReview();
renderSelisih();