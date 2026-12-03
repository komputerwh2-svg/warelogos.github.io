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

// BLOK PENGATURAN MASTER DATA WH-3 //
(function () {
  const DB_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";

  const KEY_MASTER_META = "stok_wh3_master_meta";
  const KEY_BARANG_META = "stok_wh3_master_barang_meta";
  const KEY_HASIL_CEK   = "stok_wh3_hasil_cek_fisik";

  const IDB_NAME  = "stok_wh3_offline_db";
  const IDB_STORE = "master_stok";

  function formatSlash(yyyymmdd) {
    if (!/^\d{8}$/.test(yyyymmdd)) return yyyymmdd || "-";
    return `${yyyymmdd.slice(6, 8)}/${yyyymmdd.slice(4, 6)}/${yyyymmdd.slice(0, 4)}`;
  }

  function hitungRecord(data) {
    if (!data) return 0;
    if (Array.isArray(data)) return data.length;
    if (typeof data === "object") return Object.keys(data).length;
    return 0;
  }

  function notifyToast(msg) {
    if (typeof window.toast === "function") {
      window.toast(msg);
    } else {
      alert(msg);
    }
  }

  function bukaIDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB tidak tersedia"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbPut(key, val) {
    const db = await bukaIDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await bukaIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function idbDelete(key) {
    try {
      const db = await bukaIDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  function getHasilCekLokal() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_HASIL_CEK) || "[]");
      if (Array.isArray(raw)) return raw;
      if (raw && typeof raw === "object") return Object.values(raw);
      return [];
    } catch (_) {
      return [];
    }
  }

  function setBadgeBarang(isAktif) {
    const badgeEl = document.getElementById("wh3-status-badge-barang");
    if (!badgeEl) return;
    if (isAktif) {
      badgeEl.textContent = "Master Barang Aktif";
      badgeEl.style.background = "#dcfce7";
      badgeEl.style.color = "#15803d";
    } else {
      badgeEl.textContent = "Nonaktif";
      badgeEl.style.background = "#fee2e2";
      badgeEl.style.color = "#b91c1c";
    }
  }

  async function refreshUIWH3() {
    const stokMeta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    const stokData = await idbGet("stok_harian");
    const blokData = await idbGet("stok_blok");

    const barangMeta = JSON.parse(localStorage.getItem(KEY_BARANG_META) || "null");
    const barangData = await idbGet("master_barang");

    const hasil = getHasilCekLokal();
    const belumUpload = hasil.filter((x) => !x || !x.uploaded);

    const badgeEl = document.getElementById("wh3-badge-status-master");
    const subDownloadEl = document.getElementById("wh3-sub-download");
    const subBarangEl = document.getElementById("wh3-sub-master-barang");
    const btnBarangLabelEl = document.getElementById("wh3-btn-label-barang");
    const subMasterDataEl = document.getElementById("wh3-sub-master-data");
    const subUploadEl = document.getElementById("wh3-sub-upload");

    const jmlStok = stokData ? hitungRecord(stokData) : 0;
    const jmlBlok = blokData ? hitungRecord(blokData) : 0;
    const isBarangAktif = Boolean(barangData && hitungRecord(barangData) > 0);
    const jmlBarang = isBarangAktif ? hitungRecord(barangData) : 0;

    setBadgeBarang(isBarangAktif);

    if (badgeEl) {
      if (stokMeta && stokData && isBarangAktif) {
        badgeEl.textContent = `Offline (${stokMeta.tanggalFormatted}) • Barang Aktif`;
      } else if (stokMeta && stokData) {
        badgeEl.textContent = `Stok Offline (${stokMeta.tanggalFormatted})`;
      } else if (isBarangAktif) {
        badgeEl.textContent = `Barang Aktif (${jmlBarang})`;
      } else {
        badgeEl.textContent = "Belum Download";
      }
    }

    if (subDownloadEl) {
      subDownloadEl.textContent = (stokMeta && stokData)
        ? `Tersimpan: ${stokMeta.tanggalFormatted} (${jmlStok} stok • ${jmlBlok} blok)`
        : "Pilih tanggal stok_wh3 + stok_blok harian untuk disimpan offline";
    }

    if (subBarangEl) {
      subBarangEl.textContent = isBarangAktif
        ? `Master Barang Aktif: tersimpan di perangkat (${jmlBarang} kode acuan utuhan)`
        : "Nonaktif: belum tersimpan atau sudah terhapus dari perangkat";
    }

    if (btnBarangLabelEl) {
      btnBarangLabelEl.textContent = isBarangAktif ? "Update ›" : "Unduh ›";
    }

    if (subMasterDataEl) {
      const tglLabel = (stokMeta && stokData) ? `${stokMeta.tanggalFormatted} (${jmlStok} item)` : "-";
      const brgStatusLabel = isBarangAktif ? `Aktif (${jmlBarang})` : "Nonaktif";
      subMasterDataEl.textContent = `Stok & Blok: ${tglLabel} | Master Barang: ${brgStatusLabel}`;
    }

    if (subUploadEl) {
      subUploadEl.textContent = `${belumUpload.length} data hasil cek fisik siap diunggah`;
    }

    // Detail panel
    const metaTglEl = document.getElementById("wh3-meta-tanggal");
    const metaNodeEl = document.getElementById("wh3-meta-node");
    const metaJmlEl = document.getElementById("wh3-meta-jumlah");
    const metaBlokJmlEl = document.getElementById("wh3-meta-blok-jumlah");
    const metaWaktuEl = document.getElementById("wh3-meta-waktu");

    const metaBrgStatusEl = document.getElementById("wh3-meta-barang-status");
    const metaBrgJmlEl = document.getElementById("wh3-meta-barang-jumlah");
    const metaBrgWaktuEl = document.getElementById("wh3-meta-barang-waktu");

    if (metaTglEl) metaTglEl.textContent = (stokMeta && stokData) ? stokMeta.tanggalFormatted : "-";
    if (metaNodeEl) metaNodeEl.textContent = (stokMeta && stokData) ? stokMeta.nodeKey : "-";
    if (metaJmlEl) metaJmlEl.textContent = String(jmlStok);
    if (metaBlokJmlEl) metaBlokJmlEl.textContent = `${jmlBlok} blok`;
    if (metaWaktuEl) {
      metaWaktuEl.textContent = (stokMeta && stokData && stokMeta.downloadedAt)
        ? new Date(stokMeta.downloadedAt).toLocaleString("id-ID")
        : "-";
    }

    if (metaBrgStatusEl) metaBrgStatusEl.textContent = isBarangAktif ? "Master Barang Aktif" : "Nonaktif";
    if (metaBrgJmlEl) metaBrgJmlEl.textContent = String(jmlBarang);
    if (metaBrgWaktuEl) {
      metaBrgWaktuEl.textContent = (isBarangAktif && barangMeta && barangMeta.downloadedAt)
        ? new Date(barangMeta.downloadedAt).toLocaleString("id-ID")
        : "-";
    }
  }

  /* --- 1. DOWNLOAD MASTER STOK & BLOK (HARIAN) --- */
  window.bukaModalMasterStokWH3 = async function () {
    const modal = document.getElementById("wh3-modal-master-stok");
    const listEl = document.getElementById("wh3-list-tanggal-master");
    if (!modal || !listEl) return;

    modal.style.display = "flex";
    listEl.innerHTML = `<div style="font-size:12px;color:#64748b;text-align:center;padding:16px 0;">Mengambil daftar tanggal stok_wh3...</div>`;

    try {
      const res = await fetch(`${DB_URL}/stok_wh3.json?shallow=true`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const keysObj = await res.json();

      const tanggalList = Object.keys(keysObj || {})
        .filter((k) => k.startsWith("stokwh3_"))
        .map((k) => k.replace("stokwh3_", "").trim())
        .filter((t) => /^\d{8}$/.test(t))
        .sort((a, b) => b.localeCompare(a));

      if (!tanggalList.length) {
        listEl.innerHTML = `<div style="font-size:12px;color:#64748b;text-align:center;padding:16px 0;">Tidak ada data di stok_wh3.</div>`;
        return;
      }

      const metaAktif = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");

      listEl.innerHTML = tanggalList.map((yyyymmdd) => {
        const isAktif = metaAktif && metaAktif.tanggal === yyyymmdd;
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid ${isAktif ? "#10b981" : "#e2e8f0"};border-radius:10px;background:${isAktif ? "#ecfdf5" : "#ffffff"};">
            <div>
              <div style="font-size:12px;font-weight:700;color:#0f172a;">
                📅 Stok Bosnet: ${formatSlash(yyyymmdd)}
              </div>
              <div style="font-size:11px;color:#64748b;margin-top:2px;">
                ${isAktif ? "Sudah diunduh (stok + blok aktif offline)" : "Unduh master stok tanggal & akumulasi stok blok"}
              </div>
            </div>
            <button type="button" onclick="unduhMasterStokWH3('${yyyymmdd}', this)" style="padding:6px 12px;border-radius:8px;border:none;background:#2563eb;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;">
              Pilih
            </button>
          </div>
        `;
      }).join("");
    } catch (err) {
      console.error(err);
      listEl.innerHTML = `<div style="font-size:12px;color:#dc2626;text-align:center;padding:16px 0;">Gagal memuat daftar tanggal. Cek koneksi internet.</div>`;
    }
  };

  window.tutupModalMasterStokWH3 = function () {
    const modal = document.getElementById("wh3-modal-master-stok");
    if (modal) modal.style.display = "none";
  };

  window.unduhMasterStokWH3 = async function (yyyymmdd, btnEl) {
    const teksAwal = btnEl ? btnEl.textContent : "Pilih";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "Unduh...";
    }

    try {
      const nodeKey = `stokwh3_${yyyymmdd}`;

      // Tarik data stok harian (stok_wh3) dan akumulasi stok blok (stok_blok) bersamaan
      const [resStok, resBlok] = await Promise.all([
        fetch(`${DB_URL}/stok_wh3/${nodeKey}.json`),
        fetch(`${DB_URL}/stok_blok.json`)
      ]);

      if (!resStok.ok) throw new Error(`HTTP Stok ${resStok.status}`);
      if (!resBlok.ok) throw new Error(`HTTP Blok ${resBlok.status}`);

      const [payloadStok, payloadBlok] = await Promise.all([
        resStok.json(),
        resBlok.json()
      ]);

      if (!payloadStok) throw new Error("Data stok kosong");

      const meta = {
        tanggal: yyyymmdd,
        tanggalFormatted: formatSlash(yyyymmdd),
        nodeKey,
        gudang: "WH-3",
        jumlahBlok: hitungRecord(payloadBlok),
        downloadedAt: new Date().toISOString()
      };

      localStorage.setItem(KEY_MASTER_META, JSON.stringify(meta));
      await idbPut("stok_harian", payloadStok);
      await idbPut("stok_blok", payloadBlok || {});

      await refreshUIWH3();
      window.tutupModalMasterStokWH3();
      notifyToast(`Master Stok & Blok (${meta.tanggalFormatted}) tersimpan offline`);

      window.dispatchEvent(new CustomEvent("stok_wh3:masterStokDownloaded", {
        detail: { meta, data: payloadStok, blok: payloadBlok || {} }
      }));
    } catch (err) {
      console.error(err);
      notifyToast(`Gagal mengunduh master stok & blok ${formatSlash(yyyymmdd)}`);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = teksAwal;
      }
    }
  };

  /* --- 2. DOWNLOAD MASTER BARANG (PERSISTEN / ACUAN QTY UTUHAN) --- */
  window.unduhMasterBarangWH3 = async function (btnEl) {
    const labelEl = document.getElementById("wh3-btn-label-barang");
    const teksAwal = labelEl ? labelEl.textContent : "Unduh ›";
    if (btnEl) btnEl.disabled = true;
    if (labelEl) labelEl.textContent = "Unduh...";

    try {
      const res = await fetch(`${DB_URL}/master_barang.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payloadBarang = await res.json();
      if (!payloadBarang) throw new Error("Data master_barang kosong");

      const metaBarang = {
        node: "master_barang",
        persistent: true,
        downloadedAt: new Date().toISOString()
      };

      localStorage.setItem(KEY_BARANG_META, JSON.stringify(metaBarang));
      await idbPut("master_barang", payloadBarang);

      await refreshUIWH3();
      notifyToast(`Master Barang Aktif (${hitungRecord(payloadBarang)} kode) tersimpan di perangkat`);

      window.dispatchEvent(new CustomEvent("stok_wh3:masterBarangDownloaded", {
        detail: { meta: metaBarang, data: payloadBarang }
      }));
    } catch (err) {
      console.error(err);
      notifyToast("Gagal mengunduh master_barang. Cek koneksi internet.");
    } finally {
      if (btnEl) btnEl.disabled = false;
      if (labelEl) labelEl.textContent = teksAwal;
    }
  };

  /* --- 3. MASTER DATA (DETAIL & HAPUS) --- */
  window.toggleDetailMasterDataWH3 = function () {
    const box = document.getElementById("wh3-detail-master-box");
    if (!box) return;
    box.style.display = (box.style.display === "none" || !box.style.display) ? "block" : "none";
    refreshUIWH3();
  };

  window.hapusMasterStokOfflineWH3 = async function () {
    if (!confirm("Hapus master stok & blok harian WH-3 yang tersimpan offline?")) return;
    localStorage.removeItem(KEY_MASTER_META);
    await idbDelete("stok_harian");
    await idbDelete("stok_blok");
    await refreshUIWH3();
    notifyToast("Master stok & blok harian WH-3 dihapus");
  };

  window.hapusMasterBarangOfflineWH3 = async function () {
    if (!confirm("Hapus master_barang dari perangkat? Status akan menjadi Nonaktif.")) return;
    localStorage.removeItem(KEY_BARANG_META);
    await idbDelete("master_barang");
    await refreshUIWH3();
    notifyToast("Master Barang dihapus (Status: Nonaktif)");
  };

  /* --- 4. UPLOAD DATA STOK --- */
  window.uploadDataStokWH3 = async function () {
    const meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    const tgl = (meta && meta.tanggal) || new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const semua = getHasilCekLokal();
    const antrean = semua.filter((x) => !x || !x.uploaded);

    if (!antrean.length) {
      notifyToast("Tidak ada data cek fisik baru untuk diunggah");
      return;
    }

    try {
      const res = await fetch(`${DB_URL}/stok_wh3_opname/opnamewh3_${tgl}.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gudang: "WH-3",
          tanggalMaster: tgl,
          uploadedAt: new Date().toISOString(),
          items: antrean
        })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const updated = semua.map((x) => ({
        ...x,
        uploaded: true,
        uploadedAt: x.uploaded ? x.uploadedAt : new Date().toISOString()
      }));
      localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(updated));
      await refreshUIWH3();
      notifyToast(`Berhasil upload ${antrean.length} data stok WH-3`);
    } catch (err) {
      console.error(err);
      notifyToast("Gagal upload data stok WH-3");
    }
  };

  // Helper publik untuk tab Input / Review / Selisih
  window.getMasterStokWH3Offline = async function () {
    const meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    const stok = await idbGet("stok_harian");
    const blok = await idbGet("stok_blok");
    return { meta, stok, blok };
  };

  window.getMasterBarangWH3Offline = async function () {
    const meta = JSON.parse(localStorage.getItem(KEY_BARANG_META) || "null");
    const data = await idbGet("master_barang");
    const aktif = Boolean(data && hitungRecord(data) > 0);
    return { aktif, meta, data };
  };

  document.addEventListener("DOMContentLoaded", refreshUIWH3);
})();

// SINKRONISASI TAB INPUT DENGAN MASTER STOK OFFLINE WH-3 //
(function () {
  const KEY_MASTER_META = "stok_wh3_master_meta";
  const DEFAULT_PERIODE_WH3 = ""; // siklus sekali pakai: download -> input -> upload -> reset
  const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function parseTanggalYYYYMMDD(raw) {
    if (!raw) return null;
    const digits = String(raw).replace(/\D/g, "");
    if (digits.length !== 8) return null;

    const tahun = Number(digits.slice(0, 4));
    const bulan = Number(digits.slice(4, 6));
    const tanggal = Number(digits.slice(6, 8));

    const dt = new Date(tahun, bulan - 1, tanggal);
    if (
      dt.getFullYear() !== tahun ||
      dt.getMonth() !== bulan - 1 ||
      dt.getDate() !== tanggal
    ) {
      return null;
    }

    return {
      dt,
      hari: NAMA_HARI[dt.getDay()],
      dd: String(tanggal).padStart(2, "0"),
      mm: String(bulan).padStart(2, "0"),
      yyyy: String(tahun)
    };
  }

  function formatLabelMasterStok(raw) {
    const info = parseTanggalYYYYMMDD(raw);
    if (!info) return "Belum Ada Master Stok";
    return `${info.hari}, ${info.dd}/${info.mm}/${info.yyyy}`;
  }

  window.sinkronkanCardPeriodWH3 = function () {
    const periodEl = document.getElementById("card-period");
    if (!periodEl) return;

    let sumberTanggal = DEFAULT_PERIODE_WH3;
    try {
      const meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
      if (meta && meta.tanggal) {
        sumberTanggal = meta.tanggal;
      }
    } catch (_) {}

    periodEl.textContent = `Master Stok Aktif : ${formatLabelMasterStok(sumberTanggal)}`;
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanCardPeriodWH3();

    const btnHapusStok = document.querySelector('button[onclick="hapusMasterStokOfflineWH3()"]');
    if (btnHapusStok) {
      btnHapusStok.addEventListener("click", () => {
        setTimeout(() => window.sinkronkanCardPeriodWH3(), 150);
      });
    }
  });

  window.addEventListener("stok_wh3:masterStokDownloaded", () => {
    window.sinkronkanCardPeriodWH3();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_MASTER_META) {
      window.sinkronkanCardPeriodWH3();
    }
  });
})();

// SINKRONISASI WALLET BODY SPLIT TAB INPUT WH-3 //
(function () {
  const KEY_MASTER_META = "stok_wh3_master_meta";
  const KEY_HASIL_CEK   = "stok_wh3_hasil_cek_fisik";
  const IDB_NAME        = "stok_wh3_offline_db";
  const IDB_STORE       = "master_stok";

  function bukaIDB() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB tidak tersedia"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await bukaIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  function toList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "object") return Object.values(raw);
    return [];
  }

  function parseAngka(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    // Dukungan format ribuan titik Indonesia (misal 2.185 -> 2185)
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function getKodeItem(item) {
    if (!item || typeof item !== "object") return "";
    return String(item.kode || item.KODE || item.kode_barang || item.sku || "").trim().toUpperCase();
  }

  // Bangun peta akumulasi stok_blok per kode barang dari struktur blok (BLOK 18CD, BLOK 18E, BLOK 18F, RETUR, dll.)
  function bangunMapStokBlok(blokRaw) {
    const mapBlok = new Map();
    if (!blokRaw || typeof blokRaw !== "object") return mapBlok;

    function kumpulkan(node) {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(kumpulkan);
        return;
      }
      if (typeof node === "object") {
        const kodeLangsung = getKodeItem(node);
        const qtyLangsung = parseAngka(
          node.total ?? node.TOTAL ?? node.qty ?? node.QTY ?? node.stok ?? node.STOK ?? node.jumlah
        );
        if (kodeLangsung && qtyLangsung !== null) {
          mapBlok.set(kodeLangsung, (mapBlok.get(kodeLangsung) || 0) + qtyLangsung);
          return;
        }
        Object.entries(node).forEach(([k, v]) => {
          const keyUpper = String(k || "").trim().toUpperCase();
          if (typeof v === "number") {
            if (keyUpper) mapBlok.set(keyUpper, (mapBlok.get(keyUpper) || 0) + v);
          } else if (v && typeof v === "object") {
            const kodeAnak = getKodeItem(v) || keyUpper;
            const qtyAnak = parseAngka(
              v.total ?? v.TOTAL ?? v.qty ?? v.QTY ?? v.stok ?? v.STOK ?? v.jumlah
            );
            if (kodeAnak && qtyAnak !== null && !v.items && !v.data) {
              mapBlok.set(kodeAnak, (mapBlok.get(kodeAnak) || 0) + qtyAnak);
            } else {
              kumpulkan(v);
            }
          }
        });
      }
    }

    kumpulkan(blokRaw);
    return mapBlok;
  }

  function getHasilCekMap() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_HASIL_CEK) || "[]");
      toList(raw).forEach((entry) => {
        if (!entry || typeof entry !== "object") return;
        const kode = getKodeItem(entry);
        if (kode) map.set(kode, entry);
      });
    } catch (_) {}
    return map;
  }

  window.sinkronkanWalletBodySplitWH3 = async function () {
    const totalEl = document.getElementById("card-uninput-total");
    const belumEl = document.getElementById("card-uninput-items");
    const mTotalEl = document.getElementById("m-total");
    const mPlusEl = document.getElementById("m-ok");
    const mMinusEl = document.getElementById("m-diff");

    const meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    const stokRaw = await idbGet("stok_harian");
    const blokRaw = await idbGet("stok_blok");
    const stokList = (meta && stokRaw) ? toList(stokRaw) : [];
    const mapBlok = bangunMapStokBlok(blokRaw);
    const cekMap = getHasilCekMap();

    const totalItem = stokList.length;
    let itemBelumDiinput = 0;
    let totalSelisih = 0;
    let selisihPlus = 0;
    let selisihMinus = 0;

    stokList.forEach((item) => {
      const kode = getKodeItem(item);
      const bosnet = parseAngka(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK ?? item.qty_sistem) ?? 0;
      const blokQty = kode ? (mapBlok.get(kode) ?? parseAngka(item.blok ?? item.BLOK) ?? 0) : 0;
      const cek = kode ? cekMap.get(kode) : null;

      const rawQtyFisik = cek
        ? (cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty ?? "")
        : "";
      const qtyFisikAngka = parseAngka(rawQtyFisik);

      const belumAdaInput = !cek || qtyFisikAngka === null || qtyFisikAngka === 0;
      if (belumAdaInput) {
        itemBelumDiinput += 1;
      }

      let selisihItem = 0;
      if (cek && parseAngka(cek.selisih) !== null) {
        selisihItem = parseAngka(cek.selisih);
      } else if (cek && qtyFisikAngka !== null) {
        selisihItem = qtyFisikAngka - bosnet;
      } else if (parseAngka(item.selisih ?? item.SELISIH) !== null) {
        selisihItem = parseAngka(item.selisih ?? item.SELISIH);
      } else {
        const totalAktual = blokQty > 0 ? blokQty : (parseAngka(item.total ?? item.TOTAL) ?? 0);
        selisihItem = totalAktual - bosnet;
      }

      totalSelisih += selisihItem;
      if (selisihItem > 0) selisihPlus += selisihItem;
      if (selisihItem < 0) selisihMinus += selisihItem;
    });

    if (totalEl) {
      totalEl.innerHTML = `${totalSelisih.toLocaleString("id-ID")} <span>KARTON</span>`;
    }
    if (belumEl) {
      belumEl.textContent = `${itemBelumDiinput.toLocaleString("id-ID")} item belum diinput`;
    }
    if (mTotalEl) {
      mTotalEl.textContent = totalItem.toLocaleString("id-ID");
    }
    if (mPlusEl) {
      mPlusEl.textContent = selisihPlus > 0 ? `+${selisihPlus.toLocaleString("id-ID")}` : "0";
    }
    if (mMinusEl) {
      mMinusEl.textContent = selisihMinus < 0 ? selisihMinus.toLocaleString("id-ID") : "0";
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanWalletBodySplitWH3();

    const btnHapusStok = document.querySelector('button[onclick="hapusMasterStokOfflineWH3()"]');
    if (btnHapusStok) {
      btnHapusStok.addEventListener("click", () => {
        setTimeout(() => window.sinkronkanWalletBodySplitWH3(), 150);
      });
    }
  });

  window.addEventListener("stok_wh3:masterStokDownloaded", () => {
    window.sinkronkanWalletBodySplitWH3();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_MASTER_META || e.key === KEY_HASIL_CEK) {
      window.sinkronkanWalletBodySplitWH3();
    }
  });
})();