// --- MODUL SUB-PAGE LANGSIR (ALUR SEDERHANA: DRAFT -> SIMPAN FINAL = 1 PART -> PINDAH SISA) ---

let langsirCacheData = {};        // Data yang sedang tampil / di-draft sebelum final simpan
let adaDraftBelumDisimpan = false; // True saat hasil import baru masuk dan belum klik "Simpan Final"
let riwayatUndoLangsir = [];        // Stack undo penghapusan kartu atau rak

function getTanggalIsoHariIni() {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

function isoKeIdLangsir(isoDate) {
    const clean = String(isoDate || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return '';
    return `langsir_${clean.replace(/-/g, '_')}`;
}

function idLangsirKeIso(idArsip) {
    const m = String(idArsip || '').match(/^langsir_(\d{4})_(\d{2})_(\d{2})$/);
    return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}

function getIdLangsirTerpilih() {
    const inputEl = document.getElementById('inputTanggalLangsirAktif');
    if (inputEl && inputEl.value) {
        return isoKeIdLangsir(inputEl.value);
    }
    if (window.currentActiveArsipId) return window.currentActiveArsipId;
    return isoKeIdLangsir(getTanggalIsoHariIni());
}

function sinkronkanInputTanggal(idArsip) {
    const iso = idLangsirKeIso(idArsip) || getTanggalIsoHariIni();
    const inputEl = document.getElementById('inputTanggalLangsirAktif');
    if (inputEl) inputEl.value = iso;
}

window.initLangsir = function() {
    sinkronkanInputTanggal(window.currentActiveArsipId || isoKeIdLangsir(getTanggalIsoHariIni()));
    perbaruiLabelPartBerikutnya();
    renderPreviewLangsir();
};

window.openSubpageLangsir = async function() {
    const subpage = document.getElementById('subpageLangsir');
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        subpage.classList.add('translate-x-0');
    }
    sinkronkanInputTanggal(window.currentActiveArsipId || isoKeIdLangsir(getTanggalIsoHariIni()));
    await perbaruiLabelPartBerikutnya();
    renderPreviewLangsir();
};

window.tutupSubPageLangsir = function() {
    const subpage = document.getElementById('subpageLangsir');
    if (subpage) {
        subpage.classList.remove('translate-x-0');
        subpage.classList.add('translate-x-full');
    }
};

window.bersihkanTampilanLangsir = async function() {
    langsirCacheData = {};
    window.currentLangsirData = {};
    window.currentActiveArsipId = null;
    adaDraftBelumDisimpan = false;
    riwayatUndoLangsir = [];

    updateBadgeUndoLangsir();
    sinkronkanInputTanggal(isoKeIdLangsir(getTanggalIsoHariIni()));
    await perbaruiLabelPartBerikutnya();
    renderPreviewLangsir();
};

window.onGantiInputTanggalLangsir = async function(isoVal) {
    if (!isoVal) return;
    window.currentActiveArsipId = isoKeIdLangsir(isoVal);
    await perbaruiLabelPartBerikutnya();
};

// Hitung nomor part berikutnya berdasarkan data yang SUDAH tersimpan di RTDB pada tanggal tersebut
async function hitungPartBerikutnyaDariDB(idArsip) {
    let maxSessionDiDb = 0;
    if (idArsip && typeof firebase !== 'undefined' && firebase.database) {
        try {
            const snap = await firebase.database().ref(`data_langsir/${idArsip}`).once('value');
            if (snap.exists()) {
                maxSessionDiDb = 1;
                const val = snap.val() || {};
                Object.values(val).forEach(it => {
                    const s = Number(it?.upload_session || 1);
                    if (s > maxSessionDiDb) maxSessionDiDb = s;
                });
            }
        } catch (err) {
            console.warn('Gagal memeriksa part di RTDB:', err);
        }
    }
    return maxSessionDiDb + 1;
}

async function perbaruiLabelPartBerikutnya() {
    const badgeEl = document.getElementById('badgePartBerikutnyaLangsir');
    const idArsip = getIdLangsirTerpilih();
    const partNext = await hitungPartBerikutnyaDariDB(idArsip);

    if (badgeEl) {
        badgeEl.textContent = adaDraftBelumDisimpan
            ? `Draft -> Akan Simpan P_${partNext}`
            : `Simpan Berikutnya: P_${partNext}`;
    }

    const statusEl = document.getElementById('teksStatusLangsir');
    if (statusEl) {
        if (adaDraftBelumDisimpan) {
            statusEl.innerHTML = `<strong>Draft siap disimpan:</strong> Semua file yang baru diimpor digabung sebagai <strong>1 batch (P_${partNext})</strong>. Klik <strong>2. Simpan Final</strong> untuk menyimpan ke database.`;
        } else {
            statusEl.innerHTML = `<strong>Alur mudah:</strong> Klik <strong>1. Import File</strong> (boleh pilih banyak file sekaligus), cek daftar di bawah, lalu klik <strong>2. Simpan Final</strong> agar tercatat sebagai <strong>P_${partNext}</strong>.`;
        }
    }
}

// Cache master_barang untuk filter utuhan langsir
window._cacheMasterBarangLangsir = window._cacheMasterBarangLangsir || null;
window._mapQtyUtuhanMasterBarang = window._mapQtyUtuhanMasterBarang || {};

function ambilRefMasterBarangLangsir() {
    if (typeof firebase === 'undefined') return null;

    if (window.bankDataDb && typeof window.bankDataDb.ref === 'function') {
        return window.bankDataDb.ref('master_barang');
    }

    if (typeof firebase.app === 'function') {
        try {
            const bankApp = firebase.app('bankData');
            if (bankApp && typeof bankApp.database === 'function') {
                return bankApp.database().ref('master_barang');
            }
        } catch (e) {}
    }

    if (typeof firebase.database === 'function') {
        try {
            return firebase.database('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app').ref('master_barang');
        } catch (e) {
            return firebase.database().ref('master_barang');
        }
    }

    return null;
}

async function muatMasterBarangLangsir(forceRefresh = false) {
    if (!forceRefresh && window._cacheMasterBarangLangsir && Object.keys(window._mapQtyUtuhanMasterBarang).length > 0) {
        return window._mapQtyUtuhanMasterBarang;
    }

    const mapQty = {};
    try {
        const refMaster = ambilRefMasterBarangLangsir();
        if (refMaster) {
            const snap = await refMaster.once('value');
            if (snap.exists()) {
                const raw = snap.val() || {};
                window._cacheMasterBarangLangsir = raw;

                Object.entries(raw).forEach(([key, item]) => {
                    if (!item || typeof item !== 'object') return;
                    const kodeBrg = String(item.KODE_BARANG || item.kode_barang || item.KODE || key || '')
                        .trim()
                        .toUpperCase();
                    const qtyUtuhan = Number(item.QTY ?? item.qty ?? 0);
                    if (kodeBrg && qtyUtuhan > 0) {
                        mapQty[kodeBrg] = qtyUtuhan;
                    }
                });
            }
        }
    } catch (err) {
        console.warn('Gagal memuat master_barang untuk filter utuhan langsir:', err);
    }

    window._mapQtyUtuhanMasterBarang = mapQty;
    return mapQty;
}

function getQtyUtuhanMasterBarang(kodeBarang) {
    const kode = String(kodeBarang || '').trim().toUpperCase();
    if (!kode) return 0;
    const mapQty = window._mapQtyUtuhanMasterBarang || {};
    return Number(mapQty[kode] || 0);
}

// 1. IMPORT FILE -> Masuk ke DRAFT SEMENTARA (belum menaikkan nomor part sampai final simpan)
window.handleFileImportLangsir = async function(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    // Jika sebelumnya sedang menampilkan arsip tersimpan (bukan draft), bersihkan layar dulu agar tidak tercampur
    if (!adaDraftBelumDisimpan && Object.keys(langsirCacheData).length > 0) {
        langsirCacheData = {};
    }

    await muatMasterBarangLangsir();

    let loadedCount = 0;
    let adaItemValid = false;
    let jumlahBeceranDibuang = 0;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
            const data = await readFileAsArrayBufferLangsir(file);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

            jsonData.forEach(row => {
                const kodeLokasi = String(row.KODE_LOKASI || row.LOKASI || '').trim();
                const kodeBarang = String(row.KODE || row.KODE_BARANG || '').trim().toUpperCase();
                const namaRasa   = String(row.NAMA || row.NAMA_BARANG || 'PRODUK').trim();
                const stok       = Number(row.STOK || row.IN || 0);
                const expdate    = String(row.EXPDATE || '').trim();
                const barcode    = String(row.BARCODE || '').trim();
                const kodePallet = String(row.KODE_PALLET || '').trim();

                if (!kodeBarang) return;

                const qtyUtuhanMaster = getQtyUtuhanMasterBarang(kodeBarang);
                if (qtyUtuhanMaster > 0 && stok < qtyUtuhanMaster) {
                    jumlahBeceranDibuang++;
                    return;
                }

                adaItemValid = true;

                // Kunci draft sementara per kode barang (belum diberi label part final sampai klik Simpan Final)
                const groupKey = `DRAFT__${kodeBarang}`;

                if (!langsirCacheData[groupKey]) {
                    langsirCacheData[groupKey] = {
                        kodeBarang: kodeBarang,
                        namaRasa: namaRasa,
                        isDraft: true,
                        items: []
                    };
                }

                langsirCacheData[groupKey].items.push({
                    KODE_LOKASI: kodeLokasi,
                    KODE: kodeBarang,
                    NAMA_BARANG: namaRasa,
                    STOK: stok,
                    EXPDATE: expdate,
                    BARCODE: barcode,
                    KODE_PALLET: kodePallet
                });
            });

            loadedCount++;
        } catch (err) {
            console.error(`Gagal membaca file ${file.name}:`, err);
        }
    }

    event.target.value = '';

    if (loadedCount > 0 && adaItemValid) {
        adaDraftBelumDisimpan = true;
        await perbaruiLabelPartBerikutnya();
        renderPreviewLangsir();
        if (typeof miuiAlert === 'function') {
            const infoBeceran = jumlahBeceranDibuang > 0
                ? ` (${jumlahBeceranDibuang} baris beceran otomatis dibuang)`
                : '';
            miuiAlert(`${loadedCount} file dimuat ke draft${infoBeceran}. Klik "2. Simpan Final" untuk menetapkan nomor part dan menyimpan ke database.`);
        }
    } else if (typeof miuiAlert === 'function') {
        miuiAlert(
            jumlahBeceranDibuang > 0
                ? `Semua baris (${jumlahBeceranDibuang} baris) terdeteksi beceran dan tidak ada data utuhan yang masuk.`
                : "Tidak ada data valid yang berhasil dibaca."
        );
    }
};

function readFileAsArrayBufferLangsir(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target.result);
        reader.onerror = e => reject(e);
        reader.readAsArrayBuffer(file);
    });
}

// 2. SIMPAN FINAL KE RTDB -> Menetapkan 1 nomor part (P_1, P_2, dst.) saat final simpan
window.simpanFinalLangsirKeDB = async function() {
    if (!adaDraftBelumDisimpan) {
        if (typeof miuiAlert === 'function') {
            miuiAlert("Belum ada data draft baru untuk disimpan. Klik '1. Import File' terlebih dahulu.");
        }
        return;
    }

    const keys = Object.keys(langsirCacheData).filter(k => {
        const grp = langsirCacheData[k];
        return grp && Array.isArray(grp.items) && grp.items.length > 0;
    });

    if (keys.length === 0) {
        if (typeof miuiAlert === 'function') miuiAlert("Tidak ada item valid untuk disimpan!");
        return;
    }

    const idArsip = getIdLangsirTerpilih();
    if (!idArsip) {
        if (typeof miuiAlert === 'function') miuiAlert("Pilih tanggal terlebih dahulu!");
        return;
    }

    try {
        const dbRef = firebase.database().ref(`data_langsir/${idArsip}`);
        const snapshot = await dbRef.once('value');
        const existingData = snapshot.exists() ? (snapshot.val() || {}) : {};

        // Hitung nomor part baru berdasarkan part tertinggi yang sudah tersimpan di RTDB pada tanggal ini
        let maxSessionDiDb = 0;
        if (snapshot.exists()) {
            maxSessionDiDb = 1;
            Object.values(existingData).forEach(it => {
                const s = Number(it?.upload_session || 1);
                if (s > maxSessionDiDb) maxSessionDiDb = s;
            });
        }
        const partFinal = maxSessionDiDb + 1;

        const payloadGabungan = { ...existingData };

        keys.forEach((groupKey, gIdx) => {
            const groupData = langsirCacheData[groupKey];
            const kodeBrg = String(groupData.kodeBarang || groupKey).replace(/^DRAFT__/, '').trim().toUpperCase();
            const namaBarangGroup = groupData.namaRasa || kodeBrg;

            groupData.items.forEach((item, idx) => {
                const cleanRak = String(item.KODE_LOKASI || 'NORAK')
                    .trim()
                    .replace(/[\s\/\\#$\[\]\.]/g, '_')
                    .toUpperCase();

                const nodeKey = `${kodeBrg}_${cleanRak}_P${partFinal}_${Date.now()}_${gIdx}_${idx}`;
                payloadGabungan[nodeKey] = {
                    KODE_LOKASI: item.KODE_LOKASI,
                    KODE: kodeBrg,
                    NAMA_BARANG: item.NAMA_BARANG || namaBarangGroup,
                    STOK: Number(item.STOK || 0),
                    EXPDATE: item.EXPDATE,
                    BARCODE: item.BARCODE,
                    KODE_PALLET: item.KODE_PALLET,
                    upload_session: partFinal
                };
            });
        });

        await dbRef.set(payloadGabungan);

        adaDraftBelumDisimpan = false;
        riwayatUndoLangsir = [];
        updateBadgeUndoLangsir();
        window.currentActiveArsipId = idArsip;

        if (typeof miuiAlert === 'function') {
            miuiAlert(`Berhasil disimpan sebagai Part ${partFinal} (P_${partFinal}) pada tanggal ${idLangsirKeIso(idArsip)}!`);
        }

        await window.pilihArsipLangsir(idArsip);
    } catch (err) {
        console.error("Gagal simpan final ke RTDB:", err);
        if (typeof miuiAlert === 'function') miuiAlert("Gagal menyimpan data langsir ke database.");
    }
};


let modeArsipSedangDiedit = false; // True saat arsip dimuat dan diedit/dihapus tanpa import baru

function sinkronkanStatusTombolSimpanUpdate() {
    const btnSimpan = document.getElementById('btnSimpanFinalLangsir');
    const btnUpdate = document.getElementById('btnUpdateArsipLangsir');
    const punyaData = Object.keys(langsirCacheData).some(k => Array.isArray(langsirCacheData[k]?.items) && langsirCacheData[k].items.length > 0);
    const adaArsipAktif = Boolean(window.currentActiveArsipId);

    if (btnUpdate) {
        const tampilkanUpdate = adaArsipAktif && punyaData && !adaDraftBelumDisimpan && modeArsipSedangDiedit;
        btnUpdate.classList.toggle('hidden', !tampilkanUpdate);
        btnUpdate.classList.toggle('flex', tampilkanUpdate);
    }

    if (btnSimpan) {
        const kunciSimpanBaru = adaArsipAktif && !adaDraftBelumDisimpan && modeArsipSedangDiedit;
        btnSimpan.disabled = kunciSimpanBaru;
        btnSimpan.classList.toggle('opacity-45', kunciSimpanBaru);
        btnSimpan.classList.toggle('pointer-events-none', kunciSimpanBaru);
    }
}

window.updateArsipLangsirAktif = async function() {
    const idArsip = window.currentActiveArsipId || getIdLangsirTerpilih();
    if (!idArsip) {
        if (typeof miuiAlert === 'function') miuiAlert("Tidak ada arsip aktif yang sedang diedit.");
        return;
    }

    const keys = Object.keys(langsirCacheData).filter(k => {
        const grp = langsirCacheData[k];
        return grp && Array.isArray(grp.items) && grp.items.length > 0;
    });

    const jalankanUpdate = async () => {
        try {
            const payloadUpdate = {};

            keys.forEach((groupKey, gIdx) => {
                const groupData = langsirCacheData[groupKey];
                const matchKey = String(groupKey).match(/_(?:P|S)(\d+)$/i);
                const partNum = Number(
                    groupData.uploadSession ??
                    groupData.upload_session ??
                    groupData.items[0]?.upload_session ??
                    (matchKey ? matchKey[1] : 1)
                ) || 1;

                const kodeBrg = String(groupData.kodeBarang || groupKey)
                    .replace(/^DRAFT__/, '')
                    .replace(/_(?:P|S)\d+$/i, '')
                    .trim()
                    .toUpperCase();
                const namaBarangGroup = groupData.namaRasa || kodeBrg;

                groupData.items.forEach((item, idx) => {
                    const cleanRak = String(item.KODE_LOKASI || 'NORAK')
                        .trim()
                        .replace(/[\s\/\\#$\[\]\.]/g, '_')
                        .toUpperCase();

                    const nodeKey = `${kodeBrg}_${cleanRak}_P${partNum}_${gIdx}_${idx}`;
                    payloadUpdate[nodeKey] = {
                        KODE_LOKASI: item.KODE_LOKASI,
                        KODE: kodeBrg,
                        NAMA_BARANG: item.NAMA_BARANG || namaBarangGroup,
                        STOK: Number(item.STOK || 0),
                        EXPDATE: item.EXPDATE,
                        BARCODE: item.BARCODE,
                        KODE_PALLET: item.KODE_PALLET,
                        upload_session: partNum
                    };
                });
            });

            await firebase.database().ref(`data_langsir/${idArsip}`).set(payloadUpdate);

            modeArsipSedangDiedit = false;
            riwayatUndoLangsir = [];
            updateBadgeUndoLangsir();
            sinkronkanStatusTombolSimpanUpdate();

            if (typeof miuiAlert === 'function') {
                miuiAlert(`Arsip ${idLangsirKeIso(idArsip) || idArsip} berhasil diperbarui sesuai tampilan saat ini!`);
            }

            await window.pilihArsipLangsir(idArsip);
        } catch (err) {
            console.error("Gagal mengupdate arsip langsir:", err);
            if (typeof miuiAlert === 'function') miuiAlert("Gagal mengupdate arsip ke database.");
        }
    };

    const labelTgl = idLangsirKeIso(idArsip) || idArsip;
    const pesan = `Perbarui/timpa isi arsip tanggal ${labelTgl} dengan data yang tampil di layar saat ini?`;

    if (typeof miuiConfirm === 'function') {
        miuiConfirm(pesan, jalankanUpdate);
    } else if (confirm(pesan)) {
        await jalankanUpdate();
    }
};

// Render Kartu Preview
window.renderPreviewLangsir = function() {
    const container = document.getElementById('containerKartuLangsir');
    if (!container) return;

    const keys = Object.keys(langsirCacheData);
    let totalKartu = 0;
    let totalRak = 0;
    let totalKrt = 0;

    if (keys.length === 0) {
        const ringkasanEl = document.getElementById('infoRingkasanLangsir');
        if (ringkasanEl) ringkasanEl.textContent = "0 Kartu • 0 Rak • 0 Krt";

        container.innerHTML = `
            <div class="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-2xl shadow-sm border border-dashed border-slate-200">
                <div class="w-16 h-16 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center text-2xl mb-3 shadow-inner">
                    <i class="fa-solid fa-box-open"></i>
                </div>
                <p class="text-slate-600 font-bold text-sm">Belum ada data langsir ditampilkan.</p>
                <p class="text-slate-400 text-xs mt-1">Klik <strong>"1. Import File"</strong> untuk memuat Excel WMS, atau buka <strong>"Arsip"</strong> untuk memuat data tersimpan.</p>
            </div>
        `;
        return;
    }

    let html = '';
    keys.forEach(groupKey => {
        const group = langsirCacheData[groupKey];
        if (!group || !Array.isArray(group.items) || group.items.length === 0) return;

        const items = group.items;
        items.sort((a, b) => {
            const qtyA = Number(a.STOK || 0);
            const qtyB = Number(b.STOK || 0);
            if (qtyA !== qtyB) return qtyA - qtyB;
            return parseTanggalCustomLangsir(a.EXPDATE) - parseTanggalCustomLangsir(b.EXPDATE);
        });

        const sumKrtKartu = items.reduce((sum, it) => sum + Number(it.STOK || 0), 0);
        totalKartu += 1;
        totalRak += items.length;
        totalKrt += sumKrtKartu;

        const kodeTampil = group.kodeBarang || String(groupKey).replace(/^DRAFT__/, '').replace(/_(?:P|S)\d+$/i, '');
        const sessionNum = Number(group.uploadSession || group.upload_session || 0);
        const badgeLabel = adaDraftBelumDisimpan || group.isDraft
            ? `DRAFT (BELUM SIMPAN)`
            : `P_${sessionNum > 0 ? sessionNum : 1}`;

        html += `
            <div class="bg-white rounded-2xl shadow-sm border border-orange-200 flex flex-col overflow-hidden">
                <div class="bg-gradient-to-r from-orange-500 to-amber-500 px-4 py-3 text-white flex justify-between items-center gap-2">
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5 flex-wrap">
                            <h3 class="font-bold text-sm tracking-wide">${kodeTampil}</h3>
                            <span class="bg-black/25 text-amber-100 text-[10px] font-black px-1.5 py-0.5 rounded uppercase">${badgeLabel}</span>
                        </div>
                        <p class="text-[11px] text-orange-100 truncate">${group.namaRasa || '-'}</p>
                    </div>

                    <div class="flex items-center space-x-2 shrink-0">
                        <span class="bg-black/20 text-white text-[11px] font-black px-2.5 py-1 rounded-full">
                            ${sumKrtKartu.toLocaleString('id-ID')} KRT / ${items.length} RAK
                        </span>
                        <button onclick="hapusKartuLangsir('${groupKey}')" class="w-7 h-7 bg-red-600 hover:bg-red-700 text-white rounded-lg flex items-center justify-center transition shadow-sm" title="Hapus kartu ${kodeTampil}">
                            <i class="fa-solid fa-trash-can text-xs"></i>
                        </button>
                    </div>
                </div>

                <div id="scroll_container_${groupKey}" class="p-3 flex-1 overflow-y-auto max-h-[300px] divide-y divide-slate-100 miui-custom-scroll">
        `;

        items.forEach((item, index) => {
            html += `
                <div class="py-2 px-1 flex items-center justify-between text-xs hover:bg-slate-50 transition rounded-xl">
                    <div class="grid grid-cols-3 gap-2 flex-1 mr-2">
                        <div class="bg-slate-100 border border-slate-200 rounded-lg py-1.5 px-2 text-center font-black text-slate-800 truncate">
                            ${item.KODE_LOKASI || '-'}
                        </div>
                        <div class="bg-orange-50 border border-orange-200 rounded-lg py-1.5 px-2 text-center font-bold text-orange-600 truncate">
                            ${Number(item.STOK || 0)} Krt
                        </div>
                        <div class="bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-2 text-center font-medium text-slate-600 truncate">
                            ${formatTampilExpdate(item.EXPDATE)}
                        </div>
                    </div>
                    <button onclick="hapusItemLangsir('${groupKey}', ${index})" class="w-8 h-8 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl flex items-center justify-center transition shadow-sm flex-shrink-0" title="Hapus baris ini">
                        <i class="fa-solid fa-trash-can text-xs"></i>
                    </button>
                </div>
            `;
        });

        html += `
                </div>
            </div>
        `;
    });

    const ringkasanEl = document.getElementById('infoRingkasanLangsir');
    if (ringkasanEl) {
        ringkasanEl.textContent = `${totalKartu} Kartu • ${totalRak} Rak • ${totalKrt.toLocaleString('id-ID')} Krt`;
    }

    container.innerHTML = html;
};

function parseTanggalCustomLangsir(tglStr) {
    if (!tglStr || typeof tglStr !== 'string') return 8640000000000;
    const parts = tglStr.trim().split('/');
    if (parts.length !== 3) return 8640000000000;
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10) - 1;
    const y = parseInt(parts[2], 10);
    const dateObj = new Date(y, m, d);
    return isNaN(dateObj.getTime()) ? 8640000000000 : dateObj.getTime();
}

function formatTampilExpdate(tgl) {
    if (!tgl) return '-';
    const tglStr = String(tgl).trim();
    if (!isNaN(tglStr) && !tglStr.includes('/') && !tglStr.includes('-')) {
        const excelEpoch = new Date(1899, 11, 30);
        const dateObj = new Date(excelEpoch.getTime() + (Number(tglStr) * 86400000));
        if (!isNaN(dateObj.getTime())) {
            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = dateObj.getFullYear();
            return `${day}-${month}-${year}`;
        }
    }
    return tglStr;
}

// Hapus & Undo Sederhana
function updateBadgeUndoLangsir() {
    const jml = riwayatUndoLangsir.length;
    const btn = document.getElementById('btnUndoTerakhirLangsir');
    const badge = document.getElementById('badgeUndoLangsir');
    if (btn) btn.disabled = jml === 0;
    if (badge) {
        badge.textContent = String(jml);
        badge.classList.toggle('hidden', jml === 0);
    }
}

window.hapusKartuLangsir = function(groupKey) {
    if (!langsirCacheData[groupKey]) return;
    riwayatUndoLangsir.push({
        type: 'KARTU',
        groupKey,
        groupData: {
            ...langsirCacheData[groupKey],
            items: (langsirCacheData[groupKey].items || []).map(it => ({ ...it }))
        }
    });
    delete langsirCacheData[groupKey];

    if (!adaDraftBelumDisimpan && window.currentActiveArsipId) {
        modeArsipSedangDiedit = true;
    }

    updateBadgeUndoLangsir();
    renderPreviewLangsir();
    if (typeof sinkronkanStatusTombolSimpanUpdate === 'function') {
        sinkronkanStatusTombolSimpanUpdate();
    }
};

window.hapusItemLangsir = function(groupKey, index) {
    const grp = langsirCacheData[groupKey];
    if (!grp || !Array.isArray(grp.items)) return;

    const containerKartu = document.getElementById(`scroll_container_${groupKey}`);
    const currentScrollTop = containerKartu ? containerKartu.scrollTop : 0;
    const removedItem = grp.items[index];
    if (!removedItem) return;

    riwayatUndoLangsir.push({
        type: 'RAK',
        groupKey,
        index,
        item: { ...removedItem },
        groupMeta: {
            kodeBarang: grp.kodeBarang,
            namaRasa: grp.namaRasa,
            uploadSession: grp.uploadSession,
            isDraft: grp.isDraft
        }
    });

    grp.items.splice(index, 1);
    if (grp.items.length === 0) delete langsirCacheData[groupKey];

    if (!adaDraftBelumDisimpan && window.currentActiveArsipId) {
        modeArsipSedangDiedit = true;
    }

    updateBadgeUndoLangsir();
    renderPreviewLangsir();
    if (typeof sinkronkanStatusTombolSimpanUpdate === 'function') {
        sinkronkanStatusTombolSimpanUpdate();
    }

    requestAnimationFrame(() => {
        const restored = document.getElementById(`scroll_container_${groupKey}`);
        if (restored) restored.scrollTop = currentScrollTop;
    });
};

window.batalHapusTerakhirLangsir = function() {
    if (riwayatUndoLangsir.length === 0) return;
    const aksi = riwayatUndoLangsir.pop();

    const containerKartu = document.getElementById(`scroll_container_${aksi.groupKey}`);
    const currentScrollTop = containerKartu ? containerKartu.scrollTop : 0;

    if (aksi.type === 'KARTU') {
        langsirCacheData[aksi.groupKey] = aksi.groupData;
    } else if (aksi.type === 'RAK') {
        if (!langsirCacheData[aksi.groupKey]) {
            langsirCacheData[aksi.groupKey] = {
                kodeBarang: aksi.groupMeta?.kodeBarang || aksi.item.KODE,
                namaRasa: aksi.groupMeta?.namaRasa || aksi.item.NAMA_BARANG || aksi.item.KODE,
                uploadSession: aksi.groupMeta?.uploadSession,
                isDraft: aksi.groupMeta?.isDraft,
                items: []
            };
        }
        const pos = Math.max(0, Math.min(aksi.index, langsirCacheData[aksi.groupKey].items.length));
        langsirCacheData[aksi.groupKey].items.splice(pos, 0, aksi.item);
    }

    if (!adaDraftBelumDisimpan && window.currentActiveArsipId) {
        modeArsipSedangDiedit = true;
    }

    updateBadgeUndoLangsir();
    renderPreviewLangsir();
    if (typeof sinkronkanStatusTombolSimpanUpdate === 'function') {
        sinkronkanStatusTombolSimpanUpdate();
    }

    if (aksi.type === 'RAK') {
        requestAnimationFrame(() => {
            const restored = document.getElementById(`scroll_container_${aksi.groupKey}`);
            if (restored) restored.scrollTop = currentScrollTop;
        });
    }
};

// 3. PINDAH SISA KE TANGGAL BERIKUTNYA (Menambah ke tanggal tujuan sebagai part baru tanpa merusak tanggal lama)
window.bukaModalPindahSisaLangsir = function() {
    const semuaBaris = [];
    Object.entries(langsirCacheData).forEach(([groupKey, grp]) => {
        if (!grp || !Array.isArray(grp.items)) return;
        const kodeBrg = grp.kodeBarang || String(groupKey).replace(/^DRAFT__/, '').replace(/_(?:P|S)\d+$/i, '');
        grp.items.forEach((it, idx) => {
            semuaBaris.push({
                groupKey,
                idx,
                kodeBarang: kodeBrg,
                namaBarang: it.NAMA_BARANG || grp.namaRasa || kodeBrg,
                kodeLokasi: it.KODE_LOKASI || '-',
                stok: Number(it.STOK || 0),
                expdate: it.EXPDATE || '',
                barcode: it.BARCODE || '',
                kodePallet: it.KODE_PALLET || ''
            });
        });
    });

    if (semuaBaris.length === 0) {
        if (typeof miuiAlert === 'function') miuiAlert("Tidak ada baris rak yang bisa dipindahkan ke tanggal berikutnya.");
        return;
    }

    const dasarIso = idLangsirKeIso(getIdLangsirTerpilih()) || getTanggalIsoHariIni();
    const d = new Date(`${dasarIso}T00:00:00`);
    d.setDate(d.getDate() + 1);
    const besokIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    const inputTglSisa = document.getElementById('inputTanggalTujuanSisa');
    if (inputTglSisa) inputTglSisa.value = besokIso;

    const listEl = document.getElementById('daftarItemSisaLangsir');
    if (listEl) {
        listEl.innerHTML = semuaBaris.map((b, i) => `
            <label class="flex items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-sky-50/70 cursor-pointer">
                <div class="flex items-center gap-2.5 min-w-0">
                    <input type="checkbox" class="cb-sisa-langsir w-4 h-4 accent-sky-600 rounded" data-idx="${i}" checked>
                    <span class="font-black text-slate-800">${b.kodeBarang}</span>
                    <span class="px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-700">${b.kodeLokasi}</span>
                    <span class="text-slate-500 truncate">${formatTampilExpdate(b.expdate)}</span>
                </div>
                <span class="font-black text-orange-600 shrink-0">${b.stok} Krt</span>
            </label>
        `).join('');
        listEl._dataSisa = semuaBaris;
    }

    const modal = document.getElementById('modalPindahSisaLangsir');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
};

window.tutupModalPindahSisaLangsir = function() {
    const modal = document.getElementById('modalPindahSisaLangsir');
    if (modal) {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
    }
};

window.setCentangSemuaSisaLangsir = function(checked) {
    document.querySelectorAll('#daftarItemSisaLangsir .cb-sisa-langsir').forEach(cb => {
        cb.checked = Boolean(checked);
    });
};

window.eksekusiPindahSisaKeTanggalBaru = async function() {
    const listEl = document.getElementById('daftarItemSisaLangsir');
    const semuaBaris = (listEl && Array.isArray(listEl._dataSisa)) ? listEl._dataSisa : [];
    const checkedBoxes = Array.from(document.querySelectorAll('#daftarItemSisaLangsir .cb-sisa-langsir:checked'));

    if (checkedBoxes.length === 0) {
        if (typeof miuiAlert === 'function') miuiAlert("Centang minimal 1 baris rak yang ingin dipindahkan ke tanggal berikutnya.");
        return;
    }

    const targetIso = document.getElementById('inputTanggalTujuanSisa')?.value;
    const targetId = isoKeIdLangsir(targetIso);
    if (!targetId) {
        if (typeof miuiAlert === 'function') miuiAlert("Pilih tanggal tujuan sisa yang valid.");
        return;
    }

    const itemTerpilih = checkedBoxes
        .map(cb => semuaBaris[Number(cb.dataset.idx)])
        .filter(Boolean);

    try {
        const dbRef = firebase.database().ref(`data_langsir/${targetId}`);
        const snap = await dbRef.once('value');
        const existingTarget = snap.exists() ? (snap.val() || {}) : {};

        let maxPartTarget = 0;
        if (snap.exists()) {
            maxPartTarget = 1;
            Object.values(existingTarget).forEach(it => {
                const p = Number(it?.upload_session || 1);
                if (p > maxPartTarget) maxPartTarget = p;
            });
        }
        const partTujuan = maxPartTarget + 1;
        const payloadBaru = { ...existingTarget };

        itemTerpilih.forEach((it, i) => {
            const cleanRak = String(it.kodeLokasi || 'NORAK')
                .trim()
                .replace(/[\s\/\\#$\[\]\.]/g, '_')
                .toUpperCase();
            const nodeKey = `${it.kodeBarang}_${cleanRak}_P${partTujuan}_SISA_${Date.now()}_${i}`;
            payloadBaru[nodeKey] = {
                KODE_LOKASI: it.kodeLokasi,
                KODE: it.kodeBarang,
                NAMA_BARANG: it.namaBarang,
                STOK: Number(it.stok || 0),
                EXPDATE: it.expdate,
                BARCODE: it.barcode,
                KODE_PALLET: it.kodePallet,
                upload_session: partTujuan
            };
        });

        await dbRef.set(payloadBaru);

        tutupModalPindahSisaLangsir();

        if (typeof miuiAlert === 'function') {
            miuiAlert(`${itemTerpilih.length} baris sisa berhasil dipindahkan ke ${targetIso} sebagai Part ${partTujuan} (P_${partTujuan})!`);
        }
    } catch (err) {
        console.error("Gagal memindahkan sisa langsir:", err);
        if (typeof miuiAlert === 'function') miuiAlert("Gagal memindahkan sisa ke tanggal berikutnya.");
    }
};

// --- ARSIP & CETAK ---
window.togglePopoverArsipLangsir = function(event) {
    event.stopPropagation();
    const popover = document.getElementById('popoverArsipLangsir');
    if (!popover) return;
    if (popover.classList.contains('hidden')) {
        popover.classList.remove('hidden');
        popover.classList.add('flex');
        const dateInput = document.getElementById('filterArsipLangsirTgl');
        if (dateInput) dateInput.value = '';
        loadArsipLangsirList();
    } else {
        tutupPopoverArsipLangsir();
    }
};

window.tutupPopoverArsipLangsir = function() {
    const popover = document.getElementById('popoverArsipLangsir');
    if (popover) {
        popover.classList.remove('flex');
        popover.classList.add('hidden');
    }
};

document.addEventListener('click', function(e) {
    const popover = document.getElementById('popoverArsipLangsir');
    if (popover && !popover.contains(e.target) && !e.target.closest('button[onclick*="togglePopoverArsipLangsir"]')) {
        tutupPopoverArsipLangsir();
    }
});

window.resetFilterArsipLangsir = function() {
    const inputFilterTgl = document.getElementById('filterArsipLangsirTgl');
    if (inputFilterTgl) inputFilterTgl.value = '';
    window.loadArsipLangsirList();
};

window.loadArsipLangsirList = function() {
    const container = document.getElementById('containerListArsipLangsir');
    if (!container) return;

    container.innerHTML = `<div class="text-center py-6 text-slate-400 italic text-xs">Mengambil data arsip...</div>`;
    const selectedDate = document.getElementById('filterArsipLangsirTgl')?.value || '';

    firebase.database().ref('data_langsir').once('value')
        .then(snapshot => {
            if (!snapshot.exists()) {
                container.innerHTML = `<div class="text-center py-8 text-slate-400 italic text-xs">Belum ada arsip tersimpan.</div>`;
                return;
            }

            const dataArsip = snapshot.val();
            let keys = Object.keys(dataArsip).sort().reverse();

            if (selectedDate) {
                const targetIdPart = isoKeIdLangsir(selectedDate);
                keys = keys.filter(id => id === targetIdPart);
            }

            if (keys.length === 0) {
                container.innerHTML = `<div class="text-center py-8 text-slate-400 italic text-xs">Tidak ada arsip pada tanggal tersebut.</div>`;
                return;
            }

            container.innerHTML = keys.map(idLangsir => {
                const iso = idLangsirKeIso(idLangsir);
                const formattedTitle = iso ? `LANGSIR ${iso.split('-').reverse().join('/')}` : idLangsir;
                const itemsObj = dataArsip[idLangsir] || {};
                const itemKeys = Object.keys(itemsObj);

                let totalKartonArsip = 0;
                const sessionSet = new Set();
                itemKeys.forEach(k => {
                    const row = itemsObj[k] || {};
                    totalKartonArsip += Number(row.STOK || 0);
                    sessionSet.add(Number(row.upload_session || 1) || 1);
                });

                const sortedSessions = Array.from(sessionSet).sort((a, b) => a - b);
                const badgeSesiHtml = sortedSessions.length > 1
                    ? `<span class="bg-amber-100 text-amber-800 border border-amber-300 text-[9px] font-black px-1.5 py-0.5 rounded">${sortedSessions.length} PART (${sortedSessions.map(n => `P_${n}`).join(', ')})</span>`
                    : `<span class="bg-slate-100 text-slate-600 text-[9px] font-bold px-1.5 py-0.5 rounded">P_${sortedSessions[0] || 1}</span>`;

                return `
                    <div onclick="pilihArsipLangsir('${idLangsir}')" class="bg-white border border-orange-200 rounded-xl p-2.5 shadow-xs hover:shadow-md hover:border-orange-400 cursor-pointer transition flex flex-col space-y-1.5 group">
                        <div class="flex justify-between items-center gap-1.5">
                            <span class="font-black text-slate-800 text-[11px] uppercase flex items-center gap-1.5 group-hover:text-orange-600 transition">
                                <i class="fa-solid fa-file-lines text-orange-500"></i> ${formattedTitle}
                            </span>
                            <span class="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                                ${itemKeys.length} RAK / ${totalKartonArsip.toLocaleString('id-ID')} Krt
                            </span>
                        </div>
                        <div class="flex justify-between items-center pt-1 border-t border-slate-100 gap-2">
                            <div class="flex items-center gap-1.5 flex-wrap">
                                ${badgeSesiHtml}
                                <span class="text-[10px] text-slate-400 italic">Klik muat</span>
                            </div>
                            <button onclick="event.stopPropagation(); cetakArsipLangsir('${idLangsir}', this)" class="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 shadow-sm transition shrink-0">
                                <i class="fa-solid fa-print"></i> Cetak
                            </button>
                        </div>
                    </div>
                `;
            }).join('');
        })
        .catch(err => {
            console.error("Gagal memuat arsip langsir:", err);
            container.innerHTML = `<div class="text-center py-6 text-red-500 text-xs">Gagal memuat arsip.</div>`;
        });
};

window.pilihArsipLangsir = async function(idArsip) {
    if (!idArsip) return;
    try {
        const snapshot = await firebase.database().ref(`data_langsir/${idArsip}`).once('value');
        if (!snapshot.exists()) {
            if (typeof miuiAlert === 'function') miuiAlert("Data arsip tidak ditemukan!");
            return;
        }

        const dataItems = snapshot.val() || {};
        const tempLangsirData = {};

        Object.values(dataItems).forEach(item => {
            if (!item) return;
            const kodeBarangBase = String(item.KODE || 'PRODUK').trim().toUpperCase();
            const sessionNum = Number(item.upload_session || 1) || 1;
            const groupKey = `${kodeBarangBase}_P${sessionNum}`;
            const namaBarangAsli = item.NAMA_BARANG || item.NAMA_RASA || item.NAMA || kodeBarangBase;

            if (!tempLangsirData[groupKey]) {
                tempLangsirData[groupKey] = {
                    namaRasa: namaBarangAsli,
                    kodeBarang: kodeBarangBase,
                    uploadSession: sessionNum,
                    isDraft: false,
                    items: []
                };
            }

            tempLangsirData[groupKey].items.push({
                KODE_LOKASI: item.KODE_LOKASI,
                KODE: kodeBarangBase,
                NAMA_BARANG: namaBarangAsli,
                STOK: Number(item.STOK || 0),
                EXPDATE: item.EXPDATE,
                BARCODE: item.BARCODE,
                KODE_PALLET: item.KODE_PALLET,
                upload_session: sessionNum
            });
        });

        adaDraftBelumDisimpan = false;
        riwayatUndoLangsir = [];
        updateBadgeUndoLangsir();
        langsirCacheData = tempLangsirData;
        window.currentLangsirData = tempLangsirData;
        window.currentActiveArsipId = idArsip;

        sinkronkanInputTanggal(idArsip);
        await perbaruiLabelPartBerikutnya();
        renderPreviewLangsir();
        tutupPopoverArsipLangsir();
    } catch (err) {
        console.error("Gagal memuat arsip langsir:", err);
        if (typeof miuiAlert === 'function') miuiAlert("Gagal memuat data arsip.");
    }
};

let pendingCetakArsipLangsir = { tanggalArsip: null, dataLangsir: null, sessions: [] };

window.tutupPopoverPilihSesiCetakLangsir = function() {
    const pop = document.getElementById('popoverPilihSesiCetakLangsir');
    if (pop) {
        pop.classList.remove('flex');
        pop.classList.add('hidden');
    }
};

function tampilkanPopoverSesiDiTombol(btnRect, idArsip, sessions) {
    const pop = document.getElementById('popoverPilihSesiCetakLangsir');
    if (!pop) return;

    const labelEl = document.getElementById('labelArsipSesiCetak');
    if (labelEl) {
        const iso = idLangsirKeIso(idArsip);
        labelEl.innerText = iso ? `LANGSIR ${iso.split('-').reverse().join('/')}` : idArsip;
    }

    const listEl = document.getElementById('listSesiCetakLangsir');
    if (listEl) {
        listEl.innerHTML = sessions.map(s => `
            <div class="bg-white border border-orange-200 rounded-xl p-2.5 shadow-xs hover:border-orange-400 transition flex flex-col space-y-1.5">
                <div class="flex justify-between items-center gap-1.5">
                    <label class="font-black text-slate-800 text-[11px] uppercase flex items-center gap-2 cursor-pointer select-none">
                        <input type="checkbox" class="cb-part-cetak-langsir w-4 h-4 accent-orange-600 rounded cursor-pointer" value="${s.session}">
                        <span class="bg-orange-600 text-white text-[10px] font-black px-1.5 py-0.5 rounded">P_${s.session}</span>
                        <span>PART KE-${s.session}</span>
                    </label>
                    <span class="bg-orange-100 text-orange-700 text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                        ${s.totalRak.toLocaleString('id-ID')} RAK / ${s.totalQty.toLocaleString('id-ID')} Krt
                    </span>
                </div>
                <div class="flex justify-between items-center pt-1 border-t border-slate-100 pl-6">
                    <span class="text-[10px] text-slate-400 italic">${s.totalKartu} Kartu Kode</span>
                    <button type="button" onclick="pilihSesiDanCetakLangsir([${s.session}])" class="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold flex items-center gap-1 shadow-xs transition">
                        <i class="fa-solid fa-print"></i> Cetak P_${s.session}
                    </button>
                </div>
            </div>
        `).join('');
    }

    pop.classList.remove('hidden');
    pop.classList.add('flex');

    if (btnRect) {
        const popWidth = pop.offsetWidth || 320;
        const popHeight = pop.offsetHeight || 240;
        const gap = 8;
        let left = btnRect.left - popWidth - gap;
        let top = btnRect.top - 10;
        if (left < 8) {
            left = btnRect.right - popWidth;
            top = btnRect.bottom + gap;
        }
        if (left < 8) left = 8;
        if (left + popWidth > window.innerWidth - 8) left = window.innerWidth - popWidth - 8;
        if (top + popHeight > window.innerHeight - 8) top = window.innerHeight - popHeight - 8;
        if (top < 8) top = 8;
        pop.style.left = `${Math.round(left)}px`;
        pop.style.top = `${Math.round(top)}px`;
        pop.style.right = 'auto';
    }
}

window.togglePilihSemuaPartCetakLangsir = function() {
    const checkboxes = Array.from(document.querySelectorAll('#listSesiCetakLangsir .cb-part-cetak-langsir'));
    if (checkboxes.length === 0) return;
    const semuaTercentang = checkboxes.every(cb => cb.checked);
    checkboxes.forEach(cb => {
        cb.checked = !semuaTercentang;
    });
};

window.cetakPartTercentangLangsir = function() {
    const terpilih = Array.from(document.querySelectorAll('#listSesiCetakLangsir .cb-part-cetak-langsir:checked'))
        .map(cb => Number(cb.value))
        .filter(n => !Number.isNaN(n) && n > 0);

    if (terpilih.length === 0) {
        if (typeof miuiAlert === 'function') {
            miuiAlert("Centang minimal 1 part terlebih dahulu (misalnya P_2 dan P_3).");
        }
        return;
    }

    window.pilihSesiDanCetakLangsir(terpilih);
};

window.pilihSesiDanCetakLangsir = function(sessionFilter) {
    const { tanggalArsip, dataLangsir } = pendingCetakArsipLangsir || {};
    tutupPopoverPilihSesiCetakLangsir();
    if (dataLangsir) window.currentLangsirData = dataLangsir;
    if (tanggalArsip) window.currentActiveArsipId = tanggalArsip;
    cetakDataLangsir(sessionFilter);
};

window.cetakArsipLangsir = async function(tanggalArsip, triggerEl = null) {
    if (!tanggalArsip) return;
    const btnEl = (triggerEl && triggerEl.nodeType === 1)
        ? triggerEl
        : document.querySelector(`#containerListArsipLangsir button[onclick*="${tanggalArsip}"]`);
    const btnRect = btnEl ? btnEl.getBoundingClientRect() : null;

    try {
        const snap = await firebase.database().ref(`data_langsir/${tanggalArsip}`).once('value');
        if (!snap.exists()) {
            if (typeof miuiAlert === 'function') miuiAlert("Data arsip untuk dicetak tidak ditemukan!");
            return;
        }

        const rawDbObj = snap.val() || {};
        const sessionMap = new Map();
        const tempLangsirData = {};

        Object.values(rawDbObj).forEach(item => {
            if (!item) return;
            const kodeBarangBase = String(item.KODE || 'PRODUK').trim().toUpperCase();
            const sessionNum = Number(item.upload_session || 1) || 1;
            const groupKey = `${kodeBarangBase}_P${sessionNum}`;
            const namaBarangAsli = item.NAMA_BARANG || item.NAMA_RASA || item.NAMA || kodeBarangBase;
            const stokVal = Number(item.STOK || 0);

            if (!tempLangsirData[groupKey]) {
                tempLangsirData[groupKey] = {
                    namaRasa: namaBarangAsli,
                    kodeBarang: kodeBarangBase,
                    uploadSession: sessionNum,
                    items: []
                };
            }

            tempLangsirData[groupKey].items.push({
                KODE_LOKASI: item.KODE_LOKASI,
                KODE: kodeBarangBase,
                NAMA_BARANG: namaBarangAsli,
                STOK: stokVal,
                EXPDATE: item.EXPDATE,
                BARCODE: item.BARCODE,
                KODE_PALLET: item.KODE_PALLET,
                upload_session: sessionNum
            });

            if (!sessionMap.has(sessionNum)) {
                sessionMap.set(sessionNum, { session: sessionNum, totalKartu: 0, totalRak: 0, totalQty: 0 });
            }
            const info = sessionMap.get(sessionNum);
            info.totalRak += 1;
            info.totalQty += stokVal;
        });

        sessionMap.forEach((info, sNum) => {
            info.totalKartu = Object.values(tempLangsirData).filter(grp => Number(grp.uploadSession || 1) === sNum).length;
        });

        const sessions = Array.from(sessionMap.values()).sort((a, b) => a.session - b.session);
        if (sessions.length <= 1) {
            window.currentLangsirData = tempLangsirData;
            window.currentActiveArsipId = tanggalArsip;
            cetakDataLangsir(sessions.length === 1 ? [sessions[0].session] : 'ALL');
            return;
        }

        pendingCetakArsipLangsir = { tanggalArsip, dataLangsir: tempLangsirData, sessions };
        tampilkanPopoverSesiDiTombol(btnRect, tanggalArsip, sessions);
    } catch (err) {
        console.error("Gagal menyiapkan cetak arsip:", err);
        if (typeof miuiAlert === 'function') miuiAlert("Gagal memuat data cetak arsip.");
    }
};

function formatExpdateCetakLangsir(tgl) {
    if (!tgl) return '';
    let s = String(tgl).trim();
    if (!s || s === '-') return '';

    if (!isNaN(s) && !s.includes('/') && !s.includes('-')) {
        const excelEpoch = new Date(1899, 11, 30);
        const dateObj = new Date(excelEpoch.getTime() + (Number(s) * 86400000));
        if (!isNaN(dateObj.getTime())) {
            const day = String(dateObj.getDate()).padStart(2, '0');
            const month = String(dateObj.getMonth() + 1).padStart(2, '0');
            const year = dateObj.getFullYear();
            return `${day}/${month}/${year}`;
        }
    }

    s = s.replace(/-/g, '/');
    const parts = s.split('/');
    if (parts.length === 3) {
        const d = String(parts[0]).padStart(2, '0');
        const m = String(parts[1]).padStart(2, '0');
        const y = String(parts[2]).trim();
        return `${d}/${m}/${y}`;
    }

    return s;
}

window.cetakDataLangsir = function(sessionFilter = 'ALL') {
    const rawDataLangsir = window.currentLangsirData || langsirCacheData;
    const daftarPartFilter = Array.isArray(sessionFilter)
        ? sessionFilter.map(Number).filter(n => !Number.isNaN(n) && n > 0)
        : (sessionFilter !== 'ALL' && !Number.isNaN(Number(sessionFilter)) && Number(sessionFilter) > 0
            ? [Number(sessionFilter)]
            : []);

    const filteredEntries = Object.entries(rawDataLangsir || {}).filter(([key, val]) => {
        if (daftarPartFilter.length === 0) return true;
        const s = Number(val?.uploadSession ?? val?.upload_session ?? (String(key).match(/_(?:P|S)(\d+)$/i)?.[1] || 1));
        return daftarPartFilter.includes(s);
    });

    if (filteredEntries.length === 0) {
        if (typeof miuiAlert === 'function') miuiAlert("Tidak ada data langsir untuk dicetak!");
        return;
    }

    const gabungPerKode = daftarPartFilter.length > 1;
    const petaFinal = new Map();

    filteredEntries.forEach(([key, val]) => {
        const itemsArr = Array.isArray(val) ? val : (val?.items || []);
        const fallbackPart = Number(val?.uploadSession ?? val?.upload_session ?? (String(key).match(/_(?:P|S)(\d+)$/i)?.[1] || 1)) || 1;
        const displayCode = String(val?.kodeBarang || key)
            .replace(/(?:_S|_P|\s+P_)\d+$/i, '')
            .replace(/^DRAFT__/, '')
            .trim()
            .toUpperCase();

        const mapKey = gabungPerKode ? displayCode : key;
        if (!petaFinal.has(mapKey)) {
            petaFinal.set(mapKey, {
                kodeBarang: displayCode,
                partGroups: new Map()
            });
        }

        const targetObj = petaFinal.get(mapKey);
        itemsArr.forEach(it => {
            const partItem = Number(it?.upload_session ?? it?.uploadSession ?? fallbackPart) || 1;
            if (!targetObj.partGroups.has(partItem)) {
                targetObj.partGroups.set(partItem, []);
            }
            targetObj.partGroups.get(partItem).push(it);
        });
    });

    const activeId = window.currentActiveArsipId || '';
    const iso = idLangsirKeIso(activeId);
    const formattedTitleDate = iso ? iso.split('-').reverse().join('/') : 'LANGSIR';

    const labelPartText = daftarPartFilter.length > 0
        ? daftarPartFilter.map(n => `P_${n}`).join(' + ')
        : '';
    const labelPartHtml = labelPartText ? `<span class="header-part">(${labelPartText})</span>` : '';
    const titlePlainPart = labelPartText ? ` (${labelPartText})` : '';

    const now = new Date();
    const infoWaktuCetak = `Dicetak pada: ${now.toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: '2-digit', day: '2-digit' })}, ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;

    const printWindow = window.open('', '_blank', 'width=1000,height=800');
    if (!printWindow) {
        if (typeof miuiAlert === 'function') miuiAlert("Mohon izinkan pop-up di browser Anda untuk mencetak.");
        return;
    }

    const entries = Array.from(petaFinal.entries())
        .map(([key, val]) => {
            const sortedParts = Array.from(val.partGroups.entries()).sort((a, b) => a[0] - b[0]);
            const barisTampil = [];
            let totalKrtRak = 0;
            let nomorUrut = 1;

            sortedParts.forEach(([, itemsDiPart], pIdx) => {
                if (pIdx > 0 && itemsDiPart.length > 0) {
                    barisTampil.push({ isSpacer: true });
                }

                const itemsSorted = [...itemsDiPart].sort((a, b) =>
                    String(a.KODE_LOKASI || '').trim().localeCompare(String(b.KODE_LOKASI || '').trim(), undefined, { numeric: true, sensitivity: 'base' })
                );

                itemsSorted.forEach(row => {
                    const stokVal = Number(row.STOK || 0);
                    totalKrtRak += stokVal;
                    barisTampil.push({
                        isSpacer: false,
                        no: nomorUrut++,
                        lokasi: row.KODE_LOKASI || '-',
                        expFormatted: formatExpdateCetakLangsir(row.EXPDATE),
                        stok: stokVal
                    });
                });
            });

            return {
                key,
                kodeBarang: val.kodeBarang,
                totalKrtRak,
                barisTampil,
                jumlahBaris: barisTampil.length
            };
        })
        .sort((a, b) => {
            if (a.jumlahBaris !== b.jumlahBaris) {
                return a.jumlahBaris - b.jumlahBaris; // Kartu pendek dulu, lalu yang panjang
            }
            return a.key.localeCompare(b.key);
        });

    const kartuPerHalaman = 12;
    let pagesHtml = '';

    for (let i = 0; i < entries.length; i += kartuPerHalaman) {
        const chunk = entries.slice(i, i + kartuPerHalaman);
        pagesHtml += `
        <div class="page">
            <div class="header-container">
                <div class="top-info-bar">${infoWaktuCetak}</div>
                <div class="header-title">LANGSIR ${formattedTitleDate}${labelPartHtml}</div>
                <div class="header-line"></div>
            </div>
            <div class="grid-container">
        `;

        chunk.forEach(cardObj => {
            pagesHtml += `
                <div class="card">
                    <div class="card-header">
                        <span>${cardObj.kodeBarang}</span>
                        <span>= ${cardObj.totalKrtRak}</span>
                    </div>
                    <div class="card-items">
                        ${cardObj.barisTampil.map(row => row.isSpacer
                            ? `<div class="card-row-spacer" aria-hidden="true"></div>`
                            : `
                            <div class="card-row">
                                <span class="row-no">${row.no}.</span>
                                <span class="row-lokasi">
                                    <span class="rak-kode">${row.lokasi}</span>${row.expFormatted ? `<span class="rak-exp">(${row.expFormatted})</span>` : ''}
                                </span>
                                <div class="row-checkbox"><div class="checkbox-box"></div></div>
                                <span class="row-qty">${row.stok}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        });

        pagesHtml += `</div></div>`;
    }

    const htmlContent = `<!DOCTYPE html>
<html>
<head>
<title>Cetak Langsir ${formattedTitleDate}${titlePlainPart}</title>
<style>
  @page { size: 215mm 330mm portrait; margin: 5mm 3mm; }
  body { font-family: Arial, sans-serif; background: #fff; color: #000; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 209mm; height: 320mm; max-height: 320mm; margin: 0 auto; padding: 2mm; box-sizing: border-box; page-break-after: always; break-after: page; display: flex; flex-direction: column; }
  .header-container { margin-bottom: 6px; }
  .top-info-bar { display: flex; justify-content: flex-end; font-size: 9px; font-style: italic; margin-bottom: 1px; }
  .header-title { text-align: center; font-size: 22px; font-weight: 900; letter-spacing: 0.5px; margin-bottom: 4px; }
  .header-part { font-size: 14px; font-weight: 700; margin-left: 4px; }
  .header-line { border-bottom: 2.5px solid #000; margin-top: 3px; }
  .grid-container { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; flex: 1; align-content: start; }
  .card { border: none; padding: 2px; background: transparent; box-sizing: border-box; display: flex; flex-direction: column; min-width: 0; }
  .card-header { background: #fff; color: #000; border: 2px solid #000; padding: 4px 6px; font-weight: 900; border-radius: 3px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; font-size: 14px; }
  .card-items { display: flex; flex-direction: column; gap: 2px; }
  .card-row { display: grid; grid-template-columns: 18px minmax(0, 1fr) 16px 30px; align-items: center; gap: 2px; background: #fff; padding: 2.5px 3px; border-radius: 2px; border: 1.2px solid #000; font-size: 13px; }
  .card-row-spacer { height: 14px; }
  .row-no { font-weight: bold; font-size: 11px; text-align: right; padding-right: 2px; }
  .row-lokasi { display: flex; align-items: baseline; gap: 3px; min-width: 0; overflow: hidden; white-space: nowrap; }
  .rak-kode { font-weight: bold; font-size: 12px; flex-shrink: 0; }
  .rak-exp { font-weight: normal; font-size: 8.5px; color: #222; letter-spacing: -0.2px; overflow: hidden; text-overflow: ellipsis; }
  .row-checkbox { display: flex; justify-content: center; align-items: center; }
  .checkbox-box { width: 9px; height: 9px; border: 1.5px solid #000; border-radius: 2px; background: #fff; }
  .row-qty { text-align: right; font-weight: normal; font-size: 11px; }
</style>
</head>
<body>
  ${pagesHtml}
  <script>
    window.onload = function() {
      window.print();
      setTimeout(function() { window.close(); }, 500);
    };
  </script>
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
};