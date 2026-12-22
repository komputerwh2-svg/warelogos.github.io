// --- js/label.js (FIX: 2 LABEL F4 PAS 1 LEMBAR TANPA TERPOTONG & FONT BESAR) ---
window.laItems = [];

function laEscapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function laNotify(msg, title = 'Info') {
    if (typeof window.miuiAlert === 'function') {
        window.miuiAlert(msg, title);
    } else {
        alert(msg);
    }
}

function isiOpsiTahunLabelArsip() {
    const datalist = document.getElementById('la_listTahun');
    if (!datalist) return;

    const tahunSekarang = new Date().getFullYear();
    const mulai = tahunSekarang - 2;
    const akhir = tahunSekarang + 5;

    let optionsHtml = '';
    for (let t = mulai; t <= akhir; t++) {
        optionsHtml += `<option value="${t}"></option>`;
    }
    datalist.innerHTML = optionsHtml;

    const inputTahun = document.getElementById('la_tahun');
    if (inputTahun && !inputTahun.value.trim()) {
        inputTahun.value = String(tahunSekarang);
    }
}

window.initLabelArsip = function() {
    isiOpsiTahunLabelArsip();
    const elCopy = document.getElementById('la_jumlahCopy');
    if (elCopy && (!elCopy.value || Number(elCopy.value) === 1) && window.laItems.length === 0) {
        elCopy.value = '2';
    }
    renderDaftarItemLA();
    renderPreviewLabelArsip();
};

window.tambahItemLabelArsip = function() {
    const input = document.getElementById('la_inputItem');
    if (!input) return;

    const val = input.value.trim();
    if (!val) {
        laNotify('Masukkan nama jenis dokumen arsip terlebih dahulu.', 'Validasi');
        input.focus();
        return;
    }

    window.laItems.push(val);
    input.value = '';
    input.focus();

    renderDaftarItemLA();
    renderPreviewLabelArsip();
};

window.tambahPresetItemLA = function(namaDokumen) {
    if (!namaDokumen) return;
    window.laItems.push(namaDokumen);
    renderDaftarItemLA();
    renderPreviewLabelArsip();
};

window.hapusItemLabelArsip = function(index) {
    if (index < 0 || index >= window.laItems.length) return;
    window.laItems.splice(index, 1);
    renderDaftarItemLA();
    renderPreviewLabelArsip();
};

function renderDaftarItemLA() {
    const box = document.getElementById('la_daftarItemBox');
    const badge = document.getElementById('la_countItem');
    if (badge) {
        badge.innerText = `${window.laItems.length} item`;
    }
    if (!box) return;

    if (!window.laItems.length) {
        box.innerHTML = `<div class="text-[11px] text-slate-400 italic py-2 text-center border border-dashed border-orange-200 rounded-lg bg-white">Belum ada dokumen ditambahkan.</div>`;
        return;
    }

    box.innerHTML = window.laItems.map((item, idx) => `
        <div class="flex items-center justify-between bg-white border border-orange-200 rounded-lg px-2.5 py-1.5 text-xs">
            <span class="font-bold text-slate-700 truncate pr-2">
                <strong class="text-orange-600 mr-1">${idx + 1}.</strong>${laEscapeHtml(item)}
            </span>
            <button type="button" onclick="hapusItemLabelArsip(${idx})" class="text-red-500 hover:text-red-700 px-1.5 py-0.5 rounded" title="Hapus">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </div>
    `).join('');
}

window.resetFormLabelArsip = function() {
    const setVal = (id, v) => {
        const el = document.getElementById(id);
        if (el) el.value = v;
    };

    const tahunSekarang = String(new Date().getFullYear());
    setVal('la_unit', 'WH-2');
    setVal('la_bulan', '');
    setVal('la_tahun', tahunSekarang);
    setVal('la_judul', 'ARSIP');
    setVal('la_inputItem', '');
    setVal('la_jumlahCopy', '2');
    setVal('la_catatan', '');

    window.laItems = [];
    renderDaftarItemLA();
    renderPreviewLabelArsip();
};

function buatKartuLabelHtml(data, isPrintHalfPage = false) {
    const unit = laEscapeHtml(data.unit || 'WH-2');
    const bulan = laEscapeHtml(data.bulan || '');
    const tahun = laEscapeHtml(data.tahun || '');
    const judul = laEscapeHtml((data.judul || 'ARSIP').toUpperCase());
    const catatan = laEscapeHtml(data.catatan || '');
    const periodeGabungan = [bulan, tahun].filter(Boolean).join(' ').trim();

    const itemCount = data.items.length;
    const itemTextSize = isPrintHalfPage
        ? (itemCount >= 6 ? 'text-[18px]' : itemCount >= 4 ? 'text-[21px]' : 'text-[24px]')
        : (itemCount >= 5 ? 'text-lg sm:text-xl' : 'text-xl sm:text-2xl');

    const sectionDokumenHtml = itemCount
        ? `
        <div class="${itemTextSize} px-2 my-auto flex-1 flex flex-col justify-center">
            <ul class="${itemCount >= 6 ? 'space-y-0.5' : 'space-y-1.5'}">
                ${data.items.map((doc) => `
                    <li class="flex items-start gap-2.5 text-left leading-tight">
                        <span class="font-black text-black select-none shrink-0">▪</span>
                        <span class="font-black text-black tracking-tight break-words">${laEscapeHtml(doc)}</span>
                    </li>
                `).join('')}
            </ul>
        </div>`
        : `<div class="flex-1 flex items-center justify-center">
            <div class="w-full border-t-[3px] border-black/20"></div>
        </div>`;

    const containerStyle = isPrintHalfPage
        ? 'w-full h-[138mm] box-border bg-white border-[4px] border-black rounded-sm px-5 py-3 text-black font-sans flex flex-col justify-between overflow-hidden'
        : 'w-full max-w-[560px] min-h-[290px] bg-white border-[4px] border-black rounded-md p-5 shadow-md text-black font-sans flex flex-col justify-between';

    return `
    <div class="la-print-sheet ${containerStyle}">
        <!-- Baris Atas: Unit / Gudang & Periode Kontras Tinggi -->
        <div class="flex items-center justify-between gap-3 bg-black text-white px-4 py-1.5 rounded-sm shrink-0">
            <div class="font-black tracking-wider ${isPrintHalfPage ? 'text-2xl' : 'text-2xl'} leading-none">
                ${unit}
            </div>
            <div class="font-black tracking-wide ${isPrintHalfPage ? 'text-sm' : 'text-sm'} uppercase truncate">
                ${periodeGabungan || ''}
            </div>
        </div>

        <!-- Judul Utama & Periode Besar -->
        <div class="text-center border-b-[3.5px] border-black py-2 shrink-0">
            <div class="font-black tracking-widest uppercase ${isPrintHalfPage ? 'text-[64px]' : 'text-6xl'} leading-none text-black">
                ${judul}
            </div>
            <div class="font-black ${isPrintHalfPage ? 'text-[34px] mt-1.5' : 'text-3xl mt-2'} text-black tracking-wide leading-tight">
                ${periodeGabungan || '-'}
            </div>
        </div>

        <!-- Daftar Isi Dokumen -->
        ${sectionDokumenHtml}

        ${catatan ? `
        <div class="pt-1.5 border-t-2 border-dashed border-black flex items-center justify-between text-xs font-black uppercase tracking-wide shrink-0">
            <span class="truncate pr-2">CATATAN: ${catatan}</span>
            <span class="shrink-0">${unit}</span>
        </div>` : ''}
    </div>`;
}

function ambilDataFormLabelArsip() {
    const getVal = (id) => (document.getElementById(id)?.value || '').trim();
    return {
        unit: getVal('la_unit'),
        bulan: getVal('la_bulan'),
        tahun: getVal('la_tahun'),
        judul: getVal('la_judul'),
        catatan: getVal('la_catatan'),
        jumlahCopy: Math.max(1, Math.min(20, parseInt(getVal('la_jumlahCopy') || '2', 10) || 2)),
        items: [...window.laItems]
    };
}

window.renderPreviewLabelArsip = function() {
    const container = document.getElementById('la_areaPratinjau');
    if (!container) return;

    const data = ambilDataFormLabelArsip();

    const headerBadge = document.getElementById('la_badgePeriodeHeader');
    if (headerBadge) {
        const labelPeriode = [data.unit, data.bulan, data.tahun].filter(Boolean).join(' • ');
        headerBadge.innerText = labelPeriode ? `— ${labelPeriode}` : '';
    }

    const satuLabelPreview = buatKartuLabelHtml(data, false);
    container.innerHTML = Array.from({ length: data.jumlahCopy }, () => satuLabelPreview).join('');
};

function susunHalamanCetakDuaLabel(data) {
    const total = data.jumlahCopy;
    let pagesHtml = '';

    for (let i = 0; i < total; i += 2) {
        const labelAtas = buatKartuLabelHtml(data, true);
        const adaLabelBawah = (i + 1) < total;
        const labelBawah = adaLabelBawah ? buatKartuLabelHtml(data, true) : '';

        pagesHtml += `
        <div class="la-page">
            <div class="la-slot">${labelAtas}</div>
            <div class="la-cut-line"><span>✂ POTONG DI SINI (F4) ✂</span></div>
            <div class="la-slot">${labelBawah}</div>
        </div>`;
    }

    return pagesHtml;
}

window.cetakLabelArsip = function() {
    renderPreviewLabelArsip();
    const data = ambilDataFormLabelArsip();
    const halamanHtml = susunHalamanCetakDuaLabel(data);

    const printWin = window.open('', '_blank', 'width=850,height=700');
    if (!printWin) {
        laNotify('Izinkan pop-up browser agar jendela cetak label arsip terbuka.', 'Info Cetak');
        return;
    }

    printWin.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <title>Cetak Label Arsip (F4)</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <style>
                @page {
                    size: 215mm 330mm portrait;
                    margin: 8mm;
                }
                * {
                    box-sizing: border-box;
                }
                body {
                    background: #e2e8f0;
                    margin: 0;
                    padding: 0;
                    font-family: Arial, Helvetica, sans-serif;
                }
                .la-page {
                    width: 199mm;
                    height: 304mm;
                    margin: 0 auto;
                    background: #ffffff;
                    display: flex;
                    flex-direction: column;
                    justify-content: space-between;
                    overflow: hidden;
                    page-break-after: always;
                    break-after: page;
                }
                .la-page:last-child {
                    page-break-after: auto;
                    break-after: auto;
                }
                .la-slot {
                    height: 138mm;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                }
                .la-cut-line {
                    height: 10mm;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    border-top: 1.5px dashed #64748b;
                    border-bottom: 1.5px dashed #64748b;
                    font-size: 9px;
                    font-weight: 700;
                    letter-spacing: 2px;
                    color: #475569;
                    margin: 2mm 0;
                }
                .la-print-sheet {
                    box-shadow: none !important;
                }
                @media print {
                    body {
                        background: #ffffff;
                    }
                    .la-page {
                        width: 100%;
                        height: 304mm;
                        margin: 0;
                    }
                }
            </style>
        </head>
        <body>
            ${halamanHtml}
            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                        window.close();
                    }, 250);
                };
            <\/script>
        </body>
        </html>
    `);
    printWin.document.close();
};