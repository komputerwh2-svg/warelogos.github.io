// js/muatwh3.js
console.log("Modul Muat WH-3 dimuat.");

window.cacheMasterBarang = {};

// ==========================================
// HELPER INDEXEDDB KHUSUS MASTER BARANG
// ==========================================
function openMasterDB_wh() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open("WarehouseMasterDB", 1);
        request.onupgradeneeded = (event) => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains("master_store")) {
                db.createObjectStore("master_store");
            }
        };
        request.onsuccess = (event) => resolve(event.target.result);
        request.onerror = (event) => reject(event.target.error);
    });
}

async function saveMasterToIDB_wh(dataBarang) {
    try {
        const db = await openMasterDB_wh();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("master_store", "readwrite");
            const store = tx.objectStore("master_store");
            store.put(dataBarang, "master_barang_data");
            tx.oncomplete = () => resolve(true);
            tx.onerror = () => reject(tx.error);
        });
    } catch (e) {
        console.error("Gagal menyimpan master ke IndexedDB:", e);
    }
}

async function getMasterFromIDB_wh() {
    try {
        const db = await openMasterDB_wh();
        return new Promise((resolve, reject) => {
            const tx = db.transaction("master_store", "readonly");
            const store = tx.objectStore("master_store");
            const request = store.get("master_barang_data");
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    } catch (e) {
        console.error("Gagal membaca master dari IndexedDB:", e);
        return null;
    }
}

// ==========================================
// FUNGSI LOAD MASTER BARANG (Dengan IndexedDB Cache)
// ==========================================
window.loadMasterBarang = async function() {
    try {
        // 1. Cek terlebih dahulu di IndexedDB Lokal agar instan
        const localMaster = await getMasterFromIDB_wh();
        if (localMaster && Object.keys(localMaster).length > 0) {
            window.cacheMasterBarang = localMaster;
            console.log("Master Barang dimuat secara instan dari IndexedDB lokal. Jumlah item:", Object.keys(localMaster).length);
            return; // Selesai, super cepat tanpa tunggu server!
        }

        // 2. Jika di IndexedDB kosong, ambil dari Firestore
        const db = window.getFirestore ? window.getFirestore() : window.db;
        const docRef = db.collection("bank_data").doc("master_barang");
        const doc = await docRef.get();

        if (doc.exists) {
            const firestoreData = doc.data();
            window.cacheMasterBarang = firestoreData;
            await saveMasterToIDB_wh(firestoreData);
            console.log("Master Barang dimuat dari Firestore dan disimpan ke IndexedDB.");
        } else {
            // 3. Jika tidak ada di Firestore, ambil dari RTDB (fallback)
            if (!window.rtdb) throw new Error("RTDB tidak tersedia");
            
            const snapshot = await window.rtdb.ref('master_barang').once('value');
            const dataRtdb = snapshot.val();
            
            if (dataRtdb) {
                window.cacheMasterBarang = dataRtdb;
                // Sinkronkan ke Firestore & IndexedDB
                await docRef.set(dataRtdb, { merge: true });
                await saveMasterToIDB_wh(dataRtdb);
                console.log("Master Barang dimuat dari RTDB dan disinkronkan ke Firestore & IndexedDB.");
            } else {
                throw new Error("Data master barang kosong di server.");
            }
        }
    } catch (error) {
        console.error("Gagal memuat master barang:", error);
        
        // Coba sekali lagi fallback terakhir membaca dari IndexedDB jika online gagal
        const fallbackLocal = await getMasterFromIDB_wh();
        if (fallbackLocal && Object.keys(fallbackLocal).length > 0) {
            window.cacheMasterBarang = fallbackLocal;
            console.log("Menggunakan fallback IndexedDB karena gagal koneksi server.");
            return;
        }

        // Deteksi apakah error disebabkan oleh izin akses / masa kedaluwarsa Firestore
        if (error.code === 'permission-denied' || (error.message && error.message.includes('Missing or insufficient permissions'))) {
            window.miuiAlert("Masa aktif akses ke database telah habis, silakan hubungi developer untuk membeli masa aktif aksesnya.");
        } else {
            window.miuiAlert("Gagal memuat master barang: " + error.message);
        }
    }
};

// Fungsi Inisialisasi utama
window.initMuatWH3 = async function() {
    console.log("Inisialisasi modul Muat WH-3...");
    
    // Pastikan menggunakan fungsi helper dari main.js
    const db = window.getFirestore ? window.getFirestore() : window.db;
    
    if (db) {
        console.log("Firestore siap digunakan.");
    } else {
        console.warn("Firestore belum siap, sistem mungkin hanya berjalan di RTDB mode.");
    }

    // Jalankan fungsi inisialisasi lainnya
    await loadMasterBarang();
    if (typeof window.generatePeriodeDropdown === 'function') {
        window.generatePeriodeDropdown(); 
    } 
    await updateTanggalDropdownMuatWH3();
    // Panggil langsung, dia akan menunggu jika HTML belum siap
    window.muatDropdownStok(); 
    
    await window.renderTabelGabungan();
};

// Panggil inisialisasi secara aman
// Gunakan DOMContentLoaded agar elemen HTML sudah siap diakses
document.addEventListener('DOMContentLoaded', () => {
    if (typeof window.initMuatWH3 === 'function') {
        window.initMuatWH3();
    }

    const btnProses = document.getElementById('btn-proses-otomatis');
    if (btnProses) {
        btnProses.addEventListener('click', () => {
            if (typeof window.prosesOtomatisStok === 'function') {
                window.prosesOtomatisStok();
            } else {
                console.error("Fungsi prosesOtomatisStok belum didefinisikan.");
            }
        });
    }
});


window.updateJamMuatWH3 = function() {
    const display = document.getElementById('display-waktu-wh3');
    if (!display) return;

    const hariList = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    const bulanList = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
    
    const sekarang = new Date();
    const hari = hariList[sekarang.getDay()];
    const tgl = sekarang.getDate();
    const bln = bulanList[sekarang.getMonth()];
    const thn = sekarang.getFullYear();
    
    const jam = String(sekarang.getHours()).padStart(2, '0');
    const menit = String(sekarang.getMinutes()).padStart(2, '0');
    const detik = String(sekarang.getSeconds()).padStart(2, '0');

    display.innerText = `[ ${hari}, ${tgl} ${bln} ${thn} | ${jam}:${menit}:${detik} ]`;
};

// Jalankan fungsi setiap 1 detik
setInterval(window.updateJamMuatWH3, 1000);
// Jalankan sekali saat pertama kali dimuat
window.updateJamMuatWH3();

window.gantiModulMuatWH3 = function(mode) {
    const slider = document.getElementById('slider-content-muatwh3');
    
    if (!slider) return;

    if (mode === 'KONFIRMASI') {
        slider.style.transform = 'translateX(0%)';
        console.log("Mode: KONFIRMASI BOSNET");
    } else if (mode === 'RAK') {
        slider.style.transform = 'translateX(-50%)';
        console.log("Mode: RAK & BLOK");
        
        // Panggil fungsi yang benar dan pastikan bersifat asinkron
        if (typeof window.renderTabelRakGabungan === 'function') {
            window.renderTabelRakGabungan();
        } else {
            console.error("Fungsi renderTabelRakGabungan tidak ditemukan!");
        }
    }
};

// Variabel global untuk menyimpan data lengkap libur dari API (tanggal & nama)
window.cacheDataLiburLengkap = [];

window.getHariLiburNasional = async function() {
    let liburApiObj = [];
    const url = "https://date.nager.at/api/v3/PublicHolidays/2026/ID";

    try {
        const response = await fetch(url);
        if (response.ok) {
            const data = await response.json();
            // Data dari API Nager.at berupa array objek: { date, localName, name, ... }
            liburApiObj = data.map(item => ({
                date: item.date,
                name: item.localName || item.name
            }));
            localStorage.setItem('wh3_api_libur_obj_cache', JSON.stringify(liburApiObj));
        }
    } catch (error) {
        console.warn("Gagal ambil data libur dari API, menggunakan cache:", error);
        try {
            const cached = localStorage.getItem('wh3_api_libur_obj_cache');
            if (cached) liburApiObj = JSON.parse(cached);
        } catch (e) {}
    }

    // Ambil libur manual dari localStorage
    let liburManual = [];
    try {
        liburManual = JSON.parse(localStorage.getItem('wh3_custom_libur') || "[]");
    } catch (e) {}

    // Format libur manual menjadi objek juga agar seragam
    const manualObj = liburManual.map(tgl => ({
        date: tgl,
        name: "Libur Manual / Koreksi Kustom"
    }));

    // Gabungkan (prioritaskan manual jika tanggal sama)
    const mapGabungan = new Map();
    [...liburApiObj, ...manualObj].forEach(item => {
        mapGabungan.set(item.date, item);
    });

    // Ubah kembali jadi array terurut berdasarkan tanggal
    window.cacheDataLiburLengkap = Array.from(mapGabungan.values()).sort((a, b) => a.date.localeCompare(b.date));
    
    // Ambil array tanggal saja untuk fungsi validasi kerja sistem
    const arrayTanggalOnly = window.cacheDataLiburLengkap.map(i => i.date);

    // Perbarui tampilan info di header & modal
    renderInfoLiburTerdekat(window.cacheDataLiburLengkap);

    return arrayTanggalOnly;
};

// Fungsi untuk memperbarui tampilan teks di header & daftar lengkap di dalam modal
function renderInfoLiburTerdekat(daftarObjek) {
    const elInfoHeader = document.getElementById('info-libur-terdekat');
    const elListSemuaLibur = document.getElementById('list-semua-libur-container');
    
    const hariIniStr = new Date().toISOString().split('T')[0];
    
    // 1. Cari libur terdekat untuk header & sorotan (tanggal >= hari ini)
    const liburMendatang = daftarObjek.find(item => item.date >= hariIniStr);

    if (liburMendatang && elInfoHeader) {
        const d = new Date(liburMendatang.date);
        const formatTglHeader = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
        elInfoHeader.innerText = `${formatTglHeader} (${liburMendatang.name})`;
    } else if (elInfoHeader) {
        elInfoHeader.innerText = "Tidak ada jadwal";
    }

    // 2. Render daftar SEMUA hari libur ke dalam modal popover
    if (elListSemuaLibur) {
        if (!daftarObjek || daftarObjek.length === 0) {
            elListSemuaLibur.innerHTML = `<div class="text-zinc-500 text-center py-2">Tidak ada data hari libur.</div>`;
            return;
        }

        elListSemuaLibur.innerHTML = daftarObjek.map(item => {
            const parts = item.date.split('-');
            const formatDMY = `${parts[2]}-${parts[1]}-${parts[0]}`;
            
            // Tandai baris libur terdekat dengan ID unik
            const isTerdekat = (item.date === liburMendatang?.date);
            const highlightClass = isTerdekat ? 'bg-orange-950/40 border-orange-500/50 text-orange-200' : 'bg-zinc-900 border-zinc-800 text-zinc-300';
            const idAttr = isTerdekat ? 'id="item-libur-terdekat-aktif"' : '';

            return `
                <div ${idAttr} class="flex justify-between items-center px-2 py-1.5 rounded border ${highlightClass}">
                    <div>
                        <span class="font-bold text-orange-400 font-mono">${formatDMY}</span>
                        <span class="block text-[10px] text-zinc-400">${item.name}</span>
                    </div>
                    ${isTerdekat ? '<span class="text-[9px] bg-orange-600 text-white px-1.5 py-0.5 rounded font-bold">Terdekat</span>' : ''}
                </div>
            `;
        }).join('');
    }
}

// Panggil fungsi ini saat halaman/sub-page Muat WH-3 dibuka
document.addEventListener("DOMContentLoaded", () => {
    if (typeof window.getHariLiburNasional === 'function') {
        window.getHariLiburNasional();
    }
});
// Atau jika dimuat via fungsi transisi halaman Anda, panggil langsung:
if (typeof window.getHariLiburNasional === 'function') {
    window.getHariLiburNasional();
}

// Membuka Popover Kustom di dekat tombol ubah
window.bukaEditorLiburManual = function() {
    const modal = document.getElementById('modal-popover-libur');
    if (modal) {
        modal.classList.toggle('hidden');
        if (!modal.classList.contains('hidden')) {
            renderListLiburManual();
            
            // Gulir otomatis ke hari libur terdekat setelah modal terbuka
            setTimeout(() => {
                const elTarget = document.getElementById('item-libur-terdekat-aktif');
                const container = document.getElementById('list-semua-libur-container');
                if (elTarget && container) {
                    // Mengatur posisi scroll kontainer agar tepat menyorot ke elemen target
                    container.scrollTop = elTarget.offsetTop - container.offsetTop - 10;
                }
            }, 50);
        }
    }
};

window.tutupEditorLiburManual = function() {
    const modal = document.getElementById('modal-popover-libur');
    if (modal) {
        modal.classList.add('hidden');
    }
};

// Render daftar libur manual yang sudah disimpan ke dalam list modal
function renderListLiburManual() {
    const container = document.getElementById('list-libur-manual-container');
    if (!container) return;

    let liburManual = [];
    try {
        liburManual = JSON.parse(localStorage.getItem('wh3_custom_libur') || "[]");
    } catch (e) {
        liburManual = [];
    }

    if (liburManual.length === 0) {
        container.innerHTML = `<div class="text-zinc-500 text-center py-2">Belum ada tanggal libur manual.</div>`;
        return;
    }

    container.innerHTML = liburManual.sort().map(tgl => `
        <div class="flex justify-between items-center bg-zinc-900 px-2 py-1 rounded border border-zinc-800">
            <span class="text-orange-300 font-mono">${tgl}</span>
            <button onclick="hapusLiburManualItem('${tgl}')" class="text-red-400 hover:text-red-300 px-1.5 py-0.5 rounded text-[10px]" title="Hapus">
                <i class="fa-solid fa-trash"></i> Hapus
            </button>
        </div>
    `).join('');
}

// Tambah tanggal dari input date picker agar tidak keliru format
window.tambahLiburManualItem = function() {
    const inputDate = document.getElementById('input-tambah-libur-date');
    if (!inputDate || !inputDate.value) {
        window.miuiAlert("Silakan pilih tanggal terlebih dahulu!");
        return;
    }

    const tglPilih = inputDate.value; // Format otomatis YYYY-MM-DD dari date picker
    let liburManual = [];
    try {
        liburManual = JSON.parse(localStorage.getItem('wh3_custom_libur') || "[]");
    } catch (e) {
        liburManual = [];
    }

    if (!liburManual.includes(tglPilih)) {
        liburManual.push(tglPilih);
        localStorage.setItem('wh3_custom_libur', JSON.stringify(liburManual));
        inputDate.value = "";
        renderListLiburManual();
        if (typeof window.getHariLiburNasional === 'function') {
            window.getHariLiburNasional();
        }
        window.miuiAlert(`Tanggal ${tglPilih} berhasil ditambahkan ke libur manual.`);
    } else {
        window.miuiAlert("Tanggal tersebut sudah ada dalam daftar libur manual.");
    }
};

// Hapus item dari daftar libur manual
window.hapusLiburManualItem = function(tgl) {
    let liburManual = [];
    try {
        liburManual = JSON.parse(localStorage.getItem('wh3_custom_libur') || "[]");
    } catch (e) {
        return;
    }

    liburManual = liburManual.filter(item => item !== tgl);
    localStorage.setItem('wh3_custom_libur', JSON.stringify(liburManual));
    renderListLiburManual();
    if (typeof window.getHariLiburNasional === 'function') {
        window.getHariLiburNasional();
    }
};

// --- FUNGSI TAMBAHAN: Validasi hari kerja (Maju - untuk BOSNET) ---
window.getValidWorkingDate = async function(dateInput) {
    let liburNasional = await window.getHariLiburNasional();
    let checkDate = new Date(dateInput);
    
    // Loop sampai bukan Minggu (0) dan bukan tanggal libur
    while (checkDate.getDay() === 0 || liburNasional.includes(checkDate.toISOString().split('T')[0])) {
        checkDate.setDate(checkDate.getDate() + 1);
    }
    return checkDate;
};

// --- FUNGSI TAMBAHAN: Validasi hari kerja (Mundur - untuk Mutasi/Import) ---
window.getValidWorkingDateReverse = async function(dateInput) {
    let liburNasional = await window.getHariLiburNasional();
    let checkDate = new Date(dateInput);
    
    // Mundur sampai ketemu hari kerja (bukan Minggu dan bukan libur)
    while (checkDate.getDay() === 0 || liburNasional.includes(checkDate.toISOString().split('T')[0])) {
        checkDate.setDate(checkDate.getDate() - 1);
    }
    return checkDate;
};

// 1. Fungsi untuk generate periode (mencakup 1 bulan ke depan dan 9 bulan ke belakang) - v3.6.1
window.generatePeriodeDropdown = function() {
    const selPeriode = document.getElementById('select-periode-muat');
    if (!selPeriode) return;

    selPeriode.innerHTML = '';
    const sekarang = new Date();
    
    // Dimulai dari i = -1 (bulan depan) hingga i = 8 (total 10 bulan)
    for (let i = -1; i < 9; i++) {
        // Membuat tanggal dengan menggeser bulan dari posisi sekarang
        const d = new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1);
        const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const label = d.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
        
        const option = new Option(label, value);
        selPeriode.add(option);
    }
    // Periode bulan sekarang secara otomatis akan berada di urutan kedua (index 1), 
    // namun jika ingin bulan sekarang tetap menjadi default terpilih (selected), 
    // kita arahkan nilainya ke bulan berjalan:
    const bulanSekarangVal = `${sekarang.getFullYear()}-${String(sekarang.getMonth() + 1).padStart(2, '0')}`;
    selPeriode.value = bulanSekarangVal;
};

// Fungsi pembantu format tanggal
window.formatTanggal = function(tglStr) {
    const y = tglStr.substring(0, 4);
    const m = tglStr.substring(4, 6);
    const d = tglStr.substring(6, 8);
    const date = new Date(y, m - 1, d);
    const hari = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][date.getDay()];
    return `${hari}, ${d}/${m}/${y}`;
};

// Fungsi inisialisasi dropdown tanggal
window.updateTanggalDropdownMuatWH3 = async function() {
    const selPeriode = document.getElementById('select-periode-muat');
    const selTanggal = document.getElementById('select-tanggal-muat');
    const db = window.db; 
    
    if (!selPeriode || !selTanggal || !db) return;

    selTanggal.innerHTML = '<option value="">Memuat...</option>';

    try {
        const snapshot = await db.collectionGroup('datatujuan').get();
        
        console.log("DEBUG: Menggunakan CollectionGroup('datatujuan'). Hasil:", snapshot.size);

        let availableDates = new Set();
        const [targetTahun, targetBulan] = selPeriode.value.split('-').map(Number);

        snapshot.forEach(doc => {
            const pathParts = doc.ref.path.split('/');
            const tglId = pathParts[1]; 

            if (tglId && /^\d{8}$/.test(tglId)) {
                const docTahun = parseInt(tglId.substring(0, 4));
                const docBulan = parseInt(tglId.substring(4, 6));

                if (docTahun === targetTahun && docBulan === targetBulan) {
                    availableDates.add(tglId);
                }
            }
        });

        if (availableDates.size === 0) {
            selTanggal.innerHTML = '<option value="">Data Tidak Ada</option>';
            return;
        }

        const sortedDates = Array.from(availableDates).sort((a, b) => b.localeCompare(a));
        selTanggal.innerHTML = '<option value="">Pilih Tanggal</option>';
        
        sortedDates.forEach(tglId => {
            const hari = tglId.substring(6, 8);
            const bulan = tglId.substring(4, 6);
            const tahun = tglId.substring(0, 4);
            selTanggal.add(new Option(`${hari}/${bulan}/${tahun}`, tglId));
        });

        selTanggal.value = sortedDates[0];
        if (typeof window.renderTabelGabungan === 'function') await window.renderTabelGabungan();

    } catch (e) {
        console.error("Gagal sinkronisasi:", e);
        selTanggal.innerHTML = '<option value="">Error Akses</option>';
    }
};

// Variabel global untuk mencatat posisi asal data yang sedang direvisi
let currentActiveTujuan = "";
let currentActiveTanggalKey = "";

// Fungsi untuk membuka modal dan melacak tanggal dokumen yang benar di Firestore
window.bukaModalUbahTanggal = async function(kodeTujuanDipilih) {
    const modal = document.getElementById('modalUbahTanggal');
    if (modal) modal.style.display = 'flex';

    currentActiveTujuan = kodeTujuanDipilih || "BKL";
    
    const infoTeks = document.getElementById('teks-info-ubah-tanggal');
    if (infoTeks) {
        infoTeks.textContent = `Mencari data ${currentActiveTujuan} di database...`;
    }

    const selectDo = document.getElementById('select-revisi-nodo');
    if (selectDo) {
        selectDo.innerHTML = '<option value="">-- Memuat Nomor DO... --</option>';
    }

    let foundTanggal = "";
    let targetDocRef = null;

    try {
        const tanggalList = [];
        const selTanggal = document.getElementById('select-tanggal-muat');
        
        if (selTanggal && selTanggal.options.length > 0) {
            for (let i = 0; i < selTanggal.options.length; i++) {
                const val = selTanggal.options[i].value;
                if (val && val.length === 8) {
                    tanggalList.push(val);
                }
            }
        }

        tanggalList.sort().reverse();

        for (const tglKey of tanggalList) {
            const docIdTujuan = `${currentActiveTujuan}_${tglKey}`;
            const docRef = db.collection('muat_wh3').doc(tglKey).collection('datatujuan').doc(docIdTujuan);
            
            const docSnap = await docRef.get();
            if (docSnap.exists) {
                const subData = await docRef.collection('data').get();
                if (!subData.empty) {
                    foundTanggal = tglKey;
                    targetDocRef = docRef;
                    break;
                }
            }
        }
    } catch (e) {
        console.error("Gagal scan Firestore:", e);
    }

    if (foundTanggal && targetDocRef) {
        currentActiveTanggalKey = foundTanggal;
    } else {
        const selTanggal = document.getElementById('select-tanggal-muat');
        currentActiveTanggalKey = (selTanggal && selTanggal.value) ? selTanggal.value : new Date().toISOString().split('T')[0].replace(/-/g, '');
        targetDocRef = db.collection('muat_wh3').doc(currentActiveTanggalKey).collection('datatujuan').doc(`${currentActiveTujuan}_${currentActiveTanggalKey}`);
    }

    if (infoTeks) {
        infoTeks.textContent = `${currentActiveTujuan}_${currentActiveTanggalKey}`;
    }

    const inputTglBaru = document.getElementById('input-tanggal-revisi');
    if (inputTglBaru) {
        const formattedDate = `${currentActiveTanggalKey.substring(0, 4)}-${currentActiveTanggalKey.substring(4, 6)}-${currentActiveTanggalKey.substring(6, 8)}`;
        inputTglBaru.value = formattedDate;
    }

    await window.loadNomorDoDariRef(targetDocRef);
};

window.loadNomorDoDariRef = async function(docRef) {
    const selectDo = document.getElementById('select-revisi-nodo');
    if (!selectDo) return;

    selectDo.innerHTML = '<option value="">-- Pilih Nomor DO --</option>';

    try {
        const doSnapshot = await docRef.collection('data').get();
        doSnapshot.forEach(doc => {
            const nomorDo = doc.id;
            const opt = document.createElement('option');
            opt.value = nomorDo;
            opt.textContent = `DO - ${nomorDo}`;
            selectDo.appendChild(opt);
        });
    } catch (e) {
        console.error("Gagal memuat DO:", e);
    }
};

window.tutupModalUbahTanggal = function() {
    const modal = document.getElementById('modalUbahTanggal');
    if (modal) modal.style.display = 'none';
};

// 2. Fungsi eksekusi tombol PINDAH DATA
async function prosesUbahTanggalDatabase() {
    const inputTgl = document.getElementById('input-tanggal-revisi').value;
    const selectDo = document.getElementById('select-revisi-nodo');
    
    if (!inputTgl) {
        miuiAlert("Silakan pilih tanggal baru terlebih dahulu!");
        return;
    }

    if (!selectDo || !selectDo.value) {
        miuiAlert("Silakan pilih Nomor DO yang ingin dipindahkan!");
        return;
    }

    const nomorDoPilihan = selectDo.value;
    const newDate = inputTgl.replace(/-/g, '');
    const oldDate = currentActiveTanggalKey;
    const tujuan = currentActiveTujuan;

    if (newDate === oldDate) {
        miuiAlert("Tanggal tujuan sama dengan tanggal asal, tidak perlu dipindahkan!");
        return;
    }

    const konfirmasi = confirm(`Yakin ingin memindahkan DO ${nomorDoPilihan} (${tujuan}) dari tanggal ${oldDate} ke ${newDate}?`);
    if (!konfirmasi) return;

    try {
        document.body.style.cursor = 'wait';

        const oldDocRef = db.collection('muat_wh3').doc(oldDate).collection('datatujuan').doc(`${tujuan}_${oldDate}`);
        const oldDoRef = oldDocRef.collection('data').doc(nomorDoPilihan);

        const oldDoSnap = await oldDoRef.get();
        if (!oldDoSnap.exists) {
            miuiAlert("Data DO sumber tidak ditemukan! Mungkin sudah dipindah.");
            return;
        }

        const dataDO = oldDoSnap.data();
        dataDO.tanggal_kirim = newDate;
        dataDO.updatedAt = new Date();

        const newDocRef = db.collection('muat_wh3').doc(newDate).collection('datatujuan').doc(`${tujuan}_${newDate}`);
        
        const newDocSnap = await newDocRef.get();
        if (!newDocSnap.exists) {
            const oldDocSnap = await oldDocRef.get();
            let metadataInduk = {
                tujuan: tujuan,
                nama_tujuan: tujuan,
                tanggal_kirim: newDate,
                status: "DRAFT",
                tipe: "BOSNET",
                updatedAt: new Date()
            };
            if (oldDocSnap.exists) {
                const oldMainData = oldDocSnap.data();
                metadataInduk.nama_tujuan = oldMainData.nama_tujuan || tujuan;
                metadataInduk.tipe = oldMainData.tipe || "BOSNET";
            }
            await newDocRef.set(metadataInduk);
        }

        const newDoRef = newDocRef.collection('data').doc(nomorDoPilihan);
        await newDoRef.set(dataDO);

        await oldDoRef.delete();

        const sisaDoAsal = await oldDocRef.collection('data').get();
        if (sisaDoAsal.empty) {
            await oldDocRef.delete();
        }

        miuiAlert(`DO ${nomorDoPilihan} (${tujuan}) berhasil dipindahkan ke tanggal ${newDate}!`);
        tutupModalUbahTanggal();
        
        if (typeof window.renderTabelGabungan === 'function') await window.renderTabelGabungan();
        if (typeof window.updateTanggalDropdownMuatWH3 === 'function') await window.updateTanggalDropdownMuatWH3();
        if (typeof window.muatUlangDataTabel === 'function') await window.muatUlangDataTabel();

    } catch (error) {
        console.error("Gagal memindahkan DO:", error);
        miuiAlert("Terjadi kesalahan saat memindahkan data DO.");
    } finally {
        document.body.style.cursor = 'default';
    }
}

// Fungsi eksekusi tombol HAPUS DATA
async function prosesHapusDoDatabase() {
    const selectDo = document.getElementById('select-revisi-nodo');
    
    if (!selectDo || !selectDo.value) {
        miuiAlert("Silakan pilih Nomor DO yang ingin dihapus!");
        return;
    }

    const nomorDoPilihan = selectDo.value;
    const oldDate = currentActiveTanggalKey;
    const tujuan = currentActiveTujuan;

    const konfirmasi = confirm(`Apakah Anda yakin ingin menghapus DO ${nomorDoPilihan} (${tujuan}) dari tanggal ${oldDate}?`);
    if (!konfirmasi) return;

    try {
        document.body.style.cursor = 'wait';

        const oldDocRef = db.collection('muat_wh3').doc(oldDate).collection('datatujuan').doc(`${tujuan}_${oldDate}`);
        const oldDoRef = oldDocRef.collection('data').doc(nomorDoPilihan);

        const oldDoSnap = await oldDoRef.get();
        if (!oldDoSnap.exists) {
            miuiAlert("Data DO sumber tidak ditemukan! Mungkin sudah dihapus.");
            return;
        }

        await oldDoRef.delete();

        const sisaDoAsal = await oldDocRef.collection('data').get();
        if (sisaDoAsal.empty) {
            await oldDocRef.delete();
        }

        miuiAlert(`DO ${nomorDoPilihan} (${tujuan}) berhasil dihapus!`);
        tutupModalUbahTanggal();

        if (typeof window.renderTabelGabungan === 'function') await window.renderTabelGabungan();
        if (typeof window.updateTanggalDropdownMuatWH3 === 'function') await window.updateTanggalDropdownMuatWH3();
        if (typeof window.muatUlangDataTabel === 'function') await window.muatUlangDataTabel();

    } catch (error) {
        console.error("Gagal menghapus DO:", error);
        miuiAlert("Terjadi kesalahan saat menghapus data DO.");
    } finally {
        document.body.style.cursor = 'default';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const inputTglRevisi = document.getElementById('input-tanggal-revisi');
    if (inputTglRevisi) {
        inputTglRevisi.addEventListener('change', function() {
            const tglBaruStr = this.value.replace(/-/g, '');
            if (currentActiveTujuan && tglBaruStr) {
                const infoTeks = document.getElementById('teks-info-ubah-tanggal');
                if (infoTeks) {
                    infoTeks.textContent = `${currentActiveTujuan}_${tglBaruStr}`;
                }
            }
        });
    }
});

window.updateStatistikMuat = async function(tglId) {
    if (!tglId) return;
    
    try {
        const snapshot = await window.rtdb.ref(`muat_wh3/${tglId}`).once('value');
        const data = snapshot.val();
        
        let totalTujuan = 0;
        let totalNoDO = 0;

        if (data) {
            const semuaTujuan = Object.keys(data).filter(key => key !== 'timestamp'); 
            totalTujuan = semuaTujuan.length;

            semuaTujuan.forEach(tujuanKey => {
                if (data[tujuanKey] && data[tujuanKey].data) {
                    totalNoDO += Object.keys(data[tujuanKey].data).length;
                }
            });
        }

        const elTujuan = document.getElementById('txt-total-tujuan');
        const elNoDO = document.getElementById('txt-total-nodo');
        
        if (elTujuan) elTujuan.innerText = totalTujuan;
        if (elNoDO) elNoDO.innerText = totalNoDO;

    } catch (e) {
        console.error("Gagal update statistik:", e);
    }
};

window.cacheMasterTujuanList = [];

function isDepoAtauStockPoint(item) {
    const teksGabungan = [
        item?.tujuan || '',
        item?.kode || '',
        item?.inisial || '',
        item?.kota || ''
    ].join(' ').toUpperCase();

    return (
        teksGabungan.includes('DEPO') ||
        teksGabungan.includes('STOCK POINT') ||
        /\bSP\b/.test(teksGabungan)
    );
}

window.loadMasterTujuanDropdown = async function() {
    try {
        let masterObj = null;

        if (window.rtdb) {
            const snap = await window.rtdb.ref('master_tujuan').once('value');
            if (snap.exists()) masterObj = snap.val();
        } else if (typeof firebase !== 'undefined' && firebase.database) {
            const snap = await firebase.database().ref('master_tujuan').once('value');
            if (snap.exists()) masterObj = snap.val();
        }

        if (!masterObj) {
            const res = await fetch("https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/master_tujuan.json");
            if (res.ok) {
                masterObj = await res.json();
            }
        }

        if (!masterObj || typeof masterObj !== 'object') return;

        const items = [];
        Object.keys(masterObj).forEach(key => {
            const entry = masterObj[key];
            if (!entry || typeof entry !== 'object') return;

            const kodeTujuan = String(entry.KODE_TUJUAN ?? entry.kode_tujuan ?? '').trim().toUpperCase();
            const tujuanLengkap = String(entry.TUJUAN ?? entry.tujuan ?? '').trim();
            const inisial = String(entry.INISIAL ?? entry.inisial ?? '').trim();
            const kota = String(entry.KOTA ?? entry.kota ?? '').trim();

            const candidate = {
                kode: kodeTujuan,
                tujuan: tujuanLengkap || key,
                inisial,
                kota
            };

            if (isDepoAtauStockPoint(candidate)) return;

            if (candidate.kode || candidate.tujuan) {
                items.push(candidate);
            }
        });

        items.sort((a, b) => {
            const cmpKode = a.kode.localeCompare(b.kode);
            return cmpKode !== 0 ? cmpKode : a.tujuan.localeCompare(b.tujuan);
        });

        window.cacheMasterTujuanList = items;
        window.renderDropdownKodeTujuan('');
    } catch (err) {
        console.error("Gagal memuat master_tujuan:", err);
    }
};

window.renderDropdownKodeTujuan = function(filterText = '') {
    const dropEl = document.getElementById('dropdown-kode-tujuan');
    const inputKode = document.getElementById('input-kode-tujuan');
    if (!dropEl || !inputKode) return;

    const q = String(filterText || '').trim().toUpperCase();
    const list = Array.isArray(window.cacheMasterTujuanList) ? window.cacheMasterTujuanList : [];

    const filtered = q
        ? list.filter(item =>
            (item.kode && item.kode.toUpperCase().includes(q)) ||
            (item.tujuan && item.tujuan.toUpperCase().includes(q)) ||
            (item.inisial && item.inisial.toUpperCase().includes(q))
          )
        : list;

    if (filtered.length === 0) {
        dropEl.innerHTML = `<div class="px-3 py-2 text-slate-400 italic">Tidak ada kode cocok (tetap bisa ketik manual)</div>`;
        return;
    }

    dropEl.innerHTML = filtered.slice(0, 40).map(item => `
        <button type="button"
            data-kode="${encodeURIComponent(item.kode)}"
            data-tujuan="${encodeURIComponent(item.tujuan)}"
            class="w-full text-left px-3 py-2 hover:bg-orange-50 border-b border-slate-100 last:border-b-0 flex flex-col cursor-pointer">
            <span class="font-black text-orange-600 text-[11px]">${item.kode || '-'}</span>
            <span class="text-[11px] text-slate-700 font-semibold leading-tight">${item.tujuan}</span>
        </button>
    `).join('');

    dropEl.querySelectorAll('button[data-tujuan]').forEach(btn => {
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            const kodeVal = decodeURIComponent(btn.getAttribute('data-kode') || '');
            const tujuanVal = decodeURIComponent(btn.getAttribute('data-tujuan') || '');
            inputKode.value = kodeVal;
            const inputNama = document.getElementById('input-nama-tujuan');
            if (inputNama) inputNama.value = tujuanVal;
            dropEl.classList.add('hidden');
        });
    });
};

window.sinkronNamaTujuanDariKode = function(kodeInputVal) {
    const inputNama = document.getElementById('input-nama-tujuan');
    if (!inputNama) return;

    const cleanKode = String(kodeInputVal || '').trim().toUpperCase();
    if (!cleanKode) {
        inputNama.value = '';
        return;
    }

    const list = (Array.isArray(window.cacheMasterTujuanList) ? window.cacheMasterTujuanList : [])
        .filter(item => !isDepoAtauStockPoint(item));

    let match = list.find(item => item.kode && item.kode.toUpperCase() === cleanKode);

    if (!match) {
        match = list.find(item => item.kode && item.kode.toUpperCase().startsWith(cleanKode));
    }

    if (match && match.tujuan) {
        inputNama.value = match.tujuan;
    }
};

window.initMasterTujuanInput = async function() {
    const inputKode = document.getElementById('input-kode-tujuan');
    const dropEl = document.getElementById('dropdown-kode-tujuan');

    if (inputKode && !inputKode.dataset.boundMasterTujuan) {
        inputKode.dataset.boundMasterTujuan = '1';

        inputKode.addEventListener('focus', () => {
            if (!window.cacheMasterTujuanList.length) {
                window.loadMasterTujuanDropdown();
            }
            window.renderDropdownKodeTujuan(inputKode.value);
            if (dropEl) dropEl.classList.remove('hidden');
        });

        inputKode.addEventListener('input', () => {
            const pos = inputKode.selectionStart;
            const upperVal = inputKode.value.toUpperCase();
            if (inputKode.value !== upperVal) {
                inputKode.value = upperVal;
                if (typeof pos === 'number') {
                    inputKode.setSelectionRange(pos, pos);
                }
            }
            window.renderDropdownKodeTujuan(inputKode.value);
            if (dropEl) dropEl.classList.remove('hidden');
            window.sinkronNamaTujuanDariKode(inputKode.value);
        });

        inputKode.addEventListener('change', () => {
            window.sinkronNamaTujuanDariKode(inputKode.value);
        });

        document.addEventListener('click', (e) => {
            if (!dropEl) return;
            if (!inputKode.contains(e.target) && !dropEl.contains(e.target)) {
                dropEl.classList.add('hidden');
            }
        });
    }

    await window.loadMasterTujuanDropdown();
};

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (typeof window.initMasterTujuanInput === 'function') {
            window.initMasterTujuanInput();
        }
    });
} else if (typeof window.initMasterTujuanInput === 'function') {
    window.initMasterTujuanInput();
}

window.prosesDataBosnet = function() {
    const rawText = document.getElementById('ta-bosnet-input').value.trim();
    const kodeTujuan = document.getElementById('input-kode-tujuan').value.toUpperCase();
    
    if (!rawText) {
        window.miuiAlert("Data masih kosong!");
        return;
    }

    let dataTerproses = {};

    if (rawText.startsWith('{') || rawText.startsWith('[')) {
        try {
            const parsed = JSON.parse(rawText);
            dataTerproses = parsed; 
        } catch (e) {
            console.error("Gagal proses data JSON:", e);
            window.miuiAlert("Format JSON tidak valid!");
            return;
        }
    } else {
        dataTerproses = window.parseDataBosnet(rawText, "WHNB-2");
    }
    
    if (Object.keys(dataTerproses).length > 0) {
        window.simpanKeFirebase(dataTerproses, kodeTujuan);
    } else {
        window.miuiAlert("Tidak ada data yang valid untuk diproses.");
    }
};

// 3. Parser Data Bosnet untuk WH-3
window.parseDataBosnet = function(rawText, targetGudang) {
    const lines = rawText.split('\n');
    let hasil = {}; 

    lines.forEach(line => {
        if (!line.includes(targetGudang)) return; 

        const match = line.match(/DO-HO\d+-\d+-(\d+)\s*([A-Za-z0-9-]+).*?(\d+\/\d+\/\d+\/\d+)/);

        if (match) {
            const [full, noDO, kodeRaw, rawQty] = match;
            const kodeBarang = kodeRaw.toUpperCase(); 
            const qtyParts = rawQty.split('/').map(Number);
            
            if (!hasil[noDO]) {
                hasil[noDO] = { tujuan: targetGudang, data: {} };
            }
            
            const valBal = qtyParts[1] || 0;
            const valRtg = qtyParts[2] || 0;
            const valPcs = qtyParts[3] || 0;
            const qtyKrt = qtyParts[0] || 0;

            hasil[noDO].data[kodeBarang] = {
                gudang: targetGudang,
                kodeBarang: kodeBarang,
                qtyUtama: qtyKrt,
                sub_qty: {
                    ball: valBal,
                    rtg: valRtg,
                    pcs: valPcs
                }
            };
        }
    });

    return hasil;
};

function bukaFileMutasi() {
    document.getElementById('input-file-mutasi').click();
}

window.prosesFileMutasi = async function(event) {
    const file = event.target.files[0];
    if (!file) return;

    const fileName = file.name;
    const parts = fileName.split(" "); 
    const tahunFile = parts[2]; 
    const fileDateStr = parts[3];
    
    if (!fileDateStr) {
        window.miuiAlert("Format nama file tidak valid!");
        return;
    }

    const [bln, tgl] = fileDateStr.split("-");
    const formattedFileDate = `${tgl}-${bln}-${tahunFile}`;

    const dropdownVal = document.getElementById('select-tanggal-muat').value; 
    
    if (!dropdownVal) {
        window.miuiAlert("Pilih tanggal muat terlebih dahulu!");
        return;
    }

    const y = dropdownVal.substring(0, 4);
    const m = dropdownVal.substring(4, 6);
    const d = dropdownVal.substring(6, 8);
    
    const dateFromDropdown = new Date(y, m - 1, d);
    dateFromDropdown.setDate(dateFromDropdown.getDate() - 1);
    
    const validExpectedDate = await window.getValidWorkingDateReverse(dateFromDropdown);
    
    const targetTgl = String(validExpectedDate.getDate()).padStart(2, '0');
    const targetBln = String(validExpectedDate.getMonth() + 1).padStart(2, '0');
    const targetThn = validExpectedDate.getFullYear();
    const targetDateStr = `${targetTgl}-${targetBln}-${targetThn}`;

    if (formattedFileDate !== targetDateStr) {
        window.miuiAlert(`Peringatan: File yang Anda pilih adalah mutasi tanggal ${formattedFileDate}, sedangkan untuk tanggal muat ${d}/${m}/${y}, sistem memerlukan file tanggal ${targetDateStr}. Import dibatalkan!`);
        event.target.value = ''; 
        return;
    }

    const noDOMutasi = `${parseInt(tgl)}${parseInt(bln)}${tahunFile.slice(-2)}`; 

    const reader = new FileReader();
    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        
        const worksheet = workbook.Sheets['RAK'];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { range: 2 });

        const dataWh3 = jsonData.filter(row => 
            row['Rak'] && row['Rak'].toString().includes('WH-3')
        );

        if (dataWh3.length === 0) {
            window.miuiAlert("Tidak ditemukan data WH-3 dalam file ini.");
            return;
        }

        const formattedData = {};
        formattedData[noDOMutasi] = {
            tujuan: "Z-MTS",
            data: {}
        };

        dataWh3.forEach((item) => {
            formattedData[noDOMutasi].data[item['Kode']] = {
                kodeBarang: item['Kode'],
                qtyUtama: parseInt(item['Ambil'] || 0),
                gudang: item['Rak']
            };
        });

        const ta = document.getElementById('ta-bosnet-input');
        ta.value = JSON.stringify(formattedData, null, 2);

        const inputKodeTujuan = document.getElementById('input-kode-tujuan');
        const inputNamaTujuan = document.getElementById('input-nama-tujuan');

        if (inputKodeTujuan) inputKodeTujuan.value = "Z-MTS";
        if (inputNamaTujuan) inputNamaTujuan.value = `MUTASI GUDANG WH-2 (${noDOMutasi})`;

        window.miuiAlert(`Berhasil memuat ${dataWh3.length} baris data Mutasi (${noDOMutasi}).`);
    };
    reader.readAsArrayBuffer(file);
};

window.simpanKeFirebase = async function(parsedData, kodeTujuan, namaLengkapTujuan) {
    const firestoreDB = window.db; 
    
    if (!firestoreDB) {
        window.miuiAlert("Error: Koneksi Database tidak ditemukan.");
        return;
    }
    
    const kodeClean = (kodeTujuan || "UNKNOWN").toUpperCase();
    
    let tglId = "";
    const selectTanggal = document.getElementById('select-tanggal-muat');

    if (kodeClean === "Z-MTS" && selectTanggal && selectTanggal.value) {
        tglId = selectTanggal.value;
    } else {
        let liburNasional = [];
        try {
            liburNasional = await window.getHariLiburNasional();
        } catch (e) {
            console.warn("Gagal ambil hari libur, lanjut tanpa pengecekan libur.");
        }

        const getNextWorkingDay = (date) => {
            let nextDate = new Date(date);
            nextDate.setDate(nextDate.getDate() + 1);
            while (nextDate.getDay() === 0 || liburNasional.includes(nextDate.toISOString().split('T')[0])) {
                nextDate.setDate(nextDate.getDate() + 1);
            }
            return nextDate;
        };

        const targetDate = getNextWorkingDay(new Date());
        tglId = targetDate.toISOString().split('T')[0].replace(/-/g, '');
    }
    
    const folderId = `${kodeClean}_${tglId}`;
    
    try {
        const folderRef = firestoreDB.collection("muat_wh3").doc(tglId).collection("datatujuan").doc(folderId);
        
        await folderRef.set({
            tujuan: kodeClean,
            nama_tujuan: namaLengkapTujuan || kodeClean,
            tanggal_kirim: tglId,
            status: "DRAFT",
            tipe: kodeClean === "Z-MTS" ? "MUTASI" : "BOSNET",
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        const batch = firestoreDB.batch();
        for (const noDO in parsedData) {
            if (parsedData.hasOwnProperty(noDO)) {
                const itemDoc = parsedData[noDO];
                const docRef = folderRef.collection("data").doc(noDO);
                
                const payloadData = {
                    meta: {
                        nobukti: noDO,
                        tujuan: itemDoc.tujuan || kodeClean,
                        total_muat: Object.values(itemDoc.data || {}).reduce((sum, it) => sum + Number(it.qty_b || it.qtyUtama || 0), 0)
                    },
                    data: itemDoc.data || {}
                };

                batch.set(docRef, payloadData); 
            }
        }
        await batch.commit();
        
        console.log("Data berhasil disimpan ke Firestore:", folderId);
        window.miuiAlert(`Data Berhasil Disimpan ke periode ${tglId}!`);
        
        if (typeof window.resetFormulir === 'function') window.resetFormulir();
        if (typeof window.renderTabelGabungan === 'function') await window.renderTabelGabungan();
        if (typeof window.updateTanggalDropdownMuatWH3 === 'function') await window.updateTanggalDropdownMuatWH3();
        
    } catch (error) {
        console.error("Gagal mengirim data ke Firestore:", error);
        window.miuiAlert("Error: Gagal menyimpan ke server: " + error.message);
    }
};

window.resetFormulir = function() {
    document.getElementById('input-kode-tujuan').value = "";
    document.getElementById('input-nama-tujuan').value = "";
    document.getElementById('ta-bosnet-input').value = "";
};

window.renderTabelGabungan = async function() {
    const selectTgl = document.getElementById('select-tanggal-muat');
    const tbody = document.getElementById('tabel-matriks-body');
    const thead = document.getElementById('tabel-matriks-head');

    if (!selectTgl || !tbody) {
        return; 
    }

    const tglId = selectTgl.value;
    const db = window.getFirestore();

    if (!tglId) {
        const elTotalTujuan = document.getElementById('txt-total-tujuan');
        const elTotalNodo = document.getElementById('txt-total-nodo');
        if (elTotalTujuan) elTotalTujuan.innerText = '0';
        if (elTotalNodo) elTotalNodo.innerText = '0';
        tbody.innerHTML = '<tr><td colspan="10" class="text-center p-4">Pilih tanggal terlebih dahulu</td></tr>';
        return;
    }

    try {
        const snapshot = await db.collection("muat_wh3").doc(tglId).collection("datatujuan").get();

        if (snapshot.empty) {
            const elTotalTujuan = document.getElementById('txt-total-tujuan');
            const elTotalNodo = document.getElementById('txt-total-nodo');
            if (elTotalTujuan) elTotalTujuan.innerText = '0';
            if (elTotalNodo) elTotalNodo.innerText = '0';
            tbody.innerHTML = '<tr><td colspan="10" class="text-center p-4">Data tidak ditemukan</td></tr>';
            return;
        }

        const polaUtama = ["CRR", "CRR EA", "THR EA", "THR", "MRMR", "MRR", "MJR HJ", "MJR", "MOB4A", "MOR2A EA", "MOR2A EB", "MOR2A", "MP", "PDR", "MTR3A", "PR-PKT", "PR-CUP", "MRSR", "LTGR", "MTGR", "MEB", "MOL", "MRL", "MTL", "ISEL"];
        
        const getSortScore = (kode) => {
            let k = kode.toUpperCase();
            for (let i = 0; i < polaUtama.length; i++) {
                let pola = polaUtama[i];
                if (k === pola || k.startsWith(pola + "-") || k.startsWith(pola + " ")) {
                    if (pola === "MOR2A" && (k.includes("MOR2A EA") || k.includes("MOR2A EB"))) continue;
                    if (pola === "THR" && k.includes("THR EA")) continue;
                    if (pola === "MJR" && k.includes("MJR HJ")) continue;
                    if (pola === "CRR" && k.includes("CRR EA")) continue;
                    return i + 1;
                }
            }
            for (let i = 0; i < polaUtama.length; i++) {
                if (k.includes(polaUtama[i])) {
                    return i + 1;
                }
            }
            return 999;
        };

        const getVarianScore = (kode) => {
            let k = kode.toUpperCase();
            if (k.includes("ZC")) return 1;
            if (k.includes("SSL")) return 2;
            if (k.includes("SLO")) return 3;
            if (k.includes("TDS")) return 4;
            if (k.includes("BAG")) return 5;
            if (k.includes("WRG")) return 6;
            if (k.includes("GTG")) return 7;
            if (k.includes("DRC")) return 8;
            return 0;
        };

        const getAngkaAkhir = (kode) => {
            const match = kode.match(/\d+/g);
            return match ? (parseInt(match.join('').slice(-4)) || 999) : 999;
        };

        let daftarBarangSet = new Set();
        let daftarBeceranSet = new Set();
        let groupTujuan = {}; 
        let groupTujuanBeceran = {};
        let totalNoDO = 0;

        for (const doc of snapshot.docs) {
            const itemTujuan = doc.data(); 
            const folderId = doc.id;
            const namaTujuan = itemTujuan.tujuan || folderId;

            const subSnapshot = await doc.ref.collection("data").get();
            const listNoDO = subSnapshot.docs.map(d => d.id);
            totalNoDO += listNoDO.length;

            if (!groupTujuan[namaTujuan]) {
                let labelNoDO = (listNoDO.length === 1) 
                    ? listNoDO[0] 
                    : (listNoDO[0] + "," + listNoDO.slice(1).map(id => id.slice(-2)).join(","));
                
                groupTujuan[namaTujuan] = { label: labelNoDO, data: {} };
                groupTujuanBeceran[namaTujuan] = {};
            }

            subSnapshot.docs.forEach(doDoc => {
                const rawDoc = doDoc.data();
                const dataBarang = rawDoc.data || rawDoc; 

                Object.keys(dataBarang).forEach(kode => {
                    const barang = dataBarang[kode];
                    if (barang && typeof barang === 'object') {
                        if (barang.qtyUtama !== undefined) {
                            daftarBarangSet.add(kode);
                            groupTujuan[namaTujuan].data[kode] = (groupTujuan[namaTujuan].data[kode] || 0) + parseInt(barang.qtyUtama || 0);
                        }

                        const subQ = barang.sub_qty;
                        if (subQ && (Number(subQ.ball) > 0 || Number(subQ.rtg) > 0 || Number(subQ.pcs) > 0)) {
                            let subParts = [];
                            if (Number(subQ.ball) > 0) subParts.push(`${subQ.ball} ball`);
                            if (Number(subQ.rtg) > 0) subParts.push(`${subQ.rtg} rtg`);
                            if (Number(subQ.pcs) > 0) subParts.push(`${subQ.pcs} pcs`);
                            
                            const subString = subParts.join(' ');
                            const subKey = `${kode} [${subString}]`;

                            daftarBeceranSet.add(subKey);
                            groupTujuanBeceran[namaTujuan][subKey] = subString;
                        }
                    }
                });
            });
        }
        
        const sortedBarang = Array.from(daftarBarangSet).sort((a, b) => {
            const scoreA1 = getSortScore(a), scoreB1 = getSortScore(b);
            if (scoreA1 !== scoreB1) return scoreA1 - scoreB1;
            const scoreA2 = getVarianScore(a), scoreB2 = getVarianScore(b);
            if (scoreA2 !== scoreB2) return scoreA2 - scoreB2;
            return getAngkaAkhir(a) - getAngkaAkhir(b);
        });

        const sortedBeceran = Array.from(daftarBeceranSet).sort();

        const elTotalTujuan = document.getElementById('txt-total-tujuan');
        const elTotalNodo = document.getElementById('txt-total-nodo');
        if (elTotalTujuan) elTotalTujuan.innerText = Object.keys(groupTujuan).length;
        if (elTotalNodo) elTotalNodo.innerText = totalNoDO;

        let row1 = `<th rowspan="2" class="p-3 border border-slate-500">KODE BARANG</th>`;
        let row2 = "";
        const listTujuanKeys = Object.keys(groupTujuan);
        
        listTujuanKeys.forEach(tujuan => {
            row1 += `<th class="p-2 text-center border border-slate-500 text-[10px]">${groupTujuan[tujuan].label}</th>`;
            row2 += `<th onclick="bukaModalUbahTanggal('${tujuan}')" 
                    class="p-1 text-center text-[11px] text-blue-600 font-bold border border-slate-500 cursor-pointer hover:bg-blue-100 transition-colors" 
                    title="Klik untuk mengubah tanggal muat tujuan ${tujuan}">
                    ${tujuan}
            </th>`;
        });
        
        row1 += `<th rowspan="2" class="p-3 border border-slate-500 text-center">TOTAL</th>
                 <th rowspan="2" class="p-3 border border-slate-500 text-center">PLT | KRT</th>`;
        if (thead) thead.innerHTML = `<tr>${row1}</tr><tr>${row2}</tr>`;

        tbody.innerHTML = '';

        sortedBarang.forEach(kode => {
            let rowTotal = 0;
            let cells = '';
            
            listTujuanKeys.forEach(tujuan => {
                const qty = groupTujuan[tujuan].data[kode] || 0;
                rowTotal += qty;
                cells += `<td class="p-3 text-center border border-slate-500">${qty > 0 ? qty : ''}</td>`;
            });

            let masterInfo = null;
            if (window.cacheMasterBarang) {
                const cleanKode = kode.trim().toUpperCase();
                const foundKey = Object.keys(window.cacheMasterBarang).find(k => k.trim().toUpperCase() === cleanKode);
                if (foundKey) {
                    masterInfo = window.cacheMasterBarang[foundKey];
                }
            }

            const qtyPerPalet = (masterInfo && masterInfo.QTY) ? parseInt(masterInfo.QTY) : 1;
            const hasilPlt = qtyPerPalet > 0 ? Math.floor(rowTotal / qtyPerPalet) : rowTotal;
            const sisaKrt = qtyPerPalet > 0 ? rowTotal % qtyPerPalet : 0;

            tbody.innerHTML += `
                <tr class="hover:bg-orange-50">
                    <td class="p-3 font-black text-slate-800 border border-slate-500">${kode}</td>
                    ${cells}
                    <td class="p-3 font-black text-center text-slate-800 border border-slate-500">${rowTotal}</td>
                    <td class="p-3 text-center border border-slate-500">
                        <span class="font-black text-emerald-600">${hasilPlt}</span> 
                        <span class="text-slate-300">|</span> 
                        <span class="font-black text-rose-600">${sisaKrt}</span>
                    </td>
                </tr>
            `;
        });

        if (sortedBeceran.length > 0) {
            tbody.innerHTML += `
                <tr class="bg-slate-100 border-t-2 border-slate-400">
                    <td colspan="${listTujuanKeys.length + 3}" class="p-1 text-center font-bold text-slate-500 text-[10px]">&nbsp;</td>
                </tr>
            `;

            sortedBeceran.forEach(subKey => {
                let cellsBeceran = '';
                let kodeAsli = subKey.split(' [')[0];

                listTujuanKeys.forEach(tujuan => {
                    const valBeceran = groupTujuanBeceran[tujuan][subKey] || '';
                    cellsBeceran += `<td class="p-3 text-center border border-slate-500 font-bold text-orange-900 text-[11px]">${valBeceran}</td>`;
                });

                tbody.innerHTML += `
                    <tr class="hover:bg-amber-50 bg-amber-50/30">
                        <td class="p-3 font-black text-orange-900 border border-slate-500">${kodeAsli} <span class="text-[9px] font-normal text-slate-600"></span></td>
                        ${cellsBeceran}
                        <td class="p-3 font-black text-center text-slate-600 border border-slate-500">-</td>
                        <td class="p-3 text-center border border-slate-500 text-[10px] text-slate-600 font-bold">BECERAN</td>
                    </tr>
                `;
            });
        }

    } catch (e) {
        console.error("Error sinkronisasi Firestore:", e);
        window.miuiAlert("Gagal memuat data dari Firestore: " + e.message);
    }
};

window.handleAmbilRakBlok = async function() {
    const tglMuat = document.getElementById('select-tanggal-muat').value;
    console.log("Mode: RAK & BLOK. Mengambil data untuk:", tglMuat);
    await window.renderTabelRakGabungan(); 
};

window.muatDropdownStok = async function(retryCount = 0) {
    const select = document.getElementById('select-tanggal-stok-wh3');
    
    if (!select) {
        if (retryCount < 5) {
            setTimeout(() => window.muatDropdownStok(retryCount + 1), 200);
            return;
        }
        console.log("Info: Elemen select-tanggal-stok-wh3 tidak ada di halaman ini, dilewati.");
        return;
    }

    const db = firebase.database();
    const ref = db.ref('stok_wh3');

    const snapshot = await ref.once('value');
    if (snapshot.exists()) {
        const data = snapshot.val();
        select.innerHTML = '<option value="">Pilih Stok WH-3</option>';

        Object.keys(data).sort().reverse().forEach(key => {
            const tglRaw = key.split('_')[1];
            if (tglRaw && tglRaw.length === 8) {
                const y = tglRaw.substring(0, 4);
                const m = tglRaw.substring(4, 6);
                const d = tglRaw.substring(6, 8);
                
                const option = document.createElement('option');
                option.value = tglRaw;
                option.textContent = `Stok WH-3 [ ${d}-${m}-${y} ]`;
                select.appendChild(option);
            }
        });
    }
};

window.renderTabelRakGabungan = async function() {
    console.log("Mulai menjalankan renderTabelRakGabungan...");
    const tglMuat = document.getElementById('select-tanggal-muat').value;
    const tglStok = document.getElementById('select-tanggal-stok-wh3').value;
    const tbody = document.getElementById('tabel-rak-body');
    const db = window.getFirestore();

    const snapshotMuat = await db.collection("muat_wh3").doc(tglMuat).collection("datatujuan").get();
    let rekapMuat = {}; 
    
    if (snapshotMuat.empty) {
        console.warn("Snapshot kosong!");
        tbody.innerHTML = '<tr><td colspan="9" class="text-center p-4">Tidak ada data muat.</td></tr>';
        return;
    }

    for (const doc of snapshotMuat.docs) {
        const subSnapshot = await doc.ref.collection("data").get();
        subSnapshot.docs.forEach(doDoc => {
            const barang = doDoc.data().data || doDoc.data();
            Object.keys(barang).forEach(k => {
                if(barang[k].qtyUtama) {
                    rekapMuat[k] = (rekapMuat[k] || 0) + parseInt(barang[k].qtyUtama);
                }
            });
        });
    }

    const polaUtama = ["CRR", "CRR EA", "THR EA", "THR", "MRMR", "MRR", "MJR HJ", "MJR", "MOB4A", "MOR2A EA", "MOR2A EB", "MOR2A", "MP", "PDR", "MTR3A", "PR-PKT", "PR-CUP", "MRSR", "LTGR", "MTGR", "MEB", "MOL", "MRL", "MTL", "ISEL"];
    
    const getSortScore = (kode) => {
        let k = kode.toUpperCase();
        for (let i = 0; i < polaUtama.length; i++) {
            let pola = polaUtama[i];
            if (k === pola || k.startsWith(pola + "-") || k.startsWith(pola + " ")) {
                if (pola === "MOR2A" && (k.includes("MOR2A EA") || k.includes("MOR2A EB"))) continue;
                if (pola === "THR" && k.includes("THR EA")) continue;
                if (pola === "MJR" && k.includes("MJR HJ")) continue;
                if (pola === "CRR" && k.includes("CRR EA")) continue;
                return i + 1;
            }
        }
        for (let i = 0; i < polaUtama.length; i++) {
            if (k.includes(polaUtama[i])) {
                return i + 1;
            }
        }
        return 999;
    };

    const getVarianScore = (kode) => {
        let k = kode.toUpperCase();
        if (k.includes("ZC")) return 1;
        if (k.includes("SSL")) return 2;
        if (k.includes("SLO")) return 3;
        if (k.includes("TDS")) return 4;
        if (k.includes("BAG")) return 5;
        if (k.includes("WRG")) return 6;
        if (k.includes("GTG")) return 7;
        if (k.includes("DRC")) return 8;
        return 0;
    };

    const getAngkaAkhir = (kode) => {
        const match = kode.match(/\d+/g);
        return match ? (parseInt(match.join('').slice(-4)) || 999) : 999;
    };

    const snapshotStok = await firebase.database().ref('stok_wh3/stokwh3_' + tglStok).once('value');
    const dataStok = snapshotStok.val() || {};

    tbody.innerHTML = '';
    
    Object.keys(rekapMuat).sort((a, b) => {
        const scoreA1 = getSortScore(a), scoreB1 = getSortScore(b);
        if (scoreA1 !== scoreB1) return scoreA1 - scoreB1;
        const scoreA2 = getVarianScore(a), scoreB2 = getVarianScore(b);
        if (scoreA2 !== scoreB2) return scoreA2 - scoreB2;
        return getAngkaAkhir(a) - getAngkaAkhir(b);
    }).forEach(kode => {
        const total = rekapMuat[kode];
        const stok = dataStok[kode] || { totalStok: 0, rak: '-', blok: '-', exp: '-' };
        const kekurangan = total - stok.totalStok;

        const masterInfo = window.cacheMasterBarang ? window.cacheMasterBarang[kode] : null;
        const qtyPerPalet = (masterInfo && masterInfo.QTY) ? parseInt(masterInfo.QTY) : 1;
        
        const pltTotal = Math.floor(total / qtyPerPalet);
        const krtTotal = total % qtyPerPalet;
        
        const kekuranganPositif = kekurangan > 0 ? kekurangan : 0;
        const pltKurang = Math.floor(kekuranganPositif / qtyPerPalet);
        const krtKurang = kekuranganPositif % qtyPerPalet;

        tbody.innerHTML += `
            <tr class="border-b hover:bg-slate-50">
                <td class="p-3 font-bold text-slate-800">${kode}</td>
                <td class="p-3 text-center text-slate-800">${total}</td>
                <td class="p-3 text-center text-slate-800">
                    <span class="font-black text-emerald-600">${pltTotal}</span> | 
                    <span class="font-black text-rose-600">${krtTotal}</span>
                </td>
                <td class="p-3 text-left text-slate-800">-</td>
                <td class="p-3 text-center text-slate-800">${stok.totalStok}</td>
                <td class="p-3 text-center font-bold ${kekurangan > 0 ? 'text-red-600' : 'text-emerald-600'}">${kekurangan}</td>
                <td class="p-3 text-center text-slate-800">
                    <span class="font-black text-emerald-600">${pltKurang}</span> | 
                    <span class="font-black text-rose-600">${krtKurang}</span>
                </td>
                <td class="p-3 text-left text-slate-800">-</td>
                <td class="p-3 text-left text-[10px] text-slate-800">-</td>
            </tr>
        `;
    });

    // --- 4. LOAD DATA TERSIMPAN (SINKRON DENGAN FIRESTORE) ---
    if (tglMuat) {
        try {
            const docRef = db.collection("muat_wh3").doc(tglMuat).collection("info_rak_blok").doc("data_rekap");
            const docSnapshot = await docRef.get();

            if (docSnapshot.exists) {
                const dataTersimpan = docSnapshot.data().data_per_item || {};
                
                const rows = tbody.querySelectorAll('tr');
                rows.forEach(row => {
                    const kode = row.cells[0].innerText;
                    const data = dataTersimpan[kode];
                    
                    if (data) {
                        row.cells[3].innerText = data.rak_ambil || '-';
                        row.cells[3].dataset.rakBeceran = data.rak_beceran || '';
                        row.cells[3].dataset.rakUtuhan = data.rak_utuhan || '';
                        row.cells[4].innerText = data.total_stok || '-';
                        row.cells[5].innerText = data.sisa_stok || '-';
                        
                        const sisa = parseInt(data.sisa_stok) || 0;
                        row.cells[5].className = `p-3 text-center font-bold ${sisa < 0 ? 'text-red-600' : 'text-emerald-600'}`;
                        
                        row.cells[6].innerHTML = data.plt_krt_sisa || '-';
                        
                        if (sisa < 0) {
                            row.cells[7].innerHTML = `<span class="text-red-600 font-black animate-pulse">${data.ambil_blok || '-'}</span>`;
                            row.cells[8].innerHTML = `<span class="text-gray-600 font-black">${data.exp_blok || '-'}</span>`;
                        } else {
                            row.cells[7].innerText = data.ambil_blok || '-';
                            row.cells[8].innerText = data.exp_blok || '-';
                        }
                    }
                });
            }
        } catch (error) {
            miuiAlert("Gagal memuat data rak & blok: " + error.message);
            console.error("Gagal memuat data rak & blok:", error);
        }
    }
    window.updateJudulRingkasan(tglMuat);
};

window.simpanDataRakBlok = async function(options = {}) {
    const { silent = false, tglStokDipakai = '' } = options;
    const btn = document.getElementById('btn-simpan-rak-blok');
    const selectTglMuat = document.getElementById('select-tanggal-muat');
    const tglMuat = selectTglMuat ? selectTglMuat.value : '';
    const firestoreDB = window.getFirestore ? window.getFirestore() : window.db;

    if (!tglMuat) {
        if (!silent && typeof window.miuiAlert === 'function') {
            window.miuiAlert("Pilih tanggal muat terlebih dahulu!");
        }
        return false;
    }

    if (!firestoreDB) {
        if (!silent && typeof window.miuiAlert === 'function') {
            window.miuiAlert("Koneksi Firestore belum siap.");
        }
        return false;
    }

    if (btn && !silent) {
        btn.disabled = true;
        btn.innerText = "MENYIMPAN...";
    }

    const rows = document.querySelectorAll('#tabel-rak-body tr');
    let dataUntukDisimpan = {};

    rows.forEach(row => {
        if (!row.cells || row.cells.length < 9) return;
        const kode = row.cells[0].innerText.trim();
        if (!kode || kode === "Data tidak ditemukan") return;

        dataUntukDisimpan[kode] = {
            rak_ambil: row.cells[3].innerText,
            rak_beceran: row.cells[3].dataset.rakBeceran || '',
            rak_utuhan: row.cells[3].dataset.rakUtuhan || '',
            total_stok: row.cells[4].innerText,
            sisa_stok: row.cells[5].innerText,
            plt_krt_sisa: row.cells[6].innerText,
            ambil_blok: row.cells[7].innerText,
            exp_blok: row.cells[8].innerText,
            tgl_stok_acuan: tglStokDipakai || (document.getElementById('select-tanggal-stok-wh3')?.value || ''),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };
    });

    try {
        const docRef = firestoreDB
            .collection("muat_wh3")
            .doc(tglMuat)
            .collection("info_rak_blok")
            .doc("data_rekap");

        await docRef.set({
            data_per_item: dataUntukDisimpan,
            lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
        });

        if (!silent && typeof window.miuiAlert === 'function') {
            window.miuiAlert("Data Rak & Blok berhasil disimpan ke periode muat " + tglMuat);
        }
        return true;
    } catch (error) {
        console.error("Gagal menyimpan ke Firestore:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Gagal menyimpan data: " + error.message);
        }
        return false;
    } finally {
        if (btn && !silent) {
            btn.disabled = false;
            btn.innerText = "SIMPAN RAK WH-3 & BLOK";
        }
    }
};

window.prosesOtomatisStok = async function(options = {}) {
    const { autoSave = true, dariDropdown = false } = options;
    const btn = document.getElementById('btn-proses-otomatis');
    const selectStok = document.getElementById('select-tanggal-stok-wh3');
    const tglStok = selectStok ? selectStok.value : '';

    if (!tglStok) {
        if (!dariDropdown && typeof window.miuiAlert === 'function') {
            window.miuiAlert("Pilih tanggal stok terlebih dahulu!");
        }
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.innerText = "MEMPROSES...";
    }

    try {
        const [snapshotStok, responseBlok] = await Promise.all([
            firebase.database().ref('stok_wh3/stokwh3_' + tglStok).once('value'),
            fetch("https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/stok_blok.json")
        ]);

        const dataStok = snapshotStok.val() || {};
        const dataBlok = await responseBlok.json() || {};

        const mapNamaBlok = (nama) => {
            const n = nama.toUpperCase();
            if (n.includes('RETUR')) return 'RT';
            if (n.includes('TEKOMAS')) return 'TK';
            if (n.includes('18CD')) return 'CD';
            if (n.includes('18E')) return 'E';
            if (n.includes('18F')) return 'F';
            if (n.includes('BLOK H')) return 'H';
            if (n.includes('PROMOSI')) return 'PR';
            return nama.replace('BLOK ', '');
        };

        const rows = document.querySelectorAll('#tabel-rak-body tr');

        rows.forEach(row => {
            if (!row.cells || row.cells.length < 9) return;
            const kode = row.cells[0].innerText.trim();
            const itemStok = dataStok[kode];
            const totalMuat = parseInt(row.cells[1].innerText) || 0;
            const master = window.cacheMasterBarang ? window.cacheMasterBarang[kode] : null;
            const konversi = (master && master.QTY) ? parseInt(master.QTY) : 1;

            if (itemStok) {
                const qtyBeceran = parseInt(itemStok.beceran) || 0;
                const qtyUtuhan = parseInt(itemStok.utuhan) || 0;
                const totalStok = qtyBeceran + qtyUtuhan;

                // Format Rak Ambil (Dipisah Beceraan & Utuhan)
                const detail = itemStok.detail_rak || {};
                const formatRak = (str) => str ? str.replace(/(\d+)([A-Za-z]+)(\d+)/g, "$1 $2 $3").trim() : "";

                let beceranParts = [];
                if (detail.beceran_rak && detail.beceran_qty_teks) {
                    let rakArray = detail.beceran_rak.split('+').map(r => formatRak(r));
                    let qtyArray = detail.beceran_qty_teks.split('+').map(q => q.trim());

                    for (let i = 0; i < rakArray.length; i++) {
                        let r = rakArray[i];
                        let q = qtyArray[i] || "";
                        if (r && q) {
                            beceranParts.push(`${r} = ${q}`);
                        } else if (r) {
                            beceranParts.push(r);
                        }
                    }
                } else if (detail.beceran_rak) {
                    beceranParts.push(`${formatRak(detail.beceran_rak)} = ${qtyBeceran}`);
                }

                let utuhanParts = [];
                if (detail.utuhan_rak) {
                    let utuhanArray = detail.utuhan_rak.split('+').map(u => formatRak(u.trim()));
                    utuhanArray.forEach(u => {
                        if (u) utuhanParts.push(u);
                    });
                }

                const teksBeceran = beceranParts.join(' + ');
                const teksUtuhan = utuhanParts.join(' + ');

                const rakPartsList = [...beceranParts, ...utuhanParts];
                const rakAmbil = rakPartsList.length > 0 ? rakPartsList.join(' + ') : "-";

                // Proses Ambil Blok & Exp Blok
                let ambilBlokArr = [];
                let expBlokArr = [];

                Object.keys(dataBlok).forEach(namaBlok => {
                    if (dataBlok[namaBlok] && dataBlok[namaBlok][kode]) {
                        const expData = dataBlok[namaBlok][kode];
                        let blokPlt = 0;
                        let expDetail = [];
                        Object.keys(expData).forEach(exp => {
                            const item = expData[exp];
                            blokPlt += parseInt(item.plt) || 0;
                            expDetail.push(`${exp.split('-')[0].substring(0,3).toUpperCase()}-${exp.split('-')[1]}:${item.plt}`);
                        });
                        const shortBlok = mapNamaBlok(namaBlok);
                        ambilBlokArr.push(`${shortBlok}:${blokPlt}`);
                        expBlokArr.push(`${shortBlok}: [${expDetail.join(' + ')}]`);
                    }
                });

                const kekurangan = totalStok - totalMuat;

                const absKekurangan = Math.abs(kekurangan);
                let pltSisa = Math.floor(absKekurangan / konversi);
                let krtSisa = absKekurangan % konversi;

                if (kekurangan < 0) {
                    if (pltSisa > 0) {
                        pltSisa = -pltSisa;
                    } else {
                        krtSisa = -krtSisa;
                    }
                }

                row.cells[3].innerText = rakAmbil;
                row.cells[3].dataset.rakBeceran = teksBeceran;
                row.cells[3].dataset.rakUtuhan = teksUtuhan;
                row.cells[4].innerText = totalStok;
                row.cells[5].innerText = kekurangan;
                row.cells[5].className = `p-3 text-center font-bold ${kekurangan < 0 ? 'text-red-600' : 'text-emerald-600'}`;

                let infoBlok = ambilBlokArr.length > 0 ? ambilBlokArr.join(' | ') : 'KOSONG!';
                let infoExp = expBlokArr.length > 0 ? expBlokArr.join(' | ') : '-';

                if (kekurangan < 0) {
                    row.cells[7].innerHTML = `<span class="text-red-600 font-black animate-pulse">AMBIL [ ${infoBlok} ]</span>`;
                    row.cells[8].innerHTML = `<span class="text-gray-600 font-black">${infoExp}</span>`;
                } else if (kekurangan < konversi) {
                    row.cells[7].innerText = ambilBlokArr.length > 0 ? `AMBIL [ ${infoBlok} ]` : '-';
                    row.cells[8].innerText = infoExp;
                } else {
                    row.cells[7].innerText = '-';
                    row.cells[8].innerText = '-';
                }

                row.cells[6].innerHTML = `<span class="font-black ${kekurangan < 0 ? 'text-red-600' : 'text-emerald-600'}">${pltSisa}</span> | <span class="font-black text-rose-600">${Math.abs(krtSisa)}</span>`;
            } else {
                // Jika stok rak kosong sama sekali (0)
                const kekurangan = 0 - totalMuat;
                const absKekurangan = Math.abs(kekurangan);
                let pltSisa = Math.floor(absKekurangan / konversi);
                let krtSisa = absKekurangan % konversi;
                if (pltSisa > 0) pltSisa = -pltSisa;
                else krtSisa = -krtSisa;

                row.cells[3].innerText = '-';
                row.cells[3].dataset.rakBeceran = '';
                row.cells[3].dataset.rakUtuhan = '';
                row.cells[4].innerText = '0';
                row.cells[5].innerText = kekurangan;
                row.cells[5].className = `p-3 text-center font-bold text-red-600`;
                row.cells[6].innerHTML = `<span class="font-black text-red-600">${pltSisa}</span> | <span class="font-black text-rose-600">${Math.abs(krtSisa)}</span>`;
                row.cells[7].innerHTML = `<span class="text-red-600 font-black animate-pulse">AMBIL [ KOSONG! ]</span>`;
                row.cells[8].innerText = '-';
            }
        });

        if (autoSave) {
            const tersimpan = await window.simpanDataRakBlok({ silent: true, tglStokDipakai: tglStok });
            if (tersimpan && typeof window.miuiAlert === 'function') {
                window.miuiAlert(`Rak & Blok stok ${tglStok} berhasil diproses dan langsung tersimpan otomatis.`);
            }
        } else if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Data Rak & Blok berhasil diproses.");
        }
    } catch (error) {
        console.error("Gagal memproses otomatis stok:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Gagal memproses Rak & Blok: " + error.message);
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerText = "PROSES RAK & BLOK";
        }
    }
};

document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'select-tanggal-stok-wh3') {
        if (event.target.value && typeof window.prosesOtomatisStok === 'function') {
            window.prosesOtomatisStok({ autoSave: true, dariDropdown: true });
        }
    }
});

window.bukaModalAmbil = function() {
    const modal = document.getElementById('modal-ambil-blok-custom');
    if (modal) {
        modal.classList.remove('hidden');
        window.isiDataReferensiModal();
        window.loadDataAlokasi();
        window.muatDropdownKodeDariStokBlok();
    }
};

window.tutupModalAmbil = function() {
    const modal = document.getElementById('modal-ambil-blok-custom');
    if (modal) {
        modal.classList.add('hidden');
    }
};

window.isiDataReferensiModal = function() {
    const panelRef = document.getElementById('panel-kebutuhan-referensi');
    const selectKode = document.getElementById('select-kode-ambil');
    
    panelRef.innerHTML = '';
    selectKode.innerHTML = '<option value="">-- Pilih Kode Barang --</option>';

    const rows = document.querySelectorAll('table tbody tr'); 
    
    rows.forEach(row => {
        const cellAmbil = Array.from(row.cells).find(cell => cell.innerText.includes('AMBIL ['));
        
        if (cellAmbil) {
            const kode = row.cells[0].innerText;
            const sisaStokRaw = row.cells[6].innerText.trim();
            const infoAmbil = cellAmbil.innerText;
            const infoExp = row.cells[8] ? row.cells[8].innerText.trim() : ""; 

            let pltBulat = 0;
            if (sisaStokRaw.includes('|')) {
                const parts = sisaStokRaw.split('|');
                const plt = parseInt(parts[0]);
                const krt = parseInt(parts[1]);
                pltBulat = krt > 0 ? (plt - 1) : plt;
            } else {
                pltBulat = parseInt(sisaStokRaw);
            }
            
            const totalAmbil = Math.abs(pltBulat);

            panelRef.innerHTML += `
                <div class="mb-2 p-2 bg-white rounded border border-orange-100">
                    <span class="font-black text-orange-600">${kode}</span> 
                    <span class="text-[12px] text-slate-600 font-bold">| Perlu Ambil: ${totalAmbil} PLT</span>
                    <div class="text-[12px]">
                        <span class="text-emerald-600">${infoAmbil}</span> 
                        <span class="text-slate-700">|</span> 
                        <span class="text-orange-500">${infoExp ? `[${infoExp}]` : '-'}</span>
                    </div>
                </div>`;
            
            selectKode.innerHTML += `<option value="${kode}" data-butuh="${totalAmbil}">${kode}</option>`;
        }
    });
};

window.muatDropdownKodeDariStokBlok = async function() {
    const selectKode = document.getElementById('select-kode-ambil');
    if (!selectKode) return;

    selectKode.innerHTML = '<option value="">-- Pilih Kode Barang --</option>';

    try {
        // Pastikan master barang tersedia untuk membaca INISIAL
        if (!window.cacheMasterBarang || Object.keys(window.cacheMasterBarang).length === 0) {
            if (typeof window.loadMasterBarang === 'function') {
                await window.loadMasterBarang();
            }
        }

        const FIREBASE_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/";
        const response = await fetch(`${FIREBASE_URL}stok_blok.json`);
        const allData = await response.json();

        if (!allData) return;

        const masterCache = window.cacheMasterBarang || {};
        const masterMapUpper = {};
        Object.keys(masterCache).forEach(k => {
            masterMapUpper[k.trim().toUpperCase()] = masterCache[k];
        });

        const getInisial = (kode) => {
            const cleanKode = String(kode || '').trim().toUpperCase();
            const info = masterMapUpper[cleanKode];
            const inisial = info ? (info.INISIAL || info.inisial || '') : '';
            return String(inisial || cleanKode).trim().toUpperCase();
        };

        let setKodeUnik = new Set();
        Object.keys(allData).forEach(namaBlok => {
            const blokData = allData[namaBlok];
            if (blokData) {
                Object.keys(blokData).forEach(kode => {
                    setKodeUnik.add(kode);
                });
            }
        });

        const sortedKode = Array.from(setKodeUnik).sort((a, b) => {
            const inisialA = getInisial(a);
            const inisialB = getInisial(b);
            const cmpInisial = inisialA.localeCompare(inisialB, 'id', { sensitivity: 'base' });
            if (cmpInisial !== 0) return cmpInisial;
            return String(a).localeCompare(String(b), 'id', { sensitivity: 'base' });
        });

        sortedKode.forEach(kode => {
            const opt = document.createElement('option');
            opt.value = kode;
            opt.text = kode;
            selectKode.appendChild(opt);
        });

        console.log("Dropdown kode barang berhasil dimuat & diurutkan per inisial dari stok_blok sejumlah:", setKodeUnik.size);
    } catch (e) {
        console.error("Gagal memuat daftar kode barang dari stok_blok:", e);
    }
};

const selectKodeAmbil = document.getElementById('select-kode-ambil');

if (selectKodeAmbil) {
    selectKodeAmbil.addEventListener('change', async function() {
        const kodeDipilih = this.value;
        const selectBlok = document.getElementById('select-blok-ambil');
        
        if (selectBlok) {
            selectBlok.innerHTML = '<option value="">-- Pilih Blok Asal --</option>';
        }
        
        if (!kodeDipilih || !selectBlok) return;

        try {
            const FIREBASE_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/";
            const response = await fetch(`${FIREBASE_URL}stok_blok.json`);
            const allData = await response.json();
            
            if (!allData) return;

            const master = window.dataMasterBarang || {};
            const inisialDicari = master[kodeDipilih]?.INISIAL || kodeDipilih;

            let groupBlok = {};

            Object.keys(allData).forEach(namaBlok => {
                const blokData = allData[namaBlok];
                
                Object.keys(blokData).forEach(kode => {
                    const infoBarang = master[kode] || { INISIAL: kode };
                    
                    if (infoBarang.INISIAL === inisialDicari || kode === kodeDipilih) {
                        const expData = blokData[kode];
                        
                        Object.keys(expData).forEach(exp => {
                            const item = expData[exp];
                            const plt = parseInt(item.plt) || 0;
                            const krt = parseInt(item.krt) || 0;
                            
                            if (plt > 0 || krt > 0) {
                                if (!groupBlok[namaBlok]) {
                                    groupBlok[namaBlok] = {
                                        totalPlt: 0,
                                        arrExpDetail: []
                                    };
                                }

                                groupBlok[namaBlok].totalPlt += plt;
                                groupBlok[namaBlok].arrExpDetail.push(`${exp}:${plt}`);
                            }
                        });
                    }
                });
            });

            Object.keys(groupBlok).forEach(namaBlok => {
                const dataBlok = groupBlok[namaBlok];
                const gabunganExp = dataBlok.arrExpDetail.join(' + ');

                let opt = document.createElement('option');
                opt.value = namaBlok;
                opt.dataset.maxPlt = dataBlok.totalPlt; 
                opt.text = `${namaBlok} : ${dataBlok.totalPlt} PLT [${gabunganExp}]`;
                selectBlok.appendChild(opt);
            });

        } catch (e) {
            console.error("Gagal memuat rincian blok dari database:", e);
        }
    });
}

const inputPltAmbil = document.getElementById('input-plt-ambil');
const selectBlokAmbil = document.getElementById('select-blok-ambil');

if (inputPltAmbil && selectBlokAmbil) {
    inputPltAmbil.addEventListener('input', function() {
        const inputVal = parseInt(this.value) || 0;
        const selectedOption = selectBlokAmbil.options[selectBlokAmbil.selectedIndex];
        
        if (!selectedOption || !selectedOption.value || !selectedOption.dataset.maxPlt) {
            return;
        }

        const maxPlt = parseInt(selectedOption.dataset.maxPlt) || 0;
        const namaBlok = selectedOption.value;

        if (inputVal > maxPlt) {
            if (typeof window.miuiAlert === 'function') {
                window.miuiAlert(`Stok di blok ${namaBlok} hanya tersisa ${maxPlt} Palet!, Silakan sesuaikan jumlah ambil atau ganti ke blok lain jika ada.`);
            } else {
                alert(`Peringatan: Stok di blok ${namaBlok} hanya tersisa ${maxPlt} Palet!`);
            }
            this.value = maxPlt;
        }
    });
}

window.getDataStokByKode = function(kode) {
    const rows = document.querySelectorAll('table tbody tr');
    let dataStok = [];
    
    rows.forEach(row => {
        if (row.cells[0].innerText.trim() === kode) {
            const textExp = row.cells[7].innerText; 
        }
    });
    return dataStok;
};

window.getNamaBlokPenuh = function(kodeSingkat) {
    const s = kodeSingkat.toUpperCase();
    const map = {
        'RT': 'RETUR',
        'TK': 'TEKOMAS',
        'CD': '18CD',
        'E':  '18E',
        'F':  '18F',
        'H':  'H',
        'PR': 'PROMOSI'
    };
    return map[s] || `${s}`;
};

let arrayDraftSementara = [];

window.tambahAlokasi = function() {
    const tglMuat = document.getElementById('select-tanggal-muat') ? document.getElementById('select-tanggal-muat').value : '';
    const kode = document.getElementById('select-kode-ambil').value;
    const selectBlokEl = document.getElementById('select-blok-ambil');
    const blok = selectBlokEl.value;
    const jumlah = parseInt(document.getElementById('input-plt-ambil').value);
    
    if (!tglMuat) {
        window.miuiAlert("Pilih tanggal muat terlebih dahulu!");
        return;
    }

    if (!kode || !blok || !jumlah) {
        window.miuiAlert("Lengkapi data kode, blok, dan jumlah!");
        return;
    }

    let infoExp = "EXP tidak tersedia";
    const selectedOption = selectBlokEl.options[selectBlokEl.selectedIndex];
    if (selectedOption && selectedOption.text) {
        let textOpt = selectedOption.text;
        let start = textOpt.indexOf('[');
        let end = textOpt.lastIndexOf(']');
        if (start !== -1 && end !== -1) {
            infoExp = textOpt.substring(start + 1, end).trim();
        }
    }
    
    const listRingkasan = document.getElementById('list-ringkasan');
    
    const placeholder = listRingkasan.querySelector('.italic');
    if (placeholder) {
        listRingkasan.innerHTML = '';
    }

    const idDraftTemp = 'draft_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);

    arrayDraftSementara.push({
        idTemp: idDraftTemp,
        kode: kode,
        blok: blok,
        jumlah: jumlah,
        exp: infoExp
    });

    renderDraftKePanel();

    document.getElementById('input-plt-ambil').value = '';
    document.getElementById('select-blok-ambil').selectedIndex = 0;
    document.getElementById('select-kode-ambil').selectedIndex = 0; 
};

function renderDraftKePanel() {
    const listRingkasan = document.getElementById('list-ringkasan');
    
    let groupBlok = {};
    arrayDraftSementara.forEach(item => {
        if (!groupBlok[item.blok]) groupBlok[item.blok] = [];
        groupBlok[item.blok].push(item);
    });

    listRingkasan.innerHTML = '';
    let grandTotal = 0;

    Object.keys(groupBlok).forEach(blok => {
        let items = groupBlok[blok];
        let totalBlok = items.reduce((sum, i) => sum + i.jumlah, 0);
        grandTotal += totalBlok;

        const namaPenuh = window.getNamaBlokPenuh ? window.getNamaBlokPenuh(blok) : blok;

        let blokContainer = document.createElement('div');
        blokContainer.className = "mb-4 border-b pb-2";
        blokContainer.innerHTML = `
            <div class="font-black text-orange-600 text-[11px] mb-1" id="total-blok-${blok}" data-total="${totalBlok}">
                ${namaPenuh} = ${totalBlok} PLT
            </div>
        `;

        items.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = "flex justify-between items-center text-[10px] ml-2 text-slate-800 mb-1";
            itemDiv.innerHTML = `
                <span>${item.kode} = ${item.jumlah} PLT [${item.exp}]</span>
                <button type="button" onclick="hapusItemDraft('${item.idTemp}')" 
                    style="background:#ef4444; color:#fff; border:none; padding:1px 5px; border-radius:3px; cursor:pointer; font-size:9px;" 
                    title="Hapus Item Draft">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;
            blokContainer.appendChild(itemDiv);
        });

        listRingkasan.appendChild(blokContainer);
    });

    const grandTotalEl = document.getElementById('grand-total-plt'); 
    if (grandTotalEl) {
        grandTotalEl.innerText = grandTotal + " PLT";
    }
}

window.hapusItemDraft = function(idTemp) {
    arrayDraftSementara = arrayDraftSementara.filter(item => item.idTemp !== idTemp);
    if (arrayDraftSementara.length === 0) {
        const listRingkasan = document.getElementById('list-ringkasan');
        listRingkasan.innerHTML = '<div class="text-[12px] text-slate-600 italic text-center">Belum ada data alokasi blok untuk tanggal ini</div>';
        if (document.getElementById('grand-total-plt')) {
            document.getElementById('grand-total-plt').innerText = "0 PLT";
        }
    } else {
        renderDraftKePanel();
    }
};

window.updateJudulRingkasan = function(tglMuat) {
    if (!tglMuat) return; 

    const year = tglMuat.substring(0, 4);
    const month = tglMuat.substring(4, 6) - 1; 
    const day = tglMuat.substring(6, 8);
    
    const dateObj = new Date(year, month, day);

    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const tanggalFormat = dateObj.toLocaleDateString('id-ID', options);

    const judulEl = document.getElementById('judul-ringkasan');
    if (judulEl) {
        judulEl.innerText = `Ambil ${tanggalFormat}:`;
    }
};

window.getExpDataDariTabel = function(kode, blok) {
    const rows = document.querySelectorAll('table tbody tr');
    let hasilExp = "EXP tidak tersedia";
    
    rows.forEach(row => {
        if (row.cells && row.cells[0] && row.cells[0].innerText.trim() === kode) {
            if (row.cells.length > 8 && row.cells[8]) {
                const cellExp = row.cells[8].innerText || "";
                const bagian = cellExp.split('|');
                
                bagian.forEach(item => {
                    if (item.toUpperCase().includes(blok.toUpperCase() + ':')) {
                        const start = item.indexOf('[');
                        const end = item.indexOf(']');
                        if (start !== -1 && end !== -1) {
                            hasilExp = item.substring(start + 1, end).trim();
                        }
                    }
                });
            }
        }
    });
    
    console.log("Mencari EXP untuk:", kode, blok, "Hasil:", hasilExp);
    return hasilExp;
};

window.updateGrandTotal = function(tambahan) {
    let el = document.getElementById('grand-total-plt');
    if (el) {
        let current = parseInt(el.innerText) || 0;
        let hasilBaru = Math.max(0, current + tambahan);
        el.innerText = hasilBaru + " PLT";
    }
};

window.simpanAmbil = async function() {
    const inputTgl = document.getElementById('select-tanggal-muat');
    const tglMuat = inputTgl ? inputTgl.value : ""; 
    
    if (!tglMuat) {
        window.miuiAlert("Tanggal muat belum dipilih!");
        return;
    }
    
    const docId = "muat_" + tglMuat; 
    
    if (arrayDraftSementara.length === 0) {
        window.miuiAlert("Ringkasan alokasi masih kosong!");
        return;
    }

    let groupBlok = {};
    let grandTotalHitung = 0;

    arrayDraftSementara.forEach(item => {
        if (!groupBlok[item.blok]) {
            groupBlok[item.blok] = {
                blok: item.blok,
                total_plt: 0,
                detail_barang: []
            };
        }
        groupBlok[item.blok].total_plt += item.jumlah;
        groupBlok[item.blok].detail_barang.push(`${item.kode} = ${item.jumlah} PLT [${item.exp}]`);
        grandTotalHitung += item.jumlah;
    });

    let dataAlokasi = Object.values(groupBlok);

    try {
        const db = firebase.firestore();
        await db.collection('muat_wh3')
                .doc(tglMuat)
                .collection('alokasi_ambil')
                .doc(docId) 
                .set({
                    timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                    tanggal_muat: tglMuat,
                    data: dataAlokasi,
                    total_grand: grandTotalHitung.toString()
                });

        window.miuiAlert("Data berhasil disimpan untuk tanggal muat " + tglMuat + "! Total: " + grandTotalHitung);
        
        arrayDraftSementara = [];
        loadDataAlokasi(); 
    } catch (error) {
        console.error("Gagal simpan: ", error);
        window.miuiAlert("Gagal menyimpan data ke Firestore!");
    }
};

window.statusModeEdit = false;

window.loadDataAlokasi = async function() {
    const listRingkasan = document.getElementById('list-ringkasan');
    const inputTgl = document.getElementById('select-tanggal-muat');
    const tglMuat = inputTgl ? inputTgl.value : ""; 
    
    const btnTambahUpdate = document.querySelector('button[onclick*="tambahAlokasi"]') || document.getElementById('btn-tambah-alokasi');

    if (!tglMuat) {
        listRingkasan.innerHTML = '<div class="text-[12px] text-slate-600 italic text-center">Pilih tanggal muat terlebih dahulu</div>';
        return;
    }

    const docId = "muat_" + tglMuat;
    listRingkasan.innerHTML = '<div class="text-[10px] text-slate-400 italic text-center">Memuat data alokasi...</div>';

    try {
        const db = firebase.firestore();
        const docRef = db.collection('muat_wh3').doc(tglMuat).collection('alokasi_ambil').doc(docId);
        const doc = await docRef.get();

        if (doc.exists) {
            window.statusModeEdit = true;
            if (btnTambahUpdate) {
                btnTambahUpdate.innerText = "UPDATE";
                btnTambahUpdate.className = btnTambahUpdate.className.replace('bg-orange-600', 'bg-blue-600');
            }

            const docData = doc.data();
            const dataFirestore = docData.data || []; 
            const totalGrand = docData.total_grand || "0"; 
            
            arrayDraftSementara = [];
            dataFirestore.forEach(group => {
                const blokName = group.blok;
                if (group.detail_barang && Array.isArray(group.detail_barang)) {
                    group.detail_barang.forEach(detailStr => {
                        let parts = detailStr.split('=');
                        let kode = parts[0] ? parts[0].trim() : "";
                        let sisa = parts[1] ? parts[1].trim() : "";
                        let jumlah = parseInt(sisa) || 0;
                        
                        let startExp = sisa.indexOf('[');
                        let endExp = sisa.lastIndexOf(']');
                        let exp = (startExp !== -1 && endExp !== -1) ? sisa.substring(startExp + 1, endExp) : "";

                        arrayDraftSementara.push({
                            idTemp: 'db_' + Math.random().toString(36).substr(2, 5),
                            kode: kode,
                            blok: blokName,
                            jumlah: jumlah,
                            exp: exp
                        });
                    });
                }
            });

            renderDraftKePanel();

            const grandTotalEl = document.getElementById('grand-total-plt'); 
            if (grandTotalEl) {
                grandTotalEl.innerText = totalGrand + " PLT";
            }

        } else {
            window.statusModeEdit = false;
            arrayDraftSementara = [];
            
            if (btnTambahUpdate) {
                btnTambahUpdate.innerText = "TAMBAH";
            }

            listRingkasan.innerHTML = '<div class="text-[12px] text-slate-600 italic text-center">Belum ada data alokasi blok untuk tanggal ini</div>';
            
            const grandTotalEl = document.getElementById('grand-total-plt'); 
            if (grandTotalEl) {
                grandTotalEl.innerText = "0 PLT";
            }
        }
    } catch (error) {
        console.error("Gagal memuat: ", error);
        listRingkasan.innerHTML = '<div class="text-[12px] text-red-500 italic text-center">Gagal memuat data</div>';
    }
    
    if (typeof window.updateJudulRingkasan === 'function') {
        window.updateJudulRingkasan();
    }
};

window.hapusDetailItem = async function(kodeBlok, indexDetail) {
    const inputTgl = document.getElementById('select-tanggal-muat');
    const tglMuat = inputTgl ? inputTgl.value : "";
    if (!tglMuat) return;

    const docId = "muat_" + tglMuat;
    const db = firebase.firestore();
    const docRef = db.collection('muat_wh3').doc(tglMuat).collection('alokasi_ambil').doc(docId);

    try {
        const docSnap = await docRef.get();
        if (!docSnap.exists) return;

        let docData = docSnap.data();
        let dataAlokasi = docData.data || [];

        let targetBlok = dataAlokasi.find(item => item.blok === kodeBlok);
        if (targetBlok && targetBlok.detail_barang) {
            targetBlok.detail_barang.splice(indexDetail, 1);

            let totalPltBaruBlok = 0;
            targetBlok.detail_barang.forEach(detailStr => {
                let match = detailStr.match(/=\s*(\d+)\s*PLT/i);
                if (match && match[1]) {
                    totalPltBaruBlok += parseInt(match[1]) || 0;
                }
            });
            targetBlok.total_plt = totalPltBaruBlok;

            if (targetBlok.detail_barang.length === 0) {
                dataAlokasi = dataAlokasi.filter(item => item.blok !== kodeBlok);
            }

            let grandTotalBaru = 0;
            dataAlokasi.forEach(item => {
                grandTotalBaru += parseInt(item.total_plt || 0);
            });

            await docRef.set({
                timestamp: firebase.firestore.FieldValue.serverTimestamp(),
                tanggal_muat: tglMuat,
                data: dataAlokasi,
                total_grand: grandTotalBaru.toString()
            });

            window.loadDataAlokasi();

            if (typeof window.miuiAlert === 'function') {
                window.miuiAlert("Item berhasil dihapus dan total diperbarui!");
            }
        }
    } catch (error) {
        console.error("Gagal menghapus item:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Gagal menghapus item dari database.");
        }
    }
};

window.kirimWaGrup = async function() {
    const tglMuat = document.getElementById('select-tanggal-muat').value;
    const db = window.getFirestore();

    try {
        const masterBarangRef = db.collection("bank_data").doc("master_barang");
        const masterSnap = await masterBarangRef.get();
        const masterData = masterSnap.exists ? masterSnap.data() : {};

        const docRef = db.collection("muat_wh3").doc(tglMuat)
                         .collection("alokasi_ambil").doc("muat_" + tglMuat);
        const doc = await docRef.get();

        if (!doc.exists) {
            window.miuiAlert("Data alokasi tidak ditemukan di Firestore!");
            return;
        }

        const data = doc.data().data;
        const judul = document.getElementById('judul-ringkasan').innerText;
        let lines = [`*${judul}*\n`];

        data.forEach(item => {
            const namaBlokLengkap = window.getNamaBlokPenuh(item.blok);
            
            lines.push(`*${namaBlokLengkap} = ${item.total_plt} PLT*`);
            
            item.detail_barang.forEach(detail => {
                let convertedDetail = detail;
                
                Object.keys(masterData).forEach(kodePenuh => {
                    if (detail.includes(kodePenuh)) {
                        const inisial = masterData[kodePenuh].INISIAL;
                        convertedDetail = detail.replace(kodePenuh, inisial);
                    }
                });

                lines.push(convertedDetail);
            });
            lines.push("");
        });

        const grandTotal = document.getElementById('grand-total-plt').innerText;
        lines.push(`*TOTAL AMBIL: ${grandTotal}*`);

        const pesan = lines.join('\n');
        const url = `https://wa.me/?text=${encodeURIComponent(pesan)}`;
        window.open(url, '_blank');

    } catch (error) {
        console.error("Error kirim WA:", error);
        window.miuiAlert("Gagal mengambil data untuk WA.");
    }
};


(function pasangFabKirimWaGrup() {
    const subpage = document.getElementById('subpage-muat-wh3');

    function subpageAktif() {
        if (!subpage) return true;
        return !subpage.classList.contains('translate-x-full') &&
            !subpage.classList.contains('hidden') &&
            getComputedStyle(subpage).display !== 'none';
    }

    function sinkronFab() {
        const existing = document.getElementById('fab-kirim-wa-grup');
        if (!subpageAktif()) {
            if (existing) existing.remove();
            return;
        }
        if (existing) return;

        const btn = document.createElement('button');
        btn.id = 'fab-kirim-wa-grup';
        btn.type = 'button';
        btn.textContent = 'KIRIM WA GRUP';
        btn.style.cssText = [
            'position:fixed',
            'right:16px',
            'bottom:20px',
            'z-index:9990',
            'padding:10px 15px',
            'border:none',
            'border-radius:999px',
            'background:#16a34a',
            'color:#ffffff',
            'font-family:"Century Gothic",Arial,sans-serif',
            'font-size:11px',
            'font-weight:800',
            'cursor:pointer',
            'box-shadow:0 6px 16px rgba(22,163,74,0.35)'
        ].join(';');

        btn.addEventListener('click', async function() {
            const tglMuat = document.getElementById('select-tanggal-muat')?.value;
            if (typeof window.updateJudulRingkasan === 'function' && tglMuat) {
                window.updateJudulRingkasan(tglMuat);
            }
            if (typeof window.loadDataAlokasi === 'function') {
                await window.loadDataAlokasi();
            }
            if (typeof window.kirimWaGrup === 'function') {
                await window.kirimWaGrup();
            }
        });

        document.body.appendChild(btn);
    }

    if (subpage) {
        new MutationObserver(sinkronFab).observe(subpage, {
            attributes: true,
            attributeFilter: ['class', 'style']
        });
    }

    if (typeof window.tutupSubPageMuatWH3 === 'function' && !window.tutupSubPageMuatWH3._fabHooked) {
        const oriTutup = window.tutupSubPageMuatWH3;
        window.tutupSubPageMuatWH3 = function() {
            const existing = document.getElementById('fab-kirim-wa-grup');
            if (existing) existing.remove();
            return oriTutup.apply(this, arguments);
        };
        window.tutupSubPageMuatWH3._fabHooked = true;
    }

    sinkronFab();
})();

window.tutupModalCetakMuatWh3 = function() {
    const modalEl = document.getElementById('miui-modal-cetak-muat-wh3');
    if (modalEl) {
        modalEl.remove();
    }
};

function ambilTanggalMuatWh3() {
    const elTgl =
        document.getElementById('select-tanggal-muat') ||
        document.getElementById('input-tgl-muat');
    const tglMuat = elTgl ? elTgl.value : '';

    if (!tglMuat) {
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Pilih tanggal muat terlebih dahulu!");
        } else {
            alert("Pilih tanggal muat terlebih dahulu!");
        }
        return null;
    }
    return tglMuat;
}

window.eksekusiCetakAmbilBlok = async function() {
    const tglMuat = ambilTanggalMuatWh3();
    if (!tglMuat) return;

    window.tutupModalCetakMuatWh3();

    try {
        if (typeof window.cetakDokumenVersi1 === 'function') {
            await window.cetakDokumenVersi1(tglMuat);
        } else if (typeof cetakDokumenVersi1 === 'function') {
            await cetakDokumenVersi1(tglMuat);
        }
    } catch (error) {
        console.error("Gagal memproses Cetak Ambil Blok:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Terjadi kesalahan saat mencetak dokumen ambil blok.");
        } else {
            alert("Terjadi kesalahan saat mencetak dokumen ambil blok.");
        }
    }
};

window.eksekusiCetakAmbilRak = async function() {
    const tglMuat = ambilTanggalMuatWh3();
    if (!tglMuat) return;

    window.tutupModalCetakMuatWh3();

    try {
        if (typeof window.cetakDokumenVersi2 === 'function') {
            await window.cetakDokumenVersi2(tglMuat);
        } else if (typeof cetakDokumenVersi2 === 'function') {
            await cetakDokumenVersi2(tglMuat);
        }
    } catch (error) {
        console.error("Gagal memproses Cetak Ambil Rak:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Terjadi kesalahan saat mencetak dokumen ambil rak.");
        } else {
            alert("Terjadi kesalahan saat mencetak dokumen ambil rak.");
        }
    }
};

window.bukaModalCetakMuatWh3 = function() {
    const tglMuat = ambilTanggalMuatWh3();
    if (!tglMuat) return;

    window.tutupModalCetakMuatWh3();

    const modalHtml = `
    <div id="miui-modal-cetak-muat-wh3" style="display: flex; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.55); z-index: 9999; justify-content: center; align-items: center; font-family: 'Century Gothic', Arial, sans-serif;">
        <div style="background: #ffffff; width: 460px; max-width: 95vw; border-radius: 8px; box-shadow: 0 8px 25px rgba(0,0,0,0.25); overflow: hidden; animation: miuiScaleUp 0.2s ease-in-out;">
            <!-- Header Dark Gradient -->
            <div style="background: linear-gradient(to bottom, #323232, #202020); color: #ffffff; padding: 12px 16px; font-weight: 600; font-size: 12px; letter-spacing: 0.4px; border-bottom: 1px solid #151515; display: flex; justify-content: space-between; align-items: center;">
                <span>🖨️ Pengaturan Cetak Dokumen Muat WH-3</span>
                <button type="button" onclick="tutupModalCetakMuatWh3()"
                    onmouseover="this.style.color='#f87171'"
                    onmouseout="this.style.color='#ffffff'"
                    style="background: none; border: none; color: #ffffff; font-size: 16px; line-height: 1; cursor: pointer; font-weight: bold; padding: 0 2px;">✕</button>
            </div>

            <!-- Body Content -->
            <div style="padding: 16px;">
                <!-- 2 Tombol Besar Sejajar ke Kanan -->
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px;">
                    <button type="button" onclick="eksekusiCetakAmbilBlok()"
                        style="padding: 16px 12px; background-color: #ff9800; color: #1e293b; border: none; border-radius: 6px; font-size: 12px; font-weight: 900; text-transform: uppercase; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.12); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center;">
                        <span style="font-size: 18px;">🧱</span>
                        <span>Cetak Ambil Blok</span>
                    </button>

                    <button type="button" onclick="eksekusiCetakAmbilRak()"
                        style="padding: 16px 12px; background-color: #02c723; color: #1e293b; border: none; border-radius: 6px; font-size: 12px; font-weight: 900; text-transform: uppercase; cursor: pointer; box-shadow: 0 2px 4px rgba(0,0,0,0.12); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; text-align: center;">
                        <span style="font-size: 18px;">📦</span>
                        <span>Cetak Ambil Rak</span>
                    </button>
                </div>

                <!-- Keterangan Cara Cetak di Bawah Tombol -->
                <div style="margin-top: 14px; padding: 10px 12px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 10px; color: #475569; line-height: 1.55;">
                    <div style="font-weight: 800; color: #1e293b; margin-bottom: 4px; text-transform: uppercase;">Keterangan Cara Cetak:</div>
                    <div>• <b>Cetak Ambil Blok</b>: Mencetak dokumen muat beserta saran alokasi & ringkasan ambil blok (Versi 1).</div>
                    <div>• <b>Cetak Ambil Rak</b>: Mencetak dokumen muat beserta daftar lokasi rak ambil (Versi 2).</div>
                    <div>• Jumlah salinan (<i>copies</i>) dapat diatur langsung pada jendela dialog cetak browser.</div>
                </div>
            </div>

            <!-- Footer Batal -->
            <div style="background-color: #f8fafc; padding: 10px 16px; display: flex; justify-content: flex-end; border-top: 1px solid #e2e8f0;">
                <button type="button" onclick="tutupModalCetakMuatWh3()"
                    style="background-color: #e2e8f0; color: #334155; border: none; padding: 7px 14px; border-radius: 5px; font-size: 10px; font-weight: bold; cursor: pointer; text-transform: uppercase;">
                    Batal
                </button>
            </div>
        </div>
    </div>
    <style>
        @keyframes miuiScaleUp {
            from { transform: scale(0.92); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
        }
    </style>`;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
};

window.cetakSemuaVersi = function() {
    window.bukaModalCetakMuatWh3();
};

window.cetakDokumenVersi1 = async function(tglMuat) {
    const elJudul = document.getElementById('judul-ringkasan');
    const judul = elJudul ? elJudul.innerText : "DATA MUAT";

    const tbodyUtama = document.getElementById('tabel-matriks-body');
    const tabelUtama = tbodyUtama ? tbodyUtama.closest('table') : document.querySelector('table');
    const theadContent = tabelUtama && tabelUtama.querySelector('thead')
        ? tabelUtama.querySelector('thead').innerHTML
        : '';
    const rows = tbodyUtama ? tbodyUtama.querySelectorAll('tr') : [];

    const getInisialKode = (kodeAsli) => {
        if (!window.cacheMasterBarang) return kodeAsli;
        const clean = kodeAsli.trim().toUpperCase();
        const foundKey = Object.keys(window.cacheMasterBarang).find(k => k.trim().toUpperCase() === clean);
        if (foundKey && window.cacheMasterBarang[foundKey]) {
            const info = window.cacheMasterBarang[foundKey];
            return info.inisial || info.INISIAL || kodeAsli;
        }
        return kodeAsli;
    };

    let rowsUtamaHtml = '';
    rows.forEach(row => {
        if (row.closest('#miui-modal-mutasi-depo') || row.closest('#modal-ambil-blok-custom')) return;

        const selTotal = row.cells[row.cells.length - 2]?.innerText.trim();
        const isBeceranRow = row.cells[row.cells.length - 1]?.innerText.trim() === "BECERAN";

        if (!isBeceranRow && selTotal !== "" && selTotal !== "-" && !isNaN(selTotal)) {
            let clonedRow = row.cloneNode(true);
            if (clonedRow.cells.length > 0) {
                const cellKode = clonedRow.cells[0];
                const kodeLengkap = cellKode.innerText.trim();
                cellKode.innerText = getInisialKode(kodeLengkap);
            }
            rowsUtamaHtml += `<tr>${clonedRow.innerHTML}</tr>`;
        }
    });

    let catatanBeceranList = [];
    try {
        const inputTglCetak = document.getElementById('select-tanggal-muat');
        const tglMuatCetak = inputTglCetak ? inputTglCetak.value : "";

        if (tglMuatCetak) {
            const dbCetak = firebase.firestore();
            const snapshotTujuan = await dbCetak.collection("muat_wh3").doc(tglMuatCetak).collection("datatujuan").get();

            for (const doc of snapshotTujuan.docs) {
                const itemTujuan = doc.data();
                const namaTujuan = itemTujuan.tujuan || doc.id;

                const subSnapshot = await doc.ref.collection("data").get();
                subSnapshot.docs.forEach(doDoc => {
                    const rawDoc = doDoc.data();
                    const dataBarang = rawDoc.data || rawDoc;

                    Object.keys(dataBarang).forEach(kode => {
                        const barang = dataBarang[kode];
                        if (barang && typeof barang === 'object') {
                            const subQ = barang.sub_qty;
                            if (subQ && (Number(subQ.ball) > 0 || Number(subQ.rtg) > 0 || Number(subQ.pcs) > 0)) {
                                let subParts = [];
                                if (Number(subQ.ball) > 0) subParts.push(`${subQ.ball} ball`);
                                if (Number(subQ.rtg) > 0) subParts.push(`${subQ.rtg} rtg`);
                                if (Number(subQ.pcs) > 0) subParts.push(`${subQ.pcs} pcs`);

                                let inisialBarang = getInisialKode(kode);
                                catatanBeceranList.push(`• ${namaTujuan} = ${inisialBarang} [ ${subParts.join(', ')} ]`);
                            }
                        }
                    });
                });
            }
        }
    } catch (e) {
        console.error("Gagal mengambil data beceran dari Firestore untuk cetak: ", e);
    }

    const panelRaw = document.getElementById('panel-kebutuhan-referensi').innerText;
    const lines = panelRaw.split('\n');

    let cleanData = 'AMBIL     | PLT | LOKASI BLOK\n';
    cleanData += '------------------------------------------------\n';

    for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('Perlu Ambil:')) {
            const parts = lines[i].split('|');
            const kode = parts[0].trim();
            const plt = parts[1].replace('Perlu Ambil:', '').replace('PLT', '').trim();

            let cleanDetail = (lines[i+1] || '').replace('AMBIL', '').trim();

            let nextLine = (lines[i+2] || '').trim();
            if (nextLine && !nextLine.includes(' | [') && !nextLine.includes('Perlu Ambil:')) {
                cleanDetail += ' ' + nextLine;
                i++;
            }

            const expSplitIndex = cleanDetail.indexOf(' | [');
            if (expSplitIndex !== -1) {
                cleanDetail = cleanDetail.substring(0, expSplitIndex).trim();
            }

            const lastCloseBracketIdx = cleanDetail.lastIndexOf(']');
            if (lastCloseBracketIdx !== -1) {
                cleanDetail = cleanDetail.substring(0, lastCloseBracketIdx + 1).trim();
            }

            cleanData += `${kode.padEnd(9)} | ${plt.padEnd(3)} | ${cleanDetail}\n`;
            i++;
        }
    }

    let ringkasanHtml = '';
    try {
        const inputTglCetak = document.getElementById('select-tanggal-muat');
        const tglMuatCetak = inputTglCetak ? inputTglCetak.value : "";
        if (tglMuatCetak) {
            const dbCetak = firebase.firestore();
            const docRefCetak = await dbCetak.collection('muat_wh3').doc(tglMuatCetak).collection('alokasi_ambil').doc("muat_" + tglMuatCetak).get();

            if (docRefCetak.exists) {
                const docDataCetak = docRefCetak.data();
                const dataFirestoreCetak = docDataCetak.data || (Array.isArray(docDataCetak) ? docDataCetak : []);

                let teksRingkasanGabungan = '';
                dataFirestoreCetak.forEach(group => {
                    teksRingkasanGabungan += `<u><b>${group.blok} = ${group.total_plt} PLT</b></u>\n`;
                    if (group.detail_barang && Array.isArray(group.detail_barang)) {
                        group.detail_barang.forEach(det => {
                            teksRingkasanGabungan += `${det}\n`;
                        });
                    }
                    teksRingkasanGabungan += '\n';
                });
                ringkasanHtml = teksRingkasanGabungan.trim();
            }
        }
    } catch (e) {
        console.error("Gagal ambil data ringkasan alokasi Firestore: ", e);
    }

    const elGrandTotal = document.getElementById('grand-total-plt');
    const grandTotalText = elGrandTotal ? elGrandTotal.innerText : '0 PLT';

    let catatanBeceranHtml = '';
    if (catatanBeceranList.length > 0) {
        catatanBeceranList.forEach(itemCatatan => {
            catatanBeceranHtml += `<div>${itemCatatan}</div>`;
        });
    }

    const finalHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Daftar Muat WH-3 & ${judul}</title>
        <style>
            @page { size: 215mm 330mm portrait; margin: 20mm 1mm 1mm 1mm; }
            body {
                font-family: 'Century Gothic', sans-serif;
                font-size: 10pt;
                margin: 0;
                padding: 0;
                color: #000;
                background: #fff;
                -webkit-print-color-adjust: exact;
            }

            table { width: 100%; border-collapse: collapse; margin-bottom: 6px; table-layout: fixed; }
            th, td { border: 1px solid #000; padding: 2px 3px; text-align: center; font-family: 'Century Gothic', sans-serif; font-size: 10pt; }

            table td:first-child {
                font-weight: bold;
                text-align: left;
                padding-left: 5px;
                width: 75px;
            }

            .judul-tabel { font-weight: bold; font-size: 13pt; text-align: center; margin-bottom: 6px; }

            .box-catatan-beceran {
                border: 1px solid #000;
                padding: 5px 8px;
                margin-bottom: 8px;
                font-size: 10pt;
                font-family: 'Century Gothic', sans-serif;
                background-color: #fff;
            }
            .box-catatan-title {
                font-weight: bold;
                text-decoration: underline;
                margin-bottom: 3px;
                font-size: 9.5pt;
            }

            .container-bawah {
                display: flex;
                gap: 10px;
                margin-top: 4px;
                align-items: flex-start;
                width: 100%;
            }
            .kolom-kiri {
                flex: 1.1;
                min-width: 0;
            }
            .kolom-kanan {
                flex: 1;
                border-left: 1px dashed #000;
                padding-left: 10px;
                min-width: 0;
            }

            .wrapper-kanan-pas {
                display: flex;
                flex-direction: column;
                align-self: flex-start;
                width: 100%;
            }

            .section-title {
                font-weight: bold;
                font-size: 10pt;
                text-decoration: underline;
                margin-bottom: 4px;
            }

            .info-blok {
                font-family: 'Courier New', monospace;
                white-space: pre-wrap;
                word-break: break-word;
                overflow-wrap: break-word;
                font-size: 10pt;
                line-height: 1.2;
            }

            .info-ringkasan {
                font-family: 'Courier New', monospace;
                white-space: pre-wrap;
                word-break: break-word;
                overflow-wrap: break-word;
                font-size: 10pt;
                line-height: 1.2;
                margin: 0;
                padding: 0;
                text-align: left;
            }
        </style>
    </head>
    <body>
        <div class="judul-tabel">DAFTAR MUAT WH-3 & ${judul}</div>
        <table><thead>${theadContent}</thead><tbody>${rowsUtamaHtml}</tbody></table>

        ${catatanBeceranList.length > 0 ? `
        <div class="box-catatan-beceran">
            <div class="box-catatan-title">CATATAN MUATAN BECERAN:</div>
            ${catatanBeceranHtml}
        </div>
        ` : ''}

        <div class="container-bawah">
            <div class="kolom-kiri">
                <div class="section-title">SARAN ALOKASI AMBIL BLOK:</div>
                <div class="info-blok">${cleanData}</div>
            </div>

            <div class="kolom-kanan">
                <div class="wrapper-kanan-pas">
                    <div class="section-title">RINGKASAN AMBIL BLOK:</div>
                    <div class="info-ringkasan">${ringkasanHtml}</div>

                    <div style="margin-top: 2px; font-weight: bold; font-size: 11pt; border-top: 1px solid #000; padding-top: 2px; font-family: 'Courier New', monospace; text-align: left;">
                        TOTAL AMBIL: ${grandTotalText}
                    </div>
                </div>
            </div>
        </div>

        <script>
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 300);
            };
            window.onafterprint = function() {
                window.close();
            };
        </script>
    </body>
    </html>`;

    try {
        const win = window.open("", "_blank");
        if (win) {
            win.document.open();
            win.document.write(finalHtml);
            win.document.close();
        } else {
            if (typeof window.miuiAlert === 'function') {
                window.miuiAlert("Pop-up diblokir oleh browser! Harap izinkan pop-up untuk situs ini.");
            } else {
                alert("Pop-up diblokir oleh browser! Harap izinkan pop-up untuk situs ini.");
            }
        }
    } catch (e) {
        miuiAlert("Gagal cetak: " + e.message);
    }
};

window.cetakDokumenVersi2 = async function(tglMuat) {
    // 1. Ambil Judul dan Tabel Utama dari Layar
    const elJudul = document.getElementById('judul-ringkasan');
    const judul = elJudul ? elJudul.innerText : "DATA MUAT";

    const tbodyUtama = document.getElementById('tabel-matriks-body');
    const tabelUtama = tbodyUtama ? tbodyUtama.closest('table') : document.querySelector('table');
    const theadContent = tabelUtama && tabelUtama.querySelector('thead')
        ? tabelUtama.querySelector('thead').innerHTML
        : '';
    const rows = tbodyUtama ? tbodyUtama.querySelectorAll('tr') : [];

    // --- HELPER INISIAL KODE ---
    const getInisialKode = (kodeAsli) => {
        if (!window.cacheMasterBarang) return kodeAsli;
        const clean = kodeAsli.trim().toUpperCase();
        const foundKey = Object.keys(window.cacheMasterBarang).find(k => k.trim().toUpperCase() === clean);
        if (foundKey && window.cacheMasterBarang[foundKey]) {
            const info = window.cacheMasterBarang[foundKey];
            return info.inisial || info.INISIAL || kodeAsli;
        }
        return kodeAsli;
    };

    let rowsUtamaHtml = '';
    rows.forEach(row => {
        if (row.closest('#miui-modal-mutasi-depo') || row.closest('#modal-ambil-blok-custom')) return;

        const selTotal = row.cells[row.cells.length - 2]?.innerText.trim();
        const isBeceranRow = row.cells[row.cells.length - 1]?.innerText.trim() === "BECERAN";

        if (!isBeceranRow && selTotal !== "" && selTotal !== "-" && !isNaN(selTotal)) {
            let clonedRow = row.cloneNode(true);
            if (clonedRow.cells.length > 0) {
                const cellKode = clonedRow.cells[0];
                const kodeLengkap = cellKode.innerText.trim();
                cellKode.innerText = getInisialKode(kodeLengkap);
            }
            rowsUtamaHtml += `<tr>${clonedRow.innerHTML}</tr>`;
        }
    });

    // 2. Definisi Logika Sorting
    const polaUtama = ["CRR", "CRR EA", "THR EA", "THR", "MRMR", "MRR", "MJR HJ", "MJR", "MOB4A", "MOR2A EA", "MOR2A EB", "MOR2A", "MP", "PDR", "MTR3A", "PR-PKT", "PR-CUP", "MRSR", "LTGR", "MTGR", "MEB", "MOL", "MRL", "MTL", "ISEL"];

    const getSortScore = (kode) => {
        let k = kode.toUpperCase();
        for (let i = 0; i < polaUtama.length; i++) {
            if (k.includes(polaUtama[i])) {
                if (polaUtama[i] === "MOR2A" && (k.includes("MOR2A EA") || k.includes("MOR2A EB"))) continue;
                if (polaUtama[i] === "THR" && k.includes("THR EA")) continue;
                if (polaUtama[i] === "MJR" && k.includes("MJR HJ")) continue;
                if (polaUtama[i] === "CRR" && k.includes("CRR EA")) continue;
                return i + 1;
            }
        }
        return 999;
    };

    const getVarianScore = (kode) => {
        let k = kode.toUpperCase();
        if (k.includes("ZC")) return 1;
        if (k.includes("SSL")) return 2;
        if (k.includes("SLO")) return 3;
        if (k.includes("TDS")) return 4;
        if (k.includes("BAG")) return 5;
        if (k.includes("WRG")) return 6;
        if (k.includes("GTG")) return 7;
        return 0;
    };

    const getAngkaAkhir = (kode) => {
        const match = kode.match(/\d+/g);
        return match ? (parseInt(match.join('').slice(-4)) || 999) : 999;
    };

    // 3. Ambil Data Rak & Data Alokasi Blok dari Firestore
    let rowsRakHtml = '';
    try {
        const db = window.getFirestore();
        if (db && tglMuat) {
            const [docSnap, alokasiSnap] = await Promise.all([
                db.collection("muat_wh3").doc(tglMuat).collection("info_rak_blok").doc("data_rekap").get(),
                db.collection("muat_wh3").doc(tglMuat).collection("alokasi_ambil").doc("muat_" + tglMuat).get()
            ]);

            // Pemetaan blok yang sudah dialokasikan di modal Data Ambil Blok per kode barang
            let mapBlokDiambil = {};
            if (alokasiSnap.exists) {
                const alokasiData = alokasiSnap.data().data || [];
                alokasiData.forEach(group => {
                    const namaBlokRaw = String(group.blok || '').trim().toUpperCase();
                    const labelBlok = namaBlokRaw.startsWith('BLOK ') ? namaBlokRaw : `BLOK ${namaBlokRaw}`;
                    if (Array.isArray(group.detail_barang)) {
                        group.detail_barang.forEach(det => {
                            const kodeDet = det.split('=')[0]?.trim().toUpperCase();
                            if (kodeDet) {
                                if (!mapBlokDiambil[kodeDet]) mapBlokDiambil[kodeDet] = [];
                                if (!mapBlokDiambil[kodeDet].includes(labelBlok)) {
                                    mapBlokDiambil[kodeDet].push(labelBlok);
                                }
                            }
                        });
                    }
                });
            }

            if (docSnap.exists) {
                const dataPerItem = docSnap.data().data_per_item || {};

                const sortedCodes = Object.keys(dataPerItem).sort((a, b) => {
                    const scoreA1 = getSortScore(a), scoreB1 = getSortScore(b);
                    if (scoreA1 !== scoreB1) return scoreA1 - scoreB1;
                    const scoreA2 = getVarianScore(a), scoreB2 = getVarianScore(b);
                    if (scoreA2 !== scoreB2) return scoreA2 - scoreB2;
                    return getAngkaAkhir(a) - getAngkaAkhir(b);
                });

                sortedCodes.forEach(kode => {
                    const itemData = dataPerItem[kode];
                    const rakAmbilRaw = (itemData.rak_ambil || '').trim();
                    const sisaStokNum = parseInt(itemData.sisa_stok) || 0;
                    const totalStokNum = parseInt(itemData.total_stok) || 0;

                    // Susun bagian BECERAN & UTUHAN
                    let bagianLokasi = [];
                    let teksBeceran = (itemData.rak_beceran || '').trim();
                    let teksUtuhan = (itemData.rak_utuhan || '').trim();

                    // Fallback pemisahan jika data lama belum memiliki field rak_beceran/rak_utuhan
                    if (!teksBeceran && !teksUtuhan && rakAmbilRaw && rakAmbilRaw !== '-') {
                        const tokens = rakAmbilRaw.split('+').map(t => t.trim()).filter(Boolean);
                        const beceranTokens = tokens.filter(t => t.includes('='));
                        const utuhanTokens = tokens.filter(t => !t.includes('='));
                        teksBeceran = beceranTokens.join(' + ');
                        teksUtuhan = utuhanTokens.join(' + ');
                    }

                    if (teksBeceran) {
                        bagianLokasi.push(`<b>BECERAN:</b> ${teksBeceran}`);
                    }
                    if (teksUtuhan) {
                        bagianLokasi.push(`<b>UTUHAN:</b> ${teksUtuhan}`);
                    }

                    // Tambahkan info KURANG jika sisa stok minus atau stok rak kosong
                    if (sisaStokNum < 0 || totalStokNum <= 0) {
                        const kodeUpper = kode.trim().toUpperCase();
                        const blokTerpilih = mapBlokDiambil[kodeUpper] || [];
                        let infoBlokStr = '';

                        if (blokTerpilih.length > 0) {
                            infoBlokStr = ` [AMBIL ${blokTerpilih.join(' + ')}]`;
                        } else if (itemData.ambil_blok && itemData.ambil_blok !== '-') {
                            const matchBlok = itemData.ambil_blok.match(/AMBIL\s*\[\s*(.*?)\s*\]/i);
                            if (matchBlok && matchBlok[1] && matchBlok[1] !== 'KOSONG!') {
                                const blokKodeList = matchBlok[1].split('|').map(b => {
                                    const kodeSingkat = b.split(':')[0].trim();
                                    const namaPenuh = typeof window.getNamaBlokPenuh === 'function'
                                        ? window.getNamaBlokPenuh(kodeSingkat)
                                        : kodeSingkat;
                                    return namaPenuh.toUpperCase().startsWith('BLOK ')
                                        ? namaPenuh.toUpperCase()
                                        : `BLOK ${namaPenuh.toUpperCase()}`;
                                });
                                infoBlokStr = ` [AMBIL ${blokKodeList.join(' + ')}]`;
                            }
                        }

                        bagianLokasi.push(`<span style="font-weight: bold;">KURANG: ${sisaStokNum} KRT${infoBlokStr}</span>`);
                    }

                    const tampilanLokasiFinal = bagianLokasi.length > 0 ? bagianLokasi.join(' | ') : '-';

                    rowsRakHtml += `
                        <tr>
                            <td style="text-align: left; padding-left: 6px; font-weight: bold; width: 120px;">${kode}</td>
                            <td style="text-align: left; padding-left: 6px;">${tampilanLokasiFinal}</td>
                        </tr>
                    `;
                });
            }
        }
    } catch (error) {
        console.error("Gagal mengambil data rak dari Firestore:", error);
    }

    if (!rowsRakHtml) {
        rowsRakHtml = '<tr><td colspan="2" style="text-align: center;">Data lokasi rak tidak tersedia</td></tr>';
    }

    // 4. Susun HTML Dokumen Cetak
    const finalHtml = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Daftar Muat WH-3 & ${judul} - Rak</title>
        <style>
            @page { size: 215mm 330mm portrait; margin: 20mm 1mm 1mm 1mm; }
            body {
                font-family: 'Century Gothic', sans-serif;
                font-size: 10pt;
                margin: 0;
                padding: 0;
                color: #000;
                background: #fff;
                -webkit-print-color-adjust: exact;
            }

            table { width: 100%; border-collapse: collapse; margin-bottom: 12px; table-layout: fixed; }
            th, td { border: 1px solid #000; padding: 2px 3px; text-align: center; font-family: 'Century Gothic', sans-serif; font-size: 10pt; }

            table td:first-child {
                font-weight: bold;
                text-align: left;
                padding-left: 5px;
                width: 75px;
            }

            .judul-tabel { font-weight: bold; font-size: 13pt; text-align: center; margin-bottom: 6px; }

            .section-title {
                font-weight: bold;
                font-size: 10pt;
                text-decoration: underline;
                margin-bottom: 5px;
                margin-top: 10px;
            }

            .tabel-rak {
                width: 100%;
                border-collapse: collapse;
                table-layout: fixed;
            }
            .tabel-rak th, .tabel-rak td {
                border: 1px solid #000;
                padding: 3px 5px;
                font-family: 'Century Gothic', sans-serif;
                font-size: 10pt;
            }
            .tabel-rak th {
                background-color: #f2f2f2;
                font-family: 'Century Gothic', sans-serif;
                font-weight: bold;
                text-align: left;
            }
        </style>
    </head>
    <body>
        <div class="judul-tabel">DAFTAR MUAT WH-3 & ${judul}</div>

        <table><thead>${theadContent}</thead><tbody>${rowsUtamaHtml}</tbody></table>

        <div class="section-title">LOKASI RAK AMBIL:</div>
        <table class="tabel-rak">
            <thead>
                <tr>
                    <th style="width: 150px; padding-left: 6px;">KODE</th>
                    <th style="padding-left: 6px;">LOKASI RAK</th>
                </tr>
            </thead>
            <tbody>
                ${rowsRakHtml}
            </tbody>
        </table>

        <script>
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 300);
            };
            window.onafterprint = function() {
                window.close();
            };
        </script>
    </body>
    </html>`;

    try {
        const win = window.open("", "_blank");
        if (win) {
            win.document.open();
            win.document.write(finalHtml);
            win.document.close();
        } else {
            if (typeof window.miuiAlert === 'function') {
                window.miuiAlert("Pop-up diblokir oleh browser! Harap izinkan pop-up untuk situs ini.");
            } else {
                alert("Pop-up diblokir oleh browser! Harap izinkan pop-up untuk situs ini.");
            }
        }
    } catch (e) {
        miuiAlert("Gagal cetak: " + e.message);
    }
};

// Variabel global untuk menampung data FDN di dalam modal
let modalGlobalDataFdn = [];

window.bukaModalMutasiDepoSp = async function() {
    let modalEl = document.getElementById('miui-modal-mutasi-depo');
    if (!modalEl) {
        const modalHtml = `
        <div id="miui-modal-mutasi-depo" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0, 0, 0, 0.5); z-index: 9999; justify-content: center; align-items: center; font-family: 'Century Gothic', Arial, sans-serif;">
            <div style="background: #ffffff; width: 720px; max-height: 85vh; border-radius: 8px; box-shadow: 0 4px 25px rgba(0,0,0,0.2); overflow: hidden; display: flex; flex-direction: column; animation: miuiScaleUp 0.2s ease-in-out;">
                <div style="background: linear-gradient(to bottom, #323232, #202020); color: #ffffff; padding: 12px 16px; font-weight: 500; font-size: 13px; letter-spacing: 0.4px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #151515;">
                    <span style="display: flex; align-items: center; gap: 8px; color: #ffffff;">
                        <i class="fa-solid fa-boxes-stacked" style="color: #fb923c; font-size: 12px;"></i>
                        <span>Data Mutasi FDN Depo/SP</span>
                    </span>
                    <button type="button" onclick="tutupModalMutasiDepo()"
                        onmouseover="this.style.color='#f87171'"
                        onmouseout="this.style.color='#ffffff'"
                        style="background: none; border: none; color: #ffffff; font-size: 18px; line-height: 1; cursor: pointer; font-weight: bold; padding: 0 2px; transition: color 0.15s ease;">✕</button>
                </div>
                
                <div style="padding: 12px 16px; background-color: #f8fafc; border-bottom: 1px solid #ff9800; display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
                    <span style="font-size: 10px; font-weight: bold; color: #334155; text-transform: uppercase;">PILIH PERIODE BULAN:</span>
                    <select id="modal-select-periode-bulan" style="padding: 6px 8px; border: 1px solid #ff9800; border-radius: 4px; font-size: 11px; color: #000000; font-weight: bold; outline: none;" onchange="modalFilterTanggalByBulan()">
                        <option value="">Memuat Bulan...</option>
                    </select>

                    <span style="font-size: 10px; font-weight: bold; color: #334155; text-transform: uppercase; margin-left: 8px;">PILIH TANGGAL MUAT MUTASI FDN:</span>
                    <select id="modal-input-tgl-muat" style="padding: 6px 8px; border: 1px solid #ff9800; border-radius: 4px; font-size: 11px; color: #000000; font-weight: bold; outline: none;" onchange="loadDataMuatDepoFirebase()">
                        <option value="">Pilih Tanggal...</option>
                    </select>

                    <button type="button" onclick="ambilDataKeTabelWh3()" style="background-color: #ff9800; color: #1e293b; border: none; padding: 6px 20px; border-radius: 4px; font-size: 10px; font-weight: bold; cursor: pointer; text-transform: uppercase; box-shadow: 0 1px 2px rgba(0,0,0,0.1); margin-left: auto;">
                        AMBIL DATA WH-3
                    </button>
                </div>

                <div style="padding: 16px; overflow-y: auto; flex: 1; background: #fff; max-height: calc(85vh - 130px); scrollbar-width: thin; scrollbar-color: #cbd5e1 #f1f5f9;" 
                    onmouseover="this.style.setProperty('--scroll-thumb', '#fea724')" 
                    onmouseout="this.style.setProperty('--scroll-thumb', 'transparent')">
                    <div id="modal-content-container" style="font-size: 11px; color: #334155; min-height: 200px;">
                        <p style="text-align: center; color: #64748b; padding: 20px;">Memuat data terbaru...</p>
                    </div>
                </div>

                <style>
                    div::-webkit-scrollbar {
                        width: 6px;
                    }
                    div::-webkit-scrollbar-track {
                        background: #ff9800;
                        border-radius: 4px;
                    }
                    div::-webkit-scrollbar-thumb {
                        background: #ff7316;
                        border-radius: 4px;
                    }
                    div::-webkit-scrollbar-thumb:hover {
                        background: #f7b666;
                    }
                </style>

                <div style="background-color: #f8fafc; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #ff9800;">
                    <div id="modal-footer-info" style="font-size: 10px; font-weight: 900; color: #1e293b; text-transform: uppercase; letter-spacing: 0.3px;">
                        TOTAL MUAT KESELURUHAN : 0 KARTON | DATA WH-3 : 0 KARTON [ 0 ITEM ]
                    </div>
                    <button type="button" onclick="tutupModalMutasiDepo()" style="background-color: #e2e8f0; color: #334155; border: none; padding: 6px 14px; border-radius: 4px; font-size: 10px; font-weight: bold; cursor: pointer; text-transform: uppercase;">
                        Tutup
                    </button>
                </div>
            </div>
        </div>
        <style>
            @keyframes miuiScaleUp {
                from { transform: scale(0.9); opacity: 0; }
                to { transform: scale(1); opacity: 1; }
            }
        </style>`;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        modalEl = document.getElementById('miui-modal-mutasi-depo');
    }

    modalEl.style.display = 'flex';
    await modalLoadDataBulanDanTanggal();
};

window.tutupModalMutasiDepo = function() {
    const modalEl = document.getElementById('miui-modal-mutasi-depo');
    if (modalEl) modalEl.style.display = 'none';
};

window.modalLoadDataBulanDanTanggal = async function() {
    const selectBulan = document.getElementById('modal-select-periode-bulan');
    const selectTgl = document.getElementById('modal-input-tgl-muat');

    if (!selectBulan || !selectTgl) return;

    selectBulan.innerHTML = '<option value="">Memuat Bulan...</option>';
    selectTgl.innerHTML = '<option value="">Pilih Tanggal...</option>';

    try {
        const snapshot = await firebase.database().ref('muat_fdn').once('value');
        modalGlobalDataFdn = [];
        let bulanSet = new Set();
        let tanggalSet = new Set();
        const namaBulan = [
            "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
            "Juli", "Agustus", "September", "Oktober", "November", "Desember"
        ];

        if (snapshot.exists()) {
            const muatFdnObj = snapshot.val();
            
            Object.keys(muatFdnObj).forEach(dateId => {
                const dateNode = muatFdnObj[dateId];
                if (dateNode && dateNode.datatujuan) {
                    const dataTujuanObj = dateNode.datatujuan;
                    
                    let tglStr = null;
                    const tujuanKeys = Object.keys(dataTujuanObj);
                    if (tujuanKeys.length > 0) {
                        const firstDoc = dataTujuanObj[tujuanKeys[0]];
                        tglStr = firstDoc && firstDoc.meta ? firstDoc.meta.tanggal : null;
                    }

                    if (tglStr && typeof tglStr === 'string' && tglStr.includes('/')) {
                        const parts = tglStr.split('/');
                        if (parts.length === 3) {
                            let hari = parts[0];
                            let angkaBulan = parts[1];
                            let tahun = parts[2];

                            let tglId = `${tahun}${angkaBulan}${hari}`;

                            if (!tanggalSet.has(tglId)) {
                                tanggalSet.add(tglId);

                                let bulanIndex = parseInt(angkaBulan, 10) - 1;
                                if (bulanIndex >= 0 && bulanIndex < 12) {
                                    let namaBulanStr = `${namaBulan[bulanIndex]} ${tahun}`;
                                    let bulanKey = `${tahun}-${angkaBulan}`;
                                    let formattedDate = `${hari}-${angkaBulan}-${tahun}`;

                                    bulanSet.add(JSON.stringify({ key: bulanKey, name: namaBulanStr }));

                                    modalGlobalDataFdn.push({
                                        raw: tglId,
                                        bulanKey: bulanKey,
                                        formatted: formattedDate
                                    });
                                }
                            }
                        }
                    }
                }
            });
        }

        if (modalGlobalDataFdn.length === 0) {
            selectBulan.innerHTML = '<option value="">Tidak ada data bulan</option>';
            selectTgl.innerHTML = '<option value="">Pilih Tanggal</option>';
            return;
        }

        modalGlobalDataFdn.sort((a, b) => b.raw.localeCompare(a.raw));

        let listBulan = Array.from(bulanSet).map(item => JSON.parse(item));
        listBulan.sort((a, b) => b.key.localeCompare(a.key));

        selectBulan.innerHTML = '<option value="">Pilih Bulan...</option>';
        listBulan.forEach(b => {
            let opt = document.createElement('option');
            opt.value = b.key;
            opt.textContent = b.name;
            selectBulan.appendChild(opt);
        });

        if (listBulan.length > 0) {
            selectBulan.value = listBulan[0].key;
            modalFilterTanggalByBulan();
        }

    } catch (error) {
        console.error("Gagal memuat data bulan/tanggal modal dari RTDB:", error);
        selectBulan.innerHTML = '<option value="">Error Memuat Data</option>';
    }
};

window.modalFilterTanggalByBulan = function() {
    const selectBulan = document.getElementById('modal-select-periode-bulan');
    const selectTgl = document.getElementById('modal-input-tgl-muat');
    
    if (!selectBulan || !selectTgl) return;

    const selectedBulanKey = selectBulan.value;
    selectTgl.innerHTML = '<option value="">Pilih Tanggal...</option>';

    if (!selectedBulanKey) return;

    const filteredDates = modalGlobalDataFdn.filter(item => item.bulanKey === selectedBulanKey);

    filteredDates.forEach(item => {
        let opt = document.createElement('option');
        opt.value = item.raw;
        opt.textContent = item.formatted;
        selectTgl.appendChild(opt);
    });

    if (filteredDates.length > 0) {
        selectTgl.value = filteredDates[0].raw;
        loadDataMuatDepoFirebase();
    }
};

window.loadDataMuatDepoFirebase = async function() {
    const selectTgl = document.getElementById('modal-input-tgl-muat');
    const container = document.getElementById('modal-content-container');
    const footerInfo = document.getElementById('modal-footer-info');
    const firestoreDateId = selectTgl?.value; 

    if (!firestoreDateId) {
        container.innerHTML = `<p style="color: #ef4444; text-align: center;">Pilih tanggal muat terlebih dahulu!</p>`;
        if (footerInfo) footerInfo.textContent = "TOTAL MUAT KESELURUHAN : 0 KARTON | DATA WH-3 : 0 ITEM [ 0 KARTON ]";
        return;
    }

    container.innerHTML = `<p style="text-align: center; color: #64748b; padding: 20px;">Mengambil data dari Realtime Database...</p>`;
    if (footerInfo) footerInfo.textContent = "Menghitung data...";

    try {
        const rtdbRef = firebase.database().ref(`muat_fdn/${firestoreDateId}`);
        
        const [snapshotTujuan, snapshotAmbil] = await Promise.all([
            rtdbRef.child('datatujuan').once('value'),
            rtdbRef.child('ambilrak').once('value')
        ]);

        let tujuanMap = {}; 
        if (snapshotTujuan.exists()) {
            const dataTujuanObj = snapshotTujuan.val();
            Object.keys(dataTujuanObj).forEach(key => {
                const d = dataTujuanObj[key];
                const rawNoFdn = String(d.meta?.nomor_dokumen || d.nomor_dokumen || '').trim();
                let tujuan = String(d.meta?.tujuan || d.tujuan || '').trim().toUpperCase();
                tujuan = tujuan.replace(/STOCK POINT/g, 'SP');

                if (rawNoFdn && tujuan) {
                    if (!tujuanMap[tujuan]) tujuanMap[tujuan] = [];
                    if (!tujuanMap[tujuan].includes(rawNoFdn)) tujuanMap[tujuan].push(rawNoFdn);
                }
            });
        }

        let ambilList = [];
        let totalQtyAmbilSemua = 0;
        let totalQtyWh3 = 0;
        let totalCountWh3 = 0;

        if (snapshotAmbil.exists()) {
            const dataAmbilObj = snapshotAmbil.val();
            
            ambilList = Object.keys(dataAmbilObj).map(key => {
                return {
                    id: key,
                    ...dataAmbilObj[key]
                };
            }).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
        }

        let normalizedAmbilList = ambilList.map(data => {
            const stok = Number(data.qtyStok || 0);
            const ambil = Number(data.qtyAmbil || 0);
            const sisa = data.qtySisa !== undefined ? Number(data.qtySisa) : (stok - ambil);
            const lokasi = String(data.lokasi || '').trim();

            totalQtyAmbilSemua += ambil;

            const isWh3 = lokasi.toUpperCase().includes('WH-3') || lokasi.toUpperCase() === 'WH3';
            if (isWh3) {
                totalCountWh3++;
                totalQtyWh3 += ambil;
            }

            return {
                kode: String(data.kode || '-').trim(),
                rak: lokasi,
                ambil: ambil,
                stok: stok,
                sisa: sisa
            };
        });

        if (footerInfo) {
            footerInfo.innerHTML = `
                TOTAL MUAT KESELURUHAN : <span style="background-color: #ff990077; color: #000000; padding: 2px 6px; border-radius: 4px;">${totalQtyAmbilSemua} KARTON</span> 
                | DATA WH-3 : <span style="background-color: #ff990077; color: #000000; padding: 2px 6px; border-radius: 4px;">${totalQtyWh3} KARTON</span> 
                [ <span>${totalCountWh3} ITEM</span> ]
            `;
        }

        if (Object.keys(tujuanMap).length === 0 && normalizedAmbilList.length === 0) {
            container.innerHTML = `<div style="text-align: center; color: #64748b; padding: 30px;">Tidak ada data untuk tanggal terpilih di Firebase.</div>`;
            return;
        }

        let htmlContent = `
            <h4 style="font-weight: bold; margin-bottom: 6px; color: #1e293b; font-size: 12px; text-transform: uppercase;">📋 Ringkasan Tujuan (FDN)</h4>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 11px;">
                <thead>
                    <tr style="background-color: #f8fafc; text-align: left;">
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 35px;">No</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px;">Nomor Dokumen FDN</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px;">Tujuan</th>
                    </tr>
                </thead>
                <tbody>
        `;

        let noTujuan = 1;
        Object.keys(tujuanMap).forEach(tujuan => {
            const fdnList = tujuanMap[tujuan];
            const formattedFdn = fdnList.map((rawFdn) => {
                return rawFdn.length >= 5 ? rawFdn.slice(-5) : rawFdn;
            }).join(' / ');

            htmlContent += `
                <tr>
                    <td style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center;">${noTujuan++}</td>
                    <td style="border: 0.5px solid #cbd5e1; padding: 6px; font-weight: bold; mso-number-format:'\@';">${formattedFdn}</td>
                    <td style="border: 0.5px solid #cbd5e1; padding: 6px; font-weight: bold;">${tujuan}</td>
                </tr>
            `;
        });

        htmlContent += `
                </tbody>
            </table>

            <h4 style="font-weight: bold; margin-bottom: 6px; color: #1e293b; font-size: 12px; text-transform: uppercase;">📦 Detail Pengambilan Rak</h4>
            <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
                <thead>
                    <tr style="background-color: #f8fafc; text-align: left;">
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 35px;">No</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; width: 110px;">Kode Barang</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 85px;">Lokasi Rak</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 55px;">Ambil</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 55px;">Stok</th>
                        <th style="border: 0.5px solid #cbd5e1; padding: 6px; text-align: center; width: 55px;">Sisa</th>
                    </tr>
                </thead>
                <tbody>
        `;

        let nomorUrutRak = 1;
        let lastKodeRak = '';

        if (normalizedAmbilList.length > 0) {
            normalizedAmbilList.forEach((item) => {
                let noDisplay = '';
                let kodeDisplay = '';

                if (item.kode !== lastKodeRak) {
                    noDisplay = nomorUrutRak++;
                    kodeDisplay = item.kode;
                    lastKodeRak = item.kode;
                } else {
                    noDisplay = '';
                    kodeDisplay = '';
                }

                const isWh3 = item.rak.toUpperCase().includes('WH-3') || item.rak.toUpperCase() === 'WH3';
                const rowStyle = isWh3 ? 'background-color: #fff7ed;' : 'background-color: #ffffff;';

                htmlContent += `
                    <tr style="${rowStyle}">
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; text-align: center;">${noDisplay}</td>
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; font-weight: bold; mso-number-format:'\@';">${kodeDisplay}</td>
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; text-align: center; ${isWh3 ? 'font-weight: bold; color: #c2410c;' : ''}">${item.rak}</td>
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; text-align: center; font-weight: bold; color: #ff9800;">${item.ambil !== 0 ? item.ambil : '-'}</td>
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; text-align: center;">${item.stok !== 0 ? item.stok : '-'}</td>
                        <td style="border: 0.5px solid #cbd5e1; padding: 5px; text-align: center;">${item.sisa !== 0 ? item.sisa : '-'}</td>
                    </tr>
                `;
            });
        } else {
            htmlContent += `<tr><td colspan="6" style="border: 0.5px solid #cbd5e1; padding: 8px; text-align: center; color: #64748b;">Belum ada data ambil rak.</td></tr>`;
        }

        htmlContent += `
                </tbody>
            </table>
        `;

        container.innerHTML = htmlContent;

    } catch (error) {
        console.error("Gagal memuat data mutasi depo dari Realtime Database:", error);
        container.innerHTML = `<p style="color: #ef4444; text-align: center; padding: 20px;">Terjadi kesalahan saat mengambil data: ${error.message}</p>`;
        if (footerInfo) footerInfo.textContent = "Error memuat info";
    }
};

window.ambilDataKeTabelWh3 = async function() {
    const selectTgl = document.getElementById('modal-input-tgl-muat');
    const firestoreDateId = selectTgl?.value;

    if (!firestoreDateId) {
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Pilih tanggal muat terlebih dahulu!");
        } else {
            alert("Pilih tanggal muat terlebih dahulu!");
        }
        return;
    }

    try {
        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengambil data WH-3 dari Realtime Database...");
        }

        const rtdbRef = firebase.database().ref(`muat_fdn/${firestoreDateId}/ambilrak`);
        const snapshotAmbil = await rtdbRef.once('value');

        if (!snapshotAmbil.exists()) {
            if (typeof window.hideCetakProgress === 'function') window.hideCetakProgress();
            window.miuiAlert(`Tidak ada data pengambilan rak untuk tanggal ${firestoreDateId}.`);
            return;
        }

        const dataAmbilObj = snapshotAmbil.val();
        
        let rawDataArray = Object.keys(dataAmbilObj).map(key => {
            return {
                id: key,
                ...dataAmbilObj[key]
            };
        }).sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

        let dataWh3 = [];
        rawDataArray.forEach(data => {
            const lokasi = String(data.lokasi || '').toUpperCase();
            if (lokasi.includes('WH-3') || lokasi === 'WH3') {
                dataWh3.push({
                    kode: String(data.kode || '').trim(),
                    lokasi: String(data.lokasi || '').trim(),
                    qtyAmbil: Number(data.qtyAmbil || 0)
                });
            }
        });

        if (dataWh3.length === 0) {
            if (typeof window.hideCetakProgress === 'function') window.hideCetakProgress();
            window.miuiAlert("Tidak ditemukan data dengan lokasi WH-3 pada tanggal ini.");
            return;
        }

        const tahunFile = firestoreDateId.substring(0, 4);
        const bln = firestoreDateId.substring(4, 6);
        const tgl = firestoreDateId.substring(6, 8);

        const noDOMutasi = `${parseInt(tgl)}${parseInt(bln)}${tahunFile.slice(-2)}`; 

        const formattedData = {};
        formattedData[noDOMutasi] = {
            tujuan: "Z-MTS",
            data: {}
        };

        dataWh3.forEach((item) => {
            formattedData[noDOMutasi].data[item.kode] = {
                kodeBarang: item.kode,
                qtyUtama: item.qtyAmbil,
                gudang: item.lokasi
            };
        });

        const ta = document.getElementById('ta-bosnet-input');
        if (ta) {
            ta.value = JSON.stringify(formattedData, null, 2);
        }

        const inputKodeTujuan = document.getElementById('input-kode-tujuan');
        const inputNamaTujuan = document.getElementById('input-nama-tujuan');

        if (inputKodeTujuan) inputKodeTujuan.value = "Z-MTS";
        if (inputNamaTujuan) inputNamaTujuan.value = `MUTASI GUDANG WH-2 (${noDOMutasi})`;

        tutupModalMutasiDepo();

        if (typeof window.hideCetakProgress === 'function') window.hideCetakProgress();

        if (typeof window.prosesDataBosnet === 'function') {
            window.prosesDataBosnet();
        } else {
            console.warn("Fungsi prosesDataBosnet tidak ditemukan.");
        }

        window.miuiAlert(`Berhasil memuat dan mengonversi ${dataWh3.length} baris data Mutasi WH-3 (${noDOMutasi}).`);

    } catch (error) {
        console.error("Gagal mengambil data WH-3 dari Realtime Database:", error);
        if (typeof window.hideCetakProgress === 'function') window.hideCetakProgress();
        window.miuiAlert("Terjadi kesalahan saat mengambil data WH-3: " + error.message);
    }
};