let rows = [];
let mode = "BECERAN";
let chip = "ALL";
let riwayatInput = [];

let masterBarangMap = new Map();

/**
 * Sinkronkan array `rows` dari master stok hasil download.
 * Panggil fungsi ini setiap kali master stok di-download atau dimuat ulang.
 */
function normalisasiMasterStok(rawStok) {
  if (!rawStok) return [];

  const daftar = Array.isArray(rawStok)
    ? rawStok
    : Object.entries(rawStok).map(([key, val]) => {
        if (val && typeof val === "object") {
          return { _key: key, ...val };
        }
        return { _key: key, kode: key, bosnet: val };
      });

  return daftar
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const kode = String(
        item.kode || item.kodeBarang || item.kode_barang || item.sku || item._key || ""
      )
        .trim()
        .toUpperCase();
      if (!kode) return null;

      const nama = String(
        item.nama || item.namaBarang || item.nama_barang || item.uraian || item.deskripsi || ""
      ).trim();

      return {
        ...item,
        kode,
        nama,
        bosnet: item.bosnet ?? item.stok ?? item.qty ?? item.stokBosnet ?? "-",
        rak: String(item.rak || item.blok || item.lokasiRak || "-").trim().toUpperCase()
      };
    })
    .filter(Boolean);
}

function normalisasiMasterBarang(rawBarang) {
  const peta = new Map();
  if (!rawBarang) return peta;

  const daftar = Array.isArray(rawBarang)
    ? rawBarang
    : Object.entries(rawBarang).map(([key, val]) => {
        if (val && typeof val === "object") {
          return { _key: key, ...val };
        }
        return { _key: key, KODE_BARANG: key, QTY: val };
      });

  daftar.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const kode = String(
      item.KODE_BARANG || item.kode_barang || item.kodeBarang || item.kode || item._key || ""
    )
      .trim()
      .toUpperCase();
    if (!kode) return;

    const qtyUtuhan = Number(
      item.QTY ?? item.qty ?? item.qty_utuhan ?? item.qtyUtuhan ?? item.isi ?? 0
    );

    peta.set(kode, {
      ...item,
      kode,
      qtyUtuhan: Number.isFinite(qtyUtuhan) ? qtyUtuhan : 0,
      nama: String(item.NAMA_BARANG || item.nama_barang || item.nama || "").trim()
    });
  });

  return peta;
}

async function muatRowsDariMasterOffline() {
  if (typeof window.getMasterStokWH3Offline !== "function") return;
  try {
    const hasil = await window.getMasterStokWH3Offline();
    const sumberStok = hasil?.stok ?? hasil?.data ?? null;
    if (sumberStok) {
      rows = normalisasiMasterStok(sumberStok);
    }
  } catch (err) {
    console.error("Gagal memuat rows dari master offline:", err);
  }
}

async function muatMasterBarangOffline() {
  if (typeof window.getMasterBarangWH3Offline !== "function") return;
  try {
    const hasil = await window.getMasterBarangWH3Offline();
    if (hasil && hasil.aktif === false) {
      masterBarangMap = new Map();
      return;
    }
    const sumberBarang = hasil?.data ?? hasil?.barang ?? hasil;
    masterBarangMap = normalisasiMasterBarang(sumberBarang);
  } catch (err) {
    console.error("Gagal memuat master_barang offline:", err);
  }
}

function ambilQtyUtuhanMasterBarang(kode) {
  const k = String(kode || "").trim().toUpperCase();
  if (!k) return 0;
  const infoBarang = masterBarangMap.get(k);
  return infoBarang ? (Number(infoBarang.qtyUtuhan) || 0) : 0;
}

document.addEventListener("DOMContentLoaded", async () => {
  if (typeof muatRiwayatKeMemori === "function") {
    muatRiwayatKeMemori();
  }
  if (typeof muatRowsDariMasterOffline === "function") {
    await muatRowsDariMasterOffline();
  }
  if (typeof muatMasterBarangOffline === "function") {
    await muatMasterBarangOffline();
  }
  if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
    await window.sinkronkanWalletBodySplitWH3();
  }
});

window.addEventListener("stok_wh3:masterStokDownloaded", async (e) => {
  if (e?.detail?.data && typeof normalisasiMasterStok === "function") {
    rows = normalisasiMasterStok(e.detail.data);
  } else if (typeof muatRowsDariMasterOffline === "function") {
    await muatRowsDariMasterOffline();
  }
  if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
    await window.sinkronkanWalletBodySplitWH3();
  }
});

window.addEventListener("stok_wh3:masterBarangDownloaded", async (e) => {
  if (e?.detail?.data && typeof normalisasiMasterBarang === "function") {
    masterBarangMap = normalisasiMasterBarang(e.detail.data);
  } else if (typeof muatMasterBarangOffline === "function") {
    await muatMasterBarangOffline();
  }
});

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

  if (id === "review" && typeof renderReview === "function") renderReview();
  if (id === "selisih" && typeof renderSelisih === "function") renderSelisih();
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
  if (saranEl) {
    saranEl.style.display = "none";
    saranEl.innerHTML = "";
  }
  const infoEl = document.getElementById("label-info-kode-terpilih");
  if (infoEl) infoEl.textContent = "";
  setMode("BECERAN");
}

function cocokkanKodePencarian(kodeItem, namaItem, query) {
  if (!query) return false;
  const k = String(kodeItem || "").toUpperCase();
  const n = String(namaItem || "").toUpperCase();

  // 1. Substring langsung pada kode atau nama
  if (k.includes(query) || n.includes(query)) return true;

  // 2. Pecah query berdasarkan spasi (semua kata harus ada di kode atau nama)
  const tokens = query.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => k.includes(t) || n.includes(t))) {
    return true;
  }

  // 3. Subsequence berurutan pada kode (contoh: "M01" cocok dengan "MRR4A01" / "MJR2A01HJ")
  let idx = 0;
  for (let i = 0; i < k.length && idx < query.length; i++) {
    if (k[i] === query[idx]) idx++;
  }
  return idx === query.length;
}

const PRIORITAS_PREFIX_KODE = [
  "MRR",
  "CRR",
  "MOR",
  "MJR",
  "PDR",
  "MTHR",
  "THR",
  "MTGR"
];

function bobotPrioritasKode(kodeItem, query) {
  const k = String(kodeItem || "").toUpperCase();
  const q = String(query || "").toUpperCase();

  // 0 = reguler utama (MRR, CRR), 1 = kode lainnya (MOR, MJR, PDR, MTHR, THR, MTGR, dll.)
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

  // Sub-skor kecocokan query: 0 = diawali query, 1 = mengandung query, 2 = subsequence/lainnya
  const skorCocok = k.startsWith(q) ? 0 : (k.includes(q) ? 1 : 2);

  return { kelompok, urutanPrefix, skorCocok, kode: k };
}

function ambilTotalInputKode(kodeTarget) {
  const k = String(kodeTarget || "").trim().toUpperCase();
  if (!k) return 0;

  const sumberList = [];
  if (typeof riwayatInput !== "undefined" && Array.isArray(riwayatInput)) {
    sumberList.push(...riwayatInput);
  }
  if (Array.isArray(window.riwayatInput)) {
    sumberList.push(...window.riwayatInput);
  }

  try {
    const rawLokal = JSON.parse(localStorage.getItem("stok_wh3_hasil_cek_fisik") || "[]");
    if (Array.isArray(rawLokal)) sumberList.push(...rawLokal);
    else if (rawLokal && typeof rawLokal === "object") sumberList.push(...Object.values(rawLokal));
  } catch (_) {}

  const unik = new Map();
  sumberList.forEach((item, idx) => {
    if (!item || typeof item !== "object") return;
    const kodeItem = String(
      item.kode || item.kodeBarang || item.kode_barang || item.sku || ""
    )
      .trim()
      .toUpperCase();
    if (kodeItem !== k) return;

    const key =
      item.id ??
      item.uid ??
      `${kodeItem}|${item.tipe || item.mode || ""}|${item.qty ?? item.qtyBeceran ?? item.qtyUtuhan ?? ""}|${item.rak || ""}|${item.jam || idx}`;

    if (!unik.has(key)) {
      unik.set(key, item);
    }
  });

  let totalInput = 0;
  unik.forEach((item) => {
    if (typeof item.delta === "number" && Number.isFinite(item.delta)) {
      totalInput += item.delta;
      return;
    }

    const qtyBeceran = Number(item.qtyBeceran ?? item.qty_beceran);
    const qtyUtuhan = Number(item.qtyUtuhan ?? item.qty_utuhan);
    const qtyUmum = Number(item.qty ?? item.jumlah ?? 0);

    if (Number.isFinite(qtyBeceran) || Number.isFinite(qtyUtuhan)) {
      totalInput +=
        (Number.isFinite(qtyBeceran) ? qtyBeceran : 0) +
        (Number.isFinite(qtyUtuhan) ? qtyUtuhan : 0);
    } else if (Number.isFinite(qtyUmum)) {
      totalInput += qtyUmum;
    }
  });

  return totalInput;
}

function formatAngkaId(num) {
  const n = Number(num);
  if (!Number.isFinite(n)) return "0";
  return Math.round(n).toLocaleString("id-ID");
}

function perbaruiLabelInfoKode(ketemu) {
  const infoEl = document.getElementById("label-info-kode-terpilih");
  if (!infoEl) return;

  if (!ketemu) {
    infoEl.innerHTML = "";
    return;
  }

  const stokAwal = Number(ketemu.bosnet);
  const stokAngka = Number.isFinite(stokAwal) ? stokAwal : 0;
  const stokLabel = Number.isFinite(stokAwal)
    ? formatAngkaId(stokAwal)
    : String(ketemu.bosnet ?? "-");

  const totalInput = ambilTotalInputKode(ketemu.kode);
  const selisih = totalInput - stokAngka;

  const inputLabel = formatAngkaId(totalInput);
  const selisihLabel = `${selisih > 0 ? "+" : ""}${formatAngkaId(selisih)}`;

  let warnaSelisih = "#ea580c"; // 0 -> orange
  if (selisih < 0) {
    warnaSelisih = "#dc2626"; // minus -> merah
  } else if (selisih > 0) {
    warnaSelisih = "#16a34a"; // plus -> hijau
  }

  infoEl.innerHTML = `Stok: ${stokLabel} | Input: ${inputLabel} <span style="color:${warnaSelisih};font-weight:700;">(${selisihLabel})</span>`;
}

function onKodeInput(val, dariPilihan = false) {
  const kode = String(val || "").toUpperCase();
  const inputEl = document.getElementById("f-kode");
  if (inputEl) inputEl.value = kode;

  const saranEl = document.getElementById("hp-saran-container");
  const ketemu = rows.find((r) => String(r.kode || "").toUpperCase() === kode);

  perbaruiLabelInfoKode(ketemu);

  if (!saranEl) return;

  // Jika dipilih dari daftar saran atau kode kosong, tutup & bersihkan daftar saran
  if (dariPilihan || !kode) {
    saranEl.style.display = "none";
    saranEl.innerHTML = "";
    return;
  }

  const cocok = rows
    .filter((r) => cocokkanKodePencarian(r.kode, r.nama, kode))
    .sort((a, b) => {
      const pa = bobotPrioritasKode(a.kode, kode);
      const pb = bobotPrioritasKode(b.kode, kode);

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
}

function pilihSaranKode(kode) {
  const inputEl = document.getElementById("f-kode");
  if (inputEl) inputEl.value = kode;

  const saranEl = document.getElementById("hp-saran-container");
  if (saranEl) {
    saranEl.style.display = "none";
    saranEl.innerHTML = "";
  }

  onKodeInput(kode, true);
}

document.addEventListener("click", (e) => {
  const inputEl = document.getElementById("f-kode");
  const saranEl = document.getElementById("hp-saran-container");
  if (!saranEl || saranEl.style.display === "none") return;

  const klikDiDalam =
    (inputEl && inputEl.contains(e.target)) ||
    saranEl.contains(e.target);

  if (!klikDiDalam) {
    saranEl.style.display = "none";
    saranEl.innerHTML = "";
  }
});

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

const KEY_RIWAYAT_WH3 = "stok_wh3_riwayat_input_sesi";

function sinkronkanHasilCekDariRiwayat() {
  try {
    const daftar = Array.isArray(riwayatInput)
      ? riwayatInput
      : (Array.isArray(window.riwayatInput) ? window.riwayatInput : []);

    const rekapMap = new Map();
    daftar.forEach((entry) => {
      if (!entry) return;
      const kode = String(entry.kode || "").trim().toUpperCase();
      if (!kode) return;

      const qty = Number(entry.qty || 0);
      const qtyAman = Number.isFinite(qty) ? qty : 0;
      const prev = rekapMap.get(kode) || {
        kode,
        qty_fisik: 0,
        delta: 0,
        rak: "-",
        tipe: entry.tipe || "BECERAN",
        jam: entry.jam || "",
        sudahInput: true
      };

      prev.qty_fisik += qtyAman;
      prev.delta += qtyAman;
      prev.rak = String(entry.rak || "-").trim().toUpperCase() || "-";
      prev.tipe = entry.tipe || prev.tipe;
      prev.jam = entry.jam || prev.jam;
      prev.sudahInput = true;
      rekapMap.set(kode, prev);
    });

    localStorage.setItem("stok_wh3_hasil_cek_fisik", JSON.stringify(Array.from(rekapMap.values())));
  } catch (err) {
    console.warn("Gagal menyinkronkan hasil cek fisik:", err);
  }
}

function simpanRiwayatKeStorage() {
  try {
    const data = Array.isArray(riwayatInput)
      ? riwayatInput
      : (Array.isArray(window.riwayatInput) ? window.riwayatInput : []);
    localStorage.setItem(KEY_RIWAYAT_WH3, JSON.stringify(data));
    sinkronkanHasilCekDariRiwayat();
  } catch (err) {
    console.warn("Gagal menyimpan riwayat input:", err);
  }
}

function muatRiwayatKeMemori() {
  try {
    const raw = localStorage.getItem(KEY_RIWAYAT_WH3);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;

    if (typeof riwayatInput !== "undefined" && Array.isArray(riwayatInput)) {
      riwayatInput.length = 0;
      riwayatInput.push(...parsed);
    } else {
      window.riwayatInput = parsed;
    }

    sinkronkanHasilCekDariRiwayat();

    if (typeof renderRiwayatInput === "function") {
      renderRiwayatInput();
    }
    if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
      window.sinkronkanWalletBodySplitWH3();
    }
  } catch (err) {
    console.warn("Gagal memuat riwayat input:", err);
  }
}

function terapkanRiwayatKeRows() {
  if (!Array.isArray(rows) || !rows.length) return;
  if (!Array.isArray(riwayatInput) || !riwayatInput.length) return;

  rows.forEach((r) => {
    r.fisik = 0;
    r.sudahInput = false;
  });

  riwayatInput.forEach((entry) => {
    if (!entry) return;
    const kode = String(entry.kode || "").trim().toUpperCase();
    if (!kode) return;

    const qty = Number(entry.qty || 0);
    const rak = String(entry.rak || "-").trim().toUpperCase() || "-";
    const tipe = entry.tipe || "BECERAN";
    const idx = rows.findIndex((r) => String(r.kode || "").trim().toUpperCase() === kode);

    if (idx >= 0) {
      rows[idx].fisik = (Number(rows[idx].fisik) || 0) + (Number.isFinite(qty) ? qty : 0);
      rows[idx].rak = rak;
      rows[idx].tipe = tipe;
      rows[idx].sudahInput = true;
    } else {
      rows.unshift({
        kode,
        bosnet: 0,
        fisik: Number.isFinite(qty) ? qty : 0,
        rak,
        tipe,
        sudahInput: true
      });
    }
  });
}

function sinkronkanTampilanRiwayatDanStok() {
  terapkanRiwayatKeRows();
  if (typeof renderRiwayatInput === "function") renderRiwayatInput();
  if (typeof refreshStats === "function") refreshStats();
  if (typeof renderReview === "function") renderReview();
  if (typeof renderSelisih === "function") renderSelisih();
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

async function submitLapangan(e) {
  e.preventDefault();
  const kode = document.getElementById("f-kode").value.trim().toUpperCase();
  const rak = (mode === "BECERAN"
    ? document.getElementById("f-rak-beceran").value
    : document.getElementById("f-rak-utuhan").value
  ).trim().toUpperCase() || "-";

  if (!kode) return;

  // Pastikan master_barang sudah termuat bila user simpan dalam mode UTUHAN
  if (mode === "UTUHAN" && (!masterBarangMap || masterBarangMap.size === 0) && typeof muatMasterBarangOffline === "function") {
    await muatMasterBarangOffline();
  }

  const idx = rows.findIndex(r => String(r.kode || "").toUpperCase() === kode);
  const qty = mode === "BECERAN"
    ? Number(document.getElementById("f-qty").value || 0)
    : (typeof ambilQtyUtuhanMasterBarang === "function" ? ambilQtyUtuhanMasterBarang(kode) : 0);

  if (mode === "UTUHAN" && (!Number.isFinite(qty) || qty <= 0)) {
    if (typeof toast === "function") {
      toast(`Qty utuhan master_barang untuk ${kode} belum tersedia / 0`);
    }
    return;
  }

  if (idx >= 0) {
    const fisikSebelumnya = rows[idx].sudahInput ? (Number(rows[idx].fisik) || 0) : 0;
    rows[idx].fisik = fisikSebelumnya + qty;
    rows[idx].rak = rak;
    rows[idx].tipe = mode;
    rows[idx].sudahInput = true;
  } else {
    rows.unshift({
      kode,
      bosnet: 0,
      fisik: qty,
      rak,
      tipe: mode,
      sudahInput: true
    });
  }

  const jam = new Date().toTimeString().slice(0, 8);
  riwayatInput.push({ kode, qty, rak, tipe: mode, jam });
  simpanRiwayatKeStorage();

  if (typeof renderRiwayatInput === "function") renderRiwayatInput();
  if (typeof refreshStats === "function") refreshStats();
  if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
    await window.sinkronkanWalletBodySplitWH3();
  }
  if (typeof renderReview === "function") renderReview();
  if (typeof renderSelisih === "function") renderSelisih();

  const itemTerupdate = rows.find(r => String(r.kode || "").toUpperCase() === kode);
  if (typeof perbaruiLabelInfoKode === "function") {
    perbaruiLabelInfoKode(itemTerupdate);
  }

  resetForm();
  if (typeof toast === "function") {
    toast(`Tersimpan: ${kode} (${mode === "UTUHAN" ? "Utuhan • " + qty : qty})`);
  }
}

function refreshStats() {
  let ok = 0, diffCount = 0;

  rows.forEach(r => {
    const sudahDiinput = Boolean(r.sudahInput);
    if (!sudahDiinput) return;

    const fisikAngka = Number(r.fisik || 0);
    const bosnetAngka = Number(r.bosnet || 0);
    const d = fisikAngka - bosnetAngka;
    if (d === 0) ok++;
    else diffCount++;
  });

  const elTotal = document.getElementById("m-total");
  const elOk = document.getElementById("m-ok");
  const elDiff = document.getElementById("m-diff");
  if (elTotal) elTotal.textContent = rows.length;
  if (elOk) elOk.textContent = ok;
  if (elDiff) elDiff.textContent = diffCount;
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
    if (typeof raw === "object") return Object.entries(raw).map(([k, v]) => {
      if (v && typeof v === "object") return { _key: k, ...v };
      return { _key: k, kode: k, bosnet: v };
    });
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
      const daftar = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? Object.values(raw) : []);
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
      const qtyCek = parseAngka(
        cek.qty_fisik ?? cek.qtyFisik ?? cek.total ?? cek.TOTAL ?? cek.qty
      );
      if (qtyCek !== null && qtyCek > 0) return true;
      if (cek.sudahInput === true || cek.diinput === true) return true;
    }

    const ket = getKeteranganItem(item);
    if (ket === "BELUM DIHITUNG" || ket === "BELUM DIINPUT") {
      return false;
    }

    if (ket && ket !== "-") {
      return true;
    }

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

    stokList.forEach((item) => {
      const kode = getKodeItem(item);
      const bosnet = parseAngka(
        item.bosnet ?? item.BOSNET ?? item.stok ?? item.STOK ?? item.qty_sistem
      ) ?? 0;
      const blokQty = kode ? (mapBlok.get(kode) ?? parseAngka(item.blok ?? item.BLOK) ?? 0) : 0;
      const totalMaster = parseAngka(item.total ?? item.TOTAL) ?? 0;
      const selisihMaster = parseAngka(item.selisih ?? item.SELISIH);
      const cek = kode ? cekMap.get(kode) : null;

      const sudahAda = isSudahDihitungAtauDiinput(item, blokQty, cek);
      if (!sudahAda) {
        itemBelumDiinput += 1;
      }

      // Baseline selisih item dari data master/blok awal
      const totalAktualMaster = blokQty > 0 ? blokQty : totalMaster;
      const selisihDasar = selisihMaster !== null
        ? selisihMaster
        : (totalAktualMaster - bosnet);

      // Jika ada selisih eksplisit di cek pakai itu;
      // jika ada delta input baru dari riwayat/cek, tambahkan ke selisihDasar
      const selisihCek = cek ? parseAngka(cek.selisih) : null;
      const deltaCek = cek ? parseAngka(cek.delta) : null;

      let selisihItem = selisihDasar;
      if (selisihCek !== null) {
        selisihItem = selisihCek;
      } else if (deltaCek !== null) {
        selisihItem = selisihDasar + deltaCek;
      }

      totalSelisih += selisihItem;
      if (selisihItem > 0) selisihPlus += selisihItem;
      if (selisihItem < 0) selisihMinus += selisihItem;
    });

    if (totalEl) {
      totalEl.innerHTML = `${totalSelisih.toLocaleString("id-ID")} <span>KARTON</span>`;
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
        belumEl.textContent = `${itemBelumDiinput.toLocaleString("id-ID")} item belum diinput`;
      }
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
    const btnHapusStok = document.querySelector('button[onclick="hapusMasterStokOfflineWH3()"]');
    if (btnHapusStok) {
      btnHapusStok.addEventListener("click", () => {
        setTimeout(() => {
          if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
            window.sinkronkanWalletBodySplitWH3();
          }
        }, 150);
      });
    }
  });

  window.addEventListener("storage", (e) => {
    if (e.key === KEY_MASTER_META || e.key === KEY_HASIL_CEK) {
      if (typeof window.sinkronkanWalletBodySplitWH3 === "function") {
        window.sinkronkanWalletBodySplitWH3();
      }
    }
  });
})();