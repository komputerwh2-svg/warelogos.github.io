// ============================================================================
// MODUL 1: NAVIGASI NAVBAR, PERPINDAHAN TAB, SLIDING IPHONE & EFEK GETAR
// ============================================================================

const URUTAN_TAB_WH3 = ["input", "review", "selisih", "setting"];
let tabAktifSaatIni = "input";
let sedangTransisiTab = false;
let timerTransisiTab = null;

/**
 * Efek getar skala global yang aman untuk semua perangkat/browser.
 * Bisa dipanggil langsung: getarGlobal("tap" | "tab" | "sukses" | "peringatan" | "gagal") atau ms / array pola.
 */
function getarGlobal(pola = "tap") {
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
      return false;
    }

    // Cegah [Intervention] Blocked call saat halaman baru dimuat sebelum ada interaksi user
    if (
      navigator.userActivation &&
      !navigator.userActivation.isActive &&
      !navigator.userActivation.hasBeenActive
    ) {
      return false;
    }

    let durasi = pola;
    if (typeof pola === "string") {
      const preset = {
        tap: 16,
        tab: 14,
        sukses: [25, 40, 25],
        peringatan: [40, 30, 40],
        gagal: [70, 40, 70, 40, 70]
      };
      durasi = preset[pola] ?? 16;
    }

    return Boolean(navigator.vibrate(durasi));
  } catch (_) {
    return false;
  }
}

window.getarGlobal = getarGlobal;

function pasangStyleAnimasiWH3() {
  if (document.getElementById("wh3-animasi-iphone-style")) return;

  const style = document.createElement("style");
  style.id = "wh3-animasi-iphone-style";
  style.textContent = `
    .tab-panel {
      will-change: transform, opacity;
    }

    .tab-panel.wh3-slide-masuk-kanan {
      animation: wh3SlideMasukDariKanan 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .tab-panel.wh3-slide-masuk-kiri {
      animation: wh3SlideMasukDariKiri 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .tab-panel.wh3-slide-keluar-kiri {
      animation: wh3SlideKeluarKeKiri 240ms cubic-bezier(0.32, 0, 0.67, 0) both;
    }

    .tab-panel.wh3-slide-keluar-kanan {
      animation: wh3SlideKeluarKeKanan 240ms cubic-bezier(0.32, 0, 0.67, 0) both;
    }

    @keyframes wh3SlideMasukDariKanan {
      0% {
        opacity: 0.25;
        transform: translate3d(38px, 0, 0) scale(0.985);
      }
      100% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
    }

    @keyframes wh3SlideMasukDariKiri {
      0% {
        opacity: 0.25;
        transform: translate3d(-38px, 0, 0) scale(0.985);
      }
      100% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
    }

    @keyframes wh3SlideKeluarKeKiri {
      0% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
      100% {
        opacity: 0;
        transform: translate3d(-26px, 0, 0) scale(0.988);
      }
    }

    @keyframes wh3SlideKeluarKeKanan {
      0% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
      }
      100% {
        opacity: 0;
        transform: translate3d(26px, 0, 0) scale(0.988);
      }
    }

    /* Efek sembul magnification ala iPhone pada navbar */
    .f-nav-btn {
      transition:
        transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1),
        background-color 220ms ease,
        color 220ms ease,
        box-shadow 260ms ease;
      transform-origin: center bottom;
      will-change: transform;
    }

    .f-nav-btn:active {
      transform: scale(0.92);
    }

    .f-nav-btn.active {
      animation: wh3NavbarMagnifySembul 380ms cubic-bezier(0.34, 1.56, 0.64, 1) both;
      z-index: 2;
    }

    @keyframes wh3NavbarMagnifySembul {
      0% {
        transform: translateY(0) scale(0.94);
      }
      55% {
        transform: translateY(-4px) scale(1.13);
      }
      100% {
        transform: translateY(-2px) scale(1.06);
      }
    }
  `;
  document.head.appendChild(style);
}

function bersihkanKelasAnimasiPanel(panel) {
  if (!panel) return;
  panel.classList.remove(
    "wh3-slide-masuk-kanan",
    "wh3-slide-masuk-kiri",
    "wh3-slide-keluar-kiri",
    "wh3-slide-keluar-kanan"
  );
}

function getArahGeserTab(tabLama, tabBaru) {
  const idxLama = URUTAN_TAB_WH3.indexOf(tabLama);
  const idxBaru = URUTAN_TAB_WH3.indexOf(tabBaru);
  if (idxLama === -1 || idxBaru === -1 || idxLama === idxBaru) {
    return "kanan";
  }
  return idxBaru > idxLama ? "kanan" : "kiri";
}

function jalankanHookTab(targetId) {
  if (targetId === "review" && typeof window.renderReviewWH3 === "function") {
    window.renderReviewWH3();
  } else if (targetId === "selisih" && typeof window.renderSelisihWH3 === "function") {
    window.renderSelisihWH3();
  } else if (targetId === "setting" && typeof window.refreshUIWH3 === "function") {
    window.refreshUIWH3();
  }
}

function pindahTab(idTab, opsi = {}) {
  const instan = Boolean(opsi.instan);
  const targetId = String(idTab || "input").trim().toLowerCase();
  const panelBaru = document.getElementById(`panel-${targetId}`);
  if (!panelBaru) return;

  const panelLama = document.querySelector(".tab-panel.active");
  const tabAsal = panelLama?.id ? panelLama.id.replace(/^panel-/, "") : tabAktifSaatIni;

  // Perbarui status aktif tombol navbar + sembul magnification
  document.querySelectorAll(".f-nav-btn").forEach((btn) => {
    const tabBtn = String(btn.dataset.tab || "").trim().toLowerCase();
    const isAktif = tabBtn === targetId;
    btn.classList.remove("active");
    if (isAktif) {
      void btn.offsetWidth; // trigger ulang animasi sembul saat diklik
      btn.classList.add("active");
    }
  });

  if (timerTransisiTab) {
    clearTimeout(timerTransisiTab);
    timerTransisiTab = null;
  }

  // Jika memilih tab yang sama dan sudah aktif, cukup sembulkan tombol & jalankan hook
  if (panelLama === panelBaru && !instan) {
    tabAktifSaatIni = targetId;
    jalankanHookTab(targetId);
    return;
  }

  // Sembunyikan panel lain yang tidak terlibat
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    if (panel !== panelBaru && panel !== panelLama) {
      panel.classList.remove("active");
      bersihkanKelasAnimasiPanel(panel);
    }
  });

  const arah = getArahGeserTab(tabAsal, targetId);
  tabAktifSaatIni = targetId;

  if (instan || !panelLama || panelLama === panelBaru) {
    bersihkanKelasAnimasiPanel(panelBaru);
    panelBaru.classList.add("active");
    jalankanHookTab(targetId);
    return;
  }

  sedangTransisiTab = true;
  bersihkanKelasAnimasiPanel(panelLama);
  bersihkanKelasAnimasiPanel(panelBaru);

  // Panel baru tampil & meluncur halus sesuai arah (dari kanan jika geser ke kanan, dari kiri jika ke kiri)
  panelBaru.classList.add("active");
  panelBaru.classList.add(arah === "kanan" ? "wh3-slide-masuk-kanan" : "wh3-slide-masuk-kiri");

  // Panel lama bergeser keluar searah lalu disembunyikan
  panelLama.classList.add(arah === "kanan" ? "wh3-slide-keluar-kiri" : "wh3-slide-keluar-kanan");

  jalankanHookTab(targetId);

  timerTransisiTab = setTimeout(() => {
    if (panelLama !== panelBaru) {
      panelLama.classList.remove("active");
    }
    bersihkanKelasAnimasiPanel(panelLama);
    bersihkanKelasAnimasiPanel(panelBaru);
    sedangTransisiTab = false;
  }, 340);
}

document.addEventListener("DOMContentLoaded", () => {
  pasangStyleAnimasiWH3();

  // Pasang event klik otomatis pada setiap tombol navbar (.f-nav-btn) + getar ringan
  document.querySelectorAll(".f-nav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      getarGlobal("tab");
      const tabTujuan = btn.dataset.tab;
      if (tabTujuan) {
        pindahTab(tabTujuan);
      }
    });
  });

  // Efek getar global ringan saat klik tombol/kontrol interaktif di aplikasi
  document.addEventListener("click", (e) => {
    if (sedangTransisiTab && e.target.closest(".f-nav-btn")) return;
    const targetInteraktif = e.target.closest(
      "button, [role='button'], .chip, .saran-item, .mode-btn"
    );
    if (!targetInteraktif || targetInteraktif.disabled) return;
    if (targetInteraktif.classList.contains("f-nav-btn")) return;
    getarGlobal("tap");
  });

  // Pastikan tab awal aktif secara instan saat load pertama
  const tombolAktifAwal = document.querySelector(".f-nav-btn.active");
  const tabAwal = tombolAktifAwal?.dataset?.tab || "input";
  pindahTab(tabAwal, { instan: true });
});


// ============================================================================
// MODUL 2: PENGATURAN MASTER DATA WH-3 & UPLOAD KE MASTER STOK
// ============================================================================

(function () {
  const DB_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";

  const KEY_MASTER_META  = "stok_wh3_master_meta";
  const KEY_BARANG_META  = "stok_wh3_master_barang_meta";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";

  const IDB_NAME  = "stok_wh3_offline_db";
  const IDB_STORE = "master_stok";

  let idbPromise = null;

  function bukaIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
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
      req.onerror = () => {
        idbPromise = null;
        reject(req.error);
      };
    });
    return idbPromise;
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
        req.onsuccess = () => resolve(req.result ?? null);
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

  function parseAngka(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function notifyToast(msg, tipeGetar = "tap") {
    if (typeof window.getarGlobal === "function") {
      window.getarGlobal(tipeGetar);
    }
    if (typeof window.toast === "function") {
      window.toast(msg);
    } else {
      const toastEl = document.getElementById("toast");
      if (toastEl) {
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        clearTimeout(notifyToast._t);
        notifyToast._t = setTimeout(() => toastEl.classList.remove("show"), 2200);
      }
    }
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

  /**
   * Gabungkan item hasil cek fisik ke struktur master stok (array atau map objek)
   * dan kembalikan { masterTerupdate, patchMap }.
   */
  function gabungkanHasilCekKeMasterStok(stokRaw, antreanCek) {
    const isArray = Array.isArray(stokRaw);
    const masterClone = isArray
      ? stokRaw.map((item) => (item && typeof item === "object" ? { ...item } : item))
      : (stokRaw && typeof stokRaw === "object"
          ? Object.fromEntries(
              Object.entries(stokRaw).map(([k, v]) => [k, v && typeof v === "object" ? { ...v } : v])
            )
          : []);

    const cekByKode = new Map();
    antreanCek.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const kode = String(entry.kode || entry.KODE || entry.kode_barang || "").trim().toUpperCase();
      if (!kode) return;
      const qtyFisik = parseAngka(entry.qty_fisik ?? entry.qtyFisik ?? entry.qty) ?? 0;
      const rak = String(entry.rak || entry.RAK || "-").trim().toUpperCase() || "-";
      const tipe = String(entry.tipe || entry.mode || "BECERAN").trim().toUpperCase();
      const jam = String(entry.jam || new Date().toTimeString().slice(0, 8));
      cekByKode.set(kode, { kode, qtyFisik, rak, tipe, jam });
    });

    const patchMap = {};
    const kodeTerisi = new Set();

    const perbaruiObjekItem = (item, fallbackKey) => {
      if (!item || typeof item !== "object") return item;
      const kodeItem = String(
        item.kode || item.KODE || item.kode_barang || item.kodeBarang || fallbackKey || ""
      )
        .trim()
        .toUpperCase();
      const cek = cekByKode.get(kodeItem);
      if (!cek) return item;

      kodeTerisi.add(kodeItem);

      const bosnet = parseAngka(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK ?? item.qty_sistem) ?? 0;
      const fisikLama = parseAngka(item.fisik ?? item.FISIK ?? item.qty_fisik) ?? 0;
      const fisikBaru = fisikLama + cek.qtyFisik;
      const selisihBaru = fisikBaru - bosnet;

      item.fisik = fisikBaru;
      item.qty_fisik = fisikBaru;
      item.selisih = selisihBaru;
      item.rak = cek.rak !== "-" ? cek.rak : (item.rak || "-");
      item.tipe_input = cek.tipe;
      item.keterangan = "SUDAH DIINPUT";
      item.sudahInput = true;
      item.diinput = true;
      item.updatedAt = new Date().toISOString();

      if (fallbackKey) {
        patchMap[fallbackKey] = { ...item };
      }
      return item;
    };

    if (isArray) {
      masterClone.forEach((item, i) => perbaruiObjekItem(item, String(i)));
    } else if (masterClone && typeof masterClone === "object") {
      Object.entries(masterClone).forEach(([key, val]) => {
        if (val && typeof val === "object") {
          perbaruiObjekItem(val, key);
        }
      });
    }

    // Jika ada kode hasil input yang belum ada di master stok, tambahkan
    cekByKode.forEach((cek, kode) => {
      if (kodeTerisi.has(kode)) return;
      const itemBaru = {
        kode,
        bosnet: 0,
        fisik: cek.qtyFisik,
        qty_fisik: cek.qtyFisik,
        selisih: cek.qtyFisik,
        rak: cek.rak,
        tipe_input: cek.tipe,
        keterangan: "SUDAH DIINPUT",
        sudahInput: true,
        diinput: true,
        updatedAt: new Date().toISOString()
      };
      if (isArray) {
        masterClone.unshift(itemBaru);
      } else {
        masterClone[kode] = itemBaru;
      }
      patchMap[kode] = itemBaru;
    });

    return { masterTerupdate: masterClone, patchMap };
  }

  async function refreshUIWH3() {
    let stokMeta = null;
    let barangMeta = null;
    try {
      stokMeta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
      barangMeta = JSON.parse(localStorage.getItem(KEY_BARANG_META) || "null");
    } catch (_) {}

    const stokData = await idbGet("stok_harian");
    const blokData = await idbGet("stok_blok");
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

  window.refreshUIWH3 = refreshUIWH3;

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

      let metaAktif = null;
      try {
        metaAktif = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
      } catch (_) {}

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
      notifyToast(`Master Stok & Blok (${meta.tanggalFormatted}) tersimpan offline`, "sukses");

      window.dispatchEvent(new CustomEvent("stok_wh3:masterStokDownloaded", {
        detail: { meta, data: payloadStok, blok: payloadBlok || {} }
      }));
    } catch (err) {
      console.error(err);
      notifyToast(`Gagal mengunduh master stok & blok ${formatSlash(yyyymmdd)}`, "gagal");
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
      notifyToast(`Master Barang Aktif (${hitungRecord(payloadBarang)} kode) tersimpan di perangkat`, "sukses");

      window.dispatchEvent(new CustomEvent("stok_wh3:masterBarangDownloaded", {
        detail: { meta: metaBarang, data: payloadBarang }
      }));
    } catch (err) {
      console.error(err);
      notifyToast("Gagal mengunduh master_barang. Cek koneksi internet.", "gagal");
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
    notifyToast("Master stok & blok harian WH-3 dihapus", "peringatan");

    window.dispatchEvent(new CustomEvent("stok_wh3:masterStokCleared"));
  };

  window.hapusMasterBarangOfflineWH3 = async function () {
    if (!confirm("Hapus master_barang dari perangkat? Status akan menjadi Nonaktif.")) return;
    localStorage.removeItem(KEY_BARANG_META);
    await idbDelete("master_barang");
    await refreshUIWH3();
    notifyToast("Master Barang dihapus (Status: Nonaktif)", "peringatan");

    window.dispatchEvent(new CustomEvent("stok_wh3:masterBarangCleared"));
  };

  /* --- 4. MODAL PRATINJAU & UPLOAD DATA STOK KE MASTER STOK --- */
  const ID_MODAL_UPLOAD_WH3 = "wh3-modal-upload-stok";

  function pastikanModalUploadWH3() {
    let modal = document.getElementById(ID_MODAL_UPLOAD_WH3);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = ID_MODAL_UPLOAD_WH3;
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "z-index:9999",
      "background:rgba(15,23,42,0.55)",
      "backdrop-filter:blur(3px)",
      "align-items:center",
      "justify-content:center",
      "padding:16px"
    ].join(";");

    modal.innerHTML = `
      <div style="width:100%;max-width:440px;max-height:84vh;background:#ffffff;border-radius:16px;box-shadow:0 20px 45px rgba(15,23,42,0.28);display:flex;flex-direction:column;overflow:hidden;font-family:inherit;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e2e8f0;">
          <div style="font-size:13px;font-weight:800;color:#0f172a;letter-spacing:0.02em;text-transform:uppercase;">
            ☁️ KONFIRMASI UPLOAD DATA STOK WH-3
          </div>
          <button type="button" onclick="tutupModalUploadStokWH3()" aria-label="Tutup" style="width:28px;height:28px;border-radius:8px;border:none;background:#f1f5f9;color:#475569;font-size:15px;font-weight:700;cursor:pointer;line-height:1;">
            ×
          </button>
        </div>

        <div id="wh3-upload-modal-info" style="padding:12px 16px 8px;font-size:12px;color:#475569;line-height:1.45;">
          Periksa daftar hasil cek fisik di bawah ini sebelum diunggah ke Master Stok aktif:
        </div>

        <div id="wh3-list-data-upload" style="padding:4px 16px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;flex:1;">
        </div>

        <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;padding:12px 16px;border-top:1px solid #e2e8f0;background:#f8fafc;">
          <button type="button" onclick="tutupModalUploadStokWH3()" style="padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:12px;font-weight:700;cursor:pointer;">
            Batal
          </button>
          <button type="button" id="wh3-btn-konfirmasi-upload" onclick="eksekusiUploadDataStokWH3(this)" style="padding:7px 14px;border-radius:8px;border:none;background:#2563eb;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;">
            Upload Data
          </button>
        </div>
      </div>
    `;

    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        window.tutupModalUploadStokWH3();
      }
    });

    document.body.appendChild(modal);
    return modal;
  }

  window.tutupModalUploadStokWH3 = function () {
    const modal = document.getElementById(ID_MODAL_UPLOAD_WH3);
    if (modal) modal.style.display = "none";
  };

  window.bukaModalUploadStokWH3 = async function () {
    const modal = pastikanModalUploadWH3();
    const infoEl = document.getElementById("wh3-upload-modal-info");
    const listEl = document.getElementById("wh3-list-data-upload");
    const btnUploadEl = document.getElementById("wh3-btn-konfirmasi-upload");

    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}

    const semua = getHasilCekLokal();
    const antrean = semua.filter((x) => !x || !x.uploaded);

    modal.style.display = "flex";

    const labelMaster = (meta && meta.tanggalFormatted)
      ? `Master Stok Aktif: <b>${meta.tanggalFormatted}</b> (${meta.nodeKey || "stokwh3_" + meta.tanggal})`
      : `<span style="color:#dc2626;font-weight:700;">Belum ada Master Stok aktif (unduh dulu di pengaturan)</span>`;

    if (infoEl) {
      infoEl.innerHTML = `${labelMaster}<br>Total data siap diunggah: <b>${antrean.length}</b> item`;
    }

    if (btnUploadEl) {
      btnUploadEl.disabled = !antrean.length || !meta || !meta.tanggal;
      btnUploadEl.style.opacity = btnUploadEl.disabled ? "0.5" : "1";
    }

    if (!listEl) return;

    if (!antrean.length) {
      listEl.innerHTML = `
        <div style="padding:18px 12px;border:1px dashed #cbd5e1;border-radius:10px;text-align:center;font-size:12px;color:#64748b;">
          Tidak ada data hasil cek fisik baru yang siap diunggah.
        </div>
      `;
      return;
    }

    listEl.innerHTML = antrean.map((item, idx) => {
      const kode = String(item.kode || item.KODE || item.kode_barang || "-").toUpperCase();
      const qty = parseAngka(item.qty_fisik ?? item.qtyFisik ?? item.qty) ?? 0;
      const rak = String(item.rak || item.RAK || "-").toUpperCase();
      const tipe = String(item.tipe || item.mode || "BECERAN").toUpperCase();
      const jam = String(item.jam || "-");

      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">
          <div>
            <div style="font-size:12px;font-weight:700;color:#0f172a;">
              ${idx + 1}. ${kode} • Qty ${qty.toLocaleString("id-ID")} (${tipe})
            </div>
            <div style="font-size:11px;color:#64748b;margin-top:2px;">
              Rak: ${rak} • Jam: ${jam}
            </div>
          </div>
          <span style="padding:4px 8px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:700;white-space:nowrap;">
            SIAP UPLOAD
          </span>
        </div>
      `;
    }).join("");
  };

  window.eksekusiUploadDataStokWH3 = async function (btnEl) {
    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}

    const stokOffline = await idbGet("stok_harian");
    if (!meta || !meta.tanggal || !stokOffline) {
      notifyToast("Unduh & aktifkan Master Stok WH-3 terlebih dahulu sebelum upload", "peringatan");
      return;
    }

    const semua = getHasilCekLokal();
    const antrean = semua.filter((x) => !x || !x.uploaded);

    if (!antrean.length) {
      notifyToast("Tidak ada data cek fisik baru untuk diunggah", "peringatan");
      window.tutupModalUploadStokWH3();
      return;
    }

    const teksAwal = btnEl ? btnEl.textContent : "Upload Data";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "Mengunggah...";
    }

    const tgl = meta.tanggal;
    const nodeKey = meta.nodeKey || `stokwh3_${tgl}`;

    try {
      const { masterTerupdate, patchMap } = gabungkanHasilCekKeMasterStok(stokOffline, antrean);
      await idbPut("stok_harian", masterTerupdate);

      const resLog = await fetch(`${DB_URL}/stok_wh3_opname/opnamewh3_${tgl}.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gudang: "WH-3",
          tanggalMaster: tgl,
          nodeKey,
          uploadedAt: new Date().toISOString(),
          items: antrean
        })
      });
      if (!resLog.ok) throw new Error(`HTTP Opname ${resLog.status}`);

      if (Object.keys(patchMap).length > 0) {
        const resPatch = await fetch(`${DB_URL}/stok_wh3/${nodeKey}.json`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patchMap)
        });
        if (!resPatch.ok) throw new Error(`HTTP Patch Master ${resPatch.status}`);
      }

      const updated = semua.map((x) => ({
        ...x,
        uploaded: true,
        uploadedAt: x.uploaded ? x.uploadedAt : new Date().toISOString()
      }));
      localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(updated));

      await refreshUIWH3();
      window.tutupModalUploadStokWH3();
      notifyToast(`Berhasil mengisi ${antrean.length} data input fisik ke Master Stok (${meta.tanggalFormatted})`, "sukses");

      window.dispatchEvent(new CustomEvent("stok_wh3:hasilCekUploadedToMaster", {
        detail: { meta, data: masterTerupdate, uploadedCount: antrean.length }
      }));
    } catch (err) {
      console.error(err);
      notifyToast("Gagal mengunggah hasil input fisik ke Master Stok", "gagal");
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = teksAwal;
      }
    }
  };

  window.uploadDataStokWH3 = window.bukaModalUploadStokWH3;

  document.addEventListener("DOMContentLoaded", () => {
    const pemicuUpload = document.querySelector(
      '[onclick*="uploadDataStokWH3"], #wh3-btn-upload-stok, [data-action="upload-stok-wh3"]'
    );
    if (pemicuUpload && !pemicuUpload.hasAttribute("onclick")) {
      pemicuUpload.addEventListener("click", (e) => {
        e.preventDefault();
        window.bukaModalUploadStokWH3();
      });
    }
  });

  // Helper publik untuk modul tab Input / Review / Selisih
  window.getMasterStokWH3Offline = async function () {
    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}
    const stok = await idbGet("stok_harian");
    const blok = await idbGet("stok_blok");
    return { meta, stok, blok };
  };

  window.getMasterBarangWH3Offline = async function () {
    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_BARANG_META) || "null");
    } catch (_) {}
    const data = await idbGet("master_barang");
    const aktif = Boolean(data && hitungRecord(data) > 0);
    return { aktif, meta, data };
  };

  window.getRiwayatInputWH3Lokal = function () {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  };

  document.addEventListener("DOMContentLoaded", refreshUIWH3);
})();

window.kembaliKeMenuUtama = function () {
    if (typeof window.getarGlobal === "function") {
      window.getarGlobal("tap");
    }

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
  };

  document.addEventListener("DOMContentLoaded", () => {
    const btnMenuUtama = document.querySelector(
      '[onclick*="kembaliKeMenuUtama"], #btn-kembali-menu-utama, [data-action="kembali-menu-utama"]'
    );
    if (btnMenuUtama && !btnMenuUtama.hasAttribute("onclick")) {
      btnMenuUtama.addEventListener("click", (e) => {
        e.preventDefault();
        window.kembaliKeMenuUtama();
      });
    }
  });



  // ============================================================================
// MODUL 3A: SINKRONISASI HEADER PERIODE MASTER STOK (#card-period)
// ============================================================================

(function () {
  const KEY_MASTER_META = "stok_wh3_master_meta";
  const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  function parseTanggalWH3(raw) {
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
      hari: NAMA_HARI[dt.getDay()],
      dd: String(tanggal).padStart(2, "0"),
      mm: String(bulan).padStart(2, "0"),
      yyyy: String(tahun)
    };
  }

  function formatLabelPeriodeWH3(raw) {
    const info = parseTanggalWH3(raw);
    if (!info) return "Belum Ada Master Stok";
    return `${info.hari}, ${info.dd}/${info.mm}/${info.yyyy}`;
  }

  window.sinkronkanCardPeriodWH3 = function () {
    const periodEl = document.getElementById("card-period");
    if (!periodEl) return;

    let sumberTanggal = "";
    try {
      const meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
      if (meta && meta.tanggal) {
        sumberTanggal = meta.tanggal;
      }
    } catch (_) {}

    periodEl.textContent = `Master Stok Aktif : ${formatLabelPeriodeWH3(sumberTanggal)}`;
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanCardPeriodWH3();
  });

  window.addEventListener("stok_wh3:masterStokDownloaded", () => {
    window.sinkronkanCardPeriodWH3();
  });

  window.addEventListener("stok_wh3:masterStokCleared", () => {
    window.sinkronkanCardPeriodWH3();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_MASTER_META) {
      window.sinkronkanCardPeriodWH3();
    }
  });
})();

// ============================================================================
// MODUL 3B: KARTU WALLET BODY SPLIT & REKAP SELISIH
// ============================================================================

(function () {
  const KEY_MASTER_META = "stok_wh3_master_meta";
  const KEY_HASIL_CEK   = "stok_wh3_hasil_cek_fisik";
  const IDB_NAME        = "stok_wh3_offline_db";
  const IDB_STORE       = "master_stok";

  let idbPromise = null;

  function bukaIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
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
      req.onerror = () => {
        idbPromise = null;
        reject(req.error);
      };
    });
    return idbPromise;
  }

  async function idbGet(key) {
    try {
      const db = await bukaIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  function toList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "object") {
      return Object.entries(raw).map(([k, v]) => {
        if (v && typeof v === "object") return { _key: k, ...v };
        return { _key: k, kode: k, bosnet: v };
      });
    }
    return [];
  }

  function parseAngka(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function formatAngkaId(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    return Math.round(n).toLocaleString("id-ID");
  }

  function getKodeItem(item) {
    if (!item || typeof item !== "object") return "";
    return String(
      item.kode || item.KODE || item.kode_barang || item.kodeBarang || item.sku || item._key || ""
    )
      .trim()
      .toUpperCase();
  }

  function getKeteranganItem(item) {
    if (!item || typeof item !== "object") return "";
    return String(item.keterangan ?? item.KETERANGAN ?? item.status ?? item.STATUS ?? "")
      .trim()
      .toUpperCase();
  }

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
          if (typeof v === "number" && Number.isFinite(v)) {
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
      const daftar = Array.isArray(raw)
        ? raw
        : (raw && typeof raw === "object" ? Object.values(raw) : []);
      daftar.forEach((entry) => {
        if (!entry || typeof entry !== "object") return;
        const kode = getKodeItem(entry);
        if (kode) map.set(kode, entry);
      });
    } catch (_) {}
    return map;
  }

  function isSudahDihitungAtauDiinput(item, blokQty, cek) {
    if (cek) {
      const qtyCek = parseAngka(cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty);
      if (qtyCek !== null && qtyCek > 0) return true;
      if (cek.sudahInput === true || cek.diinput === true) return true;
    }

    const ket = getKeteranganItem(item);
    if (ket === "BELUM DIHITUNG" || ket === "BELUM DIINPUT") return false;
    if (ket && ket !== "-") return true;

    const totalMaster = parseAngka(item.total ?? item.TOTAL) ?? 0;
    const beceranMaster = parseAngka(item.beceran ?? item.BECERAN) ?? 0;
    const utuhanMaster = parseAngka(item.utuhan ?? item.UTUHAN) ?? 0;

    return totalMaster > 0 || beceranMaster > 0 || utuhanMaster > 0 || blokQty > 0;
  }

  function pastikanElemenCatatanSelisih(totalEl, belumEl) {
    let catatanEl = document.getElementById("card-selisih-catatan");
    if (!catatanEl && totalEl && totalEl.parentElement && belumEl) {
      catatanEl = document.createElement("div");
      catatanEl.id = "card-selisih-catatan";
      catatanEl.className = "wallet-meta-note";
      catatanEl.style.fontSize = "11px";
      catatanEl.style.opacity = "0.8";
      catatanEl.style.marginTop = "2px";
      totalEl.parentElement.insertBefore(catatanEl, belumEl);
    }
    return catatanEl;
  }

  window.sinkronkanWalletBodySplitWH3 = async function () {
    const totalEl = document.getElementById("card-uninput-total");
    const belumEl = document.getElementById("card-uninput-items");
    const mTotalEl = document.getElementById("m-total");
    const mPlusEl = document.getElementById("m-ok");
    const mMinusEl = document.getElementById("m-diff");

    const catatanEl = pastikanElemenCatatanSelisih(totalEl, belumEl);

    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {
      meta = null;
    }

    const stokRaw = await idbGet("stok_harian");
    const blokRaw = await idbGet("stok_blok");
    const adaMasterStok = Boolean(meta && meta.tanggal && stokRaw);
    const stokList = adaMasterStok ? toList(stokRaw) : [];
    const mapBlok = bangunMapStokBlok(blokRaw);
    const cekMap = getHasilCekMap();

    const totalItem = stokList.length;
    let itemBelumDiinput = 0;
    let totalSelisih = 0;
    let selisihPlus = 0;
    let selisihMinus = 0;

    const kodeTerproses = new Set();

    stokList.forEach((item) => {
      const kode = getKodeItem(item);
      if (kode) kodeTerproses.add(kode);

      const bosnet = parseAngka(
        item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK ?? item.qty_sistem
      ) ?? 0;
      const blokQty = kode ? (mapBlok.get(kode) ?? parseAngka(item.blok ?? item.BLOK) ?? 0) : 0;
      const selisihDb = parseAngka(item.selisih ?? item.SELISIH) ?? 0;
      const cek = kode ? cekMap.get(kode) : null;

      const sudahAda = isSudahDihitungAtauDiinput(item, blokQty, cek);
      if (!sudahAda) {
        itemBelumDiinput += 1;
      }

      let selisihItem = selisihDb;
      if (cek && cek.uploaded !== true) {
        const deltaCek = parseAngka(cek.delta);
        if (deltaCek !== null) {
          selisihItem = deltaCek;
        } else {
          const qtyCek = parseAngka(cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty);
          if (qtyCek !== null) {
            selisihItem = qtyCek - bosnet;
          }
        }
      }

      totalSelisih += selisihItem;
      if (selisihItem > 0) selisihPlus += selisihItem;
      if (selisihItem < 0) selisihMinus += selisihItem;
    });

    cekMap.forEach((cek, kode) => {
      if (kodeTerproses.has(kode) || cek?.uploaded === true) return;
      const deltaCek = parseAngka(cek.delta);
      const qtyCek = parseAngka(cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty) ?? 0;
      const selisihBaru = deltaCek !== null ? deltaCek : qtyCek;

      totalSelisih += selisihBaru;
      if (selisihBaru > 0) selisihPlus += selisihBaru;
      if (selisihBaru < 0) selisihMinus += selisihBaru;
    });

    // Hitung juga inputan baru yang kodenya belum ada di master stok
    cekMap.forEach((cek, kode) => {
      if (kodeTerproses.has(kode)) return;
      const deltaCek = parseAngka(cek.delta);
      const qtyCek = parseAngka(cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty) ?? 0;
      const selisihBaru = deltaCek !== null ? deltaCek : qtyCek;

      totalSelisih += selisihBaru;
      if (selisihBaru > 0) selisihPlus += selisihBaru;
      if (selisihBaru < 0) selisihMinus += selisihBaru;
    });

    if (totalEl) {
      totalEl.innerHTML = `${formatAngkaId(totalSelisih)} <span>KARTON</span>`;
    }

    if (catatanEl) {
      if (!adaMasterStok) {
        catatanEl.textContent = "Menunggu master stok aktif";
      } else if (totalSelisih === 0 && (selisihPlus > 0 || selisihMinus < 0)) {
        catatanEl.textContent = "Selisih + dan - sama";
      } else if (totalSelisih === 0 && selisihPlus === 0 && selisihMinus === 0) {
        catatanEl.textContent = "Tidak ada selisih stok";
      } else {
        catatanEl.textContent = totalSelisih > 0 ? "Kelebihan stok fisik" : "Kekurangan stok fisik";
      }
    }

    if (belumEl) {
      if (!adaMasterStok) {
        belumEl.textContent = "Belum ada data master stok untuk diinput";
      } else if (itemBelumDiinput === 0) {
        belumEl.textContent = "Sudah diinput semua";
      } else {
        belumEl.textContent = `${formatAngkaId(itemBelumDiinput)} item belum diinput`;
      }
    }

    if (mTotalEl) mTotalEl.textContent = formatAngkaId(totalItem);
    if (mPlusEl) mPlusEl.textContent = selisihPlus > 0 ? `+${formatAngkaId(selisihPlus)}` : "0";
    if (mMinusEl) mMinusEl.textContent = selisihMinus < 0 ? formatAngkaId(selisihMinus) : "0";
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanWalletBodySplitWH3();
  });

  window.addEventListener("stok_wh3:masterStokDownloaded", () => {
    window.sinkronkanWalletBodySplitWH3();
  });

  window.addEventListener("stok_wh3:masterStokCleared", () => {
    window.sinkronkanWalletBodySplitWH3();
  });

  window.addEventListener("stok_wh3:hasilCekUploadedToMaster", () => {
    window.sinkronkanWalletBodySplitWH3();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_MASTER_META || e.key === KEY_HASIL_CEK) {
      window.sinkronkanWalletBodySplitWH3();
    }
  });
})();

// ============================================================================
// MODUL 3C: RIWAYAT TERAKHIR INPUT + MODAL EDIT & HAPUS
// ============================================================================

(function () {
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const ID_MODAL_RIWAYAT = "wh3-modal-edit-riwayat";

  let riwayatInput = [];
  let indeksAktifModal = -1;

  function getar(jenis) {
    if (typeof window.getarGlobal === "function") {
      window.getarGlobal(jenis);
    }
  }

  function tampilToast(pesan, jenisGetar = "tap") {
    getar(jenisGetar);
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = pesan;
    el.classList.add("show");
    clearTimeout(tampilToast._t);
    tampilToast._t = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function parseAngkaRiwayat(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function formatAngkaId(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    return Math.round(n).toLocaleString("id-ID");
  }

  function normalisasiEntryRiwayat(item) {
    if (!item || typeof item !== "object") return null;
    const kode = String(item.kode || item.KODE || item.kode_barang || "").trim().toUpperCase();
    if (!kode) return null;

    const qty = parseAngkaRiwayat(item.qty ?? item.qty_fisik ?? item.qtyFisik) ?? 0;
    const rak = String(item.rak || item.RAK || "-").trim().toUpperCase() || "-";
    const tipeRaw = String(item.tipe || item.mode || item.tipe_input || "BECERAN").trim().toUpperCase();
    const tipe = tipeRaw === "UTUHAN" ? "UTUHAN" : "BECERAN";
    const jam = String(item.jam || item.waktu || "").trim() || "-";

    return { kode, qty, rak, tipe, jam };
  }

  function muatRiwayatDariStorage() {
    try {
      const raw = localStorage.getItem(KEY_RIWAYAT_SESI);
      if (!raw) {
        riwayatInput = [];
        return;
      }
      const parsed = JSON.parse(raw);
      riwayatInput = Array.isArray(parsed)
        ? parsed.map(normalisasiEntryRiwayat).filter(Boolean)
        : [];
    } catch (_) {
      riwayatInput = [];
    }
  }

  function sinkronkanHasilCekDariRiwayat() {
    try {
      const rekapMap = new Map();
      riwayatInput.forEach((entry) => {
        if (!entry) return;
        const kode = String(entry.kode || "").trim().toUpperCase();
        if (!kode) return;

        const qtyAman = parseAngkaRiwayat(entry.qty) ?? 0;
        const prev = rekapMap.get(kode) || {
          kode,
          qty_fisik: 0,
          delta: 0,
          rak: "-",
          tipe: entry.tipe || "BECERAN",
          jam: entry.jam || "",
          sudahInput: true,
          uploaded: false
        };

        prev.qty_fisik += qtyAman;
        prev.delta += qtyAman;
        prev.rak = String(entry.rak || "-").trim().toUpperCase() || "-";
        prev.tipe = entry.tipe || prev.tipe;
        prev.jam = entry.jam || prev.jam;
        prev.sudahInput = true;
        prev.uploaded = false;
        rekapMap.set(kode, prev);
      });

      localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(Array.from(rekapMap.values())));
    } catch (err) {
      console.warn("Gagal menyinkronkan hasil cek fisik dari riwayat:", err);
    }
  }

  async function simpanDanSinkronkanRiwayat() {
    try {
      localStorage.setItem(KEY_RIWAYAT_SESI, JSON.stringify(riwayatInput));
      sinkronkanHasilCekDariRiwayat();
    } catch (err) {
      console.warn("Gagal menyimpan riwayat input:", err);
    }

    window.renderRiwayatInputWH3();
    if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
      await window.sinkronkanWalletBodySplitWH3();
    }
    window.dispatchEvent(new CustomEvent("stok_wh3:riwayatUpdated", {
      detail: { riwayat: riwayatInput }
    }));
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

  function pastikanModalEditRiwayat() {
    let modal = document.getElementById(ID_MODAL_RIWAYAT);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = ID_MODAL_RIWAYAT;
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "z-index:9999",
      "background:rgba(15,23,42,0.55)",
      "backdrop-filter:blur(3px)",
      "align-items:center",
      "justify-content:center",
      "padding:16px"
    ].join(";");

    modal.innerHTML = `
      <div style="width:100%;max-width:400px;background:#ffffff;border-radius:16px;box-shadow:0 20px 45px rgba(15,23,42,0.28);overflow:hidden;font-family:inherit;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 16px;border-bottom:1px solid #e2e8f0;">
          <div style="font-size:13px;font-weight:800;color:#0f172a;letter-spacing:0.02em;text-transform:uppercase;">
            ✏️ EDIT / HAPUS RIWAYAT INPUT
          </div>
          <button type="button" onclick="tutupModalEditRiwayatWH3()" aria-label="Tutup" style="width:28px;height:28px;border-radius:8px;border:none;background:#f1f5f9;color:#475569;font-size:15px;font-weight:700;cursor:pointer;line-height:1;">
            ×
          </button>
        </div>

        <div style="padding:14px 16px;display:flex;flex-direction:column;gap:10px;">
          <div>
            <label for="wh3-edit-rw-kode" style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px;">
              KODE BARANG
            </label>
            <input type="text" id="wh3-edit-rw-kode" oninput="this.value=this.value.toUpperCase()" style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;" />
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div>
              <label for="wh3-edit-rw-qty" style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px;">
                QTY INPUT
              </label>
              <input type="number" id="wh3-edit-rw-qty" min="0" step="any" style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;" />
            </div>

            <div>
              <label for="wh3-edit-rw-tipe" style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px;">
                TIPE INPUT
              </label>
              <select id="wh3-edit-rw-tipe" style="width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;background:#ffffff;">
                <option value="BECERAN">BECERAN</option>
                <option value="UTUHAN">UTUHAN</option>
              </select>
            </div>
          </div>

          <div>
            <label for="wh3-edit-rw-rak" style="display:block;font-size:11px;font-weight:700;color:#475569;margin-bottom:4px;">
              LOKASI / RAK
            </label>
            <input type="text" id="wh3-edit-rw-rak" oninput="this.value=this.value.toUpperCase()" style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;" />
          </div>

          <div id="wh3-edit-rw-meta" style="font-size:11px;color:#64748b;"></div>
        </div>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 16px;border-top:1px solid #e2e8f0;background:#f8fafc;">
          <button type="button" onclick="hapusItemRiwayatWH3()" style="padding:8px 12px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#dc2626;font-size:12px;font-weight:700;cursor:pointer;">
            Hapus
          </button>

          <div style="display:flex;align-items:center;gap:8px;">
            <button type="button" onclick="tutupModalEditRiwayatWH3()" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;background:#ffffff;color:#334155;font-size:12px;font-weight:700;cursor:pointer;">
              Batal
            </button>
            <button type="button" onclick="simpanEditRiwayatWH3()" style="padding:8px 14px;border-radius:8px;border:none;background:#ea580c;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;">
              Simpan
            </button>
          </div>
        </div>
      </div>
    `;

    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        window.tutupModalEditRiwayatWH3();
      }
    });

    document.body.appendChild(modal);
    return modal;
  }

  window.tutupModalEditRiwayatWH3 = function () {
    indeksAktifModal = -1;
    const modal = document.getElementById(ID_MODAL_RIWAYAT);
    if (modal) modal.style.display = "none";
  };

  window.bukaModalEditRiwayatWH3 = function (index) {
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= riwayatInput.length) return;

    const item = riwayatInput[idx];
    indeksAktifModal = idx;

    const modal = pastikanModalEditRiwayat();
    modal.style.display = "flex";
    getar("tap");

    const elKode = document.getElementById("wh3-edit-rw-kode");
    const elQty = document.getElementById("wh3-edit-rw-qty");
    const elTipe = document.getElementById("wh3-edit-rw-tipe");
    const elRak = document.getElementById("wh3-edit-rw-rak");
    const elMeta = document.getElementById("wh3-edit-rw-meta");

    if (elKode) elKode.value = item.kode || "";
    if (elQty) elQty.value = item.qty ?? 0;
    if (elTipe) elTipe.value = item.tipe === "UTUHAN" ? "UTUHAN" : "BECERAN";
    if (elRak) elRak.value = item.rak || "-";
    if (elMeta) elMeta.textContent = `Baris #${idx + 1} • Waktu input: ${item.jam || "-"}`;
  };

  window.simpanEditRiwayatWH3 = async function () {
    if (indeksAktifModal < 0 || indeksAktifModal >= riwayatInput.length) return;

    const kodeBaru = String(document.getElementById("wh3-edit-rw-kode")?.value || "").trim().toUpperCase();
    const qtyBaru = parseAngkaRiwayat(document.getElementById("wh3-edit-rw-qty")?.value);
    const tipeBaru = String(document.getElementById("wh3-edit-rw-tipe")?.value || "BECERAN").trim().toUpperCase();
    const rakBaru = String(document.getElementById("wh3-edit-rw-rak")?.value || "-").trim().toUpperCase() || "-";

    if (!kodeBaru) {
      tampilToast("Kode barang tidak boleh kosong.", "peringatan");
      return;
    }
    if (qtyBaru === null || qtyBaru <= 0) {
      tampilToast("Qty harus lebih dari 0.", "peringatan");
      return;
    }

    const lama = riwayatInput[indeksAktifModal];
    riwayatInput[indeksAktifModal] = {
      ...lama,
      kode: kodeBaru,
      qty: qtyBaru,
      tipe: tipeBaru === "UTUHAN" ? "UTUHAN" : "BECERAN",
      rak: rakBaru
    };

    window.tutupModalEditRiwayatWH3();
    await simpanDanSinkronkanRiwayat();
    tampilToast(`Riwayat #${indeksAktifModal + 1} (${kodeBaru}) diperbarui`, "sukses");
  };

  window.hapusItemRiwayatWH3 = async function () {
    if (indeksAktifModal < 0 || indeksAktifModal >= riwayatInput.length) return;

    const terhapus = riwayatInput[indeksAktifModal];
    riwayatInput.splice(indeksAktifModal, 1);

    window.tutupModalEditRiwayatWH3();
    await simpanDanSinkronkanRiwayat();
    tampilToast(`Riwayat ${terhapus?.kode || ""} dihapus`, "peringatan");
  };

  window.renderRiwayatInputWH3 = function () {
    const container = document.getElementById("history-list");
    const counter = document.getElementById("history-count");
    if (!container) return;

    const total = riwayatInput.length;
    if (counter) {
      counter.textContent = total <= 3 ? `${total} / 3` : `${total} Riwayat`;
    }

    if (!total) {
      container.innerHTML = `
        <div class="history-meta" style="text-align:center;padding:8px 0;">
          Belum ada riwayat input terbaru pada sesi ini.
        </div>
      `;
      return;
    }

    container.innerHTML = riwayatInput
      .map((item, index) => {
        const isNewest = index === total - 1;
        return `
          <div class="history-entry ${isNewest ? "is-newest" : ""}" onclick="bukaModalEditRiwayatWH3(${index})" style="cursor:pointer;" title="Klik untuk edit atau hapus">
            <div class="history-main">
              <div class="history-title">${index + 1}. ${item.kode} • Qty ${formatAngkaId(item.qty)} (${item.tipe})</div>
              <div class="history-meta">Lokasi: ${item.rak}</div>
            </div>
            <div class="history-time">${item.jam}</div>
          </div>
        `;
      })
      .join("");

    fokusKeRiwayatTerbaru();
  };

  window.getRiwayatInputWH3 = function () {
    return riwayatInput;
  };

  window.sinkronkanRiwayatInputWH3 = function () {
    muatRiwayatDariStorage();
    sinkronkanHasilCekDariRiwayat();
    window.renderRiwayatInputWH3();
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanRiwayatInputWH3();
  });

  window.addEventListener("stok_wh3:riwayatUpdated", () => {
    muatRiwayatDariStorage();
    window.renderRiwayatInputWH3();
  });

  window.addEventListener("stok_wh3:masterStokCleared", () => {
    riwayatInput = [];
    localStorage.removeItem(KEY_RIWAYAT_SESI);
    localStorage.removeItem(KEY_HASIL_CEK);
    window.renderRiwayatInputWH3();
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_RIWAYAT_SESI) {
      window.sinkronkanRiwayatInputWH3();
    }
  });
})();

// ============================================================================
// MODUL 3D: PENCARIAN SARAN KODE & LABEL INFO STOK / INPUT / SELISIH
// ============================================================================

(function () {
  const KEY_MASTER_META  = "stok_wh3_master_meta";
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const IDB_NAME         = "stok_wh3_offline_db";
  const IDB_STORE        = "master_stok";

  const PRIORITAS_PREFIX_KODE = ["MRR", "CRR", "MOR", "MJR", "PDR", "MTHR", "THR", "MTGR"];

  let rowsMaster = [];
  let idbPromise = null;

  function bukaIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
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
      req.onerror = () => {
        idbPromise = null;
        reject(req.error);
      };
    });
    return idbPromise;
  }

  async function idbGet(key) {
    try {
      const db = await bukaIDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  function toList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "object") {
      return Object.entries(raw).map(([k, v]) => {
        if (v && typeof v === "object") return { _key: k, ...v };
        return { _key: k, kode: k, bosnet: v };
      });
    }
    return [];
  }

  function parseAngka(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function formatAngkaId(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    return Math.round(n).toLocaleString("id-ID");
  }

  function normalisasiRowsPencarian(rawStok) {
    if (!rawStok) return [];
    return toList(rawStok)
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const kode = String(
          item.kode || item.KODE || item.kode_barang || item.kodeBarang || item.sku || item._key || ""
        )
          .trim()
          .toUpperCase();
        if (!kode) return null;

        const nama = String(
          item.nama || item.namaBarang || item.nama_barang || item.uraian || item.deskripsi || ""
        ).trim();
        const bosnet = item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK ?? item.qty_sistem ?? item.qty ?? "-";

        const sudahDiinputMaster =
          item.diinput === true ||
          item.sudahInput === true ||
          String(item.status || "").trim().toUpperCase() === "SUDAH INPUT";

        const beceran = parseAngka(item.beceran ?? item.BECERAN) ?? 0;
        const utuhan = parseAngka(item.utuhan ?? item.UTUHAN) ?? 0;
        const blok = parseAngka(item.blok ?? item.BLOK) ?? 0;
        const totalField = parseAngka(item.total ?? item.TOTAL ?? item.qty_fisik ?? item.qtyFisik);

        let inputAwal = 0;
        if (totalField !== null && totalField > 0) {
          inputAwal = totalField;
        } else if (beceran + utuhan > 0) {
          inputAwal = beceran + utuhan;
        } else if (blok > 0) {
          inputAwal = blok;
        } else if (sudahDiinputMaster && totalField !== null) {
          inputAwal = totalField;
        }

        const punyaDataInputAwal = sudahDiinputMaster || inputAwal > 0;

        return { kode, nama, bosnet, inputAwal, punyaDataInputAwal };
      })
      .filter(Boolean);
  }

  async function muatRowsPencarianWH3() {
    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {
      meta = null;
    }

    if (!meta || !meta.tanggal) {
      rowsMaster = [];
      return;
    }

    if (typeof window.getMasterStokWH3Offline === "function") {
      const hasil = await window.getMasterStokWH3Offline();
      rowsMaster = hasil?.stok ? normalisasiRowsPencarian(hasil.stok) : [];
    } else {
      const stokRaw = await idbGet("stok_harian");
      rowsMaster = stokRaw ? normalisasiRowsPencarian(stokRaw) : [];
    }
  }

  function ambilTotalInputRiwayatKode(kodeTarget) {
    const k = String(kodeTarget || "").trim().toUpperCase();
    if (!k) return 0;

    const daftarRiwayat = typeof window.getRiwayatInputWH3 === "function"
      ? window.getRiwayatInputWH3()
      : (() => {
          try {
            const raw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
            return Array.isArray(raw) ? raw : [];
          } catch (_) {
            return [];
          }
        })();

    return daftarRiwayat.reduce((acc, item) => {
      if (!item) return acc;
      const kodeItem = String(item.kode || item.KODE || "").trim().toUpperCase();
      if (kodeItem !== k) return acc;
      const qty = parseAngka(item.qty ?? item.qty_fisik ?? item.qtyFisik) ?? 0;
      return acc + qty;
    }, 0);
  }

  function perbaruiLabelInfoKodeWH3(ketemu) {
    const infoEl = document.getElementById("label-info-kode-terpilih");
    if (!infoEl) return;

    if (!ketemu) {
      infoEl.innerHTML = "";
      return;
    }

    const stokAwal = parseAngka(ketemu.bosnet);
    const stokAngka = stokAwal ?? 0;
    const stokLabel = stokAwal !== null ? formatAngkaId(stokAwal) : String(ketemu.bosnet ?? "-");

    const inputSesi = ambilTotalInputRiwayatKode(ketemu.kode);
    const inputMaster = ketemu.punyaDataInputAwal ? (parseAngka(ketemu.inputAwal) ?? 0) : 0;
    const totalInput = inputMaster + inputSesi;
    const selisih = totalInput - stokAngka;

    const inputLabel = formatAngkaId(totalInput);
    const selisihLabel = `${selisih > 0 ? "+" : ""}${formatAngkaId(selisih)}`;

    let warnaSelisih = "#ea580c";
    if (selisih < 0) warnaSelisih = "#dc2626";
    else if (selisih > 0) warnaSelisih = "#16a34a";

    infoEl.innerHTML = `Stok: ${stokLabel} | Input: ${inputLabel} <span style="color:${warnaSelisih};font-weight:700;">(${selisihLabel})</span>`;
  }

  function cocokkanKode(kodeItem, namaItem, query) {
    if (!query) return false;
    const k = String(kodeItem || "").toUpperCase();
    const n = String(namaItem || "").toUpperCase();

    if (k.includes(query) || n.includes(query)) return true;

    const tokens = query.split(/\s+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((t) => k.includes(t) || n.includes(t))) {
      return true;
    }

    let idx = 0;
    for (let i = 0; i < k.length && idx < query.length; i++) {
      if (k[i] === query[idx]) idx++;
    }
    return idx === query.length;
  }

  function bobotPrioritas(kodeItem, query) {
    const k = String(kodeItem || "").toUpperCase();
    const q = String(query || "").toUpperCase();

    let kelompok = 1;
    let urutanPrefix = PRIORITAS_PREFIX_KODE.length;

    for (let i = 0; i < PRIORITAS_PREFIX_KODE.length; i++) {
      const pfx = PRIORITAS_PREFIX_KODE[i];
      if (k.startsWith(pfx)) {
        kelompok = (pfx === "MRR" || pfx === "CRR") ? 0 : 1;
        urutanPrefix = i;
        break;
      }
    }

    const skorCocok = k.startsWith(q) ? 0 : (k.includes(q) ? 1 : 2);
    return { kelompok, urutanPrefix, skorCocok, kode: k };
  }

  window.onKodeInput = function (val, dariPilihan = false) {
    const kode = String(val || "").toUpperCase();
    const inputEl = document.getElementById("f-kode");
    if (inputEl) inputEl.value = kode;

    const saranEl = document.getElementById("hp-saran-container");
    const ketemu = rowsMaster.find((r) => String(r.kode || "").toUpperCase() === kode);
    perbaruiLabelInfoKodeWH3(ketemu);

    if (!saranEl) return;

    if (dariPilihan || !kode) {
      saranEl.style.display = "none";
      saranEl.innerHTML = "";
      return;
    }

    const cocok = rowsMaster
      .filter((r) => cocokkanKode(r.kode, r.nama, kode))
      .sort((a, b) => {
        const pa = bobotPrioritas(a.kode, kode);
        const pb = bobotPrioritas(b.kode, kode);
        if (pa.kelompok !== pb.kelompok) return pa.kelompok - pb.kelompok;
        if (pa.skorCocok !== pb.skorCocok) return pa.skorCocok - pb.skorCocok;
        if (pa.urutanPrefix !== pb.urutanPrefix) return pa.urutanPrefix - pb.urutanPrefix;
        return pa.kode.localeCompare(pb.kode);
      })
      .slice(0, 15);

    if (!cocok.length) {
      saranEl.style.display = "none";
      saranEl.innerHTML = "";
      return;
    }

    saranEl.innerHTML = cocok
      .map((r) => {
        const kodeAman = String(r.kode).replace(/'/g, "\\'");
        const labelNama = r.nama ? `<span class="saran-nama"> - ${r.nama}</span>` : "";
        return `
          <div class="saran-item" onclick="pilihSaranKode('${kodeAman}')">
            <strong class="saran-kode">${r.kode}</strong>${labelNama}
          </div>
        `;
      })
      .join("");
    saranEl.style.display = "block";
  };

  window.pilihSaranKode = function (kode) {
    const inputEl = document.getElementById("f-kode");
    if (inputEl) inputEl.value = kode;

    const saranEl = document.getElementById("hp-saran-container");
    if (saranEl) {
      saranEl.style.display = "none";
      saranEl.innerHTML = "";
    }

    window.onKodeInput(kode, true);
  };

  window.refreshInfoKodeWH3 = function () {
    const kode = String(document.getElementById("f-kode")?.value || "").trim().toUpperCase();
    if (!kode) {
      perbaruiLabelInfoKodeWH3(null);
      return;
    }
    const ketemu = rowsMaster.find((r) => String(r.kode || "").toUpperCase() === kode);
    perbaruiLabelInfoKodeWH3(ketemu);
  };

  document.addEventListener("DOMContentLoaded", async () => {
    await muatRowsPencarianWH3();

    const inputKodeEl = document.getElementById("f-kode");
    if (inputKodeEl) {
      inputKodeEl.addEventListener("input", (e) => window.onKodeInput(e.target.value, false));
    }

    document.addEventListener("click", (e) => {
      const saranEl = document.getElementById("hp-saran-container");
      if (!saranEl || saranEl.style.display === "none") return;
      const klikDiDalam =
        (inputKodeEl && inputKodeEl.contains(e.target)) ||
        saranEl.contains(e.target);
      if (!klikDiDalam) {
        saranEl.style.display = "none";
        saranEl.innerHTML = "";
      }
    });
  });

  window.addEventListener("stok_wh3:masterStokDownloaded", async () => {
    await muatRowsPencarianWH3();
    window.refreshInfoKodeWH3();
  });

  window.addEventListener("stok_wh3:masterStokCleared", () => {
    rowsMaster = [];
    perbaruiLabelInfoKodeWH3(null);
  });

  window.addEventListener("stok_wh3:riwayatUpdated", () => {
    window.refreshInfoKodeWH3();
  });

  window.addEventListener("storage", async (e) => {
    if (e.key === KEY_MASTER_META) {
      await muatRowsPencarianWH3();
      window.refreshInfoKodeWH3();
    } else if (e.key === KEY_RIWAYAT_SESI) {
      window.refreshInfoKodeWH3();
    }
  });
})();


// ============================================================================
// MODUL 3E: MODE BECERAN / UTUHAN, KALKULATOR, SCANNER QR & SUBMIT LAPANGAN
// ============================================================================

(function () {
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const ID_MODAL_KALK    = "wh3-modal-kalkulator-qty";
  const ID_MODAL_SCAN    = "wh3-modal-scanner-rak";

  let modeAktif = "BECERAN";
  let targetScanAktif = "beceran";
  let ekspresiKalk = "";
  let scanStream = null;
  let scanRafId = null;

  function getar(jenis) {
    if (typeof window.getarGlobal === "function") {
      window.getarGlobal(jenis);
    }
  }

  function tampilToast(pesan, jenisGetar = "tap") {
    getar(jenisGetar);
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = pesan;
    el.classList.add("show");
    clearTimeout(tampilToast._t);
    tampilToast._t = setTimeout(() => el.classList.remove("show"), 2000);
  }

  function parseAngka(val) {
    if (val === undefined || val === null || val === "" || val === "-") return null;
    if (typeof val === "number") return Number.isFinite(val) ? val : null;
    const cleaned = String(val).trim().replace(/\s+/g, "");
    if (!cleaned || cleaned === "-") return null;
    const normalized = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(",", ".");
    const num = Number(normalized);
    return Number.isFinite(num) ? num : null;
  }

  function formatJamSekarang() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  }

  // --- 1. MODE BECERAN / UTUHAN ---
  window.setMode = function (mode, opts = {}) {
    const m = String(mode || "BECERAN").trim().toUpperCase() === "UTUHAN" ? "UTUHAN" : "BECERAN";
    modeAktif = m;
    if (opts.getar !== false) {
      getar("tap");
    }

    const btnBeceran = document.getElementById("mode-beceran") || document.getElementById("btn-mode-beceran");
    const btnUtuhan  = document.getElementById("mode-utuhan")  || document.getElementById("btn-mode-utuhan");

    if (btnBeceran) btnBeceran.classList.toggle("active", m === "BECERAN");
    if (btnUtuhan)  btnUtuhan.classList.toggle("active", m === "UTUHAN");

    const subBeceran = document.getElementById("subform-beceran");
    const subUtuhan  = document.getElementById("subform-utuhan");
    const inpQty     = document.getElementById("f-qty");

    if (m === "UTUHAN") {
      if (subBeceran) subBeceran.style.display = "none";
      if (subUtuhan)  subUtuhan.style.display  = "block";
      if (inpQty) {
        inpQty.value = "";
        inpQty.required = false;
      }
    } else {
      if (subBeceran) subBeceran.style.display = "block";
      if (subUtuhan)  subUtuhan.style.display  = "none";
      if (inpQty) {
        inpQty.required = true;
      }
    }
  };

  window.getModeInputWH3 = function () {
    return modeAktif;
  };

  // --- 2. KALKULATOR QTY ---
  function evaluasiEkspresiAman(expr) {
    const bersih = String(expr || "").replace(/×/g, "*").replace(/÷/g, "/").replace(/,/g, ".").trim();
    if (!bersih) return 0;
    if (!/^[0-9+\-*/().\s]+$/.test(bersih)) return null;
    try {
      const hasil = Function(`"use strict"; return (${bersih});`)();
      return typeof hasil === "number" && Number.isFinite(hasil) ? hasil : null;
    } catch (_) {
      return null;
    }
  }

  function perbaruiLayarKalk() {
    const layar = document.getElementById("wh3-kalk-layar");
    if (!layar) return;
    layar.textContent = ekspresiKalk || "0";
  }

  function pastikanModalKalkulator() {
    let modal = document.getElementById(ID_MODAL_KALK);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = ID_MODAL_KALK;
    modal.style.cssText = [
      "display:none",
      "position:fixed",
      "inset:0",
      "z-index:9999",
      "background:rgba(15,23,42,0.55)",
      "backdrop-filter:blur(3px)",
      "align-items:center",
      "justify-content:center",
      "padding:16px"
    ].join(";");

    const btnNetral = "height:44px;border-radius:10px;border:1px solid #e2e8f0;background:#f8fafc;color:#0f172a;font-size:15px;font-weight:700;cursor:pointer;";
    const btnOp     = "height:44px;border-radius:10px;border:1px solid #cbd5e1;background:#e2e8f0;color:#1e293b;font-size:15px;font-weight:800;cursor:pointer;";
    const btnClear  = "height:44px;border-radius:10px;border:none;background:#ef4444;color:#ffffff;font-size:14px;font-weight:800;cursor:pointer;";
    const btnEqual  = "grid-column:4;grid-row:4 / span 2;height:100%;min-height:96px;border-radius:12px;border:none;background:#f97316;color:#ffffff;font-size:20px;font-weight:800;cursor:pointer;";

    modal.innerHTML = `
      <div style="width:100%;max-width:340px;background:#ffffff;border-radius:16px;box-shadow:0 20px 45px rgba(15,23,42,0.32);overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e2e8f0;">
          <div style="font-size:12px;font-weight:800;color:#0f172a;letter-spacing:0.02em;text-transform:uppercase;">🧮 KALKULATOR QTY</div>
          <button type="button" id="wh3-kalk-tutup" style="width:26px;height:26px;border-radius:8px;border:none;background:#f1f5f9;color:#475569;font-size:15px;font-weight:700;cursor:pointer;line-height:1;">×</button>
        </div>

        <div style="padding:12px 14px;display:flex;flex-direction:column;gap:10px;">
          <div id="wh3-kalk-layar" style="width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;background:#0f172a;color:#ffffff;font-size:22px;font-weight:800;text-align:right;overflow-x:auto;">0</div>

          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
            <button type="button" data-kalk-key="C" style="${btnClear}">C</button>
            <button type="button" data-kalk-key="⌫" style="${btnOp}">⌫</button>
            <button type="button" data-kalk-key="÷" style="${btnOp}">÷</button>
            <button type="button" data-kalk-key="×" style="${btnOp}">×</button>

            <button type="button" data-kalk-key="7" style="${btnNetral}">7</button>
            <button type="button" data-kalk-key="8" style="${btnNetral}">8</button>
            <button type="button" data-kalk-key="9" style="${btnNetral}">9</button>
            <button type="button" data-kalk-key="-" style="${btnOp}">-</button>

            <button type="button" data-kalk-key="4" style="${btnNetral}">4</button>
            <button type="button" data-kalk-key="5" style="${btnNetral}">5</button>
            <button type="button" data-kalk-key="6" style="${btnNetral}">6</button>
            <button type="button" data-kalk-key="+" style="${btnOp}">+</button>

            <button type="button" data-kalk-key="1" style="${btnNetral}">1</button>
            <button type="button" data-kalk-key="2" style="${btnNetral}">2</button>
            <button type="button" data-kalk-key="3" style="${btnNetral}">3</button>
            <button type="button" data-kalk-key="=" style="${btnEqual}">=</button>

            <button type="button" data-kalk-key="0" style="${btnNetral}">0</button>
            <button type="button" data-kalk-key="00" style="${btnNetral}">00</button>
            <button type="button" data-kalk-key="." style="${btnNetral}">.</button>
            <div></div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:8px;padding-top:2px;">
            <button type="button" id="wh3-kalk-batal" style="padding:10px;border-radius:10px;border:1px solid #cbd5e1;background:#f1f5f9;color:#334155;font-size:12px;font-weight:800;cursor:pointer;">
              BATAL
            </button>
            <button type="button" id="wh3-kalk-pakai" style="padding:10px;border-radius:10px;border:none;background:#10b981;color:#ffffff;font-size:12px;font-weight:800;cursor:pointer;">
              ✓ GUNAKAN HASIL
            </button>
          </div>
        </div>
      </div>
    `;

    modal.addEventListener("click", (e) => {
      if (e.target === modal) tutupKalkulator();
    });

    modal.querySelector("#wh3-kalk-tutup").addEventListener("click", tutupKalkulator);
    modal.querySelector("#wh3-kalk-batal").addEventListener("click", tutupKalkulator);

    modal.querySelectorAll("[data-kalk-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-kalk-key");
        getar("tap");
        if (key === "C") {
          ekspresiKalk = "";
        } else if (key === "⌫") {
          ekspresiKalk = ekspresiKalk.slice(0, -1);
        } else if (key === "=") {
          const res = evaluasiEkspresiAman(ekspresiKalk);
          if (res !== null) ekspresiKalk = String(res);
          else tampilToast("Ekspresi tidak valid", "peringatan");
        } else {
          ekspresiKalk += key;
        }
        perbaruiLayarKalk();
      });
    });

    modal.querySelector("#wh3-kalk-pakai").addEventListener("click", () => {
      const val = evaluasiEkspresiAman(ekspresiKalk);
      if (val === null || !Number.isFinite(val)) {
        tampilToast("Nilai qty tidak valid", "peringatan");
        return;
      }
      const akhir = Math.max(0, Math.round(val * 1000) / 1000);
      const inpQty = document.getElementById("f-qty");
      if (inpQty) {
        inpQty.value = String(akhir);
        inpQty.dispatchEvent(new Event("input", { bubbles: true }));
      }
      tampilToast(`Qty diset ke ${akhir}`, "sukses");
      tutupKalkulator();
    });

    document.body.appendChild(modal);
    return modal;
  }

  function tutupKalkulator() {
    const modal = document.getElementById(ID_MODAL_KALK);
    if (modal) modal.style.display = "none";
  }

  window.bukaKalkulatorQty = function () {
    const inpQty = document.getElementById("f-qty");
    ekspresiKalk = inpQty && inpQty.value ? String(inpQty.value).trim() : "";
    const modal = pastikanModalKalkulator();
    modal.style.display = "flex";
    getar("tap");
    perbaruiLayarKalk();
  };

  window.bukaKalkulatorHP = function () {
    return window.bukaKalkulatorQty();
  };

// --- 3. SCANNER QR / BARCODE RAK (AUTO MODAL + BARCODEDETECTOR + ZXING) ---
(() => {
  const MODAL_ID = "modalScannerQR";
  let videoStreamHP = null;
  let targetScanField = null;
  let scanIntervalHP = null;
  let isProcessingScan = false;
  let zxingReader = null;

  function pastikanModalScannerQR() {
    let modal = document.getElementById(MODAL_ID);
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.style.cssText =
      "display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:99999; flex-direction:column; align-items:center; justify-content:center; padding:20px; box-sizing:border-box;";

    modal.innerHTML = `
      <div style="background:white; width:100%; max-width:360px; border-radius:16px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 10px 25px rgba(0,0,0,0.5);">
        <div style="padding:12px 16px; background:#3c3c3c; color:white; display:flex; justify-content:space-between; align-items:center;">
          <h3 id="judulScannerQR" style="margin:0; font-size:14px; font-weight:bold;">SCAN QR KODE RAK</h3>
          <button type="button" id="btnTutupScannerQR" style="background:none; border:none; color:#fb5c00; font-size:28px; font-weight:bold; cursor:pointer; line-height:1;">×</button>
        </div>
        <div style="position:relative; width:100%; height:260px; background:#000; display:flex; justify-content:center; align-items:center; overflow:hidden;">
          <div id="reader-qr-hp" style="width:100%; height:100%; position:absolute; top:0; left:0;"></div>
          <div style="position:relative; width:200px; height:200px; border:2px dashed rgba(255,255,255,0.7); border-radius:16px; display:flex; align-items:center; justify-content:center; pointer-events:none; box-shadow: 0 0 0 1000px rgba(0, 0, 0, 0.4);">
            <div style="position:absolute; top:-2px; left:-2px; width:20px; height:20px; border-top:4px solid #fb5c00; border-left:4px solid #fb5c00; border-top-left-radius:12px;"></div>
            <div style="position:absolute; top:-2px; right:-2px; width:20px; height:20px; border-top:4px solid #fb5c00; border-right:4px solid #fb5c00; border-top-right-radius:12px;"></div>
            <div style="position:absolute; bottom:-2px; left:-2px; width:20px; height:20px; border-bottom:4px solid #fb5c00; border-left:4px solid #fb5c00; border-bottom-left-radius:12px;"></div>
            <div style="position:absolute; bottom:-2px; right:-2px; width:20px; height:20px; border-bottom:4px solid #fb5c00; border-right:4px solid #fb5c00; border-bottom-right-radius:12px;"></div>
            <span style="color:rgba(255,255,255,0.85); font-size:11px; font-weight:bold; background:rgba(0,0,0,0.65); padding:4px 8px; border-radius:4px;">Posisikan QR disini</span>
          </div>
        </div>
        <div id="statusScannerQR" style="padding:12px; background:#f3f4f6; text-align:center; font-size:12px; color:#4b5563;">
          Arahkan kamera ke dalam kotak bidikan QR Code Rak
        </div>
      </div>
    `;

    modal.addEventListener("click", (e) => {
      if (e.target === modal) window.tutupScannerQRHP();
    });
    modal.querySelector("#btnTutupScannerQR").addEventListener("click", () => {
      window.tutupScannerQRHP();
    });

    document.body.appendChild(modal);
    return modal;
  }

  function tampilkanPesanScanner(pesan) {
    if (typeof miuiAlert === "function") {
      miuiAlert(pesan);
    } else if (typeof tampilToast === "function") {
      tampilToast(pesan, "error");
    } else {
      alert(pesan);
    }
  }

  function getTargetInputRak(jenis) {
    const j = String(jenis || "").toLowerCase();
    if (j === "utuhan") {
      return (
        document.getElementById("hp-rak-utuhan") ||
        document.getElementById("f-rak-utuhan")
      );
    }
    return (
      document.getElementById("hp-rak-beceran") ||
      document.getElementById("f-rak-beceran")
    );
  }

  function buatDetectorGabungan() {
    const hasNative = "BarcodeDetector" in window;
    const nativeDetector = hasNative
      ? new window.BarcodeDetector({ formats: ["qr_code", "code_128", "code_39", "ean_13"] })
      : null;

    const hasZxing =
      typeof window.ZXing !== "undefined" &&
      typeof window.ZXing.BrowserMultiFormatReader === "function";

    if (!zxingReader && hasZxing) {
      zxingReader = new window.ZXing.BrowserMultiFormatReader();
    }

    if (!nativeDetector && !zxingReader) {
      return null;
    }

    return {
      async decodeDariCanvas(canvas) {
        if (nativeDetector) {
          try {
            const barcodes = await nativeDetector.detect(canvas);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              return String(barcodes[0].rawValue).trim().toUpperCase();
            }
          } catch (_) {}
        }

        if (zxingReader) {
          try {
            const dataUrl = canvas.toDataURL("image/png");
            const result = await zxingReader.decodeFromImageUrl(dataUrl);
            if (result && result.text) {
              return String(result.text).trim().toUpperCase();
            }
          } catch (_) {}
        }

        return "";
      }
    };
  }

  function pesanErrorKamera(err) {
    if (
      !window.isSecureContext &&
      location.hostname !== "localhost" &&
      location.hostname !== "127.0.0.1"
    ) {
      return "Akses kamera di HP butuh HTTPS atau localhost. Buka lewat HTTPS atau port forwarding.";
    }
    const nama = err && err.name ? String(err.name) : "";
    if (nama === "NotAllowedError" || nama === "PermissionDeniedError") {
      return "Izin kamera ditolak. Aktifkan izin kamera browser di pengaturan HP.";
    }
    if (nama === "NotFoundError" || nama === "DevicesNotFoundError") {
      return "Kamera tidak ditemukan pada perangkat ini.";
    }
    return "Gagal membuka kamera perangkat. Pastikan izin kamera diaktifkan.";
  }

  async function jalankanScanner(jenis) {
    if (scanIntervalHP) {
      clearInterval(scanIntervalHP);
      scanIntervalHP = null;
    }
    if (videoStreamHP) {
      videoStreamHP.getTracks().forEach((track) => track.stop());
      videoStreamHP = null;
    }

    targetScanField = jenis || "beceran";
    isProcessingScan = false;

    const modalScanner = pastikanModalScannerQR();
    modalScanner.style.display = "flex";

    const judulEl = document.getElementById("judulScannerQR");
    const statusEl = document.getElementById("statusScannerQR");
    if (judulEl) {
      judulEl.textContent = `SCAN QR KODE RAK ${String(targetScanField).toUpperCase()}`;
    }
    if (statusEl) {
      statusEl.textContent = "Menyiapkan kamera...";
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      tampilkanPesanScanner(pesanErrorKamera(new Error("getUserMedia unavailable")));
      window.tutupScannerQRHP();
      return;
    }

    const decoder = buatDetectorGabungan();
    if (!decoder) {
      tampilkanPesanScanner("Maaf, pemindai tidak didukung di browser ini.");
      window.tutupScannerQRHP();
      return;
    }

    const container = document.getElementById("reader-qr-hp");
    if (!container) return;

    container.innerHTML =
      '<video id="live-scanner-video" autoplay playsinline muted style="width:100%; height:260px; object-fit:cover;"></video>';
    const videoElement = document.getElementById("live-scanner-video");

    try {
      videoStreamHP = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
      videoElement.srcObject = videoStreamHP;

      await new Promise((resolve, reject) => {
        videoElement.onloadedmetadata = () => {
          videoElement.play().then(resolve).catch(reject);
        };
        videoElement.onerror = reject;
      });

      if (statusEl) {
        statusEl.textContent = "Arahkan kamera ke dalam kotak bidikan QR Code Rak";
      }

      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });

      scanIntervalHP = setInterval(async () => {
        if (isProcessingScan) return;

        if (videoElement.readyState >= videoElement.HAVE_CURRENT_DATA) {
          try {
            const videoWidth = videoElement.videoWidth;
            const videoHeight = videoElement.videoHeight;
            if (!videoWidth || !videoHeight) return;

            const cropSize = Math.min(videoWidth, videoHeight) * 0.55;
            const startX = (videoWidth - cropSize) / 2;
            const startY = (videoHeight - cropSize) / 2;

            canvas.width = cropSize;
            canvas.height = cropSize;

            context.drawImage(
              videoElement,
              startX,
              startY,
              cropSize,
              cropSize,
              0,
              0,
              cropSize,
              cropSize
            );

            const hasilScan = await decoder.decodeDariCanvas(canvas);
            if (hasilScan) {
              isProcessingScan = true;

              const el = getTargetInputRak(targetScanField);
              if (el) {
                el.value = hasilScan;
                el.dispatchEvent(new Event("input", { bubbles: true }));
              }

              setTimeout(() => {
                window.tutupScannerQRHP();
              }, 600);
            }
          } catch (_) {}
        }
      }, 900);
    } catch (err) {
      console.error("Gagal membuka kamera:", err);
      tampilkanPesanScanner(pesanErrorKamera(err));
      window.tutupScannerQRHP();
    }
  }

  window.bukaScannerQRHP = (jenis) => jalankanScanner(jenis);
  window.bukaScannerRak = (jenis) => jalankanScanner(jenis);
  window.bukaScannerHP = (jenis) => jalankanScanner(jenis);

  window.tutupScannerQRHP = function () {
    if (scanIntervalHP) {
      clearInterval(scanIntervalHP);
      scanIntervalHP = null;
    }

    if (videoStreamHP) {
      videoStreamHP.getTracks().forEach((track) => track.stop());
      videoStreamHP = null;
    }

    if (zxingReader) {
      try {
        zxingReader.reset();
      } catch (_) {}
    }

    const container = document.getElementById("reader-qr-hp");
    if (container) {
      container.innerHTML = "";
    }

    isProcessingScan = false;
    targetScanField = null;

    const modalScanner = document.getElementById(MODAL_ID);
    if (modalScanner) modalScanner.style.display = "none";
  };
})();

  // --- 4. RESET FORM & SUBMIT LAPANGAN ---
  window.resetForm = function () {
    getar("tap");
    const elKode     = document.getElementById("f-kode");
    const elQty      = document.getElementById("f-qty");
    const elRakBec   = document.getElementById("f-rak-beceran");
    const elRakUtu   = document.getElementById("f-rak-utuhan");
    const saran      = document.getElementById("hp-saran-container");

    if (elKode)   elKode.value   = "";
    if (elQty)    elQty.value    = "";
    if (elRakBec) elRakBec.value = "";
    if (elRakUtu) elRakUtu.value = "";
    if (saran) {
      saran.style.display = "none";
      saran.innerHTML = "";
    }
    if (typeof window.refreshInfoKodeWH3 === "function") {
      window.refreshInfoKodeWH3();
    }
  };

  window.resetFormInput = window.resetForm;

  window.submitLapangan = async function (event) {
    if (event && typeof event.preventDefault === "function") {
      event.preventDefault();
    }

    const elKode   = document.getElementById("f-kode");
    const elQty    = document.getElementById("f-qty");
    const elRakBec = document.getElementById("f-rak-beceran");
    const elRakUtu = document.getElementById("f-rak-utuhan");

    const kode = String(elKode?.value || "").trim().toUpperCase();
    if (!kode) {
      tampilToast("Kode barang wajib diisi!", "peringatan");
      if (elKode) elKode.focus();
      return;
    }

    let qty = null;
    let rak = "-";

    if (modeAktif === "UTUHAN") {
      const rakUtuhanVal = String(elRakUtu?.value || "").trim().toUpperCase();
      if (!rakUtuhanVal) {
        tampilToast("Rak utuhan wajib diisi (1 rak = 1 utuhan)!", "peringatan");
        if (elRakUtu) elRakUtu.focus();
        return;
      }
      const daftarRak = rakUtuhanVal.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
      qty = Math.max(1, daftarRak.length);
      rak = rakUtuhanVal;
    } else {
      qty = parseAngka(elQty?.value);
      if (qty === null || qty <= 0) {
        tampilToast("Qty beceran harus lebih dari 0!", "peringatan");
        if (elQty) elQty.focus();
        return;
      }
      rak = String(elRakBec?.value || "-").trim().toUpperCase() || "-";
    }

    const entryBaru = {
      kode,
      qty,
      rak,
      tipe: modeAktif,
      jam: formatJamSekarang()
    };

    let daftarRiwayat = [];
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
      if (Array.isArray(raw)) daftarRiwayat = raw;
    } catch (_) {
      daftarRiwayat = [];
    }

    daftarRiwayat.push(entryBaru);
    localStorage.setItem(KEY_RIWAYAT_SESI, JSON.stringify(daftarRiwayat));

    let cekMap = new Map();
    try {
      const rawCek = JSON.parse(localStorage.getItem(KEY_HASIL_CEK) || "[]");
      if (Array.isArray(rawCek)) {
        rawCek.forEach((c) => {
          if (c && c.kode) cekMap.set(String(c.kode).toUpperCase(), { ...c });
        });
      }
    } catch (_) {
      cekMap = new Map();
    }

    const prevCek = cekMap.get(kode) || {
      kode,
      qty_fisik: 0,
      delta: 0,
      rak: "-",
      tipe: modeAktif,
      jam: entryBaru.jam,
      sudahInput: true,
      uploaded: false
    };

    prevCek.qty_fisik  = (parseAngka(prevCek.qty_fisik) ?? 0) + qty;
    prevCek.delta      = (parseAngka(prevCek.delta) ?? 0) + qty;
    prevCek.rak        = rak;
    prevCek.tipe       = modeAktif;
    prevCek.jam        = entryBaru.jam;
    prevCek.sudahInput = true;
    prevCek.uploaded   = false;
    cekMap.set(kode, prevCek);

    localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(Array.from(cekMap.values())));

    if (typeof window.sinkronkanRiwayatInputWH3 === "function") {
      window.sinkronkanRiwayatInputWH3();
    }
    if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
      await window.sinkronkanWalletBodySplitWH3();
    }
    if (typeof window.refreshInfoKodeWH3 === "function") {
      window.refreshInfoKodeWH3();
    }

    window.dispatchEvent(new CustomEvent("stok_wh3:riwayatUpdated", {
      detail: { riwayat: daftarRiwayat, entryBaru }
    }));

    tampilToast(`Tersimpan: ${kode} (${qty} ${modeAktif})`, "sukses");

    if (elQty)    elQty.value    = "";
    if (elRakBec) elRakBec.value = "";
    if (elRakUtu) elRakUtu.value = "";
    if (elKode) {
      elKode.value = "";
      elKode.focus();
    }
    if (typeof window.refreshInfoKodeWH3 === "function") {
      window.refreshInfoKodeWH3();
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.setMode("BECERAN", { getar: false });
  });
})();

// --- LOGIKA MODAL & PERHITUNGAN KHUSUS PKT (TERSAMBUNG MASTER DATA) ---
(() => {
  const PENGALI_PKT = {
    "PR-PKT59": 3,
    "PR-PKT40": 6,
    "PR-PKT82": 6
  };

  const STOK_MASTER_DEFAULT_PKT = {
    "PR-PKT40": 0,
    "PR-PKT59": 0,
    "PR-PKT82": 0
  };

  function getPengaliDariKode(kode) {
    const k = String(kode || "").trim().toUpperCase();
    if (PENGALI_PKT[k]) return PENGALI_PKT[k];
    if (k.includes("PKT59")) return 3;
    if (k.includes("PKT40") || k.includes("PKT82")) return 6;
    return 6;
  }

  function ekstrakAngkaStok(item) {
    if (item == null) return null;
    if (typeof item === "number" && Number.isFinite(item)) return item;
    if (typeof item === "object") {
      const kandidat = [
        item.qty,
        item.stok,
        item.stock,
        item.stokBosnet,
        item.bosnet,
        item.qtyBosnet,
        item.saldo,
        item.jumlah
      ];
      for (const v of kandidat) {
        const num = Number(v);
        if (Number.isFinite(num)) return num;
      }
    }
    return null;
  }

  function cariDiKumpulanMaster(kumpulan, kodeTarget) {
    if (!kumpulan) return null;
    const target = String(kodeTarget || "").trim().toUpperCase();

    if (Array.isArray(kumpulan)) {
      const found = kumpulan.find((row) => {
        if (!row || typeof row !== "object") return false;
        const kodeRow = String(
          row.kode || row.kodeBarang || row.id || row.itemCode || row.sku || ""
        )
          .trim()
          .toUpperCase();
        return kodeRow === target;
      });
      return found ? ekstrakAngkaStok(found) : null;
    }

    if (typeof kumpulan === "object") {
      if (target in kumpulan) {
        return ekstrakAngkaStok(kumpulan[target]);
      }
      for (const [k, v] of Object.entries(kumpulan)) {
        if (String(k).trim().toUpperCase() === target) {
          return ekstrakAngkaStok(v);
        }
      }
    }
    return null;
  }

  function ambilStokMasterPKT(kode) {
    const target = String(kode || "").trim().toUpperCase();

    // Cek kandidat variabel global master data yang umum dipakai di aplikasi
    const kandidatGlobal = [
      typeof masterStokWH3 !== "undefined" ? masterStokWH3 : null,
      typeof dataMasterStok !== "undefined" ? dataMasterStok : null,
      typeof masterStok !== "undefined" ? masterStok : null,
      typeof listMasterStok !== "undefined" ? listMasterStok : null,
      typeof dataStokWH3 !== "undefined" ? dataStokWH3 : null,
      window.masterStokWH3,
      window.dataMasterStok,
      window.masterStok
    ];

    for (const sumber of kandidatGlobal) {
      const nilai = cariDiKumpulanMaster(sumber, target);
      if (nilai !== null) return nilai;
    }

    // Fallback ke default sesuai jenis PKT jika sumber global belum terisi
    if (target in STOK_MASTER_DEFAULT_PKT) {
      return STOK_MASTER_DEFAULT_PKT[target];
    }
    if (target.includes("PKT59")) return STOK_MASTER_DEFAULT_PKT["PR-PKT59"];
    if (target.includes("PKT82")) return STOK_MASTER_DEFAULT_PKT["PR-PKT82"];
    return STOK_MASTER_DEFAULT_PKT["PR-PKT40"];
  }

  function refreshOpsiDropdownMasterPKT() {
    const selectEl = document.getElementById("pkt-kode");
    if (!selectEl) return;

    const nilaiTerpilih = selectEl.value || "PR-PKT40";
    Array.from(selectEl.options).forEach((opt) => {
      const kode = String(opt.value || "").trim().toUpperCase();
      const pengali = getPengaliDariKode(kode);
      const stokMaster = ambilStokMasterPKT(kode);
      opt.textContent = `${kode} (1 Karton = ${pengali} PKT • Stok: ${stokMaster})`;
    });
    selectEl.value = nilaiTerpilih;
  }

  function hitungEkspresiAman(expr) {
    const bersih = String(expr || "")
      .replace(/,/g, ".")
      .replace(/[^0-9+\-*/().\s]/g, "")
      .trim();
    if (!bersih) return 0;

    const dirapikan = bersih.replace(/[+\-*/.\s]+$/, "");
    if (!dirapikan) return 0;

    try {
      const hasil = Function(`"use strict"; return (${dirapikan});`)();
      return typeof hasil === "number" && Number.isFinite(hasil) ? hasil : 0;
    } catch (_) {
      return 0;
    }
  }

  window.pktSinkronPengali = function () {
    refreshOpsiDropdownMasterPKT();

    const kodeEl = document.getElementById("pkt-kode");
    const infoEl = document.getElementById("pkt-pengali-info");
    const titleEl = document.getElementById("pkt-modal-title");

    const kode = (kodeEl?.value || "PR-PKT40").toUpperCase();
    const pengali = getPengaliDariKode(kode);
    const stokMaster = ambilStokMasterPKT(kode);

    if (titleEl) titleEl.textContent = `INPUT STOK ${kode}`;
    if (infoEl) {
      infoEl.textContent = `Pengali: ${pengali} PKT/karton • Stok Master: ${stokMaster} PKT`;
    }

    window.pktHitungUlang();
  };

  window.pktHitungUlang = function () {
    const kode = (document.getElementById("pkt-kode")?.value || "PR-PKT40").toUpperCase();
    const pengali = getPengaliDariKode(kode);
    const stokMaster = ambilStokMasterPKT(kode);

    const beceranExpr = document.getElementById("pkt-beceran-expr")?.value || "";
    const kartonExpr = document.getElementById("pkt-karton-expr")?.value || "";

    const qtyBeceranPkt = Math.max(0, Math.round(hitungEkspresiAman(beceranExpr)));
    const totalKarton = Math.max(0, hitungEkspresiAman(kartonExpr));
    const utuhanPkt = Math.round(totalKarton * pengali);
    const totalFisikPkt = utuhanPkt + qtyBeceranPkt;
    const selisihPkt = totalFisikPkt - stokMaster;

    const elKarton = document.getElementById("pkt-out-karton");
    const elUtuhan = document.getElementById("pkt-out-utuhan-pkt");
    const elTotal = document.getElementById("pkt-out-total-pkt");

    if (elKarton) elKarton.textContent = String(totalKarton);
    if (elUtuhan) elUtuhan.textContent = String(utuhanPkt);
    if (elTotal) elTotal.textContent = String(totalFisikPkt);

    return {
      kode,
      pengali,
      stokMaster,
      qtyBeceranPkt,
      totalKarton,
      utuhanPkt,
      totalFisikPkt,
      selisihPkt
    };
  };

  window.pktEvalKarton = function () {
    const inp = document.getElementById("pkt-karton-expr");
    if (!inp) return;
    const nilai = Math.max(0, hitungEkspresiAman(inp.value));
    inp.value = String(nilai);
    window.pktHitungUlang();
  };

  window.pktToggleKeypad = function () {
    const box = document.getElementById("pkt-keypad-box");
    if (!box) return;
    box.style.display = box.style.display === "grid" ? "none" : "grid";
  };

  window.pktKeyInput = function (karakter) {
    const inp = document.getElementById("pkt-karton-expr");
    if (!inp) return;
    inp.value = `${inp.value || ""}${karakter}`;
    inp.focus();
    window.pktHitungUlang();
  };

  window.pktKeyBackspace = function () {
    const inp = document.getElementById("pkt-karton-expr");
    if (!inp) return;
    inp.value = String(inp.value || "").slice(0, -1);
    inp.focus();
    window.pktHitungUlang();
  };

  window.pktKeyClear = function () {
    const inp = document.getElementById("pkt-karton-expr");
    if (!inp) return;
    inp.value = "";
    inp.focus();
    window.pktHitungUlang();
  };

  window.bukaModalPKT = function (kodeAwal = null) {
    const modal = document.getElementById("modalInputPKT");
    if (!modal) return;

    const btnPkt = document.getElementById("btn-mode-pkt");
    if (btnPkt) btnPkt.classList.add("active");

    refreshOpsiDropdownMasterPKT();

    const kodeSelect = document.getElementById("pkt-kode");
    if (kodeSelect && kodeAwal) {
      const upper = String(kodeAwal).toUpperCase();
      if (upper.includes("PKT59")) kodeSelect.value = "PR-PKT59";
      else if (upper.includes("PKT82")) kodeSelect.value = "PR-PKT82";
      else kodeSelect.value = "PR-PKT40";
    }

    modal.style.display = "flex";
    window.pktSinkronPengali();

    const kartonEl = document.getElementById("pkt-karton-expr");
    if (kartonEl) setTimeout(() => kartonEl.focus(), 50);
  };

  window.tutupModalPKT = function () {
    const modal = document.getElementById("modalInputPKT");
    if (modal) modal.style.display = "none";

    const btnPkt = document.getElementById("btn-mode-pkt");
    if (btnPkt) btnPkt.classList.remove("active");
  };

  window.simpanInputPKT = function () {
    const ringkasan = window.pktHitungUlang();
    const rakBeceran = (document.getElementById("pkt-rak-beceran")?.value || "").trim().toUpperCase();
    const rakUtuhan = (document.getElementById("pkt-rak-utuhan")?.value || "").trim().toUpperCase();

    const payload = {
      ...ringkasan,
      rakBeceran,
      rakUtuhan
    };

    if (typeof handleSimpanPKT === "function") {
      handleSimpanPKT(payload);
    } else {
      console.log("Payload PKT siap disimpan:", payload);
    }

    if (typeof tampilToast === "function") {
      tampilToast(
        `${payload.kode}: ${payload.totalFisikPkt} PKT (Master: ${payload.stokMaster}, Selisih: ${payload.selisihPkt >= 0 ? "+" : ""}${payload.selisihPkt})`,
        "sukses"
      );
    }

    ["pkt-beceran-expr", "pkt-karton-expr", "pkt-rak-beceran", "pkt-rak-utuhan"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = "";
    });
    window.pktHitungUlang();
    window.tutupModalPKT();
  };
})();