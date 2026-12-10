// ============================================================================
// MODUL 1: NAVIGASI NAVBAR, PERPINDAHAN TAB, SLIDING IPHONE & EFEK GETAR
// ============================================================================

const URUTAN_TAB_WH3 = ["input", "review", "selisih", "setting"];
let tabAktifSaatIni = "input";
let sedangTransisiTab = false;
let timerTransisiTab = null;

function getarGlobal(pola = "tap") {
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
      return false;
    }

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
      box-sizing: border-box;
      width: 100%;
    }

    .tab-panel.wh3-panel-keluar {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      z-index: 1;
      pointer-events: none;
      overflow: hidden;
    }

    .tab-panel.wh3-slide-masuk-kanan {
      position: relative;
      z-index: 2;
      animation: wh3SlideMasukDariKanan 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .tab-panel.wh3-slide-masuk-kiri {
      position: relative;
      z-index: 2;
      animation: wh3SlideMasukDariKiri 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .tab-panel.wh3-slide-keluar-kiri {
      animation: wh3SlideKeluarKeKiri 220ms cubic-bezier(0.32, 0, 0.67, 0) both;
    }

    .tab-panel.wh3-slide-keluar-kanan {
      animation: wh3SlideKeluarKeKanan 220ms cubic-bezier(0.32, 0, 0.67, 0) both;
    }

    @keyframes wh3SlideMasukDariKanan {
      0% {
        opacity: 0.25;
        transform: translate3d(24px, 0, 0);
      }
      100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes wh3SlideMasukDariKiri {
      0% {
        opacity: 0.25;
        transform: translate3d(-24px, 0, 0);
      }
      100% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
    }

    @keyframes wh3SlideKeluarKeKiri {
      0% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
      100% {
        opacity: 0;
        transform: translate3d(-20px, 0, 0);
      }
    }

    @keyframes wh3SlideKeluarKeKanan {
      0% {
        opacity: 1;
        transform: translate3d(0, 0, 0);
      }
      100% {
        opacity: 0;
        transform: translate3d(20px, 0, 0);
      }
    }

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
    "wh3-panel-keluar",
    "wh3-slide-masuk-kanan",
    "wh3-slide-masuk-kiri",
    "wh3-slide-keluar-kiri",
    "wh3-slide-keluar-kanan"
  );
  panel.style.left = "";
  panel.style.right = "";
  panel.style.top = "";
  panel.style.bottom = "";
  panel.style.width = "";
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

  document.querySelectorAll(".f-nav-btn").forEach((btn) => {
    const tabBtn = String(btn.dataset.tab || "").trim().toLowerCase();
    const isAktif = tabBtn === targetId;
    btn.classList.remove("active");
    if (isAktif) {
      void btn.offsetWidth;
      btn.classList.add("active");
    }
  });

  if (timerTransisiTab) {
    clearTimeout(timerTransisiTab);
    timerTransisiTab = null;
  }

  if (panelLama === panelBaru && !instan) {
    tabAktifSaatIni = targetId;
    jalankanHookTab(targetId);
    return;
  }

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
    panelBaru.scrollTop = 0;
    panelBaru.scrollLeft = 0;
    panelBaru.classList.add("active");
    jalankanHookTab(targetId);
    return;
  }

  sedangTransisiTab = true;
  bersihkanKelasAnimasiPanel(panelLama);
  bersihkanKelasAnimasiPanel(panelBaru);

  const rectLama = panelLama.getBoundingClientRect();
  const parentRect = panelLama.offsetParent
    ? panelLama.offsetParent.getBoundingClientRect()
    : rectLama;

  panelBaru.scrollTop = 0;
  panelBaru.scrollLeft = 0;
  panelBaru.classList.add("active");
  panelBaru.classList.add(arah === "kanan" ? "wh3-slide-masuk-kanan" : "wh3-slide-masuk-kiri");

  panelLama.style.top = `${Math.max(0, rectLama.top - parentRect.top)}px`;
  panelLama.style.left = `${Math.max(0, rectLama.left - parentRect.left)}px`;
  panelLama.style.width = `${rectLama.width}px`;
  panelLama.classList.add("wh3-panel-keluar");
  panelLama.classList.add(arah === "kanan" ? "wh3-slide-keluar-kiri" : "wh3-slide-keluar-kanan");

  jalankanHookTab(targetId);

  timerTransisiTab = setTimeout(() => {
    if (panelLama !== panelBaru) {
      panelLama.classList.remove("active");
    }
    bersihkanKelasAnimasiPanel(panelLama);
    bersihkanKelasAnimasiPanel(panelBaru);
    sedangTransisiTab = false;
  }, 320);
}

document.addEventListener("DOMContentLoaded", () => {
  pasangStyleAnimasiWH3();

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

  document.addEventListener("click", (e) => {
    if (sedangTransisiTab && e.target.closest(".f-nav-btn")) return;
    const targetInteraktif = e.target.closest(
      "button, [role='button'], .chip, .saran-item, .mode-btn"
    );
    if (!targetInteraktif || targetInteraktif.disabled) return;
    if (targetInteraktif.classList.contains("f-nav-btn")) return;
    getarGlobal("tap");
  });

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
  let isUploadingWH3 = false;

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
    if (Array.isArray(data)) return data.filter((x) => x !== null && x !== undefined).length;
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

  function bangunMapBlokGabung(blokRaw) {
    const mapBlok = new Map();
    if (!blokRaw || typeof blokRaw !== "object") return mapBlok;

    function kumpulkan(node) {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(kumpulkan);
        return;
      }
      if (typeof node === "object") {
        const kodeLangsung = String(
          node.kode || node.KODE || node.kode_barang || node.kodeBarang || node.sku || ""
        )
          .trim()
          .toUpperCase();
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
            const kodeAnak = String(
              v.kode || v.KODE || v.kode_barang || v.kodeBarang || v.sku || keyUpper || ""
            )
              .trim()
              .toUpperCase();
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

  /**
   * Menghitung komponen fisik & selisih secara konsisten tanpa menggandakan blok.
   * Jika item berasal dari master dan beceran/utuhan sudah terisi, gunakan beceran + utuhan + blokQty.
   * Jika beceran & utuhan sama-sama 0 pada master, cek apakah totalMaster sudah memuat nilai atau hanya blokQty.
   */
  function hitungKomponenStokItem(itemMaster, cekBelumUpload, blokQty) {
    const base = itemMaster && typeof itemMaster === "object" ? itemMaster : {};
    const cek = cekBelumUpload && typeof cekBelumUpload === "object" ? cekBelumUpload : null;

    const bosnet = parseAngka(
      base.bosnet ?? base.BOSNET ?? base.stok ?? base.STOK ?? base.qty_sistem
    ) ?? 0;

    const beceranMaster = parseAngka(base.beceran ?? base.BECERAN) ?? 0;
    const utuhanMaster = parseAngka(base.utuhan ?? base.UTUHAN) ?? 0;
    const totalMasterField = parseAngka(base.total ?? base.TOTAL);

    const beceran = cek && parseAngka(cek.beceran) !== null
      ? parseAngka(cek.beceran)
      : beceranMaster;
    const utuhan = cek && parseAngka(cek.utuhan) !== null
      ? parseAngka(cek.utuhan)
      : utuhanMaster;

    const punyaCekInput = Boolean(cek);
    const qtyCekInput = punyaCekInput
      ? (parseAngka(cek.total ?? cek.qty_fisik ?? cek.qtyFisik ?? cek.qty) ?? (utuhan + beceran))
      : null;

    let qtyInputTanpaBlok = 0;
    if (punyaCekInput && qtyCekInput !== null) {
      qtyInputTanpaBlok = qtyCekInput;
    } else if (beceran + utuhan > 0) {
      qtyInputTanpaBlok = beceran + utuhan;
    } else if (totalMasterField !== null && totalMasterField > 0) {
      // Jika totalMaster sudah >= blokQty dan beceran+utuhan kosong, hindari menambah blokQty kedua kali
      if (blokQty > 0 && totalMasterField >= blokQty) {
        return {
          bosnet,
          beceran,
          utuhan,
          total: totalMasterField,
          selisih: totalMasterField - bosnet
        };
      }
      qtyInputTanpaBlok = totalMasterField;
    }

    const total = qtyInputTanpaBlok + blokQty;
    const selisih = total - bosnet;

    return {
      bosnet,
      beceran,
      utuhan,
      total,
      selisih
    };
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

  function ekstrakQtyCek(item) {
    if (!item || typeof item !== "object") return null;
    const bec = parseAngka(item.beceran ?? item.qtyBeceranPkt);
    const uth = parseAngka(item.utuhan ?? item.utuhanPkt);
    const tot = parseAngka(item.total ?? item.TOTAL ?? item.qty_fisik ?? item.qtyFisik ?? item.qty);

    if (tot !== null) return tot;
    if (uth !== null || bec !== null) return (uth ?? 0) + (bec ?? 0);
    return null;
  }

  function gabungDaftarRakUnik(rakAwal, rakTambahan) {
    const kumpulan = new Set();
    [rakAwal, rakTambahan].forEach((sumber) => {
      if (!sumber) return;
      String(sumber)
        .split(/\s*(?:\+|,|•|;|\/)\s*/)
        .map((r) => r.trim().toUpperCase())
        .filter((r) => r && r !== "-")
        .forEach((r) => kumpulan.add(r));
    });
    return Array.from(kumpulan).join(" + ");
  }

  function gabungkanHasilCekKeMasterStok(stokRaw, antreanCek, blokRaw = null) {
    const isArray = Array.isArray(stokRaw);
    const masterClone = isArray
      ? stokRaw.map((item) => (item && typeof item === "object" ? { ...item } : item))
      : stokRaw && typeof stokRaw === "object"
      ? Object.fromEntries(
          Object.entries(stokRaw).map(([k, v]) => [k, v && typeof v === "object" ? { ...v } : v])
        )
      : {};

    const mapBlok = bangunMapBlokGabung(blokRaw);

    const cekByKode = new Map();
    antreanCek.forEach((entry) => {
      if (!entry || typeof entry !== "object") return;
      const kode = String(entry.kode || entry.KODE || entry.kode_barang || "").trim().toUpperCase();
      if (!kode) return;

      const tipe = String(entry.tipe || entry.mode || "BECERAN").trim().toUpperCase();
      const beceranMasuk = parseAngka(entry.beceran ?? entry.qtyBeceranPkt);
      const utuhanMasuk = parseAngka(entry.utuhan ?? entry.utuhanPkt);
      const totalMasuk = parseAngka(entry.total ?? entry.qty_fisik ?? entry.qtyFisik ?? entry.qty);

      const rakUmum = String(entry.rak || entry.RAK || "").trim().toUpperCase();
      const rakBeceran = String(
        entry.rakBeceran || entry.beceran_rak || (tipe === "BECERAN" ? rakUmum : "") || ""
      )
        .trim()
        .toUpperCase();
      const rakUtuhan = String(
        entry.rakUtuhan || entry.utuhan_rak || (tipe === "UTUHAN" ? rakUmum : "") || ""
      )
        .trim()
        .toUpperCase();

      const prev = cekByKode.get(kode);
      if (!prev) {
        cekByKode.set(kode, {
          kode,
          tipe,
          beceranMasuk,
          utuhanMasuk,
          totalMasuk,
          rakBeceran: gabungDaftarRakUnik("", rakBeceran),
          rakUtuhan: gabungDaftarRakUnik("", rakUtuhan)
        });
      } else {
        const becGab =
          prev.beceranMasuk !== null || beceranMasuk !== null
            ? (prev.beceranMasuk ?? 0) + (beceranMasuk ?? 0)
            : null;
        const uthGab =
          prev.utuhanMasuk !== null || utuhanMasuk !== null
            ? (prev.utuhanMasuk ?? 0) + (utuhanMasuk ?? 0)
            : null;
        const totGab =
          prev.totalMasuk !== null || totalMasuk !== null
            ? (prev.totalMasuk ?? 0) + (totalMasuk ?? 0)
            : null;

        cekByKode.set(kode, {
          kode,
          tipe: tipe || prev.tipe,
          beceranMasuk: becGab,
          utuhanMasuk: uthGab,
          totalMasuk: totGab,
          rakBeceran: gabungDaftarRakUnik(prev.rakBeceran, rakBeceran),
          rakUtuhan: gabungDaftarRakUnik(prev.rakUtuhan, rakUtuhan)
        });
      }
    });

    const patchMap = {};
    const kodeTerisi = new Set();

    const bangunItemRTDB = (itemLama, kodeItem, cek) => {
      const base = itemLama && typeof itemLama === "object" ? { ...itemLama } : {};
      const bosnet = parseAngka(base.bosnet ?? base.BOSNET ?? base.stok ?? base.STOK) ?? 0;
      const blokQty = mapBlok.get(kodeItem) ?? parseAngka(base.blok ?? base.BLOK) ?? 0;

      let beceranBaru = parseAngka(base.beceran) ?? 0;
      let utuhanBaru = parseAngka(base.utuhan) ?? 0;

      if (cek.tipe === "PKT" || (cek.beceranMasuk !== null && cek.utuhanMasuk !== null)) {
        beceranBaru = cek.beceranMasuk ?? beceranBaru;
        utuhanBaru = cek.utuhanMasuk ?? utuhanBaru;
      } else if (cek.tipe === "UTUHAN") {
        utuhanBaru = cek.utuhanMasuk ?? cek.totalMasuk ?? utuhanBaru;
      } else {
        beceranBaru = cek.beceranMasuk ?? cek.totalMasuk ?? beceranBaru;
      }

      const qtyInputFisik =
        cek.totalMasuk !== null && cek.beceranMasuk === null && cek.utuhanMasuk === null
          ? cek.totalMasuk
          : utuhanBaru + beceranBaru;

      const totalBaru = qtyInputFisik + blokQty;
      const selisihBaru = totalBaru - bosnet;
      const keteranganBaru =
        selisihBaru === 0
          ? "SESUAI"
          : selisihBaru < 0
          ? `STOK KURANG ${Math.abs(selisihBaru)} KRT`
          : `STOK LEBIH ${selisihBaru} KRT`;

      const detailRakLama =
        base.detail_rak && typeof base.detail_rak === "object" ? { ...base.detail_rak } : {};
      const detailRakBaru = {
        ...detailRakLama,
        beceran_rak: gabungDaftarRakUnik(detailRakLama.beceran_rak, cek.rakBeceran),
        utuhan_rak: gabungDaftarRakUnik(detailRakLama.utuhan_rak, cek.rakUtuhan)
      };

      const itemFinal = {
        ...base,
        kode: kodeItem,
        nama: base.nama || kodeItem,
        pak_format: base.pak_format || "-|-",
        blok: blokQty,
        bosnet,
        beceran: beceranBaru,
        utuhan: utuhanBaru,
        total: totalBaru,
        selisih: selisihBaru,
        keterangan: keteranganBaru,
        qa: parseAngka(base.qa) ?? 0,
        detail_rak: detailRakBaru
      };

      delete itemFinal.fisik;
      delete itemFinal.qty_fisik;
      delete itemFinal.tipe_input;
      delete itemFinal.sudahInput;
      delete itemFinal.diinput;
      delete itemFinal.updatedAt;

      return itemFinal;
    };

    if (isArray) {
      masterClone.forEach((item, i) => {
        if (!item || typeof item !== "object") return;
        const kodeItem = String(
          item.kode || item.KODE || item.kode_barang || item.kodeBarang || ""
        )
          .trim()
          .toUpperCase();
        const cek = cekByKode.get(kodeItem);
        if (!cek) return;
        kodeTerisi.add(kodeItem);
        const itemFinal = bangunItemRTDB(item, kodeItem, cek);
        masterClone[i] = itemFinal;
        patchMap[String(i)] = itemFinal;
      });
    } else if (masterClone && typeof masterClone === "object") {
      Object.entries(masterClone).forEach(([key, val]) => {
        if (!val || typeof val !== "object") return;
        const kodeItem = String(
          val.kode || val.KODE || val.kode_barang || val.kodeBarang || key || ""
        )
          .trim()
          .toUpperCase();
        const cek = cekByKode.get(kodeItem);
        if (!cek) return;
        kodeTerisi.add(kodeItem);
        const itemFinal = bangunItemRTDB(val, kodeItem, cek);
        masterClone[key] = itemFinal;
        patchMap[key] = itemFinal;
      });
    }

    cekByKode.forEach((cek, kode) => {
      if (kodeTerisi.has(kode)) return;
      const itemBaru = bangunItemRTDB(null, kode, cek);
      if (isArray) {
        masterClone.unshift(itemBaru);
        patchMap[kode] = itemBaru;
      } else {
        masterClone[kode] = itemBaru;
        patchMap[kode] = itemBaru;
      }
    });

    return { masterTerupdate: masterClone, patchMap };
  }

  window.hitungKomponenStokWH3 = hitungKomponenStokItem;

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

    const belumUpload = getAntreanUploadWH3();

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
      subDownloadEl.textContent =
        stokMeta && stokData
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
      const tglLabel = stokMeta && stokData ? `${stokMeta.tanggalFormatted} (${jmlStok} item)` : "-";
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

    if (metaTglEl) metaTglEl.textContent = stokMeta && stokData ? stokMeta.tanggalFormatted : "-";
    if (metaNodeEl) metaNodeEl.textContent = stokMeta && stokData ? stokMeta.nodeKey : "-";
    if (metaJmlEl) metaJmlEl.textContent = String(jmlStok);
    if (metaBlokJmlEl) metaBlokJmlEl.textContent = `${jmlBlok} blok`;
    if (metaWaktuEl) {
      metaWaktuEl.textContent =
        stokMeta && stokData && stokMeta.downloadedAt
          ? new Date(stokMeta.downloadedAt).toLocaleString("id-ID")
          : "-";
    }

    if (metaBrgStatusEl) metaBrgStatusEl.textContent = isBarangAktif ? "Master Barang Aktif" : "Nonaktif";
    if (metaBrgJmlEl) metaBrgJmlEl.textContent = String(jmlBarang);
    if (metaBrgWaktuEl) {
      metaBrgWaktuEl.textContent =
        isBarangAktif && barangMeta && barangMeta.downloadedAt
          ? new Date(barangMeta.downloadedAt).toLocaleString("id-ID")
          : "-";
    }
  }

  window.refreshUIWH3 = refreshUIWH3;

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

      listEl.innerHTML = tanggalList
        .map((yyyymmdd) => {
          const isAktif = metaAktif && metaAktif.tanggal === yyyymmdd;
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid ${
              isAktif ? "#10b981" : "#e2e8f0"
            };border-radius:10px;background:${isAktif ? "#ecfdf5" : "#ffffff"};">
              <div>
                <div style="font-size:12px;font-weight:700;color:#0f172a;">
                  📅 Stok Bosnet: ${formatSlash(yyyymmdd)}
                </div>
                <div style="font-size:11px;color:#64748b;margin-top:2px;">
                  ${
                    isAktif
                      ? "Sudah diunduh (stok + blok aktif offline)"
                      : "Unduh master stok tanggal & akumulasi stok blok"
                  }
                </div>
              </div>
              <button type="button" onclick="unduhMasterStokWH3('${yyyymmdd}', this)" style="padding:6px 12px;border-radius:8px;border:none;background:#2563eb;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;">
                Pilih
              </button>
            </div>
          `;
        })
        .join("");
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

      const [payloadStok, payloadBlok] = await Promise.all([resStok.json(), resBlok.json()]);

      if (!payloadStok) throw new Error("Data stok kosong");

      const meta = {
        tanggal: yyyymmdd,
        tanggalFormatted: formatSlash(yyyymmdd),
        nodeKey,
        gudang: "WH-3",
        jumlahBlok: hitungRecord(payloadBlok),
        downloadedAt: new Date().toISOString()
      };

      localStorage.removeItem(KEY_RIWAYAT_SESI);
      localStorage.removeItem(KEY_HASIL_CEK);

      localStorage.setItem(KEY_MASTER_META, JSON.stringify(meta));
      await idbPut("stok_harian", payloadStok);
      await idbPut("stok_blok", payloadBlok || {});

      if (typeof window.resetRiwayatDanUploadWH3 === "function") {
        await window.resetRiwayatDanUploadWH3();
      } else {
        window.dispatchEvent(new CustomEvent("stok_wh3:masterStokCleared"));
        window.dispatchEvent(
          new CustomEvent("stok_wh3:riwayatUpdated", {
            detail: { riwayat: [] }
          })
        );
      }

      await refreshUIWH3();
      window.tutupModalMasterStokWH3();
      notifyToast(
        `Master Stok & Blok (${meta.tanggalFormatted}) tersimpan offline • Riwayat & upload direset`,
        "sukses"
      );

      window.dispatchEvent(
        new CustomEvent("stok_wh3:masterStokDownloaded", {
          detail: { meta, data: payloadStok, blok: payloadBlok || {} }
        })
      );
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
      notifyToast(
        `Master Barang Aktif (${hitungRecord(payloadBarang)} kode) tersimpan di perangkat`,
        "sukses"
      );

      window.dispatchEvent(
        new CustomEvent("stok_wh3:masterBarangDownloaded", {
          detail: { meta: metaBarang, data: payloadBarang }
        })
      );
    } catch (err) {
      console.error(err);
      notifyToast("Gagal mengunduh master_barang. Cek koneksi internet.", "gagal");
    } finally {
      if (btnEl) btnEl.disabled = false;
      if (labelEl) labelEl.textContent = teksAwal;
    }
  };

  window.toggleDetailMasterDataWH3 = function () {
    const box = document.getElementById("wh3-detail-master-box");
    if (!box) return;
    box.style.display = box.style.display === "none" || !box.style.display ? "block" : "none";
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

  const ID_MODAL_UPLOAD_WH3 = "wh3-modal-upload-stok";

  function isItemSiapUploadWH3(item) {
    if (!item || typeof item !== "object") return false;
    if (item.uploaded === true) return false;
    const kode = String(item.kode || item.KODE || item.kode_barang || "").trim();
    if (!kode) return false;
    const qty = ekstrakQtyCek(item);
    return qty !== null && qty >= 0;
  }

  function getAntreanUploadWH3() {
    return getHasilCekLokal().filter(isItemSiapUploadWH3);
  }

  function updateTeksTombolUploadWH3() {
    const subEl = document.getElementById("wh3-sub-upload");
    if (!subEl) return;

    const antrean = getAntreanUploadWH3();
    const totalItem = antrean.length;
    const kodeUnik = new Set(
      antrean.map((x) => String(x.kode || x.KODE || x.kode_barang || "").trim().toUpperCase())
    ).size;

    if (totalItem === 0) {
      subEl.textContent = "0 data hasil cek fisik siap diunggah";
    } else if (kodeUnik === totalItem) {
      subEl.textContent = `${totalItem} data hasil cek fisik siap diunggah`;
    } else {
      subEl.textContent = `${totalItem} data (${kodeUnik} kode unik) siap diunggah`;
    }
  }

  window.updateTeksTombolUploadWH3 = updateTeksTombolUploadWH3;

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

    const stokOffline = await idbGet("stok_harian");
    const antrean = getAntreanUploadWH3();
    const kodeUnikCount = new Set(
      antrean.map((x) => String(x.kode || x.KODE || x.kode_barang || "").trim().toUpperCase())
    ).size;

    modal.style.display = "flex";

    const labelMaster =
      meta && meta.tanggalFormatted
        ? `Master Stok Aktif: <b>${meta.tanggalFormatted}</b> (${meta.nodeKey || "stokwh3_" + meta.tanggal})`
        : `<span style="color:#dc2626;font-weight:700;">Belum ada Master Stok aktif (unduh dulu di pengaturan)</span>`;

    if (infoEl) {
      infoEl.innerHTML = `${labelMaster}<br>Total baris siap diunggah: <b>${antrean.length}</b> item (${kodeUnikCount} kode unik)`;
    }

    const bisaUpload = Boolean(antrean.length && meta && meta.tanggal && stokOffline && !isUploadingWH3);
    if (btnUploadEl) {
      btnUploadEl.disabled = !bisaUpload;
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

    listEl.innerHTML = antrean
      .map((item, idx) => {
        const kode = String(item.kode || item.KODE || item.kode_barang || "-").trim().toUpperCase();
        const qty = ekstrakQtyCek(item) ?? 0;
        const rak = String(
          item.rak || item.rakUtuhan || item.rakBeceran || item.RAK || "-"
        )
          .trim()
          .toUpperCase();
        const tipe = String(item.tipe || item.mode || "BECERAN").trim().toUpperCase();
        const jam = String(item.jam || "-");

        const rincian = [];
        const uth = parseAngka(item.utuhan ?? item.utuhanPkt);
        const bec = parseAngka(item.beceran ?? item.qtyBeceranPkt);
        if (uth !== null && uth > 0) rincian.push(`Utuhan: ${uth.toLocaleString("id-ID")}`);
        if (bec !== null && bec > 0) rincian.push(`Beceran: ${bec.toLocaleString("id-ID")}`);
        const subRincian = rincian.length ? ` • ${rincian.join(" + ")}` : "";

        return `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:1px solid #e2e8f0;border-radius:10px;background:#ffffff;">
            <div>
              <div style="font-size:12px;font-weight:700;color:#0f172a;">
                ${idx + 1}. ${kode} • Qty ${qty.toLocaleString("id-ID")} (${tipe})
              </div>
              <div style="font-size:11px;color:#64748b;margin-top:2px;">
                Rak: ${rak} • Jam: ${jam}${subRincian}
              </div>
            </div>
            <span style="padding:4px 8px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-size:10px;font-weight:700;white-space:nowrap;">
              SIAP UPLOAD
            </span>
          </div>
        `;
      })
      .join("");
  };

  window.eksekusiUploadDataStokWH3 = async function (btnEl) {
    if (isUploadingWH3) return;

    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}

    const [stokOffline, blokOffline] = await Promise.all([
      idbGet("stok_harian"),
      idbGet("stok_blok")
    ]);

    if (!meta || !meta.tanggal || !stokOffline) {
      notifyToast("Unduh & aktifkan Master Stok WH-3 terlebih dahulu sebelum upload", "peringatan");
      return;
    }

    const semua = getHasilCekLokal();
    const antrean = semua.filter(isItemSiapUploadWH3);

    if (!antrean.length) {
      notifyToast("Tidak ada data cek fisik baru untuk diunggah", "peringatan");
      if (typeof window.updateTeksTombolUploadWH3 === "function") {
        window.updateTeksTombolUploadWH3();
      }
      window.tutupModalUploadStokWH3();
      return;
    }

    isUploadingWH3 = true;
    const teksAwal = btnEl ? btnEl.textContent : "Upload Data";
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.textContent = "Mengunggah...";
    }

    const tgl = meta.tanggal;
    const nodeKey = meta.nodeKey || `stokwh3_${tgl}`;

    try {
      const { masterTerupdate, patchMap } = gabungkanHasilCekKeMasterStok(
        stokOffline,
        antrean,
        blokOffline
      );
      const waktuUpload = new Date().toISOString();
      const kodeTerupload = new Set(
        antrean
          .map((x) => String(x.kode || x.KODE || x.kode_barang || "").trim().toUpperCase())
          .filter(Boolean)
      );

      const payloadPatch = {
        ...patchMap,
        _last_upload: {
          gudang: "WH-3",
          tanggalMaster: tgl,
          nodeKey,
          uploadedAt: waktuUpload,
          uploadedRowsCount: antrean.length,
          uploadedUniqueCodesCount: Object.keys(patchMap).length,
          kodes: Array.from(kodeTerupload)
        }
      };

      const resPatch = await fetch(`${DB_URL}/stok_wh3/${nodeKey}.json`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadPatch)
      });
      if (!resPatch.ok) throw new Error(`HTTP Patch Master ${resPatch.status}`);

      await idbPut("stok_harian", masterTerupdate);

      const sisaHasilCek = semua.filter((x) => {
        const kodeItem = String(x?.kode || x?.KODE || x?.kode_barang || "").trim().toUpperCase();
        return !kodeTerupload.has(kodeItem);
      });
      localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(sisaHasilCek));

      try {
        const rawRw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
        if (Array.isArray(rawRw)) {
          const sisaRiwayat = rawRw.filter((rw) => {
            const kodeRw = String(rw?.kode || rw?.KODE || rw?.kode_barang || "").trim().toUpperCase();
            return !kodeTerupload.has(kodeRw);
          });
          localStorage.setItem(KEY_RIWAYAT_SESI, JSON.stringify(sisaRiwayat));
        }
      } catch (_) {}

      if (typeof window.sinkronkanRiwayatInputWH3 === "function") {
        window.sinkronkanRiwayatInputWH3();
      }
      if (typeof refreshUIWH3 === "function") await refreshUIWH3();
      if (typeof window.renderReviewWH3 === "function") await window.renderReviewWH3();
      if (typeof window.renderSelisihWH3 === "function") await window.renderSelisihWH3();
      if (typeof window.updateTeksTombolUploadWH3 === "function") {
        window.updateTeksTombolUploadWH3();
      }

      window.tutupModalUploadStokWH3();
      notifyToast(
        `Berhasil upload ${antrean.length} baris cek fisik ke Master Stok (${meta.tanggalFormatted})`,
        "sukses"
      );

      window.dispatchEvent(
        new CustomEvent("stok_wh3:hasilCekUploadedToMaster", {
          detail: { meta, data: masterTerupdate, uploadedCount: antrean.length }
        })
      );
    } catch (err) {
      console.error(err);
      notifyToast("Gagal mengunggah hasil input fisik ke Master Stok", "gagal");
    } finally {
      isUploadingWH3 = false;
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.textContent = teksAwal;
      }
    }
  };

  window.uploadDataStokWH3 = window.bukaModalUploadStokWH3;

  document.addEventListener("DOMContentLoaded", () => {
    if (typeof refreshUIWH3 === "function") refreshUIWH3();
    if (typeof window.updateTeksTombolUploadWH3 === "function") {
      window.updateTeksTombolUploadWH3();
    }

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
      const sesiRaw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
      const sesiList = Array.isArray(sesiRaw)
        ? sesiRaw
        : sesiRaw && typeof sesiRaw === "object"
        ? Object.values(sesiRaw)
        : [];
      const cekList = getHasilCekLokal();
      return { sesi: sesiList, hasilCek: cekList };
    } catch (_) {
      return { sesi: [], hasilCek: [] };
    }
  };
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

      const blokQty = kode ? (mapBlok.get(kode) ?? parseAngka(item.blok ?? item.BLOK) ?? 0) : 0;
      const cek = kode ? cekMap.get(kode) : null;
      const cekAktif = cek && cek.uploaded !== true ? cek : null;

      const sudahAda = isSudahDihitungAtauDiinput(item, blokQty, cek);
      if (!sudahAda) {
        itemBelumDiinput += 1;
      }

      const komp = typeof window.hitungKomponenStokWH3 === "function"
        ? window.hitungKomponenStokWH3(item, cekAktif, blokQty)
        : {
            selisih: parseAngka(item.selisih ?? item.SELISIH) ?? 0
          };

      const selisihItem = komp.selisih;
      totalSelisih += selisihItem;
      if (selisihItem > 0) selisihPlus += selisihItem;
      if (selisihItem < 0) selisihMinus += selisihItem;
    });

    cekMap.forEach((cek, kode) => {
      if (kodeTerproses.has(kode) || cek?.uploaded === true) return;
      const blokQty = kode ? (mapBlok.get(kode) ?? 0) : 0;
      const qtyCek = parseAngka(cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty) ?? 0;
      const selisihBaru = qtyCek + blokQty;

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
// MODUL 3C: RIWAYAT TERAKHIR INPUT + MODAL EDIT & HAPUS + VALIDASI RAK UTUHAN
// ============================================================================

(function () {
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const ID_MODAL_RIWAYAT = "wh3-modal-edit-riwayat";
  const INISIAL_RAK_TERLARANG = new Set(["B", "C", "D"]);

  let riwayatInput = [];
  let indeksAktifModal = -1;
  let alertTerakhirKey = "";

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

  function ambilInisialRakUtuhan(rakStr) {
    const bersih = String(rakStr || "").trim().toUpperCase();
    if (!bersih || bersih === "-") return "";
    const matchHuruf = bersih.match(/[A-Z]/);
    return matchHuruf ? matchHuruf[0] : "";
  }

  function cariElemenInputKodeBarang() {
    const byId =
      document.getElementById("wh3-input-kode") ||
      document.getElementById("kode-barang") ||
      document.getElementById("input-kode");
    if (byId) return byId;

    const inputs = Array.from(document.querySelectorAll('input[type="text"], input:not([type])'));
    return (
      inputs.find((el) => {
        const ph = String(el.placeholder || "").toUpperCase();
        const aria = String(el.getAttribute("aria-label") || "").toUpperCase();
        const name = String(el.name || "").toUpperCase();
        return ph.includes("KODE") || aria.includes("KODE") || name.includes("KODE");
      }) || null
    );
  }

  function cariElemenInputRakUtuhan() {
    const byId =
      document.getElementById("wh3-input-rak-utuhan") ||
      document.getElementById("rak-utuhan") ||
      document.getElementById("input-rak-utuhan");
    if (byId) return byId;

    const inputs = Array.from(document.querySelectorAll('input[type="text"], input:not([type])'));
    return (
      inputs.find((el) => {
        const ph = String(el.placeholder || "").toUpperCase();
        const aria = String(el.getAttribute("aria-label") || "").toUpperCase();
        const name = String(el.name || "").toUpperCase();
        return ph.includes("RAK UTUHAN") || aria.includes("RAK UTUHAN") || name.includes("RAK_UTUHAN");
      }) || null
    );
  }

  function kosongkanFormInputUtuhan() {
    const rakEl = cariElemenInputRakUtuhan();
    const kodeEl = cariElemenInputKodeBarang();

    if (rakEl) {
      rakEl.value = "";
      rakEl.style.borderColor = "";
      rakEl.style.backgroundColor = "";
      rakEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const kontainerForm =
      rakEl?.closest("form, .input-card, .form-input, [data-tab='input']") || document;
    kontainerForm.querySelectorAll('input[type="number"]').forEach((numEl) => {
      if (numEl.offsetParent !== null) {
        numEl.value = "";
        numEl.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });

    alertTerakhirKey = "";
    if (kodeEl && kodeEl.offsetParent !== null) {
      kodeEl.focus();
    } else if (rakEl && rakEl.offsetParent !== null) {
      rakEl.focus();
    }
  }

  function tampilkanMiuiAlertRak(pesan, alertKey = "") {
    if (alertKey && alertTerakhirKey === alertKey) return;
    if (alertKey) alertTerakhirKey = alertKey;

    getar("gagal");

    const boxMiui = document.getElementById("miui-global-miuiAlert");
    const teksMiui = document.getElementById("miui-miuiAlert-message");

    if (typeof window.miuiAlert === "function" && boxMiui && teksMiui) {
      window.miuiAlert(pesan);
    } else {
      tampilToast(pesan, "gagal");
    }

    kosongkanFormInputUtuhan();
  }

  function cekRakUtuhanSudahDipakai(rakStr, kodeStr = "", abaikanIndex = -1) {
    const rak = String(rakStr || "").trim().toUpperCase();
    const kode = String(kodeStr || "").trim().toUpperCase();
    if (!rak || rak === "-") {
      return { diblokir: false, inisial: "", kode: "", rak: "", pesan: "" };
    }

    const inisial = ambilInisialRakUtuhan(rak);
    if (!INISIAL_RAK_TERLARANG.has(inisial)) {
      return { diblokir: false, inisial, kode, rak, pesan: "" };
    }

    const itemCocok = riwayatInput.find((item, idx) => {
      if (idx === abaikanIndex) return false;
      const rItem = String(item?.rak || item?.RAK || "").trim().toUpperCase();
      return rItem === rak;
    });

    if (itemCocok) {
      const kodeTerpakai = String(
        itemCocok.kode || itemCocok.KODE || itemCocok.kode_barang || kode || ""
      )
        .trim()
        .toUpperCase();
      return {
        diblokir: true,
        inisial,
        kode: kodeTerpakai,
        rak,
        pesan: `kode rak ${rak} sudah dipakai untuk ${kodeTerpakai} silakan cek kembali input lokasi raknya`
      };
    }

    return { diblokir: false, inisial, kode, rak, pesan: "" };
  }

  window.validasiRakUtuhanSaatInputWH3 = function (paksaAlert = true) {
    const rakEl = cariElemenInputRakUtuhan();
    const kodeEl = cariElemenInputKodeBarang();
    if (!rakEl) return { diblokir: false, inisial: "", kode: "", rak: "", pesan: "" };

    const rakVal = String(rakEl.value || "").trim().toUpperCase();
    const kodeVal = String(kodeEl?.value || "").trim().toUpperCase();
    const hasil = cekRakUtuhanSudahDipakai(rakVal, kodeVal);

    if (hasil.diblokir) {
      rakEl.style.borderColor = "#dc2626";
      rakEl.style.backgroundColor = "#fef2f2";
      if (paksaAlert) {
        tampilkanMiuiAlertRak(hasil.pesan, `${hasil.kode}__${hasil.rak}`);
      }
    } else {
      alertTerakhirKey = "";
      rakEl.style.borderColor = "";
      rakEl.style.backgroundColor = "";
    }

    return hasil;
  };

  function pasangListenerRakUtuhan() {
    const rakEl = cariElemenInputRakUtuhan();
    const kodeEl = cariElemenInputKodeBarang();

    if (rakEl && !rakEl.dataset.wh3RakUtuhanBound) {
      rakEl.dataset.wh3RakUtuhanBound = "1";
      const onPerubahanRak = () => {
        rakEl.value = rakEl.value.toUpperCase();
        window.validasiRakUtuhanSaatInputWH3(true);
      };
      rakEl.addEventListener("input", onPerubahanRak);
      rakEl.addEventListener("change", onPerubahanRak);
    }

    if (kodeEl && !kodeEl.dataset.wh3KodeUtuhanBound) {
      kodeEl.dataset.wh3KodeUtuhanBound = "1";
      const onPerubahanKode = () => {
        kodeEl.value = kodeEl.value.toUpperCase();
        window.validasiRakUtuhanSaatInputWH3(true);
      };
      kodeEl.addEventListener("input", onPerubahanKode);
      kodeEl.addEventListener("change", onPerubahanKode);
    }

    if (!document.body.dataset.wh3SimpanRakUtuhanGuard) {
      document.body.dataset.wh3SimpanRakUtuhanGuard = "1";
      document.addEventListener(
        "click",
        (e) => {
          const btn = e.target.closest("button, [role='button'], input[type='submit']");
          if (!btn) return;
          const teksBtn = String(btn.textContent || btn.value || "").trim().toUpperCase();
          if (teksBtn !== "SIMPAN") return;

          const elRak = cariElemenInputRakUtuhan();
          if (!elRak || elRak.offsetParent === null) return;

          const cek = window.validasiRakUtuhanSaatInputWH3(false);
          if (cek.diblokir) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            alertTerakhirKey = "";
            tampilkanMiuiAlertRak(cek.pesan, `SIMPAN__${cek.kode}__${cek.rak}`);
          }
        },
        true
      );
    }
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

    return {
      ...item,
      kode,
      qty,
      rak,
      tipe,
      jam,
      uploaded: Boolean(item.uploaded)
    };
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
      const rakPerKode = new Map();
      riwayatInput.forEach((entry) => {
        if (!entry) return;
        const kode = String(entry.kode || "").trim().toUpperCase();
        const rak = String(entry.rak || "").trim().toUpperCase();
        if (!kode || !rak || rak === "-") return;
        if (!rakPerKode.has(kode)) rakPerKode.set(kode, new Set());
        rakPerKode.get(kode).add(rak);
      });

      const hasilPerBaris = riwayatInput
        .map((entry, idx) => {
          if (!entry) return null;
          const kode = String(entry.kode || "").trim().toUpperCase();
          if (!kode) return null;

          const qtyAman = parseAngkaRiwayat(entry.qty ?? entry.total) ?? 0;
          const tipeEntry = String(entry.tipe || "BECERAN").trim().toUpperCase();
          const beceranEntry =
            parseAngkaRiwayat(entry.beceran) ?? (tipeEntry === "BECERAN" ? qtyAman : 0);
          const utuhanEntry =
            parseAngkaRiwayat(entry.utuhan) ?? (tipeEntry === "UTUHAN" ? qtyAman : 0);
          const rakEntry = String(entry.rak || "-").trim().toUpperCase() || "-";
          const semuaRakKode = rakPerKode.has(kode)
            ? Array.from(rakPerKode.get(kode)).join(" + ")
            : rakEntry;

          const rakBecEntry = String(
            entry.rakBeceran || (tipeEntry === "BECERAN" ? rakEntry : "") || ""
          )
            .trim()
            .toUpperCase();
          const rakUtuEntry = String(
            entry.rakUtuhan || (tipeEntry === "UTUHAN" ? rakEntry : "") || ""
          )
            .trim()
            .toUpperCase();

          return {
            id: entry.id || `rw_${idx}_${kode}_${rakEntry}`,
            kode,
            beceran: beceranEntry,
            utuhan: utuhanEntry,
            total: qtyAman,
            qty_fisik: qtyAman,
            qty: qtyAman,
            delta: qtyAman,
            rak: rakEntry,
            rakSemua: semuaRakKode,
            rakBeceran: rakBecEntry,
            rakUtuhan: rakUtuEntry,
            tipe: tipeEntry,
            jam: entry.jam || "",
            sudahInput: true,
            uploaded: Boolean(entry.uploaded)
          };
        })
        .filter(Boolean);

      localStorage.setItem(KEY_HASIL_CEK, JSON.stringify(hasilPerBaris));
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
    pasangListenerRakUtuhan();
    window.validasiRakUtuhanSaatInputWH3(false);
    if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
      await window.sinkronkanWalletBodySplitWH3();
    }
    if (typeof window.refreshInfoKodeWH3 === "function") {
      window.refreshInfoKodeWH3();
    }
    if (typeof window.refreshUIWH3 === "function") {
      await window.refreshUIWH3();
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

    if (tipeBaru === "UTUHAN") {
      const cekRak = cekRakUtuhanSudahDipakai(rakBaru, kodeBaru, indeksAktifModal);
      if (cekRak.diblokir) {
        tampilkanMiuiAlertRak(cekRak.pesan, `EDIT__${kodeBaru}__${rakBaru}`);
        return;
      }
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

  window.tambahKeRiwayatInputWH3 = async function (entryBaru) {
    const normal = normalisasiEntryRiwayat(entryBaru);
    if (!normal) return;
    riwayatInput.push(normal);
    await simpanDanSinkronkanRiwayat();
  };

  window.resetRiwayatDanUploadWH3 = async function () {
    riwayatInput = [];
    localStorage.removeItem(KEY_RIWAYAT_SESI);
    localStorage.removeItem(KEY_HASIL_CEK);
    await simpanDanSinkronkanRiwayat();
  };

  window.sinkronkanRiwayatInputWH3 = function () {
    muatRiwayatDariStorage();
    sinkronkanHasilCekDariRiwayat();
    window.renderRiwayatInputWH3();
    pasangListenerRakUtuhan();
    window.validasiRakUtuhanSaatInputWH3(false);
  };

  document.addEventListener("DOMContentLoaded", () => {
    window.sinkronkanRiwayatInputWH3();
  });

  window.addEventListener("stok_wh3:riwayatUpdated", () => {
    muatRiwayatDariStorage();
    window.renderRiwayatInputWH3();
    pasangListenerRakUtuhan();
    window.validasiRakUtuhanSaatInputWH3(false);
  });

  window.addEventListener("stok_wh3:masterStokCleared", () => {
    riwayatInput = [];
    localStorage.removeItem(KEY_RIWAYAT_SESI);
    localStorage.removeItem(KEY_HASIL_CEK);
    window.renderRiwayatInputWH3();
    window.validasiRakUtuhanSaatInputWH3(false);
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

  let modeAktif = "BECERAN";
  let ekspresiKalk = "";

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

    const ambilMasterBarangLokal = async () => {
      if (typeof window.getMasterBarangWH3Offline === "function") {
        try {
          const res = await window.getMasterBarangWH3Offline();
          if (res && res.data) return res.data;
        } catch (_) {}
      }
      if (!("indexedDB" in window)) return null;
      return await new Promise((resolve) => {
        try {
          const req = indexedDB.open("stok_wh3_offline_db", 1);
          req.onsuccess = (e) => {
            try {
              const db = e.target.result;
              const tx = db.transaction("master_stok", "readonly");
              const getReq = tx.objectStore("master_stok").get("master_barang");
              getReq.onsuccess = () => resolve(getReq.result ?? null);
              getReq.onerror = () => resolve(null);
            } catch (_) {
              resolve(null);
            }
          };
          req.onerror = () => resolve(null);
        } catch (_) {
          resolve(null);
        }
      });
    };

    const ekstrakIsiUtuhan = (item) => {
      if (item == null) return null;
      if (typeof item === "number" && Number.isFinite(item) && item > 0) return item;
      if (typeof item === "object") {
        const kandidat = [
          item.QTY,
          item.qty,
          item.ISI_UTUHAN,
          item.isi_utuhan,
          item.isiUtuhan,
          item.QTY_UTUHAN,
          item.qty_utuhan,
          item.qtyUtuhan,
          item.UTUHAN,
          item.utuhan,
          item.ISI_KARTON,
          item.isi_karton,
          item.isiKarton,
          item.KARTON,
          item.karton,
          item.ISI,
          item.isi,
          item.PAK,
          item.pak
        ];
        for (const v of kandidat) {
          const num = parseAngka(v);
          if (num !== null && num > 0) return num;
        }
      }
      return null;
    };

    const ambilIsiUtuhanMasterBarang = async (kodeTarget) => {
      const masterBarang = await ambilMasterBarangLokal();
      if (!masterBarang) return 1;

      if (Array.isArray(masterBarang)) {
        const found = masterBarang.find((row) => {
          if (!row || typeof row !== "object") return false;
          const kodeRow = String(
            row.KODE_BARANG || row.kode || row.KODE || row.kode_barang || row.kodeBarang || row.id || ""
          )
            .trim()
            .toUpperCase();
          return kodeRow === kodeTarget;
        });
        return ekstrakIsiUtuhan(found) ?? 1;
      }

      if (typeof masterBarang === "object") {
        if (kodeTarget in masterBarang) {
          return ekstrakIsiUtuhan(masterBarang[kodeTarget]) ?? 1;
        }
        for (const [k, v] of Object.entries(masterBarang)) {
          if (String(k).trim().toUpperCase() === kodeTarget) {
            return ekstrakIsiUtuhan(v) ?? 1;
          }
          if (v && typeof v === "object") {
            const kodeRow = String(
              v.KODE_BARANG || v.kode || v.KODE || v.kode_barang || v.kodeBarang || v.id || ""
            )
              .trim()
              .toUpperCase();
            if (kodeRow === kodeTarget) {
              return ekstrakIsiUtuhan(v) ?? 1;
            }
          }
        }
      }

      return 1;
    };

    let qty = null;
    let beceranMasuk = null;
    let utuhanMasuk = null;
    let rakBeceran = "";
    let rakUtuhan = "";
    let rak = "-";
    let isiPerUtuhan = 1;
    let jumlahRakUtuhan = 0;

    if (modeAktif === "UTUHAN") {
      const rakUtuhanVal = String(elRakUtu?.value || "").trim().toUpperCase();
      if (!rakUtuhanVal) {
        tampilToast("Rak utuhan wajib diisi (1 rak = 1 utuhan)!", "peringatan");
        if (elRakUtu) elRakUtu.focus();
        return;
      }
      const daftarRak = rakUtuhanVal.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
      jumlahRakUtuhan = Math.max(1, daftarRak.length);
      isiPerUtuhan = await ambilIsiUtuhanMasterBarang(kode);

      utuhanMasuk = jumlahRakUtuhan * isiPerUtuhan;
      qty = utuhanMasuk;
      rakUtuhan = rakUtuhanVal;
      rak = rakUtuhanVal;
    } else {
      qty = parseAngka(elQty?.value);
      if (qty === null || qty <= 0) {
        tampilToast("Qty beceran harus lebih dari 0!", "peringatan");
        if (elQty) elQty.focus();
        return;
      }
      beceranMasuk = qty;
      rakBeceran = String(elRakBec?.value || "").trim().toUpperCase();
      rak = rakBeceran || "-";
    }

    const jamSekarang = typeof formatJamSekarang === "function"
      ? formatJamSekarang()
      : new Date().toTimeString().slice(0, 8);

    const entryBaru = {
      kode,
      qty,
      beceran: beceranMasuk,
      utuhan: utuhanMasuk,
      total: qty,
      rak,
      rakBeceran,
      rakUtuhan,
      tipe: modeAktif,
      jam: jamSekarang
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
      beceran: null,
      utuhan: null,
      total: 0,
      qty_fisik: 0,
      rakBeceran: "",
      rakUtuhan: "",
      rak: "-",
      tipe: modeAktif,
      jam: entryBaru.jam,
      sudahInput: true,
      uploaded: false
    };

    if (modeAktif === "UTUHAN") {
      prevCek.utuhan = (parseAngka(prevCek.utuhan) ?? 0) + utuhanMasuk;
      prevCek.total = (parseAngka(prevCek.beceran) ?? 0) + prevCek.utuhan;
      prevCek.qty_fisik = prevCek.total;
      if (rakUtuhan) prevCek.rakUtuhan = rakUtuhan;
    } else {
      prevCek.beceran = (parseAngka(prevCek.beceran) ?? 0) + beceranMasuk;
      prevCek.total = prevCek.beceran + (parseAngka(prevCek.utuhan) ?? 0);
      prevCek.qty_fisik = prevCek.total;
      if (rakBeceran) prevCek.rakBeceran = rakBeceran;
    }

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
    if (typeof window.refreshUIWH3 === "function") {
      await window.refreshUIWH3();
    }

    window.dispatchEvent(new CustomEvent("stok_wh3:riwayatUpdated", {
      detail: { riwayat: daftarRiwayat, entryBaru }
    }));

    const infoToast = modeAktif === "UTUHAN"
      ? `Tersimpan: ${kode} (${jumlahRakUtuhan} rak × ${isiPerUtuhan} = ${qty} UTUHAN)`
      : `Tersimpan: ${kode} (${qty} ${modeAktif})`;
    tampilToast(infoToast, "sukses");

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

// --- LOGIKA MODAL & PERHITUNGAN KHUSUS PKT (TERSAMBUNG STOK_HARIAN IDB) ---
(() => {
  const PENGALI_PKT = {
    "PR-PKT59": 3,
    "PR-PKT40": 6,
    "PR-PKT82": 6
  };

  let cacheStokHarianPKT = null;

  function getPengaliDariKode(kode) {
    const k = String(kode || "").trim().toUpperCase();
    if (PENGALI_PKT[k]) return PENGALI_PKT[k];
    if (k.includes("PKT59")) return 3;
    if (k.includes("PKT40") || k.includes("PKT82")) return 6;
    return 6;
  }

  function ekstrakQtyMaster(item) {
    if (item == null) return null;
    if (typeof item === "number" && Number.isFinite(item)) return item;
    if (typeof item === "object") {
      const kandidat = [
        item.bosnet,
        item.stokBosnet,
        item.qtyBosnet,
        item.stok,
        item.stock,
        item.qty,
        item.saldo,
        item.total
      ];
      for (const v of kandidat) {
        const num = Number(v);
        if (Number.isFinite(num)) return num;
      }
    }
    return null;
  }

  async function ambilStokHarianMandiriPKT() {
    if (typeof window.getMasterStokWH3Offline === "function") {
      try {
        const resOffline = await window.getMasterStokWH3Offline();
        if (resOffline && resOffline.stok) return resOffline.stok;
      } catch (_) {}
    }

    if (!("indexedDB" in window)) return null;

    return await new Promise((resolve) => {
      try {
        const req = indexedDB.open("stok_wh3_offline_db", 1);
        req.onsuccess = (e) => {
          try {
            const db = e.target.result;
            const tx = db.transaction("master_stok", "readonly");
            const getReq = tx.objectStore("master_stok").get("stok_harian");
            getReq.onsuccess = () => resolve(getReq.result ?? null);
            getReq.onerror = () => resolve(null);
          } catch (_) {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function cariQtyDiPayloadStok(payload, kodeTarget) {
    if (!payload) return null;
    const target = String(kodeTarget || "").trim().toUpperCase();

    if (Array.isArray(payload)) {
      const found = payload.find((row) => {
        if (!row || typeof row !== "object") return false;
        const kodeRow = String(
          row.kode || row.KODE || row.kode_barang || row.kodeBarang || row.id || row.itemCode || row.sku || ""
        )
          .trim()
          .toUpperCase();
        return kodeRow === target;
      });
      return found ? ekstrakQtyMaster(found) : null;
    }

    if (typeof payload === "object") {
      if (target in payload) {
        return ekstrakQtyMaster(payload[target]);
      }
      for (const [k, v] of Object.entries(payload)) {
        if (String(k).trim().toUpperCase() === target) {
          return ekstrakQtyMaster(v);
        }
        if (v && typeof v === "object") {
          const kodeRow = String(
            v.kode || v.KODE || v.kode_barang || v.kodeBarang || v.id || v.itemCode || v.sku || ""
          )
            .trim()
            .toUpperCase();
          if (kodeRow === target) {
            return ekstrakQtyMaster(v);
          }
        }
      }
    }

    return null;
  }

  async function muatStokHarianDariIDB(paksa = false) {
    if (!paksa && cacheStokHarianPKT !== null) {
      return cacheStokHarianPKT;
    }

    const dataStok = await ambilStokHarianMandiriPKT();
    if (dataStok) {
      cacheStokHarianPKT = dataStok;
    }

    return cacheStokHarianPKT;
  }

  function ambilStokMasterPKT(kode) {
    const target = String(kode || "").trim().toUpperCase();
    const dariIDB = cariQtyDiPayloadStok(cacheStokHarianPKT, target);
    if (dariIDB !== null) return dariIDB;

    return 0;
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

  window.bukaModalPKT = async function (kodeAwal = null) {
    const modal = document.getElementById("modalInputPKT");
    if (!modal) return;

    const btnPkt = document.getElementById("btn-mode-pkt");
    if (btnPkt) btnPkt.classList.add("active");

    await muatStokHarianDariIDB(true);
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

  async function catatPktKeRiwayatDanUpload(payload) {
    const rakSet = new Set();
    [payload.rakBeceran, payload.rakUtuhan].forEach((sumber) => {
      if (!sumber) return;
      String(sumber)
        .split(/\s*(?:\+|,|•|;|\/)\s*/)
        .map((r) => r.trim().toUpperCase())
        .filter((r) => r && r !== "-")
        .forEach((r) => rakSet.add(r));
    });
    const gabunganRak = Array.from(rakSet).join(" + ") || "-";

    const jamSekarang = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    });

    const entryRiwayat = {
      id: `pkt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      kode: payload.kode,
      qty: payload.totalFisikPkt,
      beceran: payload.qtyBeceranPkt,
      utuhan: payload.utuhanPkt,
      totalKarton: payload.totalKarton,
      pengali: payload.pengali,
      rak: gabunganRak,
      rakBeceran: payload.rakBeceran || "",
      rakUtuhan: payload.rakUtuhan || "",
      tipe: "UTUHAN",
      sumber: "PKT",
      jam: jamSekarang,
      uploaded: false
    };

    if (typeof window.tambahKeRiwayatInputWH3 === "function") {
      await window.tambahKeRiwayatInputWH3(entryRiwayat);
      return;
    }

    const KEY_RIWAYAT = "stok_wh3_riwayat_input_sesi";
    let list = [];
    try {
      const raw = localStorage.getItem(KEY_RIWAYAT);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) list = parsed;
    } catch (_) {}

    list.push(entryRiwayat);
    localStorage.setItem(KEY_RIWAYAT, JSON.stringify(list));

    if (typeof window.sinkronkanRiwayatInputWH3 === "function") {
      window.sinkronkanRiwayatInputWH3();
    } else {
      window.dispatchEvent(
        new CustomEvent("stok_wh3:riwayatUpdated", {
          detail: { riwayat: list }
        })
      );
    }
  }

  window.simpanInputPKT = async function () {
    const ringkasan = window.pktHitungUlang();
    const rakBeceran = (document.getElementById("pkt-rak-beceran")?.value || "")
      .trim()
      .toUpperCase();
    const rakUtuhan = (document.getElementById("pkt-rak-utuhan")?.value || "")
      .trim()
      .toUpperCase();

    if (ringkasan.totalFisikPkt <= 0) {
      if (typeof tampilToast === "function") {
        tampilToast("Isi beceran atau hitungan karton PKT terlebih dahulu.", "peringatan");
      }
      return;
    }

    const payload = {
      ...ringkasan,
      rakBeceran,
      rakUtuhan
    };

    if (typeof handleSimpanPKT === "function") {
      await handleSimpanPKT(payload);
    }

    await catatPktKeRiwayatDanUpload(payload);

    if (typeof tampilToast === "function") {
      tampilToast(
        `${payload.kode}: ${payload.totalFisikPkt} PKT tersimpan ke riwayat (Selisih: ${payload.selisihPkt >= 0 ? "+" : ""}${payload.selisihPkt})`,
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

  window.addEventListener("stok_wh3:masterStokDownloaded", (e) => {
    if (e && e.detail && e.detail.data) {
      cacheStokHarianPKT = e.detail.data;
      refreshOpsiDropdownMasterPKT();
      window.pktSinkronPengali();
    }
  });

  muatStokHarianDariIDB(false).then(() => refreshOpsiDropdownMasterPKT());
})();


// ============================================================================
// MODUL 3F: RENDER & FILTER DAFTAR TAB REVIEW (window.renderReviewWH3)
// ============================================================================

(function () {
  const KEY_MASTER_META  = "stok_wh3_master_meta";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const IDB_NAME         = "stok_wh3_offline_db";
  const IDB_STORE        = "master_stok";

  const POLA_UTAMA_REVIEW = [
    "CRR", "CRR EA", "THR EA", "THR", "MRMR", "MRR", "MJR HJ", "MJR",
    "MOB4A", "MOR2A EA", "MOR2A EB", "MOR2A", "MP", "PDR", "MTR3A",
    "PR-PKT", "PR-CUP", "MRSR", "LTGR", "MTGR", "MEB", "MOL", "MRL", "MTL", "ISEL"
  ];

  let filterReviewAktif = "SEMUA";
  let kataKunciReview = "";
  let sudahPasangKontrolReview = false;
  let idbPromise = null;

  function bukaIDBReview() {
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

  async function idbGetReview(key) {
    try {
      const db = await bukaIDBReview();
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

  function parseAngkaReview(val) {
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

  function formatAngkaReview(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    return Math.round(n).toLocaleString("id-ID");
  }

  function toListReview(raw) {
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

  function getKodeReviewItem(item) {
    if (!item || typeof item !== "object") return "";
    return String(
      item.kode || item.KODE || item.kode_barang || item.kodeBarang || item.sku || item._key || ""
    )
      .trim()
      .toUpperCase();
  }

  function getSortScoreReview(kode) {
    const k = String(kode || "").toUpperCase();
    for (let i = 0; i < POLA_UTAMA_REVIEW.length; i++) {
      const pola = POLA_UTAMA_REVIEW[i];
      if (k.includes(pola)) {
        if (pola === "MOR2A" && (k.includes("MOR2A EA") || k.includes("MOR2A EB"))) continue;
        if (pola === "THR" && k.includes("THR EA")) continue;
        if (pola === "MJR" && k.includes("MJR HJ")) continue;
        if (pola === "CRR" && k.includes("CRR EA")) continue;
        return i + 1;
      }
    }
    return 999;
  }

  function getVarianScoreReview(kode) {
    const k = String(kode || "").toUpperCase();
    if (k.includes("ZC")) return 1;
    if (k.includes("SSL")) return 2;
    if (k.includes("SLO")) return 3;
    if (k.includes("TDS")) return 4;
    if (k.includes("BAG")) return 5;
    if (k.includes("WRG")) return 6;
    if (k.includes("GTG")) return 7;
    if (k.includes("DRC")) return 8;
    return 0;
  }

  function getAngkaAkhirReview(kode) {
    const match = String(kode || "").match(/\d+/g);
    if (!match) return 999;
    return parseInt(match.join("").slice(-4), 10) || 999;
  }

  function bangunMapBlokReview(blokRaw) {
    const mapBlok = new Map();
    if (!blokRaw || typeof blokRaw !== "object") return mapBlok;

    function kumpulkan(node) {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(kumpulkan);
        return;
      }
      if (typeof node === "object") {
        const kodeLangsung = getKodeReviewItem(node);
        const qtyLangsung = parseAngkaReview(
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
            const kodeAnak = getKodeReviewItem(v) || keyUpper;
            const qtyAnak = parseAngkaReview(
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

  function pasangStyleReviewWH3() {
    if (document.getElementById("wh3-review-custom-style")) return;
    const style = document.createElement("style");
    style.id = "wh3-review-custom-style";
    style.textContent = `
      #wh3-review-filter-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
        flex-wrap: wrap;
      }
      .wh3-review-filter-btn {
        padding: 6px 14px;
        border-radius: 999px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #334155;
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.02em;
        cursor: pointer;
        transition: all 160ms ease;
      }
      .wh3-review-filter-btn.active {
        background: #f97316;
        border-color: #f97316;
        color: #ffffff;
        box-shadow: 0 4px 10px rgba(249, 115, 22, 0.25);
      }
      #wh3-review-scroll-area {
        margin-top: 8px;
        max-height: clamp(260px, calc(100vh - 300px), 560px);
        overflow-y: auto;
        padding-right: 4px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        scrollbar-width: thin;
        scrollbar-color: #cbd5e1 transparent;
      }
      #wh3-review-scroll-area::-webkit-scrollbar {
        width: 5px;
      }
      #wh3-review-scroll-area::-webkit-scrollbar-track {
        background: transparent;
      }
      #wh3-review-scroll-area::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 999px;
      }
      #wh3-review-scroll-area::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
      }
    `;
    document.head.appendChild(style);
  }

  function getPanelReview() {
    return (
      document.getElementById("panel-review") ||
      document.querySelector('[data-tab-panel="review"], [data-panel="review"]')
    );
  }

  function getInputCariReview(panel) {
    if (!panel) return null;
    return panel.querySelector(
      "#review-search, #cari-review, input[type='search'], input[placeholder*='CARI' i], input[placeholder*='KODE' i], input[placeholder*='RAK' i]"
    );
  }

  function pastikanBarisFilterDiAtas(panel) {
    if (!panel) return null;
    pasangStyleReviewWH3();

    let barFilter = document.getElementById("wh3-review-filter-bar");
    const tombolFilterDitemukan = [];

    panel.querySelectorAll("button, [role='button'], .chip, .filter-btn").forEach((btn) => {
      if (barFilter && barFilter.contains(btn)) return;
      const label = String(btn.dataset.filter || btn.textContent || "").trim().toUpperCase();
      if (label === "SEMUA" || label === "SESUAI" || label === "SELISIH") {
        btn.dataset.filter = label;
        btn.classList.add("wh3-review-filter-btn");
        tombolFilterDitemukan.push(btn);
      }
    });

    if (!barFilter) {
      barFilter = document.createElement("div");
      barFilter.id = "wh3-review-filter-bar";
      if (tombolFilterDitemukan.length > 0) {
        tombolFilterDitemukan.forEach((btn) => barFilter.appendChild(btn));
      } else {
        ["SEMUA", "SESUAI", "SELISIH"].forEach((label) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.dataset.filter = label;
          btn.textContent = label;
          btn.className = "wh3-review-filter-btn";
          barFilter.appendChild(btn);
        });
      }
    } else if (tombolFilterDitemukan.length > 0) {
      tombolFilterDitemukan.forEach((btn) => barFilter.appendChild(btn));
    }

    const inputCari = getInputCariReview(panel);
    if (inputCari && inputCari.parentElement) {
      inputCari.insertAdjacentElement("afterend", barFilter);
    } else {
      panel.prepend(barFilter);
    }

    barFilter.querySelectorAll(".wh3-review-filter-btn").forEach((btn) => {
      const label = String(btn.dataset.filter || btn.textContent || "").trim().toUpperCase();
      const aktif = label === filterReviewAktif;
      btn.classList.toggle("active", aktif);
      btn.setAttribute("aria-pressed", aktif ? "true" : "false");
    });

    return barFilter;
  }

  window.setChip = function (modeOrEl) {
    let mode = "SEMUA";
    if (typeof modeOrEl === "string") {
      mode = modeOrEl;
    } else if (modeOrEl && typeof modeOrEl === "object") {
      mode = modeOrEl.dataset?.filter || modeOrEl.textContent || "SEMUA";
    }
    window.setFilterReviewWH3(String(mode || "SEMUA").trim().toUpperCase());
  };

  function pastikanAreaScrollReview(panel) {
    if (!panel) return null;
    const barFilter = pastikanBarisFilterDiAtas(panel);

    let scrollArea = document.getElementById("wh3-review-scroll-area");
    if (!scrollArea) {
      scrollArea = document.createElement("div");
      scrollArea.id = "wh3-review-scroll-area";
    }

    if (barFilter && barFilter.parentElement) {
      barFilter.insertAdjacentElement("afterend", scrollArea);
    } else {
      panel.appendChild(scrollArea);
    }

    return scrollArea;
  }

  function pasangEventKontrolReview() {
    if (sudahPasangKontrolReview) return;
    const panel = getPanelReview();
    if (!panel) return;

    sudahPasangKontrolReview = true;
    pastikanBarisFilterDiAtas(panel);

    const inputCari = getInputCariReview(panel);
    if (inputCari) {
      kataKunciReview = String(inputCari.value || "").trim().toUpperCase();
      inputCari.addEventListener("input", (e) => {
        kataKunciReview = String(e.target.value || "").trim().toUpperCase();
        window.renderReviewWH3();
      });
    }

    panel.addEventListener("click", (e) => {
      const btn = e.target.closest(".wh3-review-filter-btn, button, [role='button'], .chip, .filter-btn");
      if (!btn || !panel.contains(btn)) return;
      const label = String(btn.dataset.filter || btn.textContent || "").trim().toUpperCase();
      if (label === "SEMUA" || label === "SESUAI" || label === "SELISIH") {
        filterReviewAktif = label;
        pastikanBarisFilterDiAtas(panel);
        window.renderReviewWH3();
      }
    });
  }

  function ambilMapCekLokal() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_HASIL_CEK) || "[]");
      const arr = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? Object.values(raw) : []);
      arr.forEach((item) => {
        if (!item || typeof item !== "object" || item.uploaded === true) return;
        const kode = String(item.kode || item.KODE || item.kode_barang || "").trim().toUpperCase();
        if (kode) map.set(kode, item);
      });
    } catch (_) {}

    if (map.size === 0) {
      try {
        const rawRw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
        if (Array.isArray(rawRw)) {
          rawRw.forEach((entry) => {
            if (!entry || typeof entry !== "object" || entry.uploaded === true) return;
            const kode = String(entry.kode || entry.KODE || entry.kode_barang || "").trim().toUpperCase();
            if (!kode) return;
            const qty = parseAngkaReview(entry.qty ?? entry.total) ?? 0;
            const prev = map.get(kode) || { kode, total: 0, qty_fisik: 0, rak: "-", uploaded: false };
            prev.total = (parseAngkaReview(prev.total) ?? 0) + qty;
            prev.qty_fisik = prev.total;
            if (entry.rak) prev.rak = String(entry.rak).trim().toUpperCase();
            map.set(kode, prev);
          });
        }
      } catch (_) {}
    }

    return map;
  }

  function bangunDaftarReview(stokRaw, blokRaw, cekMap) {
    const daftar = [];
    const kodeSudahMasuk = new Set();
    const mapBlok = bangunMapBlokReview(blokRaw);

    toListReview(stokRaw).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const kode = getKodeReviewItem(item);
      if (!kode) return;
      kodeSudahMasuk.add(kode);

      const nama = String(
        item.nama || item.NAMA_BARANG || item.nama_barang || item.namaBarang || ""
      ).trim();

      const blokQty = mapBlok.get(kode) ?? parseAngkaReview(item.blok ?? item.BLOK) ?? 0;
      const cek = cekMap.get(kode);
      const sudahTerupload = Boolean(cek && cek.uploaded === true);
      const punyaCekBelumUpload = Boolean(cek && cek.uploaded !== true);

      const qaQty = parseAngkaReview(
        item.qa ?? item.QA ?? item.qty_qa ?? item.QTY_QA ?? (punyaCekBelumUpload ? cek.qa : null)
      ) ?? 0;

      const komp = typeof window.hitungKomponenStokWH3 === "function"
        ? window.hitungKomponenStokWH3(item, punyaCekBelumUpload ? cek : null, blokQty)
        : {
            bosnet: parseAngkaReview(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK) ?? 0,
            beceran: parseAngkaReview(item.beceran ?? item.BECERAN) ?? 0,
            utuhan: parseAngkaReview(item.utuhan ?? item.UTUHAN) ?? 0,
            total: (parseAngkaReview(item.beceran ?? item.BECERAN) ?? 0) + (parseAngkaReview(item.utuhan ?? item.UTUHAN) ?? 0) + blokQty,
            selisih: ((parseAngkaReview(item.beceran ?? item.BECERAN) ?? 0) + (parseAngkaReview(item.utuhan ?? item.UTUHAN) ?? 0) + blokQty) - (parseAngkaReview(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK) ?? 0)
          };

      const { bosnet, beceran, utuhan, total, selisih } = komp;

      const detailRak = item.detail_rak && typeof item.detail_rak === "object" ? item.detail_rak : {};
      const rakUtuhan = String(
        (punyaCekBelumUpload ? cek.rakUtuhan : "") || detailRak.utuhan_rak || ""
      ).trim().toUpperCase();
      const rakBeceran = String(
        (punyaCekBelumUpload ? cek.rakBeceran : "") || detailRak.beceran_rak || ""
      ).trim().toUpperCase();
      const rakUmum = String(
        (punyaCekBelumUpload ? cek.rak : "") || item.rak || item.RAK || ""
      ).trim().toUpperCase();

      const rakUnikSet = new Set();
      [rakUtuhan, rakBeceran, rakUmum].forEach((sumber) => {
        if (!sumber) return;
        String(sumber)
          .split(/\s*(?:\+|,|•|;|\/)\s*/)
          .map((t) => t.trim().toUpperCase())
          .filter((t) => t && t !== "-")
          .forEach((t) => rakUnikSet.add(t));
      });
      const rakLabel = rakUnikSet.size ? Array.from(rakUnikSet).join(" + ") : "-";

      const sudahDiinput =
        punyaCekBelumUpload ||
        sudahTerupload ||
        total > 0 ||
        beceran > 0 ||
        utuhan > 0 ||
        blokQty > 0 ||
        Boolean(item.sudahInput || item.diinput) ||
        (String(item.keterangan || "").trim().toUpperCase() !== "" &&
          String(item.keterangan || "").trim().toUpperCase() !== "BELUM DIHITUNG" &&
          String(item.keterangan || "").trim().toUpperCase() !== "BELUM DIINPUT");

      daftar.push({
        kode,
        nama,
        bosnet,
        blokQty,
        qaQty,
        beceran,
        utuhan,
        total,
        selisih,
        rakLabel,
        sudahDiinput,
        sudahTerupload,
        menungguUpload: punyaCekBelumUpload
      });
    });

    cekMap.forEach((cek, kode) => {
      if (kodeSudahMasuk.has(kode) || cek?.uploaded === true) return;
      const beceran = parseAngkaReview(cek.beceran) ?? 0;
      const utuhan = parseAngkaReview(cek.utuhan) ?? 0;
      const qtyInput = parseAngkaReview(cek.total ?? cek.qty_fisik ?? cek.qtyFisik ?? cek.qty) ?? (beceran + utuhan);
      const blokQty = mapBlok.get(kode) ?? 0;
      const total = qtyInput + blokQty;
      const qaQty = parseAngkaReview(cek.qa ?? cek.QA) ?? 0;
      const rakLabel = String(cek.rak || cek.rakUtuhan || cek.rakBeceran || "-").trim().toUpperCase() || "-";

      daftar.push({
        kode,
        nama: "",
        bosnet: 0,
        blokQty,
        qaQty,
        beceran,
        utuhan,
        total,
        selisih: total,
        rakLabel,
        sudahDiinput: true,
        sudahTerupload: false,
        menungguUpload: true
      });
    });

    daftar.sort((a, b) => {
      const scoreA1 = getSortScoreReview(a.kode);
      const scoreB1 = getSortScoreReview(b.kode);
      if (scoreA1 !== scoreB1) return scoreA1 - scoreB1;

      const scoreA2 = getVarianScoreReview(a.kode);
      const scoreB2 = getVarianScoreReview(b.kode);
      if (scoreA2 !== scoreB2) return scoreA2 - scoreB2;

      const diffAngka = getAngkaAkhirReview(a.kode) - getAngkaAkhirReview(b.kode);
      if (diffAngka !== 0) return diffAngka;

      return String(a.kode).localeCompare(String(b.kode));
    });

    return daftar;
  }

  window.setFilterReviewWH3 = function (mode) {
    const m = String(mode || "SEMUA").trim().toUpperCase();
    filterReviewAktif = ["SEMUA", "SESUAI", "SELISIH"].includes(m) ? m : "SEMUA";
    pastikanBarisFilterDiAtas(getPanelReview());
    window.renderReviewWH3();
  };

  window.renderReviewWH3 = async function () {
    const panel = getPanelReview();
    if (!panel) return;

    pasangEventKontrolReview();
    const scrollArea = pastikanAreaScrollReview(panel);
    if (!scrollArea) return;

    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}

    const stokRaw = await idbGetReview("stok_harian");
    const blokRaw = await idbGetReview("stok_blok");
    const cekMap = ambilMapCekLokal();

    if (!meta || !meta.tanggal || !stokRaw) {
      scrollArea.innerHTML = `
        <div style="background:#ffffff;border:1px dashed #cbd5e1;border-radius:14px;padding:18px 14px;text-align:center;font-size:12px;color:#64748b;">
          Belum ada Master Stok aktif. Silakan unduh Master Stok di tab <b>Setting</b> terlebih dahulu.
        </div>
      `;
      return;
    }

    const semuaItem = bangunDaftarReview(stokRaw, blokRaw, cekMap);
    const q = String(kataKunciReview || "").trim().toUpperCase();

    const tersaring = semuaItem.filter((row) => {
      if (filterReviewAktif === "SESUAI") {
        if (!row.sudahDiinput || row.selisih !== 0) return false;
      } else if (filterReviewAktif === "SELISIH") {
        if (row.selisih === 0) return false;
      }

      if (q) {
        const cocokKode = row.kode.includes(q);
        const cocokNama = row.nama.toUpperCase().includes(q);
        const cocokRak = row.rakLabel.toUpperCase().includes(q);
        if (!cocokKode && !cocokNama && !cocokRak) return false;
      }

      return true;
    });

    if (!tersaring.length) {
      scrollArea.innerHTML = `
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:18px 14px;text-align:center;font-size:12px;color:#64748b;">
          Tidak ada data yang cocok dengan filter <b>${filterReviewAktif}</b>${q ? ` untuk "<b>${q}</b>"` : ""}.
        </div>
      `;
      return;
    }

    const ringkasanHtml = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 2px;font-size:11px;color:#64748b;font-weight:600;position:sticky;top:0;background:#ffffff;z-index:2;">
        <span>Menampilkan <b>${tersaring.length}</b> dari ${semuaItem.length} item (${filterReviewAktif})</span>
        <span>${meta.tanggalFormatted || meta.tanggal}</span>
      </div>
    `;

    const kartuHtml = tersaring
      .map((row) => {
        const isSesuai = row.sudahDiinput && row.selisih === 0;
        const isSelisih = row.selisih !== 0;
        const masihMenungguUpload = Boolean(row.menungguUpload) && !row.sudahTerupload;
        const sudahMasukStok = Boolean(row.sudahDiinput) && !masihMenungguUpload;

        let badgeText = "BELUM INPUT";
        let badgeBg = "#f1f5f9";
        let badgeColor = "#475569";
        let selisihColor = "#64748b";

        if (isSelisih) {
          badgeText = row.selisih > 0 ? `LEBIH +${formatAngkaReview(row.selisih)}` : `KURANG ${formatAngkaReview(row.selisih)}`;
          badgeBg = row.selisih > 0 ? "#dcfce7" : "#fee2e2";
          badgeColor = row.selisih > 0 ? "#15803d" : "#b91c1c";
          selisihColor = badgeColor;
        } else if (isSesuai) {
          badgeText = "SESUAI";
          badgeBg = "#dbeafe";
          badgeColor = "#1d4ed8";
          selisihColor = "#1d4ed8";
        }

        let statusUploadHtml = "";
        if (masihMenungguUpload) {
          statusUploadHtml = ` <span style="font-size:10px;font-weight:700;color:#ea580c;">• ANTRI UPLOAD</span>`;
        } else if (sudahMasukStok) {
          statusUploadHtml = ` <span style="font-size:10px;font-weight:700;color:#0f766e;">• SUDAH MASUK STOK</span>`;
        }

        const selisihFormatted = `${row.selisih > 0 ? "+" : ""}${formatAngkaReview(row.selisih)}`;
        const blokLabel = row.blokQty > 0 ? formatAngkaReview(row.blokQty) : "-";
        const qaLabel = row.qaQty > 0 ? formatAngkaReview(row.qaQty) : "-";

        return `
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;box-shadow:0 2px 6px rgba(15,23,42,0.04);display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:12px;font-weight:800;color:#0f172a;">
                  ${row.kode}${statusUploadHtml}
                </div>
                ${row.nama ? `<div style="font-size:11px;color:#475569;margin-top:1px;">${row.nama}</div>` : ""}
              </div>
              <span style="padding:3px 8px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-size:10px;font-weight:800;white-space:nowrap;">
                ${badgeText}
              </span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#f8fafc;border-radius:9px;padding:7px 8px;font-size:11px;">
              <div>
                <div style="color:#64748b;font-size:10px;">Bosnet</div>
                <div style="font-weight:700;color:#0f172a;">${formatAngkaReview(row.bosnet)}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Fisik</div>
                <div style="font-weight:700;color:#0f172a;">${formatAngkaReview(row.total)}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Selisih</div>
                <div style="font-weight:800;color:${selisihColor};">${selisihFormatted}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Rak</div>
                <div style="font-weight:700;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${row.rakLabel}">${row.rakLabel}</div>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px;color:#64748b;padding:0 2px;flex-wrap:wrap;">
              <span>
                Info Blok: <b style="color:${row.blokQty > 0 ? "#0f766e" : "#64748b"};">${blokLabel}</b>
                • Info QA: <b style="color:${row.qaQty > 0 ? "#7c3aed" : "#64748b"};">${qaLabel}</b>
              </span>
              <span>Beceran: <b>${formatAngkaReview(row.beceran)}</b> • Utuhan: <b>${formatAngkaReview(row.utuhan)}</b></span>
            </div>
          </div>
        `;
      })
      .join("");

    scrollArea.innerHTML = ringkasanHtml + kartuHtml;
  };

  document.addEventListener("DOMContentLoaded", () => {
    pasangEventKontrolReview();
    if (getPanelReview()?.classList.contains("active")) {
      window.renderReviewWH3();
    }
  });

  ["stok_wh3:masterStokDownloaded", "stok_wh3:masterStokCleared", "stok_wh3:riwayatUpdated", "stok_wh3:hasilCekUploadedToMaster"].forEach(
    (evtName) => {
      window.addEventListener(evtName, () => {
        window.renderReviewWH3();
      });
    }
  );
})();


// ============================================================================
// MODUL 3G: RENDER RINGKASAN & DAFTAR TAB SELISIH (window.renderSelisihWH3)
// ============================================================================

(function () {
  const KEY_MASTER_META  = "stok_wh3_master_meta";
  const KEY_HASIL_CEK    = "stok_wh3_hasil_cek_fisik";
  const KEY_RIWAYAT_SESI = "stok_wh3_riwayat_input_sesi";
  const IDB_NAME         = "stok_wh3_offline_db";
  const IDB_STORE        = "master_stok";

  const POLA_UTAMA_SELISIH = [
    "CRR", "CRR EA", "THR EA", "THR", "MRMR", "MRR", "MJR HJ", "MJR",
    "MOB4A", "MOR2A EA", "MOR2A EB", "MOR2A", "MP", "PDR", "MTR3A",
    "PR-PKT", "PR-CUP", "MRSR", "LTGR", "MTGR", "MEB", "MOL", "MRL", "MTL", "ISEL"
  ];

  let idbPromise = null;

  function bukaIDBSelisih() {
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

  async function idbGetSelisih(key) {
    try {
      const db = await bukaIDBSelisih();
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

  function parseAngkaSelisih(val) {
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

  function formatAngkaSelisih(num) {
    const n = Number(num);
    if (!Number.isFinite(n)) return "0";
    return Math.round(n).toLocaleString("id-ID");
  }

  function toListSelisih(raw) {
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

  function getKodeSelisihItem(item) {
    if (!item || typeof item !== "object") return "";
    return String(
      item.kode || item.KODE || item.kode_barang || item.kodeBarang || item.sku || item._key || ""
    )
      .trim()
      .toUpperCase();
  }

  function getSortScoreSelisih(kode) {
    const k = String(kode || "").toUpperCase();
    for (let i = 0; i < POLA_UTAMA_SELISIH.length; i++) {
      const pola = POLA_UTAMA_SELISIH[i];
      if (k.includes(pola)) {
        if (pola === "MOR2A" && (k.includes("MOR2A EA") || k.includes("MOR2A EB"))) continue;
        if (pola === "THR" && k.includes("THR EA")) continue;
        if (pola === "MJR" && k.includes("MJR HJ")) continue;
        if (pola === "CRR" && k.includes("CRR EA")) continue;
        return i + 1;
      }
    }
    return 999;
  }

  function getVarianScoreSelisih(kode) {
    const k = String(kode || "").toUpperCase();
    if (k.includes("ZC")) return 1;
    if (k.includes("SSL")) return 2;
    if (k.includes("SLO")) return 3;
    if (k.includes("TDS")) return 4;
    if (k.includes("BAG")) return 5;
    if (k.includes("WRG")) return 6;
    if (k.includes("GTG")) return 7;
    if (k.includes("DRC")) return 8;
    return 0;
  }

  function getAngkaAkhirSelisih(kode) {
    const match = String(kode || "").match(/\d+/g);
    if (!match) return 999;
    return parseInt(match.join("").slice(-4), 10) || 999;
  }

  function bangunMapBlokSelisih(blokRaw) {
    const mapBlok = new Map();
    if (!blokRaw || typeof blokRaw !== "object") return mapBlok;

    function kumpulkan(node) {
      if (!node) return;
      if (Array.isArray(node)) {
        node.forEach(kumpulkan);
        return;
      }
      if (typeof node === "object") {
        const kodeLangsung = getKodeSelisihItem(node);
        const qtyLangsung = parseAngkaSelisih(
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
            const kodeAnak = getKodeSelisihItem(v) || keyUpper;
            const qtyAnak = parseAngkaSelisih(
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

  function ambilMapCekSelisihLokal() {
    const map = new Map();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY_HASIL_CEK) || "[]");
      const arr = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? Object.values(raw) : []);
      arr.forEach((item) => {
        if (!item || typeof item !== "object" || item.uploaded === true) return;
        const kode = String(item.kode || item.KODE || item.kode_barang || "").trim().toUpperCase();
        if (kode) map.set(kode, item);
      });
    } catch (_) {}

    if (map.size === 0) {
      try {
        const rawRw = JSON.parse(localStorage.getItem(KEY_RIWAYAT_SESI) || "[]");
        if (Array.isArray(rawRw)) {
          rawRw.forEach((entry) => {
            if (!entry || typeof entry !== "object" || entry.uploaded === true) return;
            const kode = String(entry.kode || entry.KODE || entry.kode_barang || "").trim().toUpperCase();
            if (!kode) return;
            const qty = parseAngkaSelisih(entry.qty ?? entry.total) ?? 0;
            const prev = map.get(kode) || { kode, total: 0, qty_fisik: 0, rak: "-", uploaded: false };
            prev.total = (parseAngkaSelisih(prev.total) ?? 0) + qty;
            prev.qty_fisik = prev.total;
            if (entry.rak) prev.rak = String(entry.rak).trim().toUpperCase();
            map.set(kode, prev);
          });
        }
      } catch (_) {}
    }

    return map;
  }

  function getPanelSelisih() {
    return (
      document.getElementById("panel-selisih") ||
      document.querySelector('[data-tab-panel="selisih"], [data-panel="selisih"]')
    );
  }

  function pasangStyleSelisihWH3() {
    if (document.getElementById("wh3-selisih-custom-style")) return;
    const style = document.createElement("style");
    style.id = "wh3-selisih-custom-style";
    style.textContent = `
      #panel-selisih #list-selisih {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 10px;
        max-height: clamp(260px, calc(100vh - 340px), 520px);
        overflow-y: auto;
        padding-right: 4px;
        scrollbar-width: thin;
        scrollbar-color: #cbd5e1 transparent;
      }
      #panel-selisih #list-selisih::-webkit-scrollbar {
        width: 5px;
      }
      #panel-selisih #list-selisih::-webkit-scrollbar-track {
        background: transparent;
      }
      #panel-selisih #list-selisih::-webkit-scrollbar-thumb {
        background: #cbd5e1;
        border-radius: 999px;
      }
      #panel-selisih #list-selisih::-webkit-scrollbar-thumb:hover {
        background: #94a3b8;
      }
    `;
    document.head.appendChild(style);
  }

  function perbaruiKartuRingkasanSelisih(panel, totalSelisih, jumlahItemSelisih, qtyLebih, qtyKurang) {
    if (!panel) return;
    const bigEl = panel.querySelector("#selisih-big") || document.getElementById("selisih-big");
    if (bigEl) {
      const sign = totalSelisih > 0 ? "+" : "";
      bigEl.innerHTML = `${sign}${formatAngkaSelisih(totalSelisih)} <span>KARTON</span>`;
    }

    const walletCard = panel.querySelector(".wallet-card");
    if (!walletCard) return;

    let subRingkasan = document.getElementById("wh3-selisih-ringkasan-detail");
    if (!subRingkasan) {
      subRingkasan = document.createElement("div");
      subRingkasan.id = "wh3-selisih-ringkasan-detail";
      subRingkasan.style.cssText =
        "margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.12);font-size:11px;color:#cbd5e1;display:flex;flex-wrap:wrap;gap:12px;";
      walletCard.appendChild(subRingkasan);
    }

    subRingkasan.innerHTML = `
      <span>Item Selisih: <b style="color:#ffffff;">${jumlahItemSelisih}</b></span>
      <span>Selisih +: <b style="color:#4ade80;">+${formatAngkaSelisih(qtyLebih)}</b></span>
      <span>Selisih -: <b style="color:#f87171;">-${formatAngkaSelisih(qtyKurang)}</b></span>
    `;
  }

  function pastikanWadahListSelisih(panel) {
    if (!panel) return null;
    pasangStyleSelisihWH3();

    let listEl = panel.querySelector("#list-selisih") || document.getElementById("list-selisih");
    if (!listEl) {
      let surfaceCard = panel.querySelector(".surface-card");
      if (!surfaceCard) {
        surfaceCard = document.createElement("div");
        surfaceCard.className = "surface-card";
        panel.appendChild(surfaceCard);
      }
      listEl = document.createElement("div");
      listEl.id = "list-selisih";
      listEl.className = "list-stack";
      surfaceCard.appendChild(listEl);
    }
    return listEl;
  }

  function bangunDaftarSelisih(stokRaw, blokRaw, cekMap) {
    const daftar = [];
    const kodeSudahMasuk = new Set();
    const mapBlok = bangunMapBlokSelisih(blokRaw);

    toListSelisih(stokRaw).forEach((item) => {
      if (!item || typeof item !== "object") return;
      const kode = getKodeSelisihItem(item);
      if (!kode) return;
      kodeSudahMasuk.add(kode);

      const nama = String(
        item.nama || item.NAMA_BARANG || item.nama_barang || item.namaBarang || ""
      ).trim();

      const blokQty = mapBlok.get(kode) ?? parseAngkaSelisih(item.blok ?? item.BLOK) ?? 0;
      const cek = cekMap.get(kode);
      const punyaCekBelumUpload = Boolean(cek && cek.uploaded !== true);

      const qaQty = parseAngkaSelisih(
        item.qa ?? item.QA ?? item.qty_qa ?? item.QTY_QA ?? (punyaCekBelumUpload ? cek.qa : null)
      ) ?? 0;

      const komp = typeof window.hitungKomponenStokWH3 === "function"
        ? window.hitungKomponenStokWH3(item, punyaCekBelumUpload ? cek : null, blokQty)
        : {
            bosnet: parseAngkaSelisih(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK) ?? 0,
            beceran: parseAngkaSelisih(item.beceran ?? item.BECERAN) ?? 0,
            utuhan: parseAngkaSelisih(item.utuhan ?? item.UTUHAN) ?? 0,
            total: (parseAngkaSelisih(item.beceran ?? item.BECERAN) ?? 0) + (parseAngkaSelisih(item.utuhan ?? item.UTUHAN) ?? 0) + blokQty,
            selisih: ((parseAngkaSelisih(item.beceran ?? item.BECERAN) ?? 0) + (parseAngkaSelisih(item.utuhan ?? item.UTUHAN) ?? 0) + blokQty) - (parseAngkaSelisih(item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK) ?? 0)
          };

      const { bosnet, beceran, utuhan, total, selisih } = komp;
      if (selisih === 0) return;

      const detailRak = item.detail_rak && typeof item.detail_rak === "object" ? item.detail_rak : {};
      const rakUtuhan = String(
        (punyaCekBelumUpload ? cek.rakUtuhan : "") || detailRak.utuhan_rak || ""
      ).trim().toUpperCase();
      const rakBeceran = String(
        (punyaCekBelumUpload ? cek.rakBeceran : "") || detailRak.beceran_rak || ""
      ).trim().toUpperCase();
      const rakUmum = String(
        (punyaCekBelumUpload ? cek.rak : "") || item.rak || item.RAK || ""
      ).trim().toUpperCase();

      const rakUnikSet = new Set();
      [rakUtuhan, rakBeceran, rakUmum].forEach((sumber) => {
        if (!sumber) return;
        String(sumber)
          .split(/\s*(?:\+|,|•|;|\/)\s*/)
          .map((t) => t.trim().toUpperCase())
          .filter((t) => t && t !== "-")
          .forEach((t) => rakUnikSet.add(t));
      });
      const rakLabel = rakUnikSet.size ? Array.from(rakUnikSet).join(" + ") : "-";

      daftar.push({
        kode,
        nama,
        bosnet,
        blokQty,
        qaQty,
        beceran,
        utuhan,
        total,
        selisih,
        rakLabel,
        menungguUpload: punyaCekBelumUpload
      });
    });

    cekMap.forEach((cek, kode) => {
      if (kodeSudahMasuk.has(kode) || cek?.uploaded === true) return;
      const beceran = parseAngkaSelisih(cek.beceran) ?? 0;
      const utuhan = parseAngkaSelisih(cek.utuhan) ?? 0;
      const qtyInput = parseAngkaSelisih(cek.total ?? cek.qty_fisik ?? cek.qtyFisik ?? cek.qty) ?? (beceran + utuhan);
      const blokQty = mapBlok.get(kode) ?? 0;
      const total = qtyInput + blokQty;
      if (total === 0) return;

      const qaQty = parseAngkaSelisih(cek.qa ?? cek.QA) ?? 0;
      const rakLabel = String(cek.rak || cek.rakUtuhan || cek.rakBeceran || "-").trim().toUpperCase() || "-";

      daftar.push({
        kode,
        nama: "",
        bosnet: 0,
        blokQty,
        qaQty,
        beceran,
        utuhan,
        total,
        selisih: total,
        rakLabel,
        menungguUpload: true
      });
    });

    daftar.sort((a, b) => {
      const scoreA1 = getSortScoreSelisih(a.kode);
      const scoreB1 = getSortScoreSelisih(b.kode);
      if (scoreA1 !== scoreB1) return scoreA1 - scoreB1;

      const scoreA2 = getVarianScoreSelisih(a.kode);
      const scoreB2 = getVarianScoreSelisih(b.kode);
      if (scoreA2 !== scoreB2) return scoreA2 - scoreB2;

      const diffAngka = getAngkaAkhirSelisih(a.kode) - getAngkaAkhirSelisih(b.kode);
      if (diffAngka !== 0) return diffAngka;

      return String(a.kode).localeCompare(String(b.kode));
    });

    return daftar;
  }

  window.renderSelisihWH3 = async function () {
    const panel = getPanelSelisih();
    if (!panel) return;

    const listEl = pastikanWadahListSelisih(panel);
    if (!listEl) return;

    let meta = null;
    try {
      meta = JSON.parse(localStorage.getItem(KEY_MASTER_META) || "null");
    } catch (_) {}

    const stokRaw = await idbGetSelisih("stok_harian");
    const blokRaw = await idbGetSelisih("stok_blok");
    const cekMap = ambilMapCekSelisihLokal();

    if (!meta || !meta.tanggal || !stokRaw) {
      perbaruiKartuRingkasanSelisih(panel, 0, 0, 0, 0);
      listEl.innerHTML = `
        <div style="background:#ffffff;border:1px dashed #cbd5e1;border-radius:14px;padding:18px 14px;text-align:center;font-size:12px;color:#64748b;">
          Belum ada Master Stok aktif. Silakan unduh Master Stok di tab <b>Setting</b> terlebih dahulu.
        </div>
      `;
      return;
    }

    const daftarSelisih = bangunDaftarSelisih(stokRaw, blokRaw, cekMap);
    const qtyLebih = daftarSelisih
      .filter((r) => r.selisih > 0)
      .reduce((acc, r) => acc + r.selisih, 0);
    const qtyKurang = daftarSelisih
      .filter((r) => r.selisih < 0)
      .reduce((acc, r) => acc + Math.abs(r.selisih), 0);
    const totalSelisih = qtyLebih - qtyKurang;

    perbaruiKartuRingkasanSelisih(panel, totalSelisih, daftarSelisih.length, qtyLebih, qtyKurang);

    if (!daftarSelisih.length) {
      listEl.innerHTML = `
        <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;padding:18px 14px;text-align:center;font-size:12px;color:#15803d;font-weight:700;">
          Tidak ada item yang mengalami selisih. Semua stok sesuai!
        </div>
      `;
      return;
    }

    const ringkasanHtml = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 2px;font-size:11px;color:#64748b;font-weight:600;position:sticky;top:0;background:#ffffff;z-index:2;">
        <span>Total <b>${daftarSelisih.length}</b> item selisih</span>
        <span>${meta.tanggalFormatted || meta.tanggal}</span>
      </div>
    `;

    const kartuHtml = daftarSelisih
      .map((row) => {
        const isLebih = row.selisih > 0;
        const badgeText = isLebih
          ? `LEBIH +${formatAngkaSelisih(row.selisih)}`
          : `KURANG ${formatAngkaSelisih(row.selisih)}`;
        const badgeBg = isLebih ? "#dcfce7" : "#fee2e2";
        const badgeColor = isLebih ? "#15803d" : "#b91c1c";
        const selisihFormatted = `${isLebih ? "+" : ""}${formatAngkaSelisih(row.selisih)}`;
        const blokLabel = row.blokQty > 0 ? formatAngkaSelisih(row.blokQty) : "-";
        const qaLabel = row.qaQty > 0 ? formatAngkaSelisih(row.qaQty) : "-";

        return `
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;box-shadow:0 2px 6px rgba(15,23,42,0.04);display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:12px;font-weight:800;color:#0f172a;">
                  ${row.kode}${row.menungguUpload ? ` <span style="font-size:10px;font-weight:700;color:#ea580c;">• ANTUNGGU UPLOAD</span>` : ""}
                </div>
                ${row.nama ? `<div style="font-size:11px;color:#475569;margin-top:1px;">${row.nama}</div>` : ""}
              </div>
              <span style="padding:3px 8px;border-radius:999px;background:${badgeBg};color:${badgeColor};font-size:10px;font-weight:800;white-space:nowrap;">
                ${badgeText}
              </span>
            </div>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#f8fafc;border-radius:9px;padding:7px 8px;font-size:11px;">
              <div>
                <div style="color:#64748b;font-size:10px;">Bosnet</div>
                <div style="font-weight:700;color:#0f172a;">${formatAngkaSelisih(row.bosnet)}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Fisik</div>
                <div style="font-weight:700;color:#0f172a;">${formatAngkaSelisih(row.total)}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Selisih</div>
                <div style="font-weight:800;color:${badgeColor};">${selisihFormatted}</div>
              </div>
              <div>
                <div style="color:#64748b;font-size:10px;">Rak</div>
                <div style="font-weight:700;color:#334155;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${row.rakLabel}">${row.rakLabel}</div>
              </div>
            </div>

            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:10px;color:#64748b;padding:0 2px;flex-wrap:wrap;">
              <span>
                Info Blok: <b style="color:${row.blokQty > 0 ? "#0f766e" : "#64748b"};">${blokLabel}</b>
                • Info QA: <b style="color:${row.qaQty > 0 ? "#7c3aed" : "#64748b"};">${qaLabel}</b>
              </span>
              <span>Beceran: <b>${formatAngkaSelisih(row.beceran)}</b> • Utuhan: <b>${formatAngkaSelisih(row.utuhan)}</b></span>
            </div>
          </div>
        `;
      })
      .join("");

    listEl.innerHTML = ringkasanHtml + kartuHtml;
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (getPanelSelisih()?.classList.contains("active")) {
      window.renderSelisihWH3();
    }
  });

  ["stok_wh3:masterStokDownloaded", "stok_wh3:masterStokCleared", "stok_wh3:riwayatUpdated", "stok_wh3:hasilCekUploadedToMaster"].forEach(
    (evtName) => {
      window.addEventListener(evtName, () => {
        if (getPanelSelisih()?.classList.contains("active")) {
          window.renderSelisihWH3();
        }
      });
    }
  );
})();