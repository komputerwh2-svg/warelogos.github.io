// =========================================================
// MODUL SUB-PAGE: TANDA TERIMA (js/tanda-terima.js)
// RTDB: tanda_terima_history/{TT_WH|TT_PJL}/{id}
// =========================================================

const TT_RTDB_BASE = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";

let ttTabAktif = 'WH';
let ttMasterTujuan = [];
let ttMasterBarang = [];
let ttItemsWH = [];
let ttItemsPJL = [];
let ttWhKeteranganManual = false;
let ttRiwayatCache = [];

function notifTT(pesan) {
    if (typeof window.miuiAlert === 'function') {
        return window.miuiAlert(pesan);
    }
    alert(pesan);
}

function escapeHTMLTT(str) {
    return String(str || '')
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"');
}

function formatTanggalDDMMYYYYTT(dateObj = new Date()) {
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const yyyy = dateObj.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

function formatTanggalYYYYMMDDTT(dateObj = new Date()) {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    return `${yyyy}_${mm}_${dd}`;
}

function sanitasiKeyRTDBTT(teks) {
    return String(teks || '')
        .trim()
        .toUpperCase()
        .replace(/[\.#\$\[\]\/\\]/g, '_')
        .replace(/[^A-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'DATA';
}

function formatKeteranganItemWHTT(item) {
    const berupa = String(item?.berupa || '').trim().toUpperCase();
    const qty = parseInt(item?.qty, 10) || 0;
    const brg = ttMasterBarang.find((b) => b.kode === berupa);

    if (brg && qty > 0) {
        const namaPart = brg.nama ? ` ${brg.nama}` : '';
        return `${brg.kode} (${namaPart.trim()}) sebanyak ${qty} karton`.toUpperCase();
    }
    if (berupa && qty > 0) {
        return `${berupa} sebanyak ${qty} karton`.toUpperCase();
    }
    return String(item?.keterangan || '').trim().toUpperCase();
}

function susunKeteranganBerbarisWHTT(daftarBaris) {
    const bersih = (daftarBaris || []).map((b) => String(b || '').trim()).filter(Boolean);
    if (!bersih.length) return '';
    if (bersih.length === 1) return bersih[0];
    return bersih.map((teks, idx) => `${idx + 1}. ${teks}`).join('\n');
}

function perbaruiKeteranganDariDaftarWHTT() {
    if (ttWhKeteranganManual) return;
    const ketEl = document.getElementById('tt-wh-keterangan');
    if (!ketEl) return;

    const barisDaftar = ttItemsWH.map((it) => formatKeteranganItemWHTT(it)).filter(Boolean);
    ketEl.value = susunKeteranganBerbarisWHTT(barisDaftar);
}

// =========================================================
// NAVIGASI SUBPAGE
// =========================================================
function bukaSubPageTandaTerima(tabAwal = 'WH') {
    const subpage = document.getElementById('subpage-tanda-terima');
    if (!subpage) return;

    subpage.classList.remove('translate-x-full');
    if (typeof window.initTandaTerima === 'function') {
        window.initTandaTerima();
    }
    gantiTabTT(tabAwal || 'WH');
}

function tutupSubPageTandaTerima() {
    const subpage = document.getElementById('subpage-tanda-terima');
    if (!subpage) return;
    subpage.classList.add('translate-x-full');
}

// =========================================================
// MUAT MASTER TUJUAN & BARANG
// =========================================================
async function muatMasterDataTT() {
    try {
        const [resTujuan, resBarang] = await Promise.all([
            fetch(`${TT_RTDB_BASE}/master_tujuan.json`),
            fetch(`${TT_RTDB_BASE}/master_barang.json`)
        ]);
        const rawTujuan = await resTujuan.json();
        const rawBarang = await resBarang.json();

        ttMasterTujuan = rawTujuan
            ? Object.entries(rawTujuan).map(([key, val]) => ({
                key,
                tujuan: String(val?.TUJUAN || val?.tujuan || val?.INISIAL || key || '').trim().toUpperCase(),
                kota: String(val?.KOTA || val?.kota || '').trim().toUpperCase()
            })).filter((x) => x.tujuan)
            : [];

        const barangArr = Array.isArray(rawBarang) ? rawBarang : Object.values(rawBarang || {});
        ttMasterBarang = barangArr
            .filter((item) => item && (item.IS_ACTIVE === undefined || item.IS_ACTIVE === true))
            .map((item) => ({
                kode: String(item.KODE_BARANG || item.kode_barang || item.kode || '').trim().toUpperCase(),
                nama: String(item.NAMA_BARANG || item.nama_barang || item.nama || '').trim().toUpperCase(),
                satuan: String(item.Satuan || item.SATUAN || 'KRT').trim().toUpperCase()
            }))
            .filter((x) => x.kode);

        const dlTujuan = document.getElementById('tt-list-tujuan');
        if (dlTujuan) {
            dlTujuan.innerHTML = ttMasterTujuan
                .map((t) => `<option value="${escapeHTMLTT(t.tujuan)}">${t.kota ? `Kota: ${escapeHTMLTT(t.kota)}` : ''}</option>`)
                .join('');
        }

        const dlBarang = document.getElementById('tt-list-barang');
        if (dlBarang) {
            dlBarang.innerHTML = ttMasterBarang
                .map((b) => `<option value="${escapeHTMLTT(b.kode)}">${escapeHTMLTT(b.nama || b.kode)}</option>`)
                .join('');
        }
    } catch (err) {
        console.warn('Gagal memuat master data Tanda Terima:', err);
    }
}

// =========================================================
// TAB & HANDLER INPUT WH / PJL
// =========================================================
function gantiTabTT(tipe) {
    ttTabAktif = tipe === 'PJL' ? 'PJL' : 'WH';
    const isWH = ttTabAktif === 'WH';

    const btnWH = document.getElementById('tt-tab-wh');
    const btnPJL = document.getElementById('tt-tab-pjl');
    const formWH = document.getElementById('tt-form-wh');
    const formPJL = document.getElementById('tt-form-pjl');

    if (btnWH) {
        btnWH.className = isWH
            ? 'px-3 py-1 rounded-lg text-[10px] font-black uppercase bg-orange-600 text-white shadow-xs transition'
            : 'px-3 py-1 rounded-lg text-[10px] font-black uppercase text-slate-600 hover:text-orange-600 transition';
    }
    if (btnPJL) {
        btnPJL.className = !isWH
            ? 'px-3 py-1 rounded-lg text-[10px] font-black uppercase bg-orange-600 text-white shadow-xs transition'
            : 'px-3 py-1 rounded-lg text-[10px] font-black uppercase text-slate-600 hover:text-orange-600 transition';
    }

    formWH?.classList.toggle('hidden', !isWH);
    formPJL?.classList.toggle('hidden', isWH);

    const tglPjlEl = document.getElementById('tt-pjl-tanggal');
    if (!isWH && tglPjlEl && !tglPjlEl.value) {
        tglPjlEl.value = formatTanggalDDMMYYYYTT(new Date());
    }

    renderPreviewTandaTerima();
}

function handleWHKepadaInput() {
    const el = document.getElementById('tt-wh-kepada');
    if (el) el.value = el.value.toUpperCase();
    handleWHKepadaPilih();
    renderPreviewTandaTerima();
}

function handleWHKepadaPilih() {
    const inputKepada = document.getElementById('tt-wh-kepada');
    const inputAlamat = document.getElementById('tt-wh-alamat');
    const cleanVal = (inputKepada?.value || '').trim().toUpperCase();
    if (!cleanVal) return;

    const match = ttMasterTujuan.find((t) => t.tujuan === cleanVal);
    if (match && inputAlamat && match.kota) {
        inputAlamat.value = match.kota;
    }
    renderPreviewTandaTerima();
}

function handleWHBerupaInput() {
    const el = document.getElementById('tt-wh-berupa');
    if (el) el.value = el.value.toUpperCase();
    handleWHBarangPilih();
}

function handleWHBarangPilih() {
    const el = document.getElementById('tt-wh-berupa');
    const kode = (el?.value || '').trim().toUpperCase();
    const brg = ttMasterBarang.find((b) => b.kode === kode);
    if (brg) {
        ttWhKeteranganManual = false;
    }
    handleWHUpdateKeteranganOtomatis();
}

function handleWHUpdateKeteranganOtomatis() {
    if (!ttWhKeteranganManual) {
        const berupaVal = (document.getElementById('tt-wh-berupa')?.value || '').trim().toUpperCase();
        const qtyVal = parseInt(document.getElementById('tt-wh-qty')?.value, 10) || 0;
        const ketEl = document.getElementById('tt-wh-keterangan');

        if (ketEl) {
            const barisAktif = (berupaVal && qtyVal > 0)
                ? formatKeteranganItemWHTT({ berupa: berupaVal, qty: qtyVal })
                : '';
            const barisDaftar = ttItemsWH.map((it) => formatKeteranganItemWHTT(it)).filter(Boolean);
            const gabungan = [...barisDaftar, barisAktif].filter(Boolean);

            if (gabungan.length) {
                ketEl.value = susunKeteranganBerbarisWHTT(gabungan);
            } else if (!ttItemsWH.length) {
                ketEl.value = '';
            }
        }
    }
    renderPreviewTandaTerima();
}

function handleWHManualKeterangan() {
    const ketEl = document.getElementById('tt-wh-keterangan');
    if (ketEl) ketEl.value = ketEl.value.toUpperCase();
    ttWhKeteranganManual = true;
    renderPreviewTandaTerima();
}

function terapkanPotonganTujuanPJLTT(rawTujuan) {
    const teks = String(rawTujuan || '').trim().toUpperCase();
    const inputTujuan = document.getElementById('tt-pjl-tujuan');
    const inputAlamat = document.getElementById('tt-pjl-alamat');

    if (teks.includes(' - ')) {
        const idx = teks.indexOf(' - ');
        if (inputTujuan) inputTujuan.value = teks.slice(0, idx).trim();
        const belakang = teks.slice(idx + 3).trim();
        if (inputAlamat && belakang) inputAlamat.value = belakang;
    } else if (teks.includes('-')) {
        const parts = teks.split('-');
        if (inputTujuan) inputTujuan.value = parts[0].trim();
        const belakang = parts.slice(1).join('-').trim();
        if (inputAlamat && belakang) inputAlamat.value = belakang;
    } else if (inputTujuan) {
        inputTujuan.value = teks;
    }
}

function handlePJLTujuanInput() {
    const el = document.getElementById('tt-pjl-tujuan');
    if (el) el.value = el.value.toUpperCase();
    renderPreviewTandaTerima();
}

function handlePJLTujuanPilih() {
    const el = document.getElementById('tt-pjl-tujuan');
    const val = (el?.value || '').trim().toUpperCase();
    if (!val) return;
    terapkanPotonganTujuanPJLTT(val);
    renderPreviewTandaTerima();
}

function handlePJLKodeInput() {
    const el = document.getElementById('tt-pjl-kode');
    if (el) el.value = el.value.toUpperCase();
    renderPreviewTandaTerima();
}

// =========================================================
// MULTI-ITEM WH & PJL
// =========================================================
function tambahItemTTAktif() {
    if (ttTabAktif === 'WH') {
        const berupaEl = document.getElementById('tt-wh-berupa');
        const qtyEl = document.getElementById('tt-wh-qty');
        const ketEl = document.getElementById('tt-wh-keterangan');

        const berupa = (berupaEl?.value || '').trim().toUpperCase();
        const qty = parseInt(qtyEl?.value, 10) || 0;
        const ket = (ketEl?.value || '').trim().toUpperCase();

        if (!berupa || qty <= 0) {
            return notifTT('Isi Berupa/Kode Barang dan QTY terlebih dahulu.');
        }

        ttItemsWH.push({ berupa, qty, keterangan: ket });
        if (berupaEl) berupaEl.value = '';
        if (qtyEl) qtyEl.value = '';
        ttWhKeteranganManual = false;

        renderListItemTT('WH');
        perbaruiKeteranganDariDaftarWHTT();
        renderPreviewTandaTerima();
    } else {
        const kodeEl = document.getElementById('tt-pjl-kode');
        const qtyEl = document.getElementById('tt-pjl-qty');

        const kode = (kodeEl?.value || '').trim().toUpperCase();
        const qty = parseInt(qtyEl?.value, 10) || 0;

        if (!kode || qty <= 0) {
            return notifTT('Isi Kode Barang dan QTY terlebih dahulu.');
        }

        ttItemsPJL.push({ kode, qty });
        if (kodeEl) kodeEl.value = '';
        if (qtyEl) qtyEl.value = '';

        renderListItemTT('PJL');
        renderPreviewTandaTerima();
    }
}

function hapusItemTT(tipe, index) {
    if (tipe === 'WH') {
        ttItemsWH.splice(index, 1);
        renderListItemTT('WH');
        ttWhKeteranganManual = false;
        perbaruiKeteranganDariDaftarWHTT();
    } else {
        ttItemsPJL.splice(index, 1);
        renderListItemTT('PJL');
    }
    renderPreviewTandaTerima();
}

function renderListItemTT(tipe) {
    const isWH = tipe === 'WH';
    const list = isWH ? ttItemsWH : ttItemsPJL;
    const container = document.getElementById(isWH ? 'tt-wh-list-items' : 'tt-pjl-list-items');
    if (!container) return;

    if (!list.length) {
        container.innerHTML = `
            <div class="text-slate-400 italic text-[11px] text-center py-1">
                Belum ada item ditambahkan (bisa klik Tambah Item atau langsung Simpan Data jika 1 item)
            </div>`;
        return;
    }

    container.innerHTML = list.map((it, idx) => {
        const label = isWH ? `${it.berupa} (${it.qty} KRT)` : `${it.kode} (${it.qty})`;
        return `
            <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-orange-50 border border-orange-200 text-xs">
                <span class="font-bold text-slate-800 truncate">${idx + 1}. ${escapeHTMLTT(label)}</span>
                <button type="button" onclick="hapusItemTT('${tipe}', ${idx})"
                    class="w-6 h-6 rounded bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center shrink-0 transition"
                    title="Hapus item">
                    <i class="fa-solid fa-xmark text-xs"></i>
                </button>
            </div>`;
    }).join('');
}

// =========================================================
// LIVE PREVIEW & CETAK
// =========================================================
function renderPreviewTandaTerima() {
    const isWH = ttTabAktif === 'WH';
    const badgeEl = document.getElementById('tt-preview-mode-badge');
    const kepadaPrev = document.getElementById('tt-prev-kepada');
    const alamatPrev = document.getElementById('tt-prev-alamat');
    const dariPrev = document.getElementById('tt-prev-dari');
    const berupaPrev = document.getElementById('tt-prev-berupa');
    const ketPrev = document.getElementById('tt-prev-keterangan');
    const tglPrev = document.getElementById('tt-prev-tanggal');
    const noSuratWrap = document.getElementById('tt-prev-nosurat-wrap');
    const noSuratPrev = document.getElementById('tt-prev-nosurat');

    if (badgeEl) badgeEl.textContent = isWH ? 'MODE: TT_WH' : 'MODE: TT_PJL';

    if (isWH) {
        const kepada = (document.getElementById('tt-wh-kepada')?.value || '').trim().toUpperCase();
        const alamat = (document.getElementById('tt-wh-alamat')?.value || '').trim().toUpperCase();
        const dari = (document.getElementById('tt-wh-dari')?.value || 'PT ULAM TIBA HALIM').trim().toUpperCase();
        const berupaAktif = (document.getElementById('tt-wh-berupa')?.value || '').trim().toUpperCase();
        const qtyAktif = parseInt(document.getElementById('tt-wh-qty')?.value, 10) || 0;
        const ketManual = (document.getElementById('tt-wh-keterangan')?.value || '').trim().toUpperCase();

        const itemsGabung = [...ttItemsWH];
        if (berupaAktif || qtyAktif > 0) {
            itemsGabung.push({ berupa: berupaAktif || '-', qty: qtyAktif });
        }

        const rincianList = itemsGabung.map((it) => `${it.berupa} (${it.qty || 0} KRT)`);
        const ketOtomatis = susunKeteranganBerbarisWHTT(itemsGabung.map((it) => formatKeteranganItemWHTT(it)));

        if (kepadaPrev) kepadaPrev.textContent = kepada || '-';
        if (alamatPrev) alamatPrev.textContent = alamat || '-';
        if (dariPrev) dariPrev.textContent = dari || 'PT ULAM TIBA HALIM';
        if (berupaPrev) berupaPrev.textContent = rincianList.length ? rincianList.join('\n') : '-';
        if (ketPrev) ketPrev.textContent = ketManual || ketOtomatis || '-';
        if (tglPrev) tglPrev.textContent = formatTanggalDDMMYYYYTT(new Date());
        noSuratWrap?.classList.add('hidden');
    } else {
        const tanggal = (document.getElementById('tt-pjl-tanggal')?.value || formatTanggalDDMMYYYYTT(new Date())).trim();
        const tujuan = (document.getElementById('tt-pjl-tujuan')?.value || '').trim().toUpperCase();
        const alamat = (document.getElementById('tt-pjl-alamat')?.value || '').trim().toUpperCase();
        const noSurat = (document.getElementById('tt-pjl-nosurat')?.value || '').trim().toUpperCase();
        const kodeAktif = (document.getElementById('tt-pjl-kode')?.value || '').trim().toUpperCase();
        const qtyAktif = parseInt(document.getElementById('tt-pjl-qty')?.value, 10) || 0;

        const itemsGabung = [...ttItemsPJL];
        if (kodeAktif || qtyAktif > 0) {
            itemsGabung.push({ kode: kodeAktif || '-', qty: qtyAktif });
        }

        const rincianList = itemsGabung.map((it) => `${it.kode} (${it.qty || 0})`);

        if (kepadaPrev) kepadaPrev.textContent = tujuan || '-';
        if (alamatPrev) alamatPrev.textContent = alamat || '-';
        if (dariPrev) dariPrev.textContent = 'PT ULAM TIBA HALIM';
        if (berupaPrev) berupaPrev.textContent = rincianList.length ? rincianList.join('\n') : '-';
        if (ketPrev) ketPrev.textContent = rincianList.length ? rincianList.join(' | ') : '-';
        if (tglPrev) tglPrev.textContent = tanggal;
        if (noSuratWrap) noSuratWrap.classList.toggle('hidden', !noSurat);
        if (noSuratPrev) noSuratPrev.textContent = noSurat || '-';
    }
}

function cetakPreviewTandaTerima() {
    const paper = document.getElementById('tt-preview-paper');
    if (!paper) return;

    const win = window.open('', '_blank', 'width=820,height=650');
    if (!win) {
        window.print();
        return;
    }

    win.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8" />
            <title>Cetak Tanda Terima</title>
            <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body class="p-6 bg-white">
            ${paper.outerHTML}
            <script>
                window.onload = function() {
                    window.print();
                    window.onafterprint = function() { window.close(); };
                };
            <\/script>
        </body>
        </html>
    `);
    win.document.close();
}

// =========================================================
// RESET / MULAI BARU & SIMPAN KE RTDB
// =========================================================
function mulaiBaruTandaTerima() {
    ttItemsWH = [];
    ttItemsPJL = [];
    ttWhKeteranganManual = false;

    renderListItemTT('WH');
    renderListItemTT('PJL');

    const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.value = v;
    };

    setVal('tt-wh-kepada', '');
    setVal('tt-wh-alamat', '');
    setVal('tt-wh-dari', 'PT ULAM TIBA HALIM');
    setVal('tt-wh-berupa', '');
    setVal('tt-wh-qty', '');
    setVal('tt-wh-keterangan', '');

    setVal('tt-pjl-tanggal', formatTanggalDDMMYYYYTT(new Date()));
    setVal('tt-pjl-tujuan', '');
    setVal('tt-pjl-alamat', '');
    setVal('tt-pjl-nosurat', 'DO-HO001-');
    setVal('tt-pjl-kode', '');
    setVal('tt-pjl-qty', '');

    renderPreviewTandaTerima();
}

async function simpanDataTandaTerima() {
    const now = new Date();
    const timestamp = now.getTime();
    const ymd = formatTanggalYYYYMMDDTT(now);
    const btnSimpan = document.getElementById('tt-btn-simpan');

    if (ttTabAktif === 'WH') {
        const kepada = (document.getElementById('tt-wh-kepada')?.value || '').trim().toUpperCase();
        const alamat = (document.getElementById('tt-wh-alamat')?.value || '').trim().toUpperCase();
        const dari = (document.getElementById('tt-wh-dari')?.value || 'PT ULAM TIBA HALIM').trim().toUpperCase();
        const berupaAktif = (document.getElementById('tt-wh-berupa')?.value || '').trim().toUpperCase();
        const qtyAktif = parseInt(document.getElementById('tt-wh-qty')?.value, 10) || 0;
        const ketInput = (document.getElementById('tt-wh-keterangan')?.value || '').trim().toUpperCase();

        const itemsFinal = [...ttItemsWH];
        if (berupaAktif || qtyAktif > 0) {
            itemsFinal.push({
                berupa: berupaAktif || '-',
                qty: qtyAktif,
                keterangan: ketInput
            });
        }

        if (!kepada) {
            return notifTT('Kolom Kepada wajib diisi.');
        }
        if (!itemsFinal.length) {
            return notifTT('Isi minimal 1 item Berupa / QTY.');
        }

        const berupaRingkas = itemsFinal.map((i) => i.berupa).filter(Boolean).join('_') || 'ITEM';
        const recordId = `${ymd}_${sanitasiKeyRTDBTT(kepada)}_${sanitasiKeyRTDBTT(berupaRingkas)}_${timestamp}`;
        const ketBerbaris = susunKeteranganBerbarisWHTT(itemsFinal.map((i) => formatKeteranganItemWHTT(i)));

        const payload = {
            id: recordId,
            tipe: 'TT_WH',
            kepada,
            alamat,
            dari,
            items: itemsFinal,
            keterangan: ketInput || ketBerbaris,
            timestamp
        };

        try {
            if (btnSimpan) btnSimpan.disabled = true;
            const res = await fetch(`${TT_RTDB_BASE}/tanda_terima_history/TT_WH/${recordId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            mulaiBaruTandaTerima();
            notifTT('Data Tanda Terima WH berhasil disimpan.');
            await muatRiwayatTandaTerima();
        } catch (err) {
            console.error('Gagal simpan TT_WH:', err);
            notifTT(`Gagal menyimpan Tanda Terima WH: ${err.message}`);
        } finally {
            if (btnSimpan) btnSimpan.disabled = false;
        }
    } else {
        const tanggal = (document.getElementById('tt-pjl-tanggal')?.value || formatTanggalDDMMYYYYTT(now)).trim();
        const tujuan = (document.getElementById('tt-pjl-tujuan')?.value || '').trim().toUpperCase();
        const alamat = (document.getElementById('tt-pjl-alamat')?.value || '').trim().toUpperCase();
        const noSurat = (document.getElementById('tt-pjl-nosurat')?.value || '').trim().toUpperCase();
        const kodeAktif = (document.getElementById('tt-pjl-kode')?.value || '').trim().toUpperCase();
        const qtyAktif = parseInt(document.getElementById('tt-pjl-qty')?.value, 10) || 0;

        const itemsFinal = [...ttItemsPJL];
        if (kodeAktif || qtyAktif > 0) {
            itemsFinal.push({ kode: kodeAktif || '-', qty: qtyAktif });
        }

        if (!tujuan) {
            return notifTT('Kolom Tujuan wajib diisi.');
        }
        if (!itemsFinal.length) {
            return notifTT('Isi minimal 1 item Kode Barang & QTY.');
        }

        const berupaRingkas = itemsFinal.map((i) => i.kode).filter(Boolean).join('_') || 'PJL';
        const recordId = `${ymd}_${sanitasiKeyRTDBTT(tujuan)}_${sanitasiKeyRTDBTT(berupaRingkas)}_${timestamp}`;

        const payload = {
            id: recordId,
            tipe: 'TT_PJL',
            tanggal,
            kepada: tujuan,
            tujuan,
            alamat,
            no_surat: noSurat,
            items: itemsFinal,
            timestamp
        };

        try {
            if (btnSimpan) btnSimpan.disabled = true;
            const res = await fetch(`${TT_RTDB_BASE}/tanda_terima_history/TT_PJL/${recordId}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);

            mulaiBaruTandaTerima();
            notifTT('Data Tanda Terima PJL berhasil disimpan.');
            await muatRiwayatTandaTerima();
        } catch (err) {
            console.error('Gagal simpan TT_PJL:', err);
            notifTT(`Gagal menyimpan Tanda Terima PJL: ${err.message}`);
        } finally {
            if (btnSimpan) btnSimpan.disabled = false;
        }
    }
}

// =========================================================
// RIWAYAT & MUAT KE FORM/PREVIEW
// =========================================================
function togglePanelRiwayatTT(paksaState) {
    const panel = document.getElementById('tt-panel-riwayat');
    if (!panel) return;
    const akanBuka = typeof paksaState === 'boolean' ? paksaState : panel.classList.contains('hidden');
    panel.classList.toggle('hidden', !akanBuka);
    if (akanBuka) {
        muatRiwayatTandaTerima();
    }
}

async function muatRiwayatTandaTerima() {
    const listEl = document.getElementById('tt-riwayat-list');
    const badgeEl = document.getElementById('tt-badge-jumlah-riwayat');
    const ringkasanEl = document.getElementById('tt-riwayat-ringkasan');

    try {
        const res = await fetch(`${TT_RTDB_BASE}/tanda_terima_history.json`);
        const raw = await res.json();
        const records = [];

        if (raw && typeof raw === 'object') {
            ['TT_WH', 'TT_PJL'].forEach((node) => {
                const sub = raw[node];
                if (sub && typeof sub === 'object') {
                    Object.entries(sub).forEach(([k, val]) => {
                        if (val && typeof val === 'object') {
                            records.push({ ...val, id: val.id || k, tipe: val.tipe || node });
                        }
                    });
                }
            });
        }

        records.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        ttRiwayatCache = records;

        if (badgeEl) badgeEl.textContent = records.length;
        if (ringkasanEl) ringkasanEl.textContent = `Total transaksi: ${records.length}`;
        if (!listEl) return;

        if (!records.length) {
            listEl.innerHTML = `
                <div class="text-center py-8 text-xs font-bold text-slate-400 bg-slate-50 rounded-xl border border-dashed border-orange-200">
                    Belum ada histori tersimpan.
                </div>`;
            return;
        }

        listEl.innerHTML = records.map((rec) => {
            const isWH = rec.tipe === 'TT_WH';
            const badgeCls = isWH ? 'bg-orange-600 text-white' : 'bg-slate-800 text-white';
            const ringkasanItems = Array.isArray(rec.items) && rec.items.length
                ? rec.items.map((it) => isWH ? `${it.berupa} (${it.qty} KRT)` : `${it.kode} (${it.qty})`).join(', ')
                : '-';
            const waktuStr = rec.timestamp ? new Date(Number(rec.timestamp)).toLocaleString('id-ID') : (rec.tanggal || '-');

            return `
                <div class="p-3 rounded-xl bg-slate-50 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div class="min-w-0 space-y-1">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="px-2 py-0.5 rounded text-[10px] font-black ${badgeCls}">${escapeHTMLTT(rec.tipe)}</span>
                            <span class="text-xs font-black text-slate-800 uppercase truncate">${escapeHTMLTT(rec.kepada || rec.tujuan || '-')}</span>
                            <span class="text-[10px] font-bold text-slate-500">(${escapeHTMLTT(rec.alamat || '-')})</span>
                            <span class="text-[10px] font-mono text-slate-400">${escapeHTMLTT(waktuStr)}</span>
                        </div>
                        <div class="text-[11px] font-bold text-slate-700 break-words">${escapeHTMLTT(ringkasanItems)}</div>
                        ${rec.no_surat ? `<div class="text-[10px] font-mono font-bold text-orange-700">No Surat: ${escapeHTMLTT(rec.no_surat)}</div>` : ''}
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                        <button type="button" onclick="muatRecordKePreviewTT('${escapeHTMLTT(rec.id)}')"
                            class="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-[10px] font-black uppercase shadow-sm transition">
                            Pratinjau
                        </button>
                        <button type="button" onclick="hapusRiwayatTT('${escapeHTMLTT(rec.tipe)}', '${escapeHTMLTT(rec.id)}')"
                            class="w-7 h-7 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center transition"
                            title="Hapus riwayat">
                            <i class="fa-solid fa-trash-can text-[11px]"></i>
                        </button>
                    </div>
                </div>`;
        }).join('');
    } catch (err) {
        console.warn('Gagal memuat riwayat Tanda Terima:', err);
        if (listEl) {
            listEl.innerHTML = `<div class="text-center py-6 text-xs font-bold text-rose-500">Gagal memuat histori.</div>`;
        }
    }
}

function muatRecordKePreviewTT(recordId) {
    const rec = ttRiwayatCache.find((r) => r.id === recordId);
    if (!rec) return;

    const isWH = rec.tipe === 'TT_WH';
    gantiTabTT(isWH ? 'WH' : 'PJL');
    togglePanelRiwayatTT(false);

    if (isWH) {
        document.getElementById('tt-wh-kepada').value = rec.kepada || '';
        document.getElementById('tt-wh-alamat').value = rec.alamat || '';
        document.getElementById('tt-wh-dari').value = rec.dari || 'PT ULAM TIBA HALIM';
        ttItemsWH = Array.isArray(rec.items) ? rec.items.map((it) => ({ ...it })) : [];
        ttWhKeteranganManual = Boolean(rec.keterangan);
        document.getElementById('tt-wh-keterangan').value = rec.keterangan || '';
        renderListItemTT('WH');
    } else {
        document.getElementById('tt-pjl-tanggal').value = rec.tanggal || formatTanggalDDMMYYYYTT(new Date());
        document.getElementById('tt-pjl-tujuan').value = rec.tujuan || rec.kepada || '';
        document.getElementById('tt-pjl-alamat').value = rec.alamat || '';
        document.getElementById('tt-pjl-nosurat').value = rec.no_surat || 'DO-HO001-';
        ttItemsPJL = Array.isArray(rec.items) ? rec.items.map((it) => ({ ...it })) : [];
        renderListItemTT('PJL');
    }

    renderPreviewTandaTerima();
}

async function hapusRiwayatTT(tipe, recordId) {
    if (!tipe || !recordId) return;
    if (!confirm('Hapus data riwayat Tanda Terima ini?')) return;

    try {
        const res = await fetch(`${TT_RTDB_BASE}/tanda_terima_history/${encodeURIComponent(tipe)}/${encodeURIComponent(recordId)}.json`, {
            method: 'DELETE'
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        notifTT('Riwayat berhasil dihapus.');
        await muatRiwayatTandaTerima();
    } catch (err) {
        console.error('Gagal menghapus riwayat TT:', err);
        notifTT('Gagal menghapus riwayat.');
    }
}

window.initTandaTerima = function () {
    const tglEl = document.getElementById('tt-label-tanggal-hari-ini');
    if (tglEl) tglEl.textContent = formatTanggalYYYYMMDDTT(new Date()).replace(/_/g, '-');

    const tglPjlEl = document.getElementById('tt-pjl-tanggal');
    if (tglPjlEl && !tglPjlEl.value) {
        tglPjlEl.value = formatTanggalDDMMYYYYTT(new Date());
    }

    renderListItemTT('WH');
    renderListItemTT('PJL');
    muatMasterDataTT();
    muatRiwayatTandaTerima();
    renderPreviewTandaTerima();
};

// Ekspor ke global window
window.bukaSubPageTandaTerima = bukaSubPageTandaTerima;
window.tutupSubPageTandaTerima = tutupSubPageTandaTerima;
window.gantiTabTT = gantiTabTT;
window.handleWHKepadaInput = handleWHKepadaInput;
window.handleWHKepadaPilih = handleWHKepadaPilih;
window.handleWHBerupaInput = handleWHBerupaInput;
window.handleWHBarangPilih = handleWHBarangPilih;
window.handleWHUpdateKeteranganOtomatis = handleWHUpdateKeteranganOtomatis;
window.handleWHManualKeterangan = handleWHManualKeterangan;
window.handlePJLTujuanInput = handlePJLTujuanInput;
window.handlePJLTujuanPilih = handlePJLTujuanPilih;
window.handlePJLKodeInput = handlePJLKodeInput;
window.tambahItemTTAktif = tambahItemTTAktif;
window.hapusItemTT = hapusItemTT;
window.mulaiBaruTandaTerima = mulaiBaruTandaTerima;
window.simpanDataTandaTerima = simpanDataTandaTerima;
window.cetakPreviewTandaTerima = cetakPreviewTandaTerima;
window.togglePanelRiwayatTT = togglePanelRiwayatTT;
window.muatRiwayatTandaTerima = muatRiwayatTandaTerima;
window.muatRecordKePreviewTT = muatRecordKePreviewTT;
window.hapusRiwayatTT = hapusRiwayatTT;