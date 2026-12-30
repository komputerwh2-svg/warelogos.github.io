// main.js - Bagian Inisialisasi Firebase (Disamarkan / Obfuscated)
const _p1 = "AIzaSyDisM9v8_";
const _p2 = "Zbsl-jTx7TMEzishoM9yddwGE";
const _dbName = "bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
const _projId = "bank-data-cbd97";

const firebaseConfig = {
    apiKey: _p1 + _p2,
    authDomain: `${_projId}.firebaseapp.com`,
    databaseURL: `https://${_dbName}`,
    projectId: _projId,
    storageBucket: `${_projId}.firebasestorage.app`,
    messagingSenderId: "774423649215",
    appId: "1:774423649215:web:876e0a08cc74338008df0a"
};

// Inisialisasi hanya sekali
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// Ekspor ke window agar bisa diakses modul lain tanpa import modular
window.db = firebase.firestore();
window.rtdb = firebase.database();

// Tambahkan fungsi helper untuk akses yang lebih aman
window.getRTDB = function() {
    return window.rtdb || (typeof firebase !== 'undefined' ? firebase.database() : null);
};

window.getFirestore = function() {
    return window.db || (typeof firebase !== 'undefined' ? firebase.firestore() : null);
};

// console.log("Firebase (RTDB & Firestore) berhasil diinisialisasi secara global.");


window.kembaliKeHalamanUtama = function() {
    // 1. Logika untuk menutup semua modal yang terbuka
    // Sesuaikan selector dengan class/ID modal Anda
    const modals = document.querySelectorAll('.modal-terbuka'); 
    modals.forEach(modal => {
        modal.style.display = 'none';
        modal.classList.remove('modal-terbuka');
    });

    // 2. Beri jeda sedikit agar user melihat modal tertutup
    setTimeout(() => {
        window.location.reload();
    }, 300);
};

// =========================================================================
// 1. CONTROL LAUNCHER VIEWPORT DRAGGING & WHEEL OVERFLOW SYSTEM (RESPONSIVE)
// =========================================================================
const view = document.getElementById('launcher-viewport');

// Bersihkan atau sembunyikan container dot indikator lama secara otomatis agar HTML tetap rapi
document.addEventListener("DOMContentLoaded", () => {
    const dotsContainer = document.getElementById('page-indicators');
    if (dotsContainer) {
        dotsContainer.classList.remove('opacity-100', 'flex');
        dotsContainer.classList.add('opacity-0', 'hidden');
    }
});

if (view) {
    // KONTROL UNTUK PC/LAPTOP: Mengizinkan scroll wheel mouse jika resolusi layar kecil/browser tidak maximize
    view.addEventListener('wheel', (e) => {
        // Cek jika konten di dalam laci meluap secara vertikal (overflow-y)
        if (view.scrollHeight > view.clientHeight) {
            // Hilangkan default browser horizontal shift, alihkan murni ke scroll vertikal alami
            e.preventDefault();
            view.scrollTop += e.deltaY;
        }
    }, { passive: false });

    // PENGAMAN TOUCH EVENT HP ANDROID: Memastikan browser merespons geseran naik-turun secara instan (1:1)
    view.addEventListener('touchstart', () => {
        // Mengaktifkan feedback responsif sentuhan jari di area laci icon
        view.style.scrollBehavior = 'smooth';
    }, { passive: true });
}


// --- AUTO-INJECT WIDGET KE HALAMAN (Ditambah Indikator Ukuran Data) ---
function injectWidgetOtomatis() {
    if (!document.getElementById('widget-latensi')) {
        const widget = document.createElement('div');
        widget.id = 'widget-latensi';
        widget.title = 'Geser ke kiri atau kanan';
        widget.style.cssText = "display: flex; align-items: center; gap: 8px;"; // Memastikan tata letak rapi
        widget.innerHTML = `
            <span id="dot-latensi"></span>
            <span id="teks-latensi">-- ms</span>
            <span id="teks-download-size" style="font-size: 11px; opacity: 0.8; border-left: 1px solid rgba(255,255,255,0.3); padding-left: 6px;" title="Estimasi data download dari Firebase">0 KB</span>
        `;
        document.body.appendChild(widget);
    }
}

// --- INISIALISASI DRAGGABLE & LATENSI ---
function initAppLatensi() {
    injectWidgetOtomatis();
    
    const widget = document.getElementById('widget-latensi');
    if (!widget) return;

    let isDragging = false;
    let startX = 0;
    let initialLeft = 0;

    widget.addEventListener('pointerdown', (e) => {
        isDragging = true;
        startX = e.clientX;
        const rect = widget.getBoundingClientRect();
        initialLeft = rect.left;
        
        widget.style.transform = 'none';
        widget.style.left = initialLeft + 'px';
        
        try { widget.setPointerCapture(e.pointerId); } catch (err) {}
        e.preventDefault();
    });

    widget.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const deltaX = e.clientX - startX;
        let newLeft = initialLeft + deltaX;
        
        const maxLeft = window.innerWidth - widget.offsetWidth - 10;
        if (newLeft < 10) newLeft = 10;
        if (newLeft > maxLeft) newLeft = maxLeft;
        
        widget.style.left = newLeft + 'px';
    });

    widget.addEventListener('pointerup', (e) => {
        isDragging = false;
        try { widget.releasePointerCapture(e.pointerId); } catch (err) {}
    });

    cekDanUpdateLatensi();
    setInterval(cekDanUpdateLatensi, 6000);
}

async function cekDanUpdateLatensi() {
    const widget = document.getElementById('widget-latensi');
    const dot = document.getElementById('dot-latensi');
    const teks = document.getElementById('teks-latensi');

    if (!widget || !dot || !teks) return;

    if (!navigator.onLine) {
        dot.style.backgroundColor = '#ef4444';
        teks.innerText = 'Offline';
        widget.style.backgroundColor = '#7f1d1d';
        return;
    }

    const startTime = performance.now();
    try {
        await fetch('https://www.google.com/favicon.ico?t=' + startTime, {
            mode: 'no-cors',
            cache: 'no-store'
        });
        
        const endTime = performance.now();
        const latency = Math.round(endTime - startTime);
        
        teks.innerText = latency + ' ms';

        if (latency < 150) {
            dot.style.backgroundColor = '#10b981';
            widget.style.backgroundColor = '#1e293b';
        } else if (latency < 350) {
            dot.style.backgroundColor = '#f59e0b';
            widget.style.backgroundColor = '#1e293b';
        } else {
            dot.style.backgroundColor = '#ef4444';
            widget.style.backgroundColor = '#78350f';
        }
    } catch (error) {
        dot.style.backgroundColor = '#ef4444';
        teks.innerText = 'Error';
        widget.style.backgroundColor = '#7f1d1d';
    }
}

// --- FUNGSI GLOBAL UNTUK MENGUPDATE COUNTER DOWNLOAD SIZE DI WIDGET ---
window.updateWidgetDownloadSize = function(jsonDataOrString) {
    const sizeSpan = document.getElementById('teks-download-size');
    if (!sizeSpan) return;

    try {
        // Hitung ukuran string dari data yang didownload
        const stringData = typeof jsonDataOrString === 'string' ? jsonDataOrString : JSON.stringify(jsonDataOrString);
        const bytes = new Blob([stringData]).size;

        let displaySize = '';
        if (bytes < 1024) {
            displaySize = bytes + ' B';
        } else if (bytes < 1024 * 1024) {
            displaySize = (bytes / 1024).toFixed(1) + ' KB';
        } else {
            displaySize = (bytes / (1024 * 1024)).toFixed(2) + ' MB';
            // Beri warna mencolok jika download melebihi 1 MB dalam sekali tarik
            sizeSpan.style.color = '#f87171'; 
        }

        sizeSpan.innerText = displaySize;
    } catch (e) {
        console.error("Gagal menghitung ukuran data download:", e);
    }
};

document.addEventListener('DOMContentLoaded', initAppLatensi);
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initAppLatensi();
}


// Fungsi global untuk getar
window.triggerVibrate = (duration = 90) => {
    if ("vibrate" in navigator) {
        navigator.vibrate(duration);
    }
};

// Event Delegation: Menangkap semua klik di dokumen
document.addEventListener('click', (e) => {
    // Mencari elemen tombol yang diklik (termasuk jika di dalam tombol ada ikon/span)
    const target = e.target.closest('button, .cursor-pointer, [onclick]');
    
    if (target) {
        window.triggerVibrate(90); // Getar selama 50ms
    }
});

// Menghapus fungsi updateLayoutState() lama karena dot indikator sudah tidak digunakan lagi 
// dalam sistem grid vertical-scroll. Kode dijamin bersih dari error undefinied dot-1 atau dot-2!

// =========================================================================
// 2. LIVE SPEED NETWORKING SIMULATION (ANDROID TELEMETRY STYLE)
// =========================================================================
function perbaruiKecepatanAndroidStyle() {
    const elemenUpload = document.getElementById("status-net-upload");
    const elemenDownload = document.getElementById("status-net-download");
    const setelanUpload = document.getElementById("setelan-upload-speed");
    const setelanDownload = document.getElementById("setelan-download-speed");
    
    if (navigator.connection && navigator.connection.downlink) {
        const totalKecepatanKBs = navigator.connection.downlink * 125;
        let angkaDownload = Math.round(totalKecepatanKBs * 0.85);
        let angkaUpload = Math.round(totalKecepatanKBs * 0.15);
        
        const fluktuasi = () => Math.floor(Math.random() * 15) - 7;
        angkaDownload = Math.max(5, angkaDownload + fluktuasi());
        angkaUpload = Math.max(1, angkaUpload + fluktuasi());
        
        const stringUp = `${angkaUpload} KB/s`;
        const stringDown = `${angkaDownload} KB/s`;

        if (elemenUpload) elemenUpload.innerText = stringUp;
        if (elemenDownload) elemenDownload.innerText = stringDown;
        if (setelanUpload) setelanUpload.innerText = stringUp;
        if (setelanDownload) setelanDownload.innerText = stringDown;
    } else {
        const offlineText = "0 KB/s";
        if (elemenUpload) elemenUpload.innerText = offlineText;
        if (elemenDownload) elemenDownload.innerText = offlineText;
        if (setelanUpload) setelanUpload.innerText = offlineText;
        if (setelanDownload) setelanDownload.innerText = offlineText;
    }
}
perbaruiKecepatanAndroidStyle();
setInterval(perbaruiKecepatanAndroidStyle, 2000);

// =========================================================================
// 3. LIVE OPEN-METEO WEATHER API ENGINE (SEMARANG LAT/LONG FACTORY)
// =========================================================================
async function fetchWeather() {
    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=-6.9932&longitude=110.4203&current=temperature_2m,relative_humidity_2m,weather_code`);
        const data = await res.json();
        const code = data.current.weather_code;
        let txt = "Cerah", ico = '<i class="fa-solid fa-sun text-amber-400 text-xs animate-pulse"></i>';
        
        if (code >= 1 && code <= 3) { txt = "Cerah Berawan"; ico = '<i class="fa-solid fa-cloud-sun text-sky-400 text-xs"></i>'; }
        else if (code >= 51 && code <= 67) { txt = "Gerimis"; ico = '<i class="fa-solid fa-cloud-rain text-blue-400 text-xs"></i>'; }
        else if (code >= 71) { txt = "Hujan"; ico = '<i class="fa-solid fa-cloud-showers-heavy text-indigo-400 text-xs"></i>'; }

        const iconEl = document.getElementById("weather-icon");
        const infoEl = document.getElementById("weather-info");
        const humidityEl = document.getElementById("weather-humidity");

        if (iconEl) iconEl.innerHTML = ico;
        if (infoEl) infoEl.innerText = `Semarang : ${Math.round(data.current.temperature_2m)}°C, ${txt}`;
        if (humidityEl) humidityEl.innerText = `• Kelembaban: ${data.current.relative_humidity_2m}%`;
    } catch {
        const infoEl = document.getElementById("weather-info");
        if (infoEl) infoEl.innerText = "Cuaca Terhubung Lokal";
    }
}
fetchWeather();
setInterval(fetchWeather, 15 * 60 * 1000);


// =========================================================================
// SUB-PAGE TENTANG APLIKASI & LOG UPDATE WARELOGOS (SUMBER GLOBAL TUNGGAL)
// =========================================================================
const LOG_UPDATE_STORAGE_KEY = 'warelogos_log_update_v1';

const DAFTAR_APLIKASI_WARELOGOS = [
    {
        nama: 'Ceklist Muat & Muat WH-3',
        kelompok: 'Operasional Muat',
        deskripsi: 'Pengolahan data muatan, impor DO/FDN, rekap item, arsip ceklist, dan pemantauan muatan WH-2 & WH-3.'
    },
    {
        nama: 'Stok WH, Rekap Blok & Mutasi',
        kelompok: 'Manajemen Stok',
        deskripsi: 'Pemantauan stok gudang, rekap blok, mutasi/penyesuaian rak, langsir, ceklist rak, dan stok opname.'
    },
    {
        nama: 'Administrasi Dokumen & Klaim',
        kelompok: 'Dokumen & Titipan',
        deskripsi: 'Tanda terima, TT ongkir, berita acara, surat palet, rak kosong, DO trobel, paket pajang, barang export, dan klaim.'
    },
    {
        nama: 'Label Arsip, Recall & Solar Forklift',
        kelompok: 'Utilitas Gudang',
        deskripsi: 'Pencetakan label arsip, penanganan recall, pencatatan pengisian solar forklift, dan master/bank data.'
    },
    {
        nama: 'Jadwal Driver (JADILO) & StoMo',
        kelompok: 'Web Terhubung',
        deskripsi: 'Akses terintegrasi ke jadwal pengiriman driver (JADILO) dan layanan StoMo dari lingkungan aplikasi.'
    },
    {
        nama: 'Firebase Sync & Printer Cloud WH-2',
        kelompok: 'Sinkronisasi & Cetak',
        deskripsi: 'Sinkronisasi data/antrean cetak dengan Firebase dan pengelolaan print job WH-2.'
    }
];

const LOG_UPDATE_BAWAAN = [
    {
        id: 'upd-2026-12-30-whnb2',
        versi: 'v30.12.2026',
        tanggal: '30/12/2026',
        judul: 'Penambahan Fitur Panel Lipat WHNB-2 [Ceklist Muat]',
        poin: [
            'Menambahkan panel yang dapat dilipat untuk mode Paste Bosnet WHNB-2 dan WHNB-2 Manual dengan kondisi terlipat saat pertama kali dibuka.',
            'Menambahkan pencarian fleksibel master_barang (termasuk pola singkat seperti M04, MR04, MRR04) dengan prioritas inisial/kelompok (MRR, CRR, MOR, PDR, dst.) dan mengecualikan item kelompok DIY serta kode berakhiran -TDS.',
            'Menambahkan tombol reset (×) di kolom kode/nama barang WHNB-2 manual yang otomatis muncul saat diketik dan tersembunyi setelah reset atau simpan.',
            'Menyempurnakan tata letak panel WHNB-2 manual menjadi dua baris dengan informasi DO/FDN, customer, dan tanggal di baris atas serta kode barang, qty, dan tombol Simpan WHNB-2 sejajar di baris bawah.'
        ]
    },
    {
        id: 'upd-2026-12-24-mapping-rak',
        versi: 'v24.12.2026',
        tanggal: '24/12/2026',
        judul: 'Penambahan Apps Mapping Rak Gudang [Mapping Rak]',
        poin: [
            'Menambahkan fitur/aplikasi mapping rak untuk visualisasi dan pengecekan posisi rak gudang.'
        ]
    },
    {
        id: 'upd-2026-12-23-log',
        versi: 'v23.12.2026',
        tanggal: '23/12/2026',
        judul: 'Penambahan Log Aktivitas, Tracker Waktu & Filter Periode [Tentang Aplikasi & Log Aktivitas]',
        poin: [
            'Menambahkan pencatatan log aktivitas otomatis per navigasi sub-page & menu (termasuk sub-page asinkron dan translate-x-full).',
            'Menambahkan tracker total waktu penggunaan, jumlah sesi, dan durasi sesi berjalan.',
            'Menambahkan filter periode waktu (Semua Waktu, Hari Ini, Minggu Ini, Bulan Ini, Tahun Ini) berdampingan dengan filter kategori.',
            'Menambahkan indikator jumlah log yang ditampilkan dan total log keseluruhan.',
            'Menambahkan fitur ganti tema dan wallpaper.',
            'Menambahkan tentang aplikasi, daftar modul, dan log update terbaru.'
        ]
    },
    {
        id: 'upd-2026-05-13-jadilo',
        versi: 'v0.1.4 & v0.1.3',
        tanggal: '13/05/2026',
        judul: 'Menghubungkan Aplikasi Jadwal Driver [JADILO] & Stok Opname Mobile [StoMo]',
        poin: [
            'Menambahkan Smart Login Shield, chat interaktif dengan stempel waktu lokal, indikator baca/kehadiran, dukungan PWA offline, dan notifikasi sistem (v0.1.4).',
            'Menambahkan rendering aman asinkron, sinkronisasi keamanan dua lapis, dan perbaikan parameter tombol (v0.1.3).'
        ]
    },
    {
        id: 'upd-2026-wh-sync',
        versi: 'v0.1.0 [2025-2026]',
        tanggal: '2025 - 2026',
        judul: 'Pengembangan Operasional WH-2, WH-3 & Sinkronisasi Stok [LOGISTIK WARELOGOS]',
        poin: [
            'Pembuatan aplikasi logistik warehouse berbasis web untuk update dari aplikasi lama berbasis vba excel.',
            'Penyempurnaan alur operasional WH-2 dan WH-3, penyesuaian rak/mutasi, ceklist, dan utilitas warehouse lainnya.',
            'Integrasi skrip sinkronisasi data stok dan pemantauan blok gudang.'
        ]
    }
];

function getVersiGlobalWarelogos() {
    const firstItem = Array.isArray(LOG_UPDATE_BAWAAN) && LOG_UPDATE_BAWAAN.length ? LOG_UPDATE_BAWAAN[0] : null;
    return (firstItem && firstItem.versi) ? String(firstItem.versi).trim() : 'v30.12.2026';
}

const TENTANG_APLIKASI_VERSI = getVersiGlobalWarelogos();
window.LOG_UPDATE_WARELOGOS = LOG_UPDATE_BAWAAN;
window.VERSI_WARELOGOS_TERBARU = TENTANG_APLIKASI_VERSI;

function ambilDaftarLogUpdate() {
    // Sumber utama selalu dari LOG_UPDATE_BAWAAN agar perubahan cukup dilakukan dari kode
    try {
        localStorage.removeItem(LOG_UPDATE_STORAGE_KEY);
    } catch (e) {}
    return [...LOG_UPDATE_BAWAAN];
}

function sinkronkanVersiGlobalUI() {
    const versiAktif = getVersiGlobalWarelogos();
    window.VERSI_WARELOGOS_TERBARU = versiAktif;

    const badgeHeader = document.getElementById('ta-badge-versi');
    const badgeBanner = document.getElementById('ta-banner-versi');
    if (badgeHeader) badgeHeader.textContent = versiAktif;
    if (badgeBanner) badgeBanner.textContent = versiAktif;

    document.querySelectorAll('[data-versi-aplikasi]').forEach((el) => {
        el.textContent = versiAktif;
    });
}

window.renderDaftarAplikasiWarelogos = function() {
    const container = document.getElementById('ta-daftar-aplikasi');
    const badgeJumlah = document.getElementById('ta-jumlah-modul');
    if (!container) return;

    if (badgeJumlah) {
        badgeJumlah.textContent = `${DAFTAR_APLIKASI_WARELOGOS.length} modul`;
    }

    container.innerHTML = DAFTAR_APLIKASI_WARELOGOS.map((app) => `
        <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col gap-1">
            <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-black text-slate-800">${app.nama}</span>
                <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 shrink-0">
                    ${app.kelompok}
                </span>
            </div>
            <p class="text-[11px] text-slate-600 leading-relaxed">${app.deskripsi}</p>
        </div>
    `).join('');
};

window.renderLogUpdateAplikasi = function() {
    sinkronkanVersiGlobalUI();

    const container = document.getElementById('ta-list-log-update');
    const badgeJumlah = document.getElementById('ta-jumlah-update');
    const cariInput = document.getElementById('ta-cari-update');
    if (!container) return;

    const kataKunci = (cariInput ? cariInput.value : '').trim().toLowerCase();
    const semuaUpdate = ambilDaftarLogUpdate();
    const difilter = !kataKunci
        ? semuaUpdate
        : semuaUpdate.filter((item) => {
            const gabungan = [
                item.versi || '',
                item.tanggal || '',
                item.judul || '',
                ...(Array.isArray(item.poin) ? item.poin : [])
            ].join(' ').toLowerCase();
            return gabungan.includes(kataKunci);
        });

    if (badgeJumlah) {
        badgeJumlah.textContent = `${difilter.length} catatan`;
    }

    if (!difilter.length) {
        container.innerHTML = `
            <div class="rounded-xl border border-slate-200 p-5 text-center text-xs text-slate-400 italic">
                Tidak ada log update yang cocok dengan kata kunci tersebut.
            </div>
        `;
        return;
    }

    container.innerHTML = difilter.map((item) => {
        const poinHtml = Array.isArray(item.poin) && item.poin.length
            ? `<ul class="list-disc pl-4 space-y-1 text-[11px] text-slate-600 mt-1.5">${item.poin.map(p => `<li>${p}</li>`).join('')}</ul>`
            : '';

        return `
            <div class="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-xs font-black text-slate-800">${item.judul || 'Pembaruan Aplikasi'}</span>
                        ${item.versi ? `<span class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-orange-100 text-orange-800 border border-orange-200">${item.versi}</span>` : ''}
                    </div>
                    <span class="text-[11px] font-mono text-slate-500">${item.tanggal || '-'}</span>
                </div>
                ${poinHtml}
            </div>
        `;
    }).join('');
};

window.bukaSubPageTentangAplikasi = function() {
    const subpage = document.getElementById('subpage-tentang-aplikasi');
    if (!subpage) return;
    subpage.classList.remove('hidden');
    sinkronkanVersiGlobalUI();
    window.renderDaftarAplikasiWarelogos();
    window.renderLogUpdateAplikasi();
};

window.tutupSubPageTentangAplikasi = function() {
    const subpage = document.getElementById('subpage-tentang-aplikasi');
    if (!subpage) return;
    subpage.classList.add('hidden');
};

// Sinkronkan versi saat halaman siap agar badge versi di luar sub-page juga ikut terbaru
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', sinkronkanVersiGlobalUI);
} else {
    sinkronkanVersiGlobalUI();
}



// === MODUL SPEED TEST MANDIRI (TANPA LAYANAN Pihak Ketiga) ===
let sedangTesSpeed = false;

function bukaModalSpeedTest() {
    const modal = document.getElementById('modal-speed-test');
    if (modal) {
        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }
}

function tutupModalSpeedTest() {
    const modal = document.getElementById('modal-speed-test');
    if (modal) {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
    }
}

function bukaLayananSpeedTest(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
}

function setSpeedUiProgress(persen, tahap, angkaTeks, satuanTeks, statusTeks) {
    const bar = document.getElementById('speedtest-progress-bar');
    const tahapEl = document.getElementById('speedtest-tahap-label');
    const angkaEl = document.getElementById('speedtest-angka-utama');
    const satuanEl = document.getElementById('speedtest-satuan-utama');
    const detailEl = document.getElementById('speedtest-detail-status');

    if (bar) bar.style.width = `${Math.max(0, Math.min(100, persen))}%`;
    if (tahapEl && tahap !== undefined) tahapEl.textContent = tahap;
    if (angkaEl && angkaTeks !== undefined) angkaEl.textContent = angkaTeks;
    if (satuanEl && satuanTeks !== undefined) satuanEl.textContent = satuanTeks;
    if (detailEl && statusTeks !== undefined) detailEl.textContent = statusTeks;
}

function setBadgeKualitas(teks, kelasWarna) {
    const badge = document.getElementById('speedtest-badge-kualitas');
    if (!badge) return;
    badge.textContent = teks;
    badge.className = `px-2 py-0.5 rounded-full text-[10px] font-black ${kelasWarna}`;
}

function setInfoKoneksiStatus(teks, badgeTeks = 'MENUNGGU TES', badgeKelas = 'bg-slate-200 text-slate-700', boxKelas = 'rounded-xl border border-slate-300 bg-slate-50 p-2.5 text-left space-y-0.5') {
    const infoBox = document.getElementById('speedtest-info-koneksi');
    const rekEl = document.getElementById('speedtest-rekomendasi');

    if (infoBox) infoBox.className = boxKelas;
    setBadgeKualitas(badgeTeks, badgeKelas);
    if (rekEl) rekEl.textContent = teks;
}

function evaluasiKoneksiInternet(pingMs, dlMbps, ulMbps) {
    let label = 'STABIL / CUKUP';
    let badgeClass = 'bg-amber-100 text-amber-800 border border-amber-200';
    let boxClass = 'rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-left space-y-0.5';
    let pesan = 'Cukup baik untuk operasional rutin; unggah data besar mungkin memakan waktu beberapa detik.';

    if (dlMbps >= 25 && ulMbps >= 10 && pingMs <= 80) {
        label = 'SANGAT LANCAR';
        badgeClass = 'bg-emerald-100 text-emerald-800 border border-emerald-200';
        boxClass = 'rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 text-left space-y-0.5';
        pesan = 'Respons cepat dan stabil untuk transaksi harian, unggah data/foto, maupun akses aplikasi cloud.';
    } else if (dlMbps >= 10 && ulMbps >= 3 && pingMs <= 160) {
        label = 'STABIL / CUKUP';
        badgeClass = 'bg-amber-100 text-amber-800 border border-amber-200';
        boxClass = 'rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 text-left space-y-0.5';
        pesan = pingMs > 100
            ? 'Kecepatan memadai untuk kerja harian, namun latensi agak tinggi—hindari unggah file besar bersamaan.'
            : 'Cukup baik untuk operasional rutin; unggah data besar mungkin memakan waktu beberapa detik.';
    } else {
        label = 'LAMBAT / TERBATAS';
        badgeClass = 'bg-rose-100 text-rose-800 border border-rose-200';
        boxClass = 'rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-left space-y-0.5';
        pesan = 'Koneksi lambat atau latensi tinggi—sebaiknya tunggu koneksi membaik sebelum kirim/unggah data penting.';
    }

    setInfoKoneksiStatus(pesan, label, badgeClass, boxClass);
}

async function ukurPingMandiri(jumlahPercobaan = 4) {
    const hasilMs = [];
    for (let i = 0; i < jumlahPercobaan; i++) {
        const url = `https://speed.cloudflare.com/__down?bytes=1&_r=${Date.now()}_${i}`;
        const mulai = performance.now();
        const res = await fetch(url, { cache: 'no-store' });
        await res.arrayBuffer();
        const durasi = performance.now() - mulai;
        hasilMs.push(durasi);
    }
    const rataRata = hasilMs.reduce((a, b) => a + b, 0) / hasilMs.length;
    return Math.round(rataRata);
}

async function ukurDownloadMandiri() {
    // Uji bertahap (5 MB lalu 12 MB) agar koneksi cepat maupun sedang terukur stabil
    const ukuranList = [5 * 1024 * 1024, 12 * 1024 * 1024];
    let totalBytes = 0;
    let totalDetik = 0;

    for (let idx = 0; idx < ukuranList.length; idx++) {
        const bytesTarget = ukuranList[idx];
        const url = `https://speed.cloudflare.com/__down?bytes=${bytesTarget}&_r=${Date.now()}_${idx}`;
        const mulai = performance.now();
        const res = await fetch(url, { cache: 'no-store' });
        const buf = await res.arrayBuffer();
        const durasiDetik = (performance.now() - mulai) / 1000;

        if (durasiDetik > 0) {
            totalBytes += buf.byteLength;
            totalDetik += durasiDetik;
            const mbpsSementara = ((buf.byteLength * 8) / (durasiDetik * 1e6)).toFixed(1);
            setSpeedUiProgress(
                idx === 0 ? 45 : 68,
                'Menguji Download',
                mbpsSementara,
                'Mbps',
                `Mengunduh paket uji (${Math.round(bytesTarget / (1024 * 1024))} MB)...`
            );
        }
    }

    if (totalDetik <= 0) return 0;
    return Number(((totalBytes * 8) / (totalDetik * 1e6)).toFixed(1));
}

async function ukurUploadMandiri() {
    const ukuranBytes = 3 * 1024 * 1024; // 3 MB payload acak
    const payload = new Uint8Array(ukuranBytes);
    for (let i = 0; i < payload.length; i += 4096) {
        payload[i] = (i * 131) & 255;
    }

    setSpeedUiProgress(78, 'Menguji Upload', '...', 'Mbps', 'Mengirim paket data uji ke server...');

    const mulai = performance.now();
    const res = await fetch(`https://speed.cloudflare.com/__up?_r=${Date.now()}`, {
        method: 'POST',
        body: payload,
        cache: 'no-store'
    });
    await res.text();
    const durasiDetik = (performance.now() - mulai) / 1000;

    if (durasiDetik <= 0) return 0;
    return Number(((ukuranBytes * 8) / (durasiDetik * 1e6)).toFixed(1));
}

async function jalankanTesSpeedMandiri() {
    if (sedangTesSpeed) return;
    sedangTesSpeed = true;

    const btn = document.getElementById('btn-mulai-speedtest');
    const pingEl = document.getElementById('speedtest-ping');
    const dlEl = document.getElementById('speedtest-download');
    const ulEl = document.getElementById('speedtest-upload');

    if (btn) {
        btn.disabled = true;
        btn.classList.add('opacity-60', 'cursor-not-allowed');
    }
    if (pingEl) pingEl.textContent = '...';
    if (dlEl) dlEl.textContent = '...';
    if (ulEl) ulEl.textContent = '...';

    setInfoKoneksiStatus('Sedang menganalisis kualitas jaringan...', 'MENGUJI...');

    try {
        // 1. Ping
        setSpeedUiProgress(15, 'Menguji Ping', '...', 'ms', 'Mengukur latensi jaringan...');
        const pingMs = await ukurPingMandiri(4);
        if (pingEl) pingEl.textContent = `${pingMs} ms`;
        setSpeedUiProgress(25, 'Ping Selesai', String(pingMs), 'ms', `Latensi terukur ${pingMs} ms`);

        // 2. Download
        setSpeedUiProgress(35, 'Menguji Download', '0.0', 'Mbps', 'Memulai uji kecepatan unduh...');
        const dlMbps = await ukurDownloadMandiri();
        if (dlEl) dlEl.textContent = `${dlMbps} Mbps`;
        setSpeedUiProgress(70, 'Download Selesai', String(dlMbps), 'Mbps', `Kecepatan download ${dlMbps} Mbps`);

        // 3. Upload
        const ulMbps = await ukurUploadMandiri();
        if (ulEl) ulEl.textContent = `${ulMbps} Mbps`;

        setSpeedUiProgress(
            100,
            'Pengujian Selesai',
            String(dlMbps),
            'Mbps (DL)',
            `Ping ${pingMs} ms • Download ${dlMbps} Mbps • Upload ${ulMbps} Mbps`
        );
        evaluasiKoneksiInternet(pingMs, dlMbps, ulMbps);
    } catch (err) {
        console.warn('Tes speed mandiri terkendala:', err);
        setSpeedUiProgress(
            0,
            'Gagal Mengukur',
            '0.0',
            'Mbps',
            'Koneksi terputus atau diblokir jaringan/firewall. Coba lagi atau buka Speed.is.'
        );
        setInfoKoneksiStatus(
            'Tidak dapat menilai koneksi karena pengujian gagal atau terputus.',
            'GANGGUAN',
            'bg-rose-100 text-rose-800 border border-rose-200',
            'rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 text-left space-y-0.5'
        );
    } finally {
        sedangTesSpeed = false;
        if (btn) {
            btn.disabled = false;
            btn.classList.remove('opacity-60', 'cursor-not-allowed');
            btn.innerHTML = '<i class="fa-solid fa-rotate-right"></i><span>Ulangi Tes</span>';
        }
    }
}

window.bukaModalSpeedTest = bukaModalSpeedTest;
window.tutupModalSpeedTest = tutupModalSpeedTest;
window.bukaLayananSpeedTest = bukaLayananSpeedTest;
window.jalankanTesSpeedMandiri = jalankanTesSpeedMandiri;


// Buka StoMo
function onLoadIframeStoMoApp() {
    const loader = document.getElementById('stomo-app-frame-loader');
    if (loader) loader.classList.add('hidden');
}

function bukaSubPageStoMoApp() {
    const subpage = document.getElementById('subpage-stomo-app');
    const frame = document.getElementById('iframe-stomo-app');
    const loader = document.getElementById('stomo-app-frame-loader');

    if (subpage) {
        subpage.classList.remove('hidden');
    }

    if (frame && frame.dataset.src) {
        if (!frame.getAttribute('src')) {
            if (loader) loader.classList.remove('hidden');
            frame.setAttribute('src', frame.dataset.src);
        } else if (loader) {
            loader.classList.add('hidden');
        }
    }
}

function tutupSubPageStoMoApp() {
    const subpage = document.getElementById('subpage-stomo-app');
    if (subpage) {
        subpage.classList.add('hidden');
    }
}

window.bukaSubPageStoMoApp = bukaSubPageStoMoApp;
window.tutupSubPageStoMoApp = tutupSubPageStoMoApp;
window.onLoadIframeStoMoApp = onLoadIframeStoMoApp;


// Buka JADILO
function onLoadIframeJadilo() {
    const loader = document.getElementById('jadilo-frame-loader');
    if (loader) loader.classList.add('hidden');
}

function bukaSubPageJadilo() {
    const subpage = document.getElementById('subpage-jadilo');
    const frame = document.getElementById('iframe-jadilo');
    const loader = document.getElementById('jadilo-frame-loader');

    if (subpage) {
        subpage.classList.remove('hidden');
    }

    if (frame && frame.dataset.src) {
        if (!frame.getAttribute('src')) {
            if (loader) loader.classList.remove('hidden');
            frame.setAttribute('src', frame.dataset.src);
        } else if (loader) {
            loader.classList.add('hidden');
        }
    }
}

function tutupSubPageJadilo() {
    const subpage = document.getElementById('subpage-jadilo');
    if (subpage) {
        subpage.classList.add('hidden');
    }
}

async function kirimCetakJadiloKePrintJobs(payload = {}) {
    const rtdbUrl = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
    const { tanggalTeks = '-', whTarget = '', html = '' } = payload;

    const tampilkanNotif = (teks) => {
        if (typeof window.miuiAlert === 'function') window.miuiAlert(teks);
        else alert(teks);
    };

    const tutupProgress = () => {
        if (typeof window.tutupModalProgressCetak === 'function') {
            window.tutupModalProgressCetak();
        }
    };

    if (!html) {
        tampilkanNotif("Dokumen cetak Jadilo kosong.");
        return;
    }

    try {
        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengirim Dokumen Jadwal Pengiriman...");
        }

        const now = new Date();
        const daftarHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hari = daftarHari[now.getDay()];
        const tglNum = String(now.getDate()).padStart(2, '0');
        const blnNum = String(now.getMonth() + 1).padStart(2, '0');
        const thnNum = now.getFullYear();
        const jam = String(now.getHours()).padStart(2, '0');
        const menit = String(now.getMinutes()).padStart(2, '0');
        const detik = String(now.getSeconds()).padStart(2, '0');

        const formatWaktuLengkap = `${hari} / ${tglNum}-${blnNum}-${thnNum} / ${jam}.${menit}.${detik}`;
        const safeTgl = String(tanggalTeks).replace(/[^a-zA-Z0-9_-]/g, '_');
        const safeWh = String(whTarget || 'ALL').replace(/[^a-zA-Z0-9_-]/g, '_');
        const judulTugas = `Jadwal Pengiriman - ${tanggalTeks}${whTarget ? ` (${whTarget})` : ''}`;
        const safeKeyName = `Cetak_Jadilo_${safeWh}_${safeTgl}_${tglNum}-${blnNum}-${thnNum}_${jam}-${menit}-${detik}`;

        const res = await fetch(`${rtdbUrl}/print_jobs/${safeKeyName}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                judul: judulTugas,
                waktu_teks: formatWaktuLengkap,
                html,
                status: 'PENDING',
                timestamp: Date.now()
            })
        });

        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }

        tutupProgress();
        tampilkanNotif(`Berhasil mengirim ${judulTugas} ke antrean cetak.`);
    } catch (err) {
        console.error("Gagal mengirim Jadwal Pengiriman ke print_jobs:", err);
        tutupProgress();
        tampilkanNotif("Gagal mengirim ke print_jobs: " + err.message);
    }
}

if (!window.__jadiloPrintJobsBridgeInitialized) {
    window.__jadiloPrintJobsBridgeInitialized = true;
    window.addEventListener('message', (event) => {
        const data = event.data;
        if (!data || data.type !== 'JADILO_PRINT_JOB' || !data.payload) return;
        kirimCetakJadiloKePrintJobs(data.payload);
    });
}

window.bukaSubPageJadilo = bukaSubPageJadilo;
window.tutupSubPageJadilo = tutupSubPageJadilo;
window.onLoadIframeJadilo = onLoadIframeJadilo;
window.kirimCetakJadiloKePrintJobs = kirimCetakJadiloKePrintJobs;

// =========================================================================
// 4. NAVIGATION TO SUB-PAGE CONFIGURATION MODAL
// =========================================================================
function bukaSetelan() {
    const pageSetelan = document.getElementById('subpage-setelan');
    if (pageSetelan) pageSetelan.classList.remove('hidden');
}

function tutupSetelan() {
    const pageSetelan = document.getElementById('subpage-setelan');
    if (pageSetelan) pageSetelan.classList.add('hidden');
}


// Buka Modal Akun & Ambil Data Kredensial Saat Ini dari RTDB
window.bukaModalAkunAdmin = function() {
    const modal = document.getElementById('modal-akun-admin');
    if (modal) {
        modal.classList.remove('hidden');
        
        // Ambil data admin yang sudah ada di server (jika ada) untuk ditampilkan di input
        firebase.database().ref('auth/admin').once('value')
            .then(snapshot => {
                if (snapshot.exists()) {
                    const data = snapshot.val();
                    const userInput = document.getElementById('input-admin-user');
                    const passInput = document.getElementById('input-admin-pass');
                    if (userInput) userInput.value = data.username || '';
                    if (passInput) passInput.value = data.password || '';
                }
            })
            .catch(err => {
                console.error("Gagal memuat data akun admin:", err);
            });
    }
};

window.tutupModalAkunAdmin = function() {
    const modal = document.getElementById('modal-akun-admin');
    if (modal) {
        modal.classList.add('hidden');
    }
};

// Simpan Kredensial Admin ke RTDB (Menggunakan .update atau path spesifik agar aman)
window.simpanKredensialAdminRTDB = function() {
    const userBaru = String(document.getElementById('input-admin-user')?.value || '').trim();
    const passBaru = String(document.getElementById('input-admin-pass')?.value || '').trim();

    if (!userBaru || !passBaru) {
        if (typeof miuiAlert === 'function') {
            miuiAlert("Username dan password tidak boleh kosong!");
        } else {
            alert("Username dan password tidak boleh kosong!");
        }
        return;
    }

    // Simpan ke node auth/admin tanpa mengganggu node lain
    firebase.database().ref('auth/admin').set({
        username: userBaru,
        password: passBaru,
        updated_at: new Date().toISOString()
    })
    .then(() => {
        if (typeof miuiAlert === 'function') {
            miuiAlert("Kredensial admin berhasil diperbarui di server!");
        } else {
            alert("Kredensial admin berhasil diperbarui di server!");
        }
        tutupModalAkunAdmin();
    })
    .catch(err => {
        console.error("Gagal menyimpan kredensial:", err);
        if (typeof miuiAlert === 'function') {
            miuiAlert("Gagal menyimpan kredensial ke server.");
        } else {
            alert("Gagal menyimpan kredensial ke server.");
        }
    });
};

function blokirAutofillNonAdmin(root = document) {
    const scope = root && typeof root.querySelectorAll === 'function' ? root : document;
    const fields = scope.querySelectorAll('input, textarea, select');

    fields.forEach((el) => {
        const isInsideAdminModal = Boolean(el.closest('#modal-admin-lock'));
        const isAdminCredential = isInsideAdminModal && (el.id === 'admin-user' || el.id === 'admin-pass');

        // Cegah autofill asinkron menimpa input kredensial admin saat diketik manual
        if (isAdminCredential) {
            if (!el.dataset.adminAutofillGuarded) {
                el.dataset.adminAutofillGuarded = "1";
                el.setAttribute('autocomplete', 'off');
                el.setAttribute('autocorrect', 'off');
                el.setAttribute('autocapitalize', 'off');
                el.setAttribute('spellcheck', 'false');
            }
            return;
        }

        const typeAttr = String(el.getAttribute('type') || '').toLowerCase();
        if (typeAttr === 'checkbox' || typeAttr === 'radio' || typeAttr === 'file' || typeAttr === 'hidden') {
            return;
        }

        // Untuk semua input di luar modal admin, cegah autofill & pengelola sandi
        el.setAttribute('autocomplete', 'new-password');
        el.setAttribute('autocorrect', 'off');
        el.setAttribute('autocapitalize', 'off');
        el.setAttribute('spellcheck', 'false');
        el.setAttribute('data-form-type', 'other');
        el.setAttribute('data-lpignore', 'true');
    });
}

document.addEventListener('DOMContentLoaded', () => {
    blokirAutofillNonAdmin(document);

    if (typeof MutationObserver === 'function' && document.body) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((m) => {
                m.addedNodes.forEach((node) => {
                    if (node && node.nodeType === 1) {
                        blokirAutofillNonAdmin(node);
                    }
                });
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }
});

// Konfigurasi Keamanan Aplikasi yang Dikunci
const APP_CONFIG = {
    APLIKASI_KUNCI: [
        "APP_MASTER_DATA", 
        "APP_REKAP_BLOK", 
        "APP_RECALL", 
        "APP_STOK_WH", 
        "APP_MUTASI",
        "APP_AUTH"
    ]
};

let pendingTargetApp = "";

function requestAksesAplikasi(appId) {
    // Cek apakah aplikasi ada di dalam daftar kunci
    if (APP_CONFIG.APLIKASI_KUNCI.includes(appId)) {
        // Cek status login khusus untuk aplikasi (appId) ini di sesi aktif
        const isLogged = sessionStorage.getItem(`admin_logged_${appId}`);
        
        if (isLogged === 'true') {
            // Jika modul ini sudah pernah dibuka dengan sandi di sesi ini, langsung buka
            bukaAplikasi(appId);
        } else {
            // Jika belum, kunci dan tampilkan modal sandi
            pendingTargetApp = appId;
            const modal = document.getElementById('modal-admin-lock');
            if (modal) {
                modal.classList.remove('hidden');
                modal.classList.add('flex');

                const userEl = document.getElementById('admin-user');
                const passEl = document.getElementById('admin-pass');
                if (userEl) userEl.value = "";
                if (passEl) passEl.value = "";

                if (typeof blokirAutofillNonAdmin === 'function') {
                    blokirAutofillNonAdmin(modal);
                }

                if (userEl) {
                    userEl.focus();
                } else if (passEl) {
                    passEl.focus();
                }
            }
        }
    } else {
        // Jika tidak terkunci, langsung buka
        bukaAplikasi(appId);
    }
}

function cekLoginAdmin() {
    const userEl = document.getElementById('admin-user');
    const passEl = document.getElementById('admin-pass');

    const uInput = userEl ? String(userEl.value || '').trim() : '';
    const pInput = passEl ? String(passEl.value || '').trim() : '';

    if (!uInput || !pInput) {
        if (typeof miuiAlert === 'function') {
            miuiAlert("Username dan password wajib diisi!");
        } else {
            alert("Username dan password wajib diisi!");
        }
        return;
    }

    const targetApp = pendingTargetApp;

    // Ambil data kredensial admin dari Firebase RTDB (auth/admin)
    firebase.database().ref('auth/admin').once('value')
        .then(snapshot => {
            if (!snapshot.exists()) {
                if (typeof miuiAlert === 'function') {
                    miuiAlert("Konfigurasi admin belum diatur di server!");
                }
                return;
            }

            const adminData = snapshot.val() || {};
            const validUser = String(adminData.username ?? '').trim();
            const validPass = String(adminData.password ?? '').trim();

            if (uInput === validUser && pInput === validPass) {
                // Berhasil Login - Tandai khusus untuk modul/app target yang sedang dibuka saja
                if (targetApp) {
                    sessionStorage.setItem(`admin_logged_${targetApp}`, 'true');
                }
                
                closeModalAdmin();
                if (targetApp) {
                    bukaAplikasi(targetApp);
                }
                pendingTargetApp = "";
            } else {
                // Gagal Login
                if (typeof miuiAlert === 'function') {
                    miuiAlert("Username atau password salah! Akses ditolak.");
                } else {
                    alert("Username atau password salah! Akses ditolak.");
                }
            }
        })
        .catch(err => {
            console.error("Gagal verifikasi login ke server:", err);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Terjadi kesalahan koneksi server.");
            }
        });
}

function closeModalAdmin() {
    const modal = document.getElementById('modal-admin-lock');
    if (modal) {
        modal.classList.remove('flex');
        modal.classList.add('hidden');
    }
    const uEl = document.getElementById('admin-user');
    const pEl = document.getElementById('admin-pass');
    if (uEl) uEl.value = "";
    if (pEl) pEl.value = "";
}

function bukaAplikasi(appId) {
    console.log("Akses diberikan untuk:", appId);
    
    if (appId === 'APP_MASTER_DATA') {
        if (typeof bukaSubPageBankData === 'function') bukaSubPageBankData();
    } else if (appId === 'APP_REKAP_BLOK') {
        if (typeof bukaSubPageRekapBlok === 'function') bukaSubPageRekapBlok();
    } else if (appId === 'APP_RECALL') {
        if (typeof bukaSubPageRecall === 'function') bukaSubPageRecall();
    } else if (appId === 'APP_STOK_WH') {
        if (typeof bukaSubPageStokWH === 'function') bukaSubPageStokWH();
    } else if (appId === 'APP_MUTASI') {
        if (typeof bukaSubPageMutasi === 'function') bukaSubPageMutasi();
    } else if (appId === 'APP_AUTH') {
        if (typeof bukaModalAkunAdmin === 'function') bukaModalAkunAdmin();
    }
}


function formatUkuranData(data) {
    if (!data) return "0 B";
    const stringData = typeof data === 'string' ? data : JSON.stringify(data);
    const bytes = new TextEncoder().encode(stringData).length;
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function bukaModalDatabase() {
    const modal = document.getElementById('modal-database-manager');
    if (modal) {
        modal.classList.remove('hidden');
        muatDataManajemenDatabaseTerpadu();
    } else {
        console.error("Elemen modal-database-manager tidak ditemukan di HTML!");
    }
}

function tutupModalDatabaseManager() {
    const modal = document.getElementById('modal-database-manager');
    if (modal) modal.classList.add('hidden');
}

async function muatDataManajemenDatabaseTerpadu() {
    const container = document.getElementById('list-db-lokal');
    const statusBadge = document.getElementById('lokal-sync-status');
    if (!container) return;
    
    container.innerHTML = '<div class="text-xs text-slate-400 text-center py-6">Memindai dan menyelaraskan data lokal & server...</div>';

    try {
        const daftarKey = [
            "master_barang", "master_blok", "master_driver", "master_nominal", 
            "master_tujuan", "stok_blok", "stok_lebih", "stok_tukar", 
            "stok_wh2", "stok_wh3", "transaksi_ongkir", "muat_wh3"
        ];

        const rtdb = window.getRTDB();
        const db = window.getFirestore();
        let htmlContent = "";
        let totalItemLokalGlobal = 0;
        let totalItemSinkronGlobal = 0;

        for (const key of daftarKey) {
            let countLokal = 0;
            let ukuranLokalStr = "0 B";
            let waktuLokal = localStorage.getItem(key + "_timestamp") || "Belum ada";
            let dataLokalRaw = localStorage.getItem(key);
            
            if (dataLokalRaw) {
                ukuranLokalStr = formatUkuranData(dataLokalRaw);
                try {
                    const parsed = JSON.parse(dataLokalRaw);
                    countLokal = Array.isArray(parsed) ? parsed.filter(Boolean).length : Object.keys(parsed).length;
                } catch (e) {
                    countLokal = 0;
                }
            }
            if (countLokal > 0) totalItemLokalGlobal += countLokal;

            let countServer = 0;
            let ukuranServerStr = "0 B";
            let waktuServer = "-";
            let sourceType = "rtdb";
            let targetKeyDownload = key;

            try {
                if (key === "muat_wh3") {
                    sourceType = "firestore";
                    const dateDocsSnap = await db.collection("muat_wh3").get();
                    const allData = {};
                    for (const dateDoc of dateDocsSnap.docs) {
                        const dateKey = dateDoc.id;
                        const subColSnap = await db.collection("muat_wh3").doc(dateKey).collection("datatujuan").get();
                        allData[dateKey] = {};
                        subColSnap.forEach(subDoc => {
                            allData[dateKey][subDoc.id] = subDoc.data();
                            countServer++;
                        });
                    }
                    ukuranServerStr = formatUkuranData(allData);
                    waktuServer = "Realtime Active";
                } else if (key === "master_barang") {
                    let fsSnapshot = await db.collection("master_barang").get();
                    if (!fsSnapshot.empty) {
                        sourceType = "firestore_master";
                        const docsList = {};
                        fsSnapshot.forEach(doc => {
                            docsList[doc.id] = doc.data();
                            countServer++;
                        });
                        ukuranServerStr = formatUkuranData(docsList);
                        waktuServer = "Realtime Active";
                    } else {
                        const snapshot = await rtdb.ref(key).once('value');
                        const val = snapshot.val();
                        if (val) {
                            ukuranServerStr = formatUkuranData(val);
                            countServer = Array.isArray(val) ? val.filter(Boolean).length : Object.keys(val).length;
                        }
                        const metaSnap = await rtdb.ref(key + "_meta/last_updated").once('value');
                        waktuServer = metaSnap.val() || localStorage.getItem(key + "_timestamp") || "Aktif";
                    }
                } else {
                    sourceType = "rtdb";
                    const snapshot = await rtdb.ref(key).once('value');
                    const val = snapshot.val();
                    if (val) {
                        ukuranServerStr = formatUkuranData(val);
                        countServer = Array.isArray(val) ? val.filter(Boolean).length : Object.keys(val).length;
                    }
                    const metaSnap = await rtdb.ref(key + "_meta/last_updated").once('value');
                    waktuServer = metaSnap.val() || localStorage.getItem(key + "_timestamp") || "Aktif";
                }
            } catch (err) {
                console.warn(`Gagal memuat server untuk ${key}:`, err);
                waktuServer = localStorage.getItem(key + "_timestamp") || "Aktif";
            }

            let statusBadgeHtml = '';
            let isSinkron = (countLokal === countServer && countLokal > 0);
            
            if (isSinkron) {
                totalItemSinkronGlobal++;
                statusBadgeHtml = `<span class="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded-full border border-emerald-200 flex items-center gap-1"><i class="fa-solid fa-check"></i> Sinkron</span>`;
            } else if (countLokal === 0) {
                statusBadgeHtml = `<span class="text-[10px] font-bold px-2 py-0.5 bg-rose-100 text-rose-700 rounded-full border border-rose-200">Lokal Kosong</span>`;
            } else {
                statusBadgeHtml = `<span class="text-[10px] font-bold px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full border border-amber-200">Perlu Update</span>`;
            }

            htmlContent += `
                <div class="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-col lg:flex-row justify-between items-start lg:items-center text-xs shadow-sm gap-4 hover:bg-slate-100/60 transition">
                    <!-- Info Modul & Nama Key -->
                    <div class="w-full lg:w-1/4">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-slate-800 text-sm">${key}</span>
                            ${statusBadgeHtml}
                        </div>
                        <span class="text-[11px] text-slate-400 block mt-0.5">Sumber: ${sourceType.toUpperCase()}</span>
                    </div>

                    <!-- Perbandingan Data (Lokal vs Server) -->
                    <div class="grid grid-cols-2 gap-4 w-full lg:w-2/4 bg-white p-3 rounded-lg border border-slate-200">
                        <div class="border-r pr-2">
                            <span class="text-[10px] text-slate-400 block font-bold uppercase">LOKAL (Perangkat)</span>
                            <span class="font-bold text-slate-700 text-sm">${countLokal} item</span>
                            <span class="text-[10px] font-mono text-slate-500 block">${ukuranLokalStr}</span>
                            <span class="text-[10px] text-blue-600 block mt-1 truncate" title="${waktuLokal}"><i class="fa-regular fa-clock"></i> ${waktuLokal}</span>
                        </div>
                        <div class="pl-1">
                            <span class="text-[10px] text-slate-400 block font-bold uppercase">SERVER (Cloud)</span>
                            <span class="font-bold text-slate-700 text-sm">${countServer} item</span>
                            <span class="text-[10px] font-mono text-slate-500 block">${ukuranServerStr}</span>
                            <span class="text-[10px] text-orange-600 block mt-1 truncate" title="${waktuServer}"><i class="fa-regular fa-clock"></i> ${waktuServer}</span>
                        </div>
                    </div>

                    <!-- Tombol Aksi Satuan -->
                    <div class="w-full lg:w-auto flex justify-end">
                        <button onclick="downloadDataFirebaseKeLokal('${sourceType}', '${targetKeyDownload}')" class="w-full lg:w-auto px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm">
                            <i class="fa-solid fa-cloud-arrow-down"></i> Tarik Data
                        </button>
                    </div>
                </div>
            `;
        }

        container.innerHTML = htmlContent;

        if (statusBadge) {
            if (totalItemLokalGlobal > 0) {
                statusBadge.textContent = `Sinkron (${totalItemSinkronGlobal}/${daftarKey.length} Modul)`;
                statusBadge.className = "text-xs bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-bold";
            } else {
                statusBadge.textContent = "Belum Ada Data Lokal";
                statusBadge.className = "text-xs bg-rose-100 text-rose-700 px-3 py-1 rounded-full font-bold";
            }
        }
    } catch (err) {
        console.error("Gagal memuat manajemen database terpadu:", err);
        if (container) container.innerHTML = '<div class="text-xs text-rose-500 text-center py-6">Gagal menyelaraskan data dari server Firebase.</div>';
    }
}

async function downloadDataFirebaseKeLokal(sourceType, targetKey) {
    try {
        if (typeof miuiAlert === 'function') {
            miuiAlert('Downloading', `Mengambil data ${targetKey} dari server...`, 'info');
        }

        let dataToSave = null;
        let waktuServer = new Date().toLocaleString('id-ID');
        const db = window.getFirestore();
        const rtdb = window.getRTDB();

        if (sourceType === 'rtdb') {
            const snapshot = await rtdb.ref(targetKey).once('value');
            dataToSave = snapshot.val();
        } else if (sourceType === 'firestore_master') {
            let snapshot = await db.collection("master_barang").get();
            if (snapshot.empty) {
                snapshot = await db.collection("bank_data").doc("master_barang").collection("items").get();
            }
            const docsList = {};
            snapshot.forEach(doc => {
                docsList[doc.id] = doc.data();
            });
            dataToSave = docsList;
        } else if (sourceType === 'firestore' && targetKey === 'muat_wh3') {
            const dateDocsSnap = await db.collection("muat_wh3").get();
            const allData = {};
            for (const dateDoc of dateDocsSnap.docs) {
                const dateKey = dateDoc.id;
                const subColSnap = await db.collection("muat_wh3").doc(dateKey).collection("datatujuan").get();
                allData[dateKey] = {};
                subColSnap.forEach(subDoc => {
                    allData[dateKey][subDoc.id] = subDoc.data();
                });
            }
            dataToSave = allData;
        }

        if (dataToSave) {
            // --- UPDATE WIDGET UKURAN DOWNLOAD DI SINI ---
            if (typeof updateWidgetDownloadSize === 'function') {
                updateWidgetDownloadSize(dataToSave);
            }

            localStorage.setItem(targetKey, JSON.stringify(dataToSave));
            localStorage.setItem(targetKey + "_timestamp", waktuServer);
            await muatDataManajemenDatabaseTerpadu();

            if (typeof miuiAlert === 'function') {
                miuiAlert('Berhasil', `Data ${targetKey} berhasil disinkronkan ke lokal!`, 'success');
            }
        }
    } catch (e) {
        console.error(e);
        if (typeof miuiAlert === 'function') {
            miuiAlert('Gagal', `Gagal mengunduh data ${targetKey}.`, 'error');
        }
    }
}

async function jalankanSinkronisasiPenuh() {
    try {
        if (typeof miuiAlert === 'function') {
            miuiAlert('Memproses Sinkronisasi', 'Mengunduh seluruh database dari server ke perangkat...', 'info');
        }

        const rtdbKeys = [
            "master_barang", "master_blok", "master_driver", "master_nominal", 
            "master_tujuan", "stok_blok", "stok_lebih", "stok_tukar", 
            "stok_wh2", "stok_wh3", "transaksi_ongkir"
        ];

        const rtdb = window.getRTDB();
        const db = window.getFirestore();
        const waktuSekarang = new Date().toLocaleString('id-ID');
        
        let totalDownloadedData = {}; // Menampung gabungan data untuk dihitung ukurannya

        for (const key of rtdbKeys) {
            try {
                const snapshot = await rtdb.ref(key).once('value');
                const val = snapshot.val();
                if (val) {
                    totalDownloadedData[key] = val; // Masukkan ke akumulator
                    localStorage.setItem(key, JSON.stringify(val));
                    const metaSnap = await rtdb.ref(key + "_meta/last_updated").once('value');
                    const sTime = metaSnap.val() || waktuSekarang;
                    localStorage.setItem(key + "_timestamp", sTime);
                }
            } catch (err) {
                console.error(`Gagal download RTDB: ${key}`, err);
            }
        }

        try {
            const snapshot = await db.collection("muat_wh3").get();
            const docsList = {};
            snapshot.forEach(doc => {
                docsList[doc.id] = doc.data();
            });
            totalDownloadedData["muat_wh3"] = docsList; // Masukkan ke akumulator
            localStorage.setItem("muat_wh3", JSON.stringify(docsList));
            localStorage.setItem("muat_wh3_timestamp", waktuSekarang);
        } catch (err) {
            console.error("Gagal download Firestore muat_wh3", err);
        }

        // --- UPDATE WIDGET UKURAN TOTAL DOWNLOAD DI SINI ---
        if (typeof updateWidgetDownloadSize === 'function') {
            updateWidgetDownloadSize(totalDownloadedData);
        }

        await muatDataManajemenDatabaseTerpadu();

        if (typeof miuiAlert === 'function') {
            miuiAlert('Berhasil', 'Semua data database berhasil disinkronkan ke perangkat!', 'success');
        }
    } catch (err) {
        console.error(err);
        if (typeof miuiAlert === 'function') {
            miuiAlert('Gagal', 'Terjadi kesalahan saat sinkronisasi penuh.', 'error');
        }
    }
}

window.backupDatabaseJSON = function() {
    if (typeof miuiAlert === 'function') {
        miuiAlert("Memulai proses backup database...");
    }

    // Ambil seluruh data dari root database Firebase (/)
    firebase.database().ref('/').once('value')
        .then(snapshot => {
            const data = snapshot.val();
            if (!data) {
                if (typeof miuiAlert === 'function') miuiAlert("Database kosong, tidak ada data untuk dibackup.");
                return;
            }

            // Buat penamaan file otomatis berdasarkan tanggal hari ini
            const now = new Date();
            const yyyy = now.getFullYear();
            const mm = String(now.getMonth() + 1).padStart(2, '0');
            const dd = String(now.getDate()).padStart(2, '0');
            const fileName = `bank-data-backup-${yyyy}-${mm}-${dd}.json`;

            // Ubah objek data menjadi string JSON terformat
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", fileName);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();

            if (typeof miuiAlert === 'function') {
                miuiAlert(`Backup database berhasil diunduh (${fileName})!`);
            }
        })
        .catch(err => {
            console.error("Gagal melakukan backup database:", err);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Gagal mengambil data backup dari server.");
            }
        });
};

async function perbaruiIndikatorMenuDb() {
    const infoText = document.getElementById('info-status-db');
    const dotIndicator = document.getElementById('menu-dot-db');
    if (!infoText || !dotIndicator) return;

    try {
        const daftarKey = [
            "master_barang", "master_blok", "master_driver", "master_nominal", 
            "master_tujuan", "stok_blok", "stok_lebih", "stok_tukar", 
            "stok_wh2", "stok_wh3", "transaksi_ongkir", "muat_wh3"
        ];

        let totalLokalAda = 0;
        let totalSinkron = 0;
        let totalModul = daftarKey.length;

        // Cek langsung ke server Firebase (RTDB / Firestore) untuk mencocokkan status sinkronisasi
        const rtdb = window.getRTDB();
        const db = window.getFirestore();

        for (const key of daftarKey) {
            const dataLokal = localStorage.getItem(key);
            let countLokal = 0;
            if (dataLokal) {
                try {
                    const parsed = JSON.parse(dataLokal);
                    countLokal = Array.isArray(parsed) ? parsed.filter(Boolean).length : Object.keys(parsed).length;
                    if (countLokal > 0) totalLokalAda++;
                } catch (e) {}
            }

            // Hitung jumlah item di server untuk perbandingan akurat
            try {
                let countServer = 0;
                if (key === "muat_wh3" && db) {
                    const dateDocsSnap = await db.collection("muat_wh3").get();
                    for (const dateDoc of dateDocsSnap.docs) {
                        const subColSnap = await db.collection("muat_wh3").doc(dateDoc.id).collection("datatujuan").get();
                        countServer += subColSnap.size;
                    }
                } else if (key === "master_barang" && db) {
                    const fsSnapshot = await db.collection("master_barang").get();
                    if (!fsSnapshot.empty) {
                        countServer = fsSnapshot.size;
                    } else if (rtdb) {
                        const snapshot = await rtdb.ref(key).once('value');
                        const val = snapshot.val();
                        if (val) countServer = Array.isArray(val) ? val.filter(Boolean).length : Object.keys(val).length;
                    }
                } else if (rtdb) {
                    const snapshot = await rtdb.ref(key).once('value');
                    const val = snapshot.val();
                    if (val) countServer = Array.isArray(val) ? val.filter(Boolean).length : Object.keys(val).length;
                }

                // Jika jumlah item lokal dan server sama (dan > 0), anggap sinkron
                if (countLokal > 0 && countLokal === countServer) {
                    totalSinkron++;
                }
            } catch (err) {
                // Jika gagal cek server, fallback ke status lokal
                if (countLokal > 0) totalSinkron++;
            }
        }

        if (totalLokalAda === 0) {
            infoText.textContent = "Belum ada data lokal tersimpan";
            dotIndicator.className = "w-2.5 h-2.5 rounded-full bg-rose-500";
        } else if (totalSinkron === totalModul) {
            infoText.textContent = "Data sudah sinkron semua";
            dotIndicator.className = "w-2.5 h-2.5 rounded-full bg-emerald-500";
        } else if (totalLokalAda < totalModul || totalSinkron < totalModul) {
            infoText.textContent = "Ada data belum sinkron";
            dotIndicator.className = "w-2.5 h-2.5 rounded-full bg-amber-500";
        } else {
            infoText.textContent = `${totalLokalAda}/${totalModul} Modul tersimpan lokal`;
            dotIndicator.className = "w-2.5 h-2.5 rounded-full bg-amber-500";
        }
    } catch (err) {
        infoText.textContent = "Gagal memindai status database";
        dotIndicator.className = "w-2.5 h-2.5 rounded-full bg-slate-400";
    }
}

// Panggil fungsi ini saat halaman selesai dimuat atau ketika modal ditutup
document.addEventListener("DOMContentLoaded", () => {
    perbaruiIndikatorMenuDb();
});

window.bukaModalDatabase = bukaModalDatabase;
window.tutupModalDatabaseManager = tutupModalDatabaseManager;
window.muatDataManajemenDatabaseTerpadu = muatDataManajemenDatabaseTerpadu;
window.jalankanSinkronisasiPenuh = jalankanSinkronisasiPenuh;
window.downloadDataFirebaseKeLokal = downloadDataFirebaseKeLokal;


// =========================================================================
// CUSTOM WALLPAPER PER PERANGKAT (LOCALSTORAGE)
// =========================================================================
const WALLPAPER_STORAGE_KEY = 'warelogos_custom_wallpaper_v1';
const WALLPAPER_META_KEY = 'warelogos_custom_wallpaper_meta_v1';
const WALLPAPER_DIM_KEY = 'warelogos_custom_wallpaper_dim_v1';

const LEVEL_REDUP_MAP = {
    light: 'rgba(10, 15, 25, 0.18)',
    medium: 'rgba(10, 15, 25, 0.35)',
    strong: 'rgba(10, 15, 25, 0.52)'
};

let draftWallpaperDataUrl = null;
let draftWallpaperMeta = null;
let draftWallpaperDim = 'medium';

function ambilLevelRedupTersimpan() {
    const tersimpan = localStorage.getItem(WALLPAPER_DIM_KEY);
    return LEVEL_REDUP_MAP[tersimpan] ? tersimpan : 'medium';
}

function terapkanWallpaperKeBody(dataUrl, dimLevel = 'medium') {
    if (!document.body) return;

    const levelValid = LEVEL_REDUP_MAP[dimLevel] ? dimLevel : 'medium';
    const rgbaOverlay = LEVEL_REDUP_MAP[levelValid];
    document.body.style.setProperty('--wallpaper-dim-overlay', rgbaOverlay);

    if (dataUrl) {
        document.body.classList.add('custom-wallpaper-active');
        document.body.style.backgroundImage = `url("${dataUrl}")`;
        document.body.style.backgroundSize = 'cover';
        document.body.style.backgroundPosition = 'center center';
        document.body.style.backgroundRepeat = 'no-repeat';
        document.body.style.backgroundColor = '#0b0f19';
    } else {
        // Kembalikan ke tampilan default CSS di style.css
        document.body.classList.remove('custom-wallpaper-active');
        document.body.style.removeProperty('--wallpaper-dim-overlay');
        document.body.style.backgroundImage = '';
        document.body.style.backgroundSize = '';
        document.body.style.backgroundPosition = '';
        document.body.style.backgroundRepeat = '';
        document.body.style.backgroundColor = '';
    }
}

function perbaruiLabelStatusWallpaper() {
    const infoEl = document.getElementById('info-status-wallpaper');
    const badgeEl = document.getElementById('label-badge-wallpaper');
    const tersimpan = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    const dimAktif = ambilLevelRedupTersimpan();
    let meta = null;

    try {
        meta = JSON.parse(localStorage.getItem(WALLPAPER_META_KEY) || 'null');
    } catch (e) {
        meta = null;
    }

    if (tersimpan) {
        const namaFile = meta && meta.nama ? meta.nama : 'Gambar Kustom';
        if (infoEl) infoEl.textContent = `Aktif di perangkat ini (${namaFile} • Redup: ${dimAktif})`;
        if (badgeEl) {
            badgeEl.textContent = 'Custom';
            badgeEl.className = 'text-[10px] font-bold text-emerald-600';
        }
    } else {
        if (infoEl) infoEl.textContent = 'Default Bawaan';
        if (badgeEl) {
            badgeEl.textContent = 'Default';
            badgeEl.className = 'text-[10px] font-bold text-slate-500';
        }
    }
}

function sinkronkanTombolRedupUI(level) {
    const btns = document.querySelectorAll('#wallpaper-dim-group .dim-btn');
    btns.forEach((btn) => {
        const aktif = btn.getAttribute('data-dim') === level;
        btn.className = aktif
            ? 'dim-btn py-1.5 px-2 rounded-lg text-[11px] font-bold border border-orange-500 bg-orange-500 text-white'
            : 'dim-btn py-1.5 px-2 rounded-lg text-[11px] font-bold border border-slate-300 bg-white text-slate-700';
    });
}

window.pilihLevelRedupWallpaper = function(level) {
    draftWallpaperDim = LEVEL_REDUP_MAP[level] ? level : 'medium';
    sinkronkanTombolRedupUI(draftWallpaperDim);

    const box = document.getElementById('preview-wallpaper-box');
    if (box) {
        box.style.boxShadow = `inset 0 0 0 9999px ${LEVEL_REDUP_MAP[draftWallpaperDim]}`;
    }
};

function perbaruiPreviewModalWallpaper(dataUrl, keterangan = '', dimLevel = 'medium') {
    const box = document.getElementById('preview-wallpaper-box');
    const placeholder = document.getElementById('preview-wallpaper-placeholder');
    const infoUkuran = document.getElementById('info-ukuran-wallpaper');
    const rgbaOverlay = LEVEL_REDUP_MAP[dimLevel] || LEVEL_REDUP_MAP.medium;

    if (box) {
        if (dataUrl) {
            box.style.backgroundImage = `url("${dataUrl}")`;
            box.style.backgroundSize = 'cover';
            box.style.backgroundPosition = 'center center';
            box.style.backgroundRepeat = 'no-repeat';
            box.style.boxShadow = `inset 0 0 0 9999px ${rgbaOverlay}`;
        } else {
            box.style.backgroundImage = 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 25%, #feebd3 50%, #cbe3fc 75%, #a1c4fd 100%)';
            box.style.backgroundSize = 'cover';
            box.style.backgroundPosition = 'center center';
            box.style.boxShadow = 'none';
        }
    }

    if (placeholder) {
        placeholder.textContent = dataUrl ? 'Preview Wallpaper Terpilih' : 'Preview Wallpaper Default';
    }

    if (infoUkuran && keterangan) {
        infoUkuran.textContent = keterangan;
    }
}

function kompresGambarWallpaper(file, maxLebar = 1280, maxTinggi = 1280, kualitas = 0.82) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
            img.onload = () => {
                let lebar = img.width;
                let tinggi = img.height;

                if (lebar > maxLebar || tinggi > maxTinggi) {
                    const rasio = Math.min(maxLebar / lebar, maxTinggi / tinggi);
                    lebar = Math.round(lebar * rasio);
                    tinggi = Math.round(tinggi * rasio);
                }

                const canvas = document.createElement('canvas');
                canvas.width = lebar;
                canvas.height = tinggi;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, lebar, tinggi);

                const hasilDataUrl = canvas.toDataURL('image/jpeg', kualitas);
                const estimasiKb = Math.round((hasilDataUrl.length * 3) / 4 / 1024);
                resolve({
                    dataUrl: hasilDataUrl,
                    info: `${lebar}x${tinggi}px • ~${estimasiKb} KB di penyimpanan perangkat`
                });
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

window.bukaModalWallpaper = function() {
    const modal = document.getElementById('modal-custom-wallpaper');
    const inputFile = document.getElementById('input-file-wallpaper');
    if (inputFile) inputFile.value = '';

    const tersimpan = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    draftWallpaperDataUrl = tersimpan || null;
    draftWallpaperMeta = null;
    draftWallpaperDim = ambilLevelRedupTersimpan();

    sinkronkanTombolRedupUI(draftWallpaperDim);
    perbaruiPreviewModalWallpaper(
        draftWallpaperDataUrl,
        draftWallpaperDataUrl
            ? 'Menampilkan wallpaper kustom yang aktif di perangkat ini.'
            : 'Saat ini menggunakan wallpaper default bawaan.',
        draftWallpaperDim
    );

    if (modal) modal.classList.remove('hidden');
};

window.tutupModalWallpaper = function() {
    const modal = document.getElementById('modal-custom-wallpaper');
    if (modal) modal.classList.add('hidden');
    draftWallpaperDataUrl = null;
    draftWallpaperMeta = null;
};

window.handlePilihFileWallpaper = async function(event) {
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;

    try {
        const hasil = await kompresGambarWallpaper(file);
        draftWallpaperDataUrl = hasil.dataUrl;
        draftWallpaperMeta = {
            nama: file.name,
            updatedAt: new Date().toISOString()
        };
        perbaruiPreviewModalWallpaper(
            draftWallpaperDataUrl,
            `${file.name} (${hasil.info})`,
            draftWallpaperDim
        );
    } catch (err) {
        console.error(err);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert(err.message || 'Gagal memproses gambar wallpaper.');
        } else {
            alert(err.message || 'Gagal memproses gambar wallpaper.');
        }
    }
};

window.simpanWallpaperPerangkat = function() {
    try {
        if (draftWallpaperDataUrl) {
            localStorage.setItem(WALLPAPER_STORAGE_KEY, draftWallpaperDataUrl);
            localStorage.setItem(WALLPAPER_META_KEY, JSON.stringify(draftWallpaperMeta || {
                nama: 'Gambar Kustom',
                updatedAt: new Date().toISOString()
            }));
            localStorage.setItem(WALLPAPER_DIM_KEY, draftWallpaperDim);
            terapkanWallpaperKeBody(draftWallpaperDataUrl, draftWallpaperDim);
        } else {
            localStorage.removeItem(WALLPAPER_STORAGE_KEY);
            localStorage.removeItem(WALLPAPER_META_KEY);
            localStorage.removeItem(WALLPAPER_DIM_KEY);
            terapkanWallpaperKeBody(null, 'medium');
        }

        perbaruiLabelStatusWallpaper();
        window.tutupModalWallpaper();

        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert('Wallpaper perangkat berhasil diperbarui!');
        }
    } catch (err) {
        console.error('Gagal menyimpan wallpaper ke localStorage:', err);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert('Penyimpanan lokal penuh atau gagal menyimpan wallpaper.');
        } else {
            alert('Penyimpanan lokal penuh atau gagal menyimpan wallpaper.');
        }
    }
};

window.resetWallpaperDefault = function() {
    draftWallpaperDataUrl = null;
    draftWallpaperMeta = null;
    draftWallpaperDim = 'medium';
    sinkronkanTombolRedupUI(draftWallpaperDim);
    perbaruiPreviewModalWallpaper(
        null,
        'Siap dikembalikan ke wallpaper default bawaan saat klik Terapkan.',
        draftWallpaperDim
    );
};

function initWallpaperPerangkat() {
    const tersimpan = localStorage.getItem(WALLPAPER_STORAGE_KEY);
    const dimAktif = ambilLevelRedupTersimpan();
    if (tersimpan) {
        terapkanWallpaperKeBody(tersimpan, dimAktif);
    }
    perbaruiLabelStatusWallpaper();
}

document.addEventListener('DOMContentLoaded', initWallpaperPerangkat);
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initWallpaperPerangkat();
}

document.addEventListener("click", function (event) {
    var trigger = event.target.closest("#miui-item-tema");
    if (!trigger) return;
    var panel = document.getElementById("miui-theme-panel");
    if (!panel) return;
    panel.classList.toggle("is-hidden");
});


// =========================================================================
// FITUR LOG AKTIVITAS & TRACKER WAKTU PENGGUNAAN (TOTAL & SESI)
// =========================================================================
const LOG_STORAGE_KEYS = {
    TOTAL_MS: 'log_total_durasi_ms_v1',
    TOTAL_SESI: 'log_total_jumlah_sesi_v1',
    SESI_BUKA_TS: 'log_sesi_pertama_buka_ts_v1',
    SESI_TERAKHIR_AKTIF_TS: 'log_sesi_terakhir_aktif_ts_v1',
    SESI_TUTUP_TEKS: 'log_sesi_terakhir_tutup_teks_v1',
    ITEMS: 'log_aktivitas_list_v1'
};

const DAFTAR_HOOK_LOG = [
    { namaFn: 'bukaSetelan', judul: 'Menu Setelan', kategori: 'SETELAN', detail: 'Membuka halaman pengaturan aplikasi', subpageId: 'subpage-setelan' },
    { namaFn: 'bukaModalDatabase', judul: 'Database & Sinkronisasi', kategori: 'SETELAN', detail: 'Membuka kontrol sinkronisasi lokal & cloud', subpageId: '' },
    { namaFn: 'bukaModalPrinter', judul: 'Kontrol Printer', kategori: 'SETELAN', detail: 'Membuka antrean print jobs', subpageId: '' },
    { namaFn: 'bukaModalAkunAdmin', judul: 'Pengaturan Akun Admin', kategori: 'SETELAN', detail: 'Membuka kredensial admin', subpageId: '' },
    { namaFn: 'bukaSubPageBankData', judul: 'Bank Data / Master Data', kategori: 'SETELAN', detail: 'Membuka sub-page Bank Data / Master Data', subpageId: 'subpage-bank-data' },
    { namaFn: 'bukaSubPageTentangAplikasi', judul: 'Tentang Aplikasi', kategori: 'SETELAN', detail: 'Membuka informasi aplikasi & log update', subpageId: 'subpage-tentang-aplikasi' },
    { namaFn: 'bukaModalSpeedTest', judul: 'Tes Kecepatan Internet', kategori: 'MENU', detail: 'Membuka modal speed test', subpageId: '' },
    { namaFn: 'bukaSubPageRecall', judul: 'Recall', kategori: 'MENU', detail: 'Membuka sub-page Recall', subpageId: 'subpageRecall' },
    { namaFn: 'bukaSubPageCeklistMuat', judul: 'Ceklist Muat', kategori: 'MENU', detail: 'Membuka sub-page Ceklist Muat', subpageId: 'subpage-ceklist-muat' },
    { namaFn: 'bukaModalBeritaAcara', judul: 'Berita Acara', kategori: 'MENU', detail: 'Membuka form Berita Acara Tinggalan', subpageId: '' },
    { namaFn: 'bukaSubPageTandaTerima', judul: 'Tanda Terima', kategori: 'MENU', detail: 'Membuka sub-page Tanda Terima', subpageId: 'subpage-tanda-terima' },
    { namaFn: 'bukaSubPageOngkir', judul: 'TT Ongkir', kategori: 'MENU', detail: 'Membuka sub-page TT Ongkir', subpageId: 'subpage-ongkir' },
    { namaFn: 'bukaMenuSuratPalet', judul: 'Surat Palet', kategori: 'MENU', detail: 'Membuka form Peminjaman / Pengembalian Palet', subpageId: '' },
    { namaFn: 'bukaModalRakKosong', judul: 'Rak Kosong', kategori: 'MENU', detail: 'Membuka modal cetak Rak Kosong', subpageId: '' },
    { namaFn: 'bukaSubPageDoTrobel', judul: 'DO Trobel', kategori: 'MENU', detail: 'Membuka sub-page DO Trobel', subpageId: 'subpage-do-trobel' },
    { namaFn: 'bukaSubPagePaketPajang', judul: 'Paket Pajang', kategori: 'MENU', detail: 'Membuka sub-page Paket Pajang', subpageId: 'subpage-paket' },
    { namaFn: 'bukaModalSolar', judul: 'Solar Forklift', kategori: 'MENU', detail: 'Membuka form pengisian Solar Forklift', subpageId: '' },
    { namaFn: 'bukaSubPageExport', judul: 'Barang Export', kategori: 'MENU', detail: 'Membuka sub-page Barang Export', subpageId: 'subpage-export' },
    { namaFn: 'openKlaimModal', judul: 'Klaim', kategori: 'MENU', detail: 'Membuka form Klaim', subpageId: '' },
    { namaFn: 'bukaSubPageRekapBlok', judul: 'Rekap Blok', kategori: 'MENU', detail: 'Membuka sub-page Rekap Blok', subpageId: 'subpage-rekap-blok' },
    { namaFn: 'bukaSubPageStokWH', judul: 'Stok WH', kategori: 'MENU', detail: 'Membuka sub-page Stok WH', subpageId: 'subpage-stokwh' },
    { namaFn: 'bukaSubPageMuatWH3', judul: 'Muat WH-3', kategori: 'MENU', detail: 'Membuka sub-page Muat WH-3', subpageId: 'subpage-muat-wh3' },
    { namaFn: 'bukaSubPageMutasi', judul: 'Mutasi', kategori: 'MENU', detail: 'Membuka sub-page Mutasi', subpageId: 'subpage-mutasi' },
    { namaFn: 'bukaViewLabelArsip', judul: 'Label Arsip', kategori: 'MENU', detail: 'Membuka sub-page Label Arsip', subpageId: 'subpage-label' },
    { namaFn: 'bukaSubPageLangsir', judul: 'Langsir', kategori: 'MENU', detail: 'Membuka sub-page Langsir', subpageId: 'subpageLangsir' },
    { namaFn: 'bukaSubPageRak', judul: 'Ceklist Rak', kategori: 'MENU', detail: 'Membuka sub-page Ceklist Rak', subpageId: 'subpageRak' },
    { namaFn: 'bukaSubPageStomo', judul: 'Stok Opname', kategori: 'MENU', detail: 'Membuka sub-page Stok Opname', subpageId: 'subpage-stomo' },
    { namaFn: 'bukaSubPageStoMoApp', judul: 'StoMo', kategori: 'MENU', detail: 'Membuka web StoMo', subpageId: 'subpage-stomo-app' },
    { namaFn: 'bukaSubPageJadilo', judul: 'Jadwal Driver', kategori: 'MENU', detail: 'Membuka web Jadwal Driver', subpageId: 'subpage-jadilo' }
];

let __logLiveTicker = null;
let __aktivitasSedangBerjalan = null;
let __hookRetryTimer = null;

function apakahElemenTerlihat(el) {
    if (!el || !(el instanceof Element)) return false;
    if (el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
    if (
        el.classList.contains('hidden') ||
        el.classList.contains('d-none') ||
        el.classList.contains('hide') ||
        el.classList.contains('translate-x-full')
    ) {
        return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
        return false;
    }
    return true;
}

function formatLabelDariSlug(slug) {
    return String(slug || '')
        .replace(/-container$/i, '')
        .split(/[-_]+/)
        .filter(Boolean)
        .map(kata => kata.charAt(0).toUpperCase() + kata.slice(1))
        .join(' ');
}

function ambilInfoSubpageAktif(overrideIdOrSlug = '') {
    if (overrideIdOrSlug) {
        const raw = String(overrideIdOrSlug).trim();
        const isSudahSubpage = /^subpage/i.test(raw);
        const idBersih = isSudahSubpage ? raw : `subpage-${raw}`;
        const slug = idBersih.replace(/^subpage[-_]?/i, '').replace(/-container$/i, '').trim();
        return {
            id: idBersih,
            slug: slug || 'unknown',
            label: formatLabelDariSlug(slug) || 'Subpage'
        };
    }

    const semuaSubpage = Array.from(document.querySelectorAll('[id^="subpage"]'))
        .filter(el => el.id && !/-container$/i.test(el.id) && el.id !== 'subpage-log-aktivitas');

    const terlihat = semuaSubpage.filter(apakahElemenTerlihat);
    const target = terlihat.length ? terlihat[terlihat.length - 1] : null;

    if (!target || !target.id) {
        return { id: '', slug: 'utama', label: 'Halaman Utama' };
    }

    const slug = target.id.replace(/^subpage[-_]?/i, '').trim();
    return {
        id: target.id,
        slug: slug || 'unknown',
        label: formatLabelDariSlug(slug) || target.id
    };
}

function formatTanggalJamLog(ts) {
    if (!ts) return '-';
    const d = new Date(Number(ts));
    if (isNaN(d.getTime())) return '-';
    return d.toLocaleString('id-ID', {
        weekday: 'short',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    }).replace(/\./g, ':');
}

function formatDurasiJamMenitDetik(ms) {
    const totalDetik = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const jam = Math.floor(totalDetik / 3600);
    const menit = Math.floor((totalDetik % 3600) / 60);
    const detik = totalDetik % 60;

    const jStr = String(jam).padStart(2, '0');
    const mStr = String(menit).padStart(2, '0');
    const dStr = String(detik).padStart(2, '0');
    return `${jStr}j ${mStr}m ${dStr}d`;
}

function formatDurasiSingkat(ms) {
    const totalDetik = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    if (totalDetik < 60) return `${totalDetik} detik`;
    const menit = Math.floor(totalDetik / 60);
    const sisaDetik = totalDetik % 60;
    if (menit < 60) return `${menit} menit ${sisaDetik} detik`;
    const jam = Math.floor(menit / 60);
    const sisaMenit = menit % 60;
    return `${jam} jam ${sisaMenit} menit`;
}

function cocokDenganFilterPeriode(item, periode = 'ALL') {
    if (!periode || periode === 'ALL') return true;

    const ts = Number(item && item.mulaiTs);
    if (!ts || isNaN(ts)) return false;

    const sekarang = new Date();
    const awalHariIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate(), 0, 0, 0, 0).getTime();

    if (periode === 'TODAY') {
        return ts >= awalHariIni;
    }

    if (periode === 'WEEK') {
        const selisihHariDariSenin = (sekarang.getDay() + 6) % 7;
        const awalMingguIni = new Date(
            sekarang.getFullYear(),
            sekarang.getMonth(),
            sekarang.getDate() - selisihHariDariSenin,
            0, 0, 0, 0
        ).getTime();
        return ts >= awalMingguIni;
    }

    if (periode === 'MONTH') {
        const awalBulanIni = new Date(sekarang.getFullYear(), sekarang.getMonth(), 1, 0, 0, 0, 0).getTime();
        return ts >= awalBulanIni;
    }

    if (periode === 'YEAR') {
        const awalTahunIni = new Date(sekarang.getFullYear(), 0, 1, 0, 0, 0, 0).getTime();
        return ts >= awalTahunIni;
    }

    return true;
}

function ambilDaftarLogAktivitas() {
    try {
        const raw = localStorage.getItem(LOG_STORAGE_KEYS.ITEMS);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
        return [];
    }
}

function simpanDaftarLogAktivitas(list) {
    try {
        const terbatas = (Array.isArray(list) ? list : []).slice(0, 250);
        localStorage.setItem(LOG_STORAGE_KEYS.ITEMS, JSON.stringify(terbatas));
        perbaruiRingkasanMenuLogAktivitas();
    } catch (e) {
        console.warn('Gagal menyimpan daftar log aktivitas:', e);
    }
}

function tutupAktivitasBerjalanJikaAda(alasanTutup = 'Selesai / Pindah menu', waktuTs = Date.now()) {
    if (!__aktivitasSedangBerjalan) return;

    const durasiMs = Math.max(0, waktuTs - __aktivitasSedangBerjalan.mulaiTs);
    const list = ambilDaftarLogAktivitas();
    const target = list.find(item => item.id === __aktivitasSedangBerjalan.id);

    if (target) {
        target.selesaiTs = waktuTs;
        target.selesaiTeks = formatTanggalJamLog(waktuTs);
        target.durasiMs = durasiMs;
        target.durasiTeks = formatDurasiSingkat(durasiMs);
        target.status = 'Selesai';
        target.catatan = alasanTutup;
        simpanDaftarLogAktivitas(list);
    }

    __aktivitasSedangBerjalan = null;
}

window.catatLogAktivitas = function(judul = '', kategori = 'MENU', detail = '', subpageId = '') {
    const infoSubpage = subpageId
        ? ambilInfoSubpageAktif(subpageId)
        : { id: '', slug: '', label: '' };
    const judulFinal = String(judul || '').trim() || infoSubpage.label || 'Aktivitas';
    const nowTs = Date.now();

    tutupAktivitasBerjalanJikaAda(`Dialihkan ke ${judulFinal}`, nowTs);

    const id = `LOG_${nowTs}_${Math.random().toString(36).slice(2, 7)}`;
    const entry = {
        id,
        judul: judulFinal,
        subpageId: infoSubpage.id,
        subpageSlug: infoSubpage.slug,
        kategori: String(kategori || 'MENU').toUpperCase(),
        detail: String(detail || ''),
        mulaiTs: nowTs,
        mulaiTeks: formatTanggalJamLog(nowTs),
        selesaiTs: null,
        selesaiTeks: 'Sedang dibuka',
        durasiMs: 0,
        durasiTeks: 'Berjalan...',
        status: 'Aktif',
        catatan: detail || 'Sedang digunakan'
    };

    __aktivitasSedangBerjalan = { id, mulaiTs: nowTs };

    const list = ambilDaftarLogAktivitas();
    list.unshift(entry);
    simpanDaftarLogAktivitas(list);

    const subpageLog = document.getElementById('subpage-log-aktivitas');
    if (apakahElemenTerlihat(subpageLog)) {
        renderSubPageLogAktivitas();
    }
    return id;
};

function sinkronkanWaktuSesiDanTotal(tandaiSebagaiTutup = false) {
    const nowTs = Date.now();
    const bukaTs = Number(localStorage.getItem(LOG_STORAGE_KEYS.SESI_BUKA_TS) || nowTs);
    const terakhirAktifTs = Number(localStorage.getItem(LOG_STORAGE_KEYS.SESI_TERAKHIR_AKTIF_TS) || bukaTs);
    const totalLamaMs = Number(localStorage.getItem(LOG_STORAGE_KEYS.TOTAL_MS) || 0);

    const selisihMs = Math.max(0, Math.min(nowTs - terakhirAktifTs, 5 * 60 * 1000));
    const totalBaruMs = totalLamaMs + selisihMs;

    localStorage.setItem(LOG_STORAGE_KEYS.TOTAL_MS, String(totalBaruMs));
    localStorage.setItem(LOG_STORAGE_KEYS.SESI_TERAKHIR_AKTIF_TS, String(nowTs));

    if (tandaiSebagaiTutup) {
        const teksTutup = formatTanggalJamLog(nowTs);
        localStorage.setItem(LOG_STORAGE_KEYS.SESI_TUTUP_TEKS, teksTutup);
        tutupAktivitasBerjalanJikaAda('Aplikasi / tab ditutup atau keluar', nowTs);
    }

    return {
        bukaTs,
        nowTs,
        totalBaruMs,
        durasiSesiMs: Math.max(0, nowTs - bukaTs),
        teksTutup: localStorage.getItem(LOG_STORAGE_KEYS.SESI_TUTUP_TEKS) || 'Belum ditutup (sesi aktif)'
    };
}

function bungkusFungsiNavigasi(cfg) {
    const fnAsli = window[cfg.namaFn];
    if (typeof fnAsli !== 'function') return false;
    if (fnAsli.__logWrapped) return true;

    const wrappedFn = function(...args) {
        const hasil = fnAsli.apply(this, args);
        const infoAwal = cfg.subpageId
            ? ambilInfoSubpageAktif(cfg.subpageId)
            : ambilInfoSubpageAktif('');
        const judulLog = cfg.judul || infoAwal.label;
        const logId = window.catatLogAktivitas(judulLog, cfg.kategori, cfg.detail, infoAwal.id);

        if (cfg.subpageId) {
            setTimeout(() => {
                const elTarget = document.getElementById(cfg.subpageId);
                if (elTarget && apakahElemenTerlihat(elTarget)) {
                    const list = ambilDaftarLogAktivitas();
                    const targetLog = list.find(it => it.id === logId);
                    if (targetLog && targetLog.subpageId !== cfg.subpageId) {
                        targetLog.subpageId = cfg.subpageId;
                        targetLog.subpageSlug = ambilInfoSubpageAktif(cfg.subpageId).slug;
                        simpanDaftarLogAktivitas(list);
                    }
                }
            }, 350);
        }

        return hasil;
    };

    wrappedFn.__logWrapped = true;
    window[cfg.namaFn] = wrappedFn;
    return true;
}

window.pasangHookDaftarNavigasi = function() {
    let semuaSiap = true;
    DAFTAR_HOOK_LOG.forEach((cfg) => {
        const terpasang = bungkusFungsiNavigasi(cfg);
        if (!terpasang) semuaSiap = false;
    });
    perbaruiRingkasanMenuLogAktivitas();
    return semuaSiap;
};

function initTrackerWaktuDanLog() {
    window.pasangHookDaftarNavigasi();

    if (window.__logActivityTrackerInitialized) return;
    window.__logActivityTrackerInitialized = true;

    const nowTs = Date.now();
    const jumlahSesiLama = Number(localStorage.getItem(LOG_STORAGE_KEYS.TOTAL_SESI) || 0);

    localStorage.setItem(LOG_STORAGE_KEYS.TOTAL_SESI, String(jumlahSesiLama + 1));
    localStorage.setItem(LOG_STORAGE_KEYS.SESI_BUKA_TS, String(nowTs));
    localStorage.setItem(LOG_STORAGE_KEYS.SESI_TERAKHIR_AKTIF_TS, String(nowTs));
    localStorage.setItem(LOG_STORAGE_KEYS.SESI_TUTUP_TEKS, 'Belum ditutup (sesi aktif)');

    window.catatLogAktivitas('Halaman Utama', 'SESI', 'Pertama kali dibuka pada sesi aktif/kembali ke menu halaman utama', '');

    setInterval(() => {
        if (document.visibilityState === 'visible') {
            sinkronkanWaktuSesiDanTotal(false);
            const subpageLog = document.getElementById('subpage-log-aktivitas');
            if (apakahElemenTerlihat(subpageLog)) {
                updatePanelWaktuLogAktivitas();
            }
        }
    }, 1000);

    window.addEventListener('pagehide', () => {
        sinkronkanWaktuSesiDanTotal(true);
    });

    window.addEventListener('beforeunload', () => {
        sinkronkanWaktuSesiDanTotal(true);
    });

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            sinkronkanWaktuSesiDanTotal(true);
        } else if (document.visibilityState === 'visible') {
            localStorage.setItem(LOG_STORAGE_KEYS.SESI_TERAKHIR_AKTIF_TS, String(Date.now()));
            localStorage.setItem(LOG_STORAGE_KEYS.SESI_TUTUP_TEKS, 'Kembali aktif di layar');
        }
    });

    window.addEventListener('load', () => {
        window.pasangHookDaftarNavigasi();
    });

    let percobaan = 0;
    __hookRetryTimer = setInterval(() => {
        percobaan += 1;
        const lengkap = window.pasangHookDaftarNavigasi();
        if (lengkap || percobaan >= 12) {
            clearInterval(__hookRetryTimer);
            __hookRetryTimer = null;
        }
    }, 500);
}

function perbaruiRingkasanMenuLogAktivitas() {
    const infoEl = document.getElementById('info-status-log-aktivitas');
    const badgeEl = document.getElementById('badge-total-log-aktivitas');
    const list = ambilDaftarLogAktivitas();
    const totalMs = Number(localStorage.getItem(LOG_STORAGE_KEYS.TOTAL_MS) || 0);

    if (badgeEl) {
        badgeEl.textContent = `${list.length} log`;
    }
    if (infoEl) {
        infoEl.textContent = `Total waktu: ${formatDurasiSingkat(totalMs)} • ${list.length} aktivitas`;
    }
}

function updatePanelWaktuLogAktivitas() {
    const statusInfo = sinkronkanWaktuSesiDanTotal(false);

    const elTotal = document.getElementById('log-waktu-total');
    const elTotalSesi = document.getElementById('log-badge-total-sesi');
    const elDurasiSesi = document.getElementById('log-durasi-sesi');
    const elWaktuBuka = document.getElementById('log-waktu-buka');
    const elWaktuTutup = document.getElementById('log-waktu-tutup');

    const totalSesi = Number(localStorage.getItem(LOG_STORAGE_KEYS.TOTAL_SESI) || 1);

    if (elTotal) elTotal.textContent = formatDurasiJamMenitDetik(statusInfo.totalBaruMs);
    if (elTotalSesi) elTotalSesi.textContent = `${totalSesi} Sesi`;
    if (elDurasiSesi) elDurasiSesi.textContent = formatDurasiJamMenitDetik(statusInfo.durasiSesiMs);
    if (elWaktuBuka) elWaktuBuka.textContent = formatTanggalJamLog(statusInfo.bukaTs);
    if (elWaktuTutup) elWaktuTutup.textContent = statusInfo.teksTutup;
}

window.renderListLogAktivitas = function() {
    const container = document.getElementById('list-log-aktivitas');
    const countLabel = document.getElementById('log-jumlah-item');
    const filterSelect = document.getElementById('filter-log-kategori');
    const periodeSelect = document.getElementById('filter-log-periode');
    if (!container) return;

    const kategoriDipilih = filterSelect ? filterSelect.value : 'ALL';
    const periodeDipilih = periodeSelect ? periodeSelect.value : 'ALL';
    const semuaLog = ambilDaftarLogAktivitas();

    const difilter = semuaLog.filter(item => {
        const cocokKategori = kategoriDipilih === 'ALL' || item.kategori === kategoriDipilih;
        const cocokPeriode = cocokDenganFilterPeriode(item, periodeDipilih);
        return cocokKategori && cocokPeriode;
    });

    if (countLabel) {
        countLabel.textContent = `${difilter.length} aktivitas`;
    }

    if (!difilter.length) {
        container.innerHTML = `
            <div class="bg-white rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-400 italic">
                Belum ada catatan log aktivitas untuk filter ini.
            </div>
        `;
        return;
    }

    const nowTs = Date.now();
    container.innerHTML = difilter.map((item) => {
        const isAktif = __aktivitasSedangBerjalan && __aktivitasSedangBerjalan.id === item.id;
        const durasiMs = isAktif ? Math.max(0, nowTs - item.mulaiTs) : (item.durasiMs || 0);
        const durasiTeks = isAktif ? `${formatDurasiSingkat(durasiMs)} (sedang dibuka)` : (item.durasiTeks || formatDurasiSingkat(durasiMs));
        const selesaiTeks = isAktif ? 'Masih dibuka' : (item.selesaiTeks || '-');

        const badgeWarna = item.kategori === 'SESI'
            ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
            : item.kategori === 'SETELAN'
                ? 'bg-blue-100 text-blue-800 border-blue-200'
                : 'bg-orange-100 text-orange-800 border-orange-200';

        return `
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs flex flex-col gap-2 text-xs">
                <div class="flex items-start justify-between gap-2">
                    <div>
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-black text-slate-800 text-sm">${item.judul}</span>
                            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ${badgeWarna}">${item.kategori}</span>
                            ${item.subpageId ? `<span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">#${item.subpageId}</span>` : ''}
                        </div>
                        ${item.detail ? `<p class="text-[11px] text-slate-500 mt-0.5">${item.detail}</p>` : ''}
                    </div>
                    <span class="font-mono font-bold text-[11px] px-2 py-1 rounded-lg bg-slate-100 text-slate-700 shrink-0">
                        ${durasiTeks}
                    </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 text-[11px] text-slate-600 font-mono">
                    <div><b>Mulai:</b> ${item.mulaiTeks}</div>
                    <div><b>Selesai / Pindah:</b> ${selesaiTeks}</div>
                </div>
            </div>
        `;
    }).join('');
};

window.renderSubPageLogAktivitas = function() {
    updatePanelWaktuLogAktivitas();
    window.renderListLogAktivitas();
};

window.bukaSubPageLogAktivitas = function() {
    const subpage = document.getElementById('subpage-log-aktivitas');
    if (subpage) {
        subpage.classList.remove('hidden');
        window.catatLogAktivitas('', 'SETELAN', 'Melihat riwayat penggunaan dan log aktivitas', 'subpage-log-aktivitas');
        window.renderSubPageLogAktivitas();

        if (__logLiveTicker) clearInterval(__logLiveTicker);
        __logLiveTicker = setInterval(() => {
            if (apakahElemenTerlihat(subpage)) {
                window.renderSubPageLogAktivitas();
            }
        }, 1000);
    }
};

window.tutupSubPageLogAktivitas = function() {
    const subpage = document.getElementById('subpage-log-aktivitas');
    if (subpage) {
        subpage.classList.add('hidden');
    }
    if (__logLiveTicker) {
        clearInterval(__logLiveTicker);
        __logLiveTicker = null;
    }
    window.catatLogAktivitas('Menu Setelan', 'SETELAN', 'Kembali ke menu Setelan');
};

window.bersihkanLogAktivitas = function() {
    const jalankanHapus = () => {
        simpanDaftarLogAktivitas([]);
        window.catatLogAktivitas('Log Aktivitas Direset', 'SETELAN', 'Daftar riwayat aktivitas dibersihkan');
        window.renderSubPageLogAktivitas();
    };

    if (typeof window.miuiConfirm === 'function') {
        window.miuiConfirm('Hapus semua daftar riwayat log aktivitas? (Waktu total & sesi tetap tersimpan)', jalankanHapus);
    } else if (confirm('Hapus semua daftar riwayat log aktivitas?')) {
        jalankanHapus();
    }
};

document.addEventListener('DOMContentLoaded', initTrackerWaktuDanLog);
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initTrackerWaktuDanLog();
}

// =========================================================================
// 5. FUNCTION LOGIC FOR MODAL RAK KOSONG PRINT SYSTEM (LOKAL & CLOUD)
// =========================================================================
import { dbPrinter, ref, push, serverTimestamp, query, orderByChild, equalTo, onChildAdded, onValue, update } from "./firebase-printer-config.js";

const TEMPLATE_DEFAULT_RAK_KOSONG = `
    <div class="print-block-container">
        <h3 class="print-form-main-title">DAFTAR RAK KOSONG</h3>
        <table class="print-table-pure-excel">
            <thead>
                <tr>
                    <th style="width: 6%;">No</th>
                    <th style="width: 9.4%;">1</th>
                    <th style="width: 9.4%;">2</th>
                    <th style="width: 9.4%;">3</th>
                    <th style="width: 9.4%;">4</th>
                    <th style="width: 9.4%;">5</th>
                    <th style="width: 9.4%;">6</th>
                    <th style="width: 9.4%;">7</th>
                    <th style="width: 9.4%;">8</th>
                    <th style="width: 9.4%;">9</th>
                    <th style="width: 9.4%;">10</th>
                </tr>
            </thead>
            <tbody>
                <tr><td>1</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>2</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>3</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>4</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>5</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>6</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>7</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>8</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>9</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>10</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>11</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>12</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>13</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>14</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>15</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
            </tbody>
        </table>
    </div>
    <div class="print-block-container" style="margin-top: 50px;">
        <h3 class="print-form-main-title">DAFTAR RAK KOSONG</h3>
        <table class="print-table-pure-excel">
            <thead>
                <tr>
                    <th style="width: 6%;">No</th>
                    <th style="width: 9.4%;">1</th>
                    <th style="width: 9.4%;">2</th>
                    <th style="width: 9.4%;">3</th>
                    <th style="width: 9.4%;">4</th>
                    <th style="width: 9.4%;">5</th>
                    <th style="width: 9.4%;">6</th>
                    <th style="width: 9.4%;">7</th>
                    <th style="width: 9.4%;">8</th>
                    <th style="width: 9.4%;">9</th>
                    <th style="width: 9.4%;">10</th>
                </tr>
            </thead>
            <tbody>
                <tr><td>1</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>2</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>3</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>4</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>5</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>6</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>7</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>8</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>9</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>10</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>11</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>12</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>13</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>14</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
                <tr><td>15</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>
            </tbody>
        </table>
    </div>
`;

function isTemplateRakKosongValid(val) {
    if (typeof val !== 'string') return false;
    const clean = val.trim();
    return clean !== '' && clean !== 'undefined' && clean !== 'null';
}

function getTemplateMasterRakKosong(areaCetak) {
    if (isTemplateRakKosongValid(window.masterTemplateCetakRak)) {
        return window.masterTemplateCetakRak;
    }

    if (areaCetak && isTemplateRakKosongValid(areaCetak.innerHTML)) {
        window.masterTemplateCetakRak = areaCetak.innerHTML;
        return window.masterTemplateCetakRak;
    }

    window.masterTemplateCetakRak = TEMPLATE_DEFAULT_RAK_KOSONG;
    return window.masterTemplateCetakRak;
}

function prosesRenderDanCetakRakKosong(areaCetak, jumlahLembar, jedaMs) {
    const templateMaster = getTemplateMasterRakKosong(areaCetak);
    let kontenGabungan = "";

    for (let i = 1; i <= jumlahLembar; i++) {
        kontenGabungan += `<div class="print-page-wrapper">${templateMaster}</div>`;
    }

    areaCetak.innerHTML = kontenGabungan;

    const pulihkanAreaCetak = () => {
        if (areaCetak) {
            areaCetak.innerHTML = getTemplateMasterRakKosong(areaCetak);
        }
    };

    window.addEventListener('afterprint', pulihkanAreaCetak, { once: true });

    setTimeout(() => {
        window.print();
        setTimeout(pulihkanAreaCetak, 1500);
    }, jedaMs);
}

function bukaModalRakKosong() {
    const modal = document.getElementById('modal-rak-kosong');
    const inputJumlah = document.getElementById('input-lembar-rak');
    if (modal) {
        if (inputJumlah) inputJumlah.value = "1";
        modal.classList.remove('hidden');
    }
}

function tutupModalRakKosong() {
    const modal = document.getElementById('modal-rak-kosong');
    if (modal) {
        modal.classList.add('hidden');
    }
}

// FUNGSI UTAMA (Di HP bertindak sebagai pengirim Cloud, di PC bertindak sebagai cetak lokal)
function eksekusiCetakRakKosong() {
    const inputJumlah = document.getElementById('input-lembar-rak');
    const jumlahLembar = inputJumlah ? parseInt(inputJumlah.value, 10) : 1;

    if (isNaN(jumlahLembar) || jumlahLembar < 1) {
        miuiAlert("Harap masukkan jumlah lembar cetak yang valid (minimal 1)!");
        return;
    }

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    if (isMobile) {
        kirimAntreanCetakKeCloud(jumlahLembar);
        tutupModalRakKosong();
        return;
    }

    const areaCetak = document.getElementById('print-area-rak-kosong');
    if (!areaCetak) {
        miuiAlert("Sistem Cetak Error: Elemen area cetak tidak ditemukan!");
        return;
    }

    tutupModalRakKosong();
    prosesRenderDanCetakRakKosong(areaCetak, jumlahLembar, 1000);
}

// =========================================================================
// SUB-FUNCTION A: PENGIRIM DATA DARI HP FIELD KE CLOUD DATABASE
// =========================================================================
async function kirimAntreanCetakKeCloud(jumlahLembar) {
    const printerRef = ref(dbPrinter, 'antrean_cetak');

    try {
        await push(printerRef, {
            jenisDokumen: "rak_kosong",
            salinan: parseInt(jumlahLembar, 10) || 1,
            status: "pending",
            waktuPemicu: serverTimestamp()
        });
        miuiAlert("Sukses! Dokumen dikirim ke mesin printer kantor WH-2.");
    } catch (error) {
        console.error("Gagal kirim cloud printer:", error);
        miuiAlert("Koneksi Cloud Printer Bermasalah!");
    }
}

// =========================================================================
// SUB-FUNCTION B: BYPASS ENGINE KHUSUS PC KANTOR (MENERIMA DARI CLOUD)
// =========================================================================
function eksekusiCetakRakKosongBypass(jumlahLembar) {
    const salinan = Math.max(1, parseInt(jumlahLembar, 10) || 1);
    const areaCetak = document.getElementById('print-area-rak-kosong');
    if (!areaCetak) return;

    prosesRenderDanCetakRakKosong(areaCetak, salinan, 1200);
}

// =========================================================================
// SUB-FUNCTION C: LISTENER DATABASE REAL-TIME UNTUK INTERFACES KANTOR
// =========================================================================
function aktifkanCloudPrintEngine() {
    console.log("Robot Printer Cloud Berjalan & Memantau Antrean...");

    const printerRef = ref(dbPrinter, 'antrean_cetak');
    const antreanQuery = query(printerRef, orderByChild('status'), equalTo('pending'));

    onChildAdded(antreanQuery, async (snapshot) => {
        const docId = snapshot.key;
        const dataCetak = snapshot.val();

        console.log(`Cloud Command: Cetak ${dataCetak.jenisDokumen} sebanyak ${dataCetak.salinan} lembar.`);

        try {
            if (dataCetak.jenisDokumen === "rak_kosong") {
                eksekusiCetakRakKosongBypass(dataCetak.salinan);
            }

            const dataUpdate = {};
            dataUpdate[`antrean_cetak/${docId}/status`] = "success";

            await update(ref(dbPrinter), dataUpdate);
            console.log(`Dokumen ${docId} berhasil diproses printer.`);
        } catch (error) {
            console.error("Gagal mengeksekusi printer:", error);
        }
    });
}


// =========================================================================
// 6. SYSTEM COMPONENT: CUSTOM NOTIF miuiAlert & miuiConfirm ENGINE (MIUI V5 SPEC)
// =========================================================================
window.miuiAlert = function(pesan) {
    const box = document.getElementById('miui-global-miuiAlert');
    const teks = document.getElementById('miui-miuiAlert-message');
    const contOk = document.getElementById('miui-container-ok');
    const contConfirm = document.getElementById('miui-container-confirm');

    if (!box || !teks) return;

    teks.innerText = pesan;
    if (contOk) contOk.classList.remove('hidden');      // Tampilkan OK
    if (contConfirm) contConfirm.classList.add('hidden'); // Sembunyikan Ya/Batal
    box.classList.remove('hidden');
}

window.tutupmiuiAlert = function() {
    const boxmiuiAlert = document.getElementById('miui-global-miuiAlert');
    if (boxmiuiAlert) {
        boxmiuiAlert.classList.add('hidden'); 
    }
}

// Definisikan secara eksplisit pada window agar tidak error "not defined"
window.miuiConfirm = function(pesan, callbackYa) {
    const box = document.getElementById('miui-global-miuiAlert');
    const teks = document.getElementById('miui-miuiAlert-message');
    const contOk = document.getElementById('miui-container-ok');
    const contConfirm = document.getElementById('miui-container-confirm');
    const btnYa = document.getElementById('miui-btn-ya');
    const btnTidak = document.getElementById('miui-btn-tidak');

    if (!box || !teks) {
        if (confirm(pesan)) {
            if (typeof callbackYa === 'function') callbackYa();
        }
        return;
    }

    teks.innerText = pesan;
    if (contOk) contOk.classList.add('hidden');          // Sembunyikan OK
    if (contConfirm) contConfirm.classList.remove('hidden'); // Tampilkan Ya/Batal
    box.classList.remove('hidden');

    const handleYa = () => {
        cleanup();
        if (typeof callbackYa === 'function') {
            callbackYa();
        }
    };

    const handleTidak = () => {
        cleanup();
    };

    const cleanup = () => {
        box.classList.add('hidden');
        if (contOk) contOk.classList.remove('hidden');
        if (contConfirm) contConfirm.classList.add('hidden');
        if (btnYa) btnYa.removeEventListener('click', handleYa);
        if (btnTidak) btnTidak.removeEventListener('click', handleTidak);
    };

    if (btnYa && btnTidak) {
        const newBtnYa = btnYa.cloneNode(true);
        const newBtnTidak = btnTidak.cloneNode(true);
        btnYa.replaceWith(newBtnYa);
        btnTidak.replaceWith(newBtnTidak);

        document.getElementById('miui-btn-ya').addEventListener('click', handleYa);
        document.getElementById('miui-btn-tidak').addEventListener('click', handleTidak);
    }
};


// =========================================================================
// BRIDGE INTERFACE: EKSPOS SEMUA FUNGSI KE GLOBAL WINDOW (WAJIB JIKA MODULE)
// =========================================================================
window.bukaSetelan = bukaSetelan;
window.tutupSetelan = tutupSetelan;
window.bukaModalRakKosong = bukaModalRakKosong;
window.tutupModalRakKosong = tutupModalRakKosong;
window.eksekusiCetakRakKosong = eksekusiCetakRakKosong;
window.miuiAlert = miuiAlert;
window.tutupmiuiAlert = tutupmiuiAlert;
window.requestAksesAplikasi = requestAksesAplikasi;
window.cekLoginAdmin = cekLoginAdmin;
window.closeModalAdmin = closeModalAdmin;
window.aktifkanCloudPrintEngine = aktifkanCloudPrintEngine;

// RUNNING ROBOT CLOUD PRINTER PADA LAYAR PC UTAMA KANTOR
//document.addEventListener("DOMContentLoaded", () => {
//    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
//    if (!isMobile) {
//        aktifkanCloudPrintEngine();
//    }
//});

// =========================================================================
// ENGINE SUB-PAGE DYNAMIC LOADING (MODULAR APPS)
// =========================================================================


window.bukaSubPageRecall = function() {
    let container = document.getElementById('subpage-recall-container'); 
    if (!container) {
        container = document.createElement('div');
        container.id = 'subpage-recall-container';
        document.body.appendChild(container);
    }

    const subpage = document.getElementById('subpageRecall');
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initRecall === 'function') {
            window.initRecall();
        }
        return;
    }

    const basePath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/apps/recall.html' : 'apps/recall.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/js/recall.js' : 'js/recall.js';

    fetch(basePath) 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/recall.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;
            
            // Suntikkan skrip JS secara dinamis setelah HTML termuat
            const script = document.createElement('script');
            script.type = "module";
            script.src = scriptPath; 
            
            script.onload = () => {
                if (typeof window.initRecall === 'function') {
                    window.initRecall();
                }
                
                const elemenBaru = document.getElementById('subpageRecall');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') miuiAlert("Sistem Gagal Memuat Template Recall!");
        });
};


// Fungsi untuk membuka subpage Ceklist Muat
function bukaSubPageCeklistMuat() {
    const container = document.getElementById('subpage-ceklist-muat-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-ceklist-muat-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-ceklist-muat');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // Menggunakan penentuan path dinamis agar aman di GitHub Pages maupun Live Server lokal
    const basePath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/apps/ceklist-muat.html' : 'apps/ceklist-muat.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/js/ceklist-muat.js' : 'js/ceklist-muat.js';

    // 2. Fetch file HTML subpage Ceklist Muat
    fetch(basePath) 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/ceklist-muat.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // 3. Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = scriptPath; 
            
            script.onload = () => {
                // Panggil fungsi inisialisasi modul Ceklist Muat
                if (typeof window.initCeklistMuat === 'function') {
                    window.initCeklistMuat();
                }
                
                const elemenBaru = document.getElementById('subpage-ceklist-muat');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Ceklist Muat!");
        });
}

// Fungsi untuk menutup subpage Ceklist Muat
window.tutupSubPageCeklistMuat = function() {
    const subpage = document.getElementById('subpage-ceklist-muat');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageCeklistMuat = bukaSubPageCeklistMuat;
window.tutupSubPageCeklistMuat = tutupSubPageCeklistMuat;

function bukaSubPageRekapBlok() {
    const container = document.getElementById('subpage-rekap-blok-container');
    
    if (!container) {
        console.error("Wadah 'subpage-rekap-blok-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-rekap-blok');

    // Jika sub-page sudah pernah di-fetch sebelumnya, langsung geser buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        // Tetap jalankan init jika perlu (misal: refresh tanggal atau dropdown)
        if (typeof window.initRekapBlok === 'function') window.initRekapBlok();
        return;
    }


    // Ambil data langsung dari file apps/rekap-blok.html
    fetch('apps/rekap-blok.html')
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/rekap-blok.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // --- PERBAIKAN: SUNTIKKAN SCRIPT JS SECARA DINAMIS ---
            const script = document.createElement('script');
            script.type = "module";
            script.src = "js/rekap-blok.js"; // Pastikan path ini benar
            
            script.onload = () => {
                // Sekarang baru panggil init setelah JS-nya benar-benar dimuat
                const elemenBaru = document.getElementById('subpage-rekap-blok');
                if (elemenBaru) {
                    void elemenBaru.offsetHeight; 
                    elemenBaru.classList.remove('translate-x-full');
                    
                    if (typeof window.initRekapBlok === 'function') {
                        window.initRekapBlok();
                        window.selectedBlok = null; // Pastikan null saat aplikasi baru jalan

                        // 1. KUNCI KEMBALI semua bagian UI
                        const boxInput = document.getElementById('box-workspace-input');
                        const wrapperRiwayat = document.getElementById('wrapper-riwayat-transaksi');
                        const wrapperRekap = document.getElementById('wrapper-rekap-detail');

                        if (boxInput) boxInput.classList.add('opacity-50', 'pointer-events-none');
                        if (wrapperRiwayat) wrapperRiwayat.classList.add('opacity-50', 'pointer-events-none');
                        if (wrapperRekap) wrapperRekap.classList.add('opacity-50', 'pointer-events-none');
                    }
                }
            };
            document.body.appendChild(script);
            // ----------------------------------------------------
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Rekap Blok!");
        });
}

function tutupSubPageRekapBlok() {
    const subpage = document.getElementById('subpage-rekap-blok');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }

    // 1. KUNCI KEMBALI semua bagian UI
    const boxInput = document.getElementById('box-workspace-input');
    const wrapperRiwayat = document.getElementById('wrapper-riwayat-transaksi');
    const wrapperRekap = document.getElementById('wrapper-rekap-detail');

    if (boxInput) boxInput.classList.add('opacity-50', 'pointer-events-none');
    if (wrapperRiwayat) wrapperRiwayat.classList.add('opacity-50', 'pointer-events-none');
    if (wrapperRekap) wrapperRekap.classList.add('opacity-50', 'pointer-events-none');

    // 2. RESET SLIDER KE POSISI OFF
    const toggle = document.getElementById('toggle-tipe-gudang');
    if (toggle) {
        toggle.checked = false;
        
        // Panggil fungsi kunci agar UI Gudang kembali terkunci dan ter-reset
        // Fungsi ini akan menangani radio button dan label status
        if (typeof window.toggleLockGudang === 'function') {
            window.toggleLockGudang(false);
        }
    }

    // 3. Reset form agar saat dibuka kembali data lama sudah hilang
    if (typeof resetFormTransaksi === 'function') {
        resetFormTransaksi();
    }
    console.log("Subpage ditutup, semua area UI telah dikunci dan di-reset.");
}

// -------------------------------------------------------------------------
// JALUR PROTEKSI AKSES: Ikat fungsi ke Window agar bisa ditembak oleh onclick HTML
// -------------------------------------------------------------------------
window.bukaSubPageRekapBlok = bukaSubPageRekapBlok;
window.tutupSubPageRekapBlok = tutupSubPageRekapBlok;



function bukaSubPageStokWH() {
    const container = document.getElementById('subpage-stokwh-container');
    
    if (!container) {
        console.error("Wadah 'subpage-stokwh-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-stokwh');

    // Panggil langsung setelah halaman WH2 terbuka
    //setTimeout(() => {
    //    loadStokData();
    //    loadStokDatawh3();
    //}, 100); // delay 100ms agar UI selesai dirender

    // Jika sudah pernah di-fetch, langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // Fetch file HTML
    fetch('apps/stokwh.html') // Pastikan lokasinya benar di folder apps/
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/stokwh.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = "js/stokwh.js"; 
            
            script.onload = () => {
                const elemenBaru = document.getElementById('subpage-stokwh');
                if (elemenBaru) {
                    void elemenBaru.offsetHeight; 
                    elemenBaru.classList.remove('translate-x-full');
                    
                    // --- TAMBAHKAN PEMICU INI ---
                    // Panggil fungsi inisialisasi utama yang kita buat tadi
                    if (typeof window.initApp === 'function') {
                        window.initApp(); 
                    refreshArsitekturStatusBarOtomatis();
                    } else {
                        // Jika belum membuat initApp, panggil manual satu per satu:
                        console.log("Memulai inisialisasi dropdown...");
                        if (typeof initDropdownsRekap === 'function') initDropdownsRekap('REKAP');
                        if (typeof initDropdowns === 'function') initDropdowns('WH2');
                        if (typeof initDropdownsWH3 === 'function') initDropdownsWH3();
                    }
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Stok WH!");
        });
}

function tutupSubPageStokWH() {
    const subpage = document.getElementById('subpage-stokwh');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
}

window.bukaSubPageStokWH = bukaSubPageStokWH;
window.tutupSubPageStokWH = tutupSubPageStokWH;


// Fungsi untuk membuka subpage Muat WH-3
function bukaSubPageMuatWH3() {
    // 1. Tentukan kontenernya (pastikan ada <div id="subpage-muat-wh3-container"></div> di index.html Anda)
    const container = document.getElementById('subpage-muat-wh3-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-muat-wh3-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-muat-wh3');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // 2. Fetch file HTML subpage
    fetch('apps/muatwh3.html') 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/muatwh3.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // 3. Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = "js/muatwh3.js"; 
            
            script.onload = () => {
                // Panggil fungsi inisialisasi yang baru kita buat
                if (typeof window.initMuatWH3 === 'function') {
                    window.initMuatWH3();
                }
                
                const elemenBaru = document.getElementById('subpage-muat-wh3');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Muat WH-3!");
        });
}

// Fungsi untuk menutup subpage Muat WH-3
window.tutupSubPageMuatWH3 = function() {
    const subpage = document.getElementById('subpage-muat-wh3');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

// console.log("Modul Muat WH-3 dimuat.");

window.bukaSubPageMuatWH3 = bukaSubPageMuatWH3;
window.tutupSubPageMuatWH3 = tutupSubPageMuatWH3;



// Fungsi untuk membuka subpage DO Trobel
function bukaSubPageDoTrobel() {
    // 1. Tentukan kontenernya (pastikan ada <div id="subpage-do-trobel-container"></div> di index.html Anda)
    const container = document.getElementById('subpage-do-trobel-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-do-trobel-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-do-trobel');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // 2. Fetch file HTML subpage DO Trobel
    fetch('apps/do-trobel.html') 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/do-trobel.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // 3. Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = "js/do-trobel.js"; 
            
            script.onload = () => {
                // Panggil fungsi inisialisasi modul DO Trobel
                if (typeof window.initDoTrobel === 'function') {
                    window.initDoTrobel();
                }
                
                const elemenBaru = document.getElementById('subpage-do-trobel');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template DO Trobel!");
        });
}

// Fungsi untuk menutup subpage DO Trobel
window.tutupSubPageDoTrobel = function() {
    const subpage = document.getElementById('subpage-do-trobel');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageDoTrobel = bukaSubPageDoTrobel;
window.tutupSubPageDoTrobel = tutupSubPageDoTrobel;


// Fungsi untuk membuka subpage Paket Pajang
function bukaSubPagePaketPajang() {
    const container = document.getElementById('subpage-paket-container');

    if (!container) {
        console.error("Wadah 'subpage-paket-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-paket');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initPaketPajang === 'function') {
            window.initPaketPajang();
        }
        return;
    }

    const basePath = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/apps/paket.html'
        : 'apps/paket.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/js/paket.js'
        : 'js/paket.js';

    fetch(basePath)
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/paket.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            const script = document.createElement('script');
            script.src = scriptPath;

            script.onload = () => {
                if (typeof window.initPaketPajang === 'function') {
                    window.initPaketPajang();
                }

                const elemenBaru = document.getElementById('subpage-paket');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Sistem Gagal Memuat Template Paket Pajang!");
            }
        });
}

// Fungsi untuk menutup subpage Paket Pajang
window.tutupSubPagePaketPajang = function() {
    const subpage = document.getElementById('subpage-paket');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPagePaketPajang = bukaSubPagePaketPajang;
window.tutupSubPagePaketPajang = tutupSubPagePaketPajang;


// --- PART 5: BUKA & TUTUP SUBPAGE LABEL ARSIP ---
function bukaSubPageLabelArsip() {
    const container = document.getElementById('subpage-label-arsip-container');

    if (!container) {
        console.error("Wadah 'subpage-label-arsip-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-label');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initLabelArsip === 'function') {
            window.initLabelArsip();
        }
        return;
    }

    const prefix = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/'
        : '';
    const htmlPath = `${prefix}apps/label.html`;
    const scriptPath = `${prefix}js/label.js`;

    fetch(htmlPath)
        .then(response => {
            if (!response.ok) throw new Error(`Gagal mengambil file ${htmlPath}`);
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            const existingScript = document.querySelector(`script[src="${scriptPath}"], script[src="js/label.js"]`);
            const jalankanInisialisasi = () => {
                if (typeof window.initLabelArsip === 'function') {
                    window.initLabelArsip();
                }

                const elemenBaru = document.getElementById('subpage-label');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };

            if (existingScript && typeof window.initLabelArsip === 'function') {
                jalankanInisialisasi();
                return;
            }

            const script = document.createElement('script');
            script.src = scriptPath;
            script.onload = jalankanInisialisasi;
            script.onerror = () => {
                if (typeof miuiAlert === 'function') {
                    miuiAlert("Sistem Gagal Memuat Script Label Arsip!");
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Sistem Gagal Memuat Template Label Arsip!");
            }
        });
}

window.tutupSubPageLabelArsip = function() {
    const subpage = document.getElementById('subpage-label');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageLabelArsip = bukaSubPageLabelArsip;
window.bukaViewLabelArsip = bukaSubPageLabelArsip;
window.tutupSubPageLabelArsip = tutupSubPageLabelArsip;
window.tutupViewLabelArsip = tutupSubPageLabelArsip;


function bukaSubPageMappingRak(initialQuery) {
    const container = document.getElementById('subpage-mapping-rak-container');

    if (!container) {
        console.error("Wadah 'subpage-mapping-rak-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-mapping-rak');

    const jalankanInisialisasi = () => {
        if (typeof window.initMappingRakWH2 === 'function') {
            window.initMappingRakWH2(initialQuery);
        } else if (typeof window.renderMappingRakWH2 === 'function') {
            if (typeof initialQuery === 'string') {
                const qInput = document.getElementById('map-search-input');
                if (qInput) qInput.value = initialQuery;
            }
            window.renderMappingRakWH2();
        }
    };

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        jalankanInisialisasi();
        requestAnimationFrame(() => {
            subpage.classList.remove('translate-x-full');
            subpage.classList.add('translate-x-0');
        });
        return;
    }

    const prefix = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/'
        : '';
    const htmlPath = `${prefix}apps/mapping.html`;
    const scriptPath = `${prefix}js/mapping.js`;

    fetch(htmlPath)
        .then(response => {
            if (!response.ok) throw new Error(`Gagal mengambil file ${htmlPath}`);
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            const existingScript = document.querySelector(`script[src="${scriptPath}"], script[src="js/mapping.js"]`);
            const tampilkanDanInit = () => {
                jalankanInisialisasi();
                const elemenBaru = document.getElementById('subpage-mapping-rak');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                        elemenBaru.classList.add('translate-x-0');
                    }, 50);
                }
            };

            if (existingScript && (typeof window.initMappingRakWH2 === 'function' || typeof window.renderMappingRakWH2 === 'function')) {
                tampilkanDanInit();
                return;
            }

            const script = document.createElement('script');
            script.src = scriptPath;
            script.onload = tampilkanDanInit;
            script.onerror = () => {
                if (typeof miuiAlert === 'function') {
                    miuiAlert("Sistem Gagal Memuat Script Mapping Rak!");
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Sistem Gagal Memuat Template Mapping Rak!");
            }
        });
}

window.tutupSubPageMappingRak = function () {
    const subpage = document.getElementById('subpage-mapping-rak');
    if (subpage) {
        subpage.classList.add('translate-x-full');
        subpage.classList.remove('translate-x-0');
    }
};

window.bukaSubPageMappingRak = bukaSubPageMappingRak;
window.bukaViewMappingRak = bukaSubPageMappingRak;
window.tutupSubPageMappingRak = tutupSubPageMappingRak;
window.tutupViewMappingRak = tutupSubPageMappingRak;

// Fungsi untuk membuka subpage Tanda Terima
function bukaSubPageTandaTerima(tabAwal = 'WH') {
    const container = document.getElementById('subpage-tanda-terima-container');

    if (!container) {
        console.error("Wadah 'subpage-tanda-terima-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-tanda-terima');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initTandaTerima === 'function') {
            window.initTandaTerima();
        }
        if (typeof window.gantiTabTT === 'function') {
            window.gantiTabTT(tabAwal || 'WH');
        }
        return;
    }

    const basePath = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/apps/tanda-terima.html'
        : 'apps/tanda-terima.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io')
        ? '/warelogos.github.io/js/tanda-terima.js'
        : 'js/tanda-terima.js';

    fetch(basePath)
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/tanda-terima.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            const script = document.createElement('script');
            script.src = scriptPath;

            script.onload = () => {
                if (typeof window.initTandaTerima === 'function') {
                    window.initTandaTerima();
                }
                if (typeof window.gantiTabTT === 'function') {
                    window.gantiTabTT(tabAwal || 'WH');
                }

                const elemenBaru = document.getElementById('subpage-tanda-terima');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };

            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Sistem Gagal Memuat Template Tanda Terima!");
            }
        });
}

// Fungsi untuk menutup subpage Tanda Terima
window.tutupSubPageTandaTerima = function() {
    const subpage = document.getElementById('subpage-tanda-terima');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageTandaTerima = bukaSubPageTandaTerima;
window.tutupSubPageTandaTerima = tutupSubPageTandaTerima;



// Fungsi untuk membuka subpage Barang Export
function bukaSubPageExport() {
    const container = document.getElementById('subpage-export-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-export-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-export');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // Fetch file HTML subpage Barang Export (sesuaikan path folder jika diletakkan di dalam folder apps/)
    fetch('apps/export.html') 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/export.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = "js/export.js"; 
            
            script.onload = () => {
                // Panggil fungsi inisialisasi modul Barang Export
                if (typeof window.initExport === 'function') {
                    window.initExport();
                }
                
                const elemenBaru = document.getElementById('subpage-export');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Barang Export!");
        });
}

// Fungsi untuk menutup subpage Barang Export
window.tutupSubPageExport = function() {
    const subpage = document.getElementById('subpage-export');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageExport = bukaSubPageExport;
window.tutupSubPageExport = tutupSubPageExport;


// Fungsi untuk membuka subpage Aplikasi Mutasi
function bukaSubPageMutasi() {
    // 1. Tentukan kontenernya (pastikan ada <div id="subpage-mutasi-container"></div> di index.html Anda)
    const container = document.getElementById('subpage-mutasi-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-mutasi-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-mutasi');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        return;
    }

    // 2. Fetch file HTML subpage Mutasi
    fetch('apps/mutasi.html') 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/mutasi.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // 3. Suntikkan script JS-nya
            const script = document.createElement('script');
            script.src = "js/mutasi.js"; 
            
            script.onload = () => {
                // Panggil fungsi inisialisasi modul Mutasi
                if (typeof window.initMutasi === 'function') {
                    window.initMutasi();
                }
                
                const elemenBaru = document.getElementById('subpage-mutasi');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            miuiAlert("Sistem Gagal Memuat Template Aplikasi Mutasi!");
        });
}

// Fungsi untuk menutup subpage Mutasi
window.tutupSubPageMutasi = function() {
    const subpage = document.getElementById('subpage-mutasi');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

window.bukaSubPageMutasi = bukaSubPageMutasi;
window.tutupSubPageMutasi = tutupSubPageMutasi;


// =========================================================================
// ENGINE SUB-PAGE DYNAMIC LOADING: ONGKIR
// =========================================================================

function bukaSubPageOngkir() {
    const container = document.getElementById('subpage-ongkir-container');
    const subpage = document.getElementById('subpage-ongkir');

    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initOngkir === 'function') window.initOngkir();
        return;
    }

    // Jika belum ada, lakukan fetch
    fetch('apps/ongkir.html')
        .then(response => response.text())
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // Gunakan import() dinamis daripada appendChild script
            import('../js/ongkir.js').then((module) => {
                // Sekarang initOngkir sudah tersedia di window karena kita set di ongkir.js
                const elemenBaru = document.getElementById('subpage-ongkir');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                    if (typeof window.initOngkir === 'function') {
                        window.initOngkir();
                    }
                }
            });
        })
        .catch(err => console.error("Gagal:", err));
}

function tutupSubPageOngkir() {
    const subpage = document.getElementById('subpage-ongkir');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
    
    // Reset form jika fungsi reset tersedia
    if (typeof window.resetFormOngkir === 'function') {
        window.resetFormOngkir();
    }
    console.log("Subpage Ongkir ditutup.");
}

// Ikat fungsi ke Window
window.bukaSubPageOngkir = bukaSubPageOngkir;
window.tutupSubPageOngkir = tutupSubPageOngkir;



window.bukaSubPageLangsir = function() {
    let container = document.getElementById('subpage-langsir-container'); 
    if (!container) {
        container = document.createElement('div');
        container.id = 'subpage-langsir-container';
        document.body.appendChild(container);
    }

    const subpage = document.getElementById('subpageLangsir');
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initLangsir === 'function') {
            window.initLangsir();
        }
        return;
    }

    const basePath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/apps/langsir.html' : 'apps/langsir.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/js/langsir.js' : 'js/langsir.js';

    fetch(basePath) 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/langsir.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;
            
            // Suntikkan skrip JS secara dinamis setelah HTML termuat
            const script = document.createElement('script');
            script.type = "module";
            script.src = scriptPath; 
            
            script.onload = () => {
                if (typeof window.initLangsir === 'function') {
                    window.initLangsir();
                }
                
                const elemenBaru = document.getElementById('subpageLangsir');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') miuiAlert("Sistem Gagal Memuat Template Langsir!");
        });
};


window.bukaSubPageRak = function() {
    let container = document.getElementById('subpage-rak-container'); 
    if (!container) {
        container = document.createElement('div');
        container.id = 'subpage-rak-container';
        document.body.appendChild(container);
    }

    const subpage = document.getElementById('subpageRak');
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initRak === 'function') {
            window.initRak();
        }
        return;
    }

    const basePath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/apps/rak.html' : 'apps/rak.html';
    const scriptPath = window.location.pathname.includes('/warelogos.github.io') ? '/warelogos.github.io/js/rak.js' : 'js/rak.js';

    fetch(basePath) 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/rak.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;
            
            // Suntikkan skrip JS secara dinamis setelah HTML termuat
            const script = document.createElement('script');
            script.type = "module";
            script.src = scriptPath; 
            
            script.onload = () => {
                if (typeof window.initRak === 'function') {
                    window.initRak();
                }
                
                const elemenBaru = document.getElementById('subpageRak');
                if (elemenBaru) {
                    setTimeout(() => {
                        elemenBaru.classList.remove('translate-x-full');
                    }, 50);
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') miuiAlert("Sistem Gagal Memuat Template Ceklist Rak!");
        });
};

// Fungsi untuk menutup subpage Rak
window.tutupSubPageRak = function() {
    const subpage = document.getElementById('subpageRak');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};



// Fungsi untuk membuka subpage Aplikasi Stok Opname Mobile (StOMo)
function bukaSubPageStomo() {
    // 1. Tentukan kontenernya (pastikan ada <div id="subpage-stomo-container"></div> di index.html Anda)
    const container = document.getElementById('subpage-stomo-container'); 
    
    if (!container) {
        console.error("Wadah 'subpage-stomo-container' tidak ditemukan di index.html!");
        return;
    }

    const subpage = document.getElementById('subpage-stomo');

    // Jika sudah ada (sudah pernah di-fetch), langsung buka
    if (subpage) {
        subpage.classList.remove('translate-x-full');
        if (typeof window.initStomoModule === 'function') {
            window.initStomoModule();
        }
        return;
    }

    // 2. Fetch file HTML subpage StOMo (sesuaikan path folder jika disimpan di subfolder apps/)
    fetch('apps/stomo.html') 
        .then(response => {
            if (!response.ok) throw new Error("Gagal mengambil file apps/stomo.html");
            return response.text();
        })
        .then(htmlContent => {
            container.innerHTML = htmlContent;

            // 3. Suntikkan script JS-nya secara dinamis
            const script = document.createElement('script');
            script.src = "js/stomo.js"; // Sesuaikan path folder skrip JS Anda
            
            script.onload = () => {
                // Panggil fungsi inisialisasi modul StOMo
                if (typeof window.initStomoModule === 'function') {
                    window.initStomoModule();
                }
                
                const elemenBaru = document.getElementById('subpage-stomo');
                if (elemenBaru) {
                    elemenBaru.classList.remove('translate-x-full');
                }
            };
            document.body.appendChild(script);
        })
        .catch(error => {
            console.error(error);
            if (typeof miuiAlert === 'function') {
                miuiAlert("Sistem Gagal Memuat Template Aplikasi StOMo!");
            } else {
                alert("Sistem Gagal Memuat Template Aplikasi StOMo!");
            }
        });
}

// Fungsi untuk menutup subpage StOMo
window.tutupSubPageStomo = function() {
    const subpage = document.getElementById('subpage-stomo');
    if (subpage) {
        subpage.classList.add('translate-x-full');
    }
};

// Daftarkan ke window agar bisa diakses secara global melalui atribut onclick di dasbor
window.bukaSubPageStomo = bukaSubPageStomo;
window.tutupSubPageStomo = tutupSubPageStomo;



// ==========================================================================
// REGISTRASI NAVIGASI UTAMA LAUNCHER SUB-PAGE SETELAN
// ==========================================================================

let isBankDataLoaded = false;

/**
 * Membuka Sub-Page Bank Data dari Menu Setelan (Fetch Modular Mode)
 */
async function bukaSubPageBankData() {
    const container = document.getElementById("bank-data-container");
    
    if (!container) {
        console.error("Elemen 'bank-data-container' tidak ditemukan di index.html!");
        return;
    }

    try {
        if (!isBankDataLoaded) {
            
            // 1. Fetch dan suntik file arsitektur HTML Halaman
            const htmlRes = await fetch("apps/bank-data.html");
            if (!htmlRes.ok) throw new Error("Gagal memuat komponen HTML Bank Data");
            container.innerHTML = await htmlRes.text();

            // 2. Suntik berkas CSS
            const linkCSS = document.createElement("link");
            linkCSS.rel = "stylesheet";
            linkCSS.href = "css/bank-data.css";
            document.head.appendChild(linkCSS);

            // 3. Suntik berkas Javascript
            const scriptJS = document.createElement("script");
            scriptJS.src = "js/bank-data.js";
            
            await new Promise((resolve) => {
                scriptJS.onload = resolve;
                document.body.appendChild(scriptJS);
            });

            isBankDataLoaded = true;
        }

        // 4. Jalankan efek transisi visual
        setTimeout(() => {
            const subPage = document.getElementById("subpage-bank-data");
            if (subPage) {
                subPage.classList.remove("translate-x-full");
                subPage.classList.add("translate-x-0");
            }
            
            // PERUBAHAN UTAMA: Memanggil fungsi sinkronisasi semua database master
            sinkronisasiSemuaDataMaster();
        }, 50);

    } catch (error) {
        console.error("Gagal menjalankan modul modular:", error);
        miuiAlert("Sistem gagal memuat komponen Setelan Bank Data.");
    }
}

/**
 * Fungsi untuk memicu semua pemuat data agar sinkron
 */
function sinkronisasiSemuaDataMaster() {
    // Memanggil ketiga fungsi pemuat dari file bank-data.js
    if (typeof window.muatDataDariFirebase === "function") window.muatDataDariFirebase();
    if (typeof window.muatDataDriver === "function") window.muatDataDriver();
    if (typeof window.muatDataNominal === "function") window.muatDataNominal();
    if (typeof window.muatDataTujuanDariFirebase === "function") window.muatDataTujuanDariFirebase();
    
    //console.log("Semua data master (Driver, Nominal, Tujuan) berhasil dimuat.");
}

/**
 * Menutup halaman Bank Data
 */
function tutupSubPageBankData() {
    const subPage = document.getElementById("subpage-bank-data");
    if (subPage) {
        subPage.classList.remove("translate-x-0");
        subPage.classList.add("translate-x-full");
    }
}

// EKSPOS KE WINDOW GLOBAL SCOPE
window.bukaSubPageBankData = bukaSubPageBankData;
window.tutupSubPageBankData = tutupSubPageBankData;
window.sinkronisasiSemuaDataMaster = sinkronisasiSemuaDataMaster;


// Membuka modal dengan mengirim ID spesifik
window.openPktModal = async (modalId, selectId) => {
    const res = await fetch('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/master_tujuan.json');
    const data = await res.json();
    const select = document.getElementById(selectId);
    
    select.innerHTML = '<option value="-">- Pilih Tujuan -</option>';
    
    if (data) {
        Object.values(data).forEach(item => {
            // Menggunakan INISIAL sebagai value dan teks pilihan
            if(item.INISIAL) {
                select.innerHTML += `<option value="${item.INISIAL}">${item.INISIAL}</option>`;
            }
        });
    }
    document.getElementById(modalId).classList.remove('hidden');
};

// Menutup modal universal
window.closeModal = (modalId, selectId, qtyId) => {
    document.getElementById(modalId).classList.add('hidden');
    document.getElementById(selectId).value = "-";
    document.getElementById(qtyId).value = "-";
};

// Fungsi Simpan Universal
window.simpanDataPkt = async (jenisLabel, selectTujuanId, selectQtyId, modalId) => {
    const tujuanRaw = document.getElementById(selectTujuanId).value;
    const qty = document.getElementById(selectQtyId).value;
    
    // 1. Validasi
    if (tujuanRaw === "-" || qty === "-") {
        return miuiAlert("Mohon pilih Tujuan dan QTY dengan benar!");
    }

    // 2. Pembuatan ID Unik
    const tujuanFormatted = tujuanRaw.replace(/\s+/g, '_').toUpperCase();
    const now = new Date();
    const tgl = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeId = now.getHours().toString().padStart(2, '0') + 
                   now.getMinutes().toString().padStart(2, '0') + 
                   now.getSeconds().toString().padStart(2, '0');
    
    // ID Unik sekarang menyertakan jenisLabel agar tidak bentrok
    const uniqueId = `${jenisLabel}_${tujuanFormatted}_${tgl}_${timeId}`;

    const data = {
        jenis: jenisLabel, // Akan berisi PR-PKT40, PR-PKT59, atau PR-PKT82
        tujuan: tujuanRaw,
        qty: qty,
        timestamp: now.getTime()
    };

    // 3. Simpan ke Firebase
    try {
        await fetch(`https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/label_history/${uniqueId}.json`, {
            method: 'PUT',
            body: JSON.stringify(data),
            headers: { 'Content-Type': 'application/json' }
        });
        
        miuiAlert("Data berhasil disimpan!");
        
        // Reset form setelah sukses
        document.getElementById(selectTujuanId).value = "-";
        document.getElementById(selectQtyId).value = "-";
        //document.getElementById(modalId).classList.add('hidden');
        
    } catch (e) {
        miuiAlert("Gagal menyimpan: " + e.message);
    }
};

window.cetakLabelHariIni = async (jenisLabel) => {
    // 1. Ambil data dari Firebase
    const res = await fetch('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/label_history.json');
    const allData = await res.json();
    
    // Filter data berdasarkan tanggal hari ini dan jenis yang dikirim (parameter)
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const dataHariIni = Object.values(allData || {}).filter(item => {
        const itemDate = new Date(item.timestamp).toISOString().split('T')[0].replace(/-/g, '');
        return itemDate === today && item.jenis === jenisLabel;
    });

    if (dataHariIni.length === 0) return miuiAlert(`Tidak ada data ${jenisLabel} untuk dicetak hari ini.`);

    // 2. Format HTML untuk F4 Portrait
    let pagesHtml = "";
    const itemsPerPage = 4; 

    for (let i = 0; i < dataHariIni.length; i += itemsPerPage) {
        let chunk = dataHariIni.slice(i, i + itemsPerPage);
        
        pagesHtml += `
        <div class="page" style="page-break-after: always; width: 210mm; height: 330mm; padding: 5mm 2mm; box-sizing: border-box; display: grid; grid-template-rows: repeat(4, 1fr); gap: 59px;">`;
        
        chunk.forEach(item => {
            pagesHtml += `
            <div style="border: 2px solid #000; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 70mm; width: 200mm;">
                <div style="font-size: 57pt; font-family: Edo; line-height: 1;">${item.tujuan.toUpperCase()}</div>
                <div style="border-top: 2px dashed #000; width: 95%; margin: 12px 0;"></div>
                <div style="font-size: 49pt; font-family: Edo; line-height: 1;">${item.jenis} . ${item.qty} . PAKET</div>
            </div>`;
        });
        
        pagesHtml += `</div>`; 
    }

    // 2. Panggil Modal Progress Universal
    if (typeof window.showCetakProgress === 'function') {
        window.showCetakProgress("Mengirim Dokumen Cetak Label PKT...");
    }

    // 3. Kirim ke Print Server
    try {
        const now = new Date();
        
        // Nama Hari dalam Bahasa Indonesia
        const daftarHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hari = daftarHari[now.getDay()];
        
        // Format tanggal dd-mm-yyyy
        const tgl = String(now.getDate()).padStart(2, '0');
        const bln = String(now.getMonth() + 1).padStart(2, '0');
        const thn = now.getFullYear();
        const tanggalStr = `${tgl}-${bln}-${thn}`;
        
        // Format jam hh.mm.ss
        const jam = String(now.getHours()).padStart(2, '0');
        const menit = String(now.getMinutes()).padStart(2, '0');
        const detik = String(now.getSeconds()).padStart(2, '0');
        const waktuStr = `${jam}.${menit}.${detik}`;
        
        // Gabungkan format waktu: Hari / dd-mm-yyyy / hh.mm.ss
        const formatWaktuLengkap = `${hari} / ${tanggalStr} / ${waktuStr}`;
        
        // Membuat judul yang dinamis berdasarkan jenis label
        const judulTugas = `Cetak ${jenisLabel} (${dataHariIni.length} Label)`;

        // Membuat nama kunci URL yang aman (Tanpa spasi dan titik, diganti underscore/strip)
        const safeJenisLabel = jenisLabel.replace(/\s+/g, '_');
        const safeKeyName = `Cetak_${safeJenisLabel}_${dataHariIni.length}_Label_${tgl}-${bln}-${thn}_${jam}-${menit}-${detik}`;

        //const win = window.open("", "_blank");
        //win.document.write(finalHtml);
        //win.document.close();

        await fetch(`https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/print_jobs/${safeKeyName}.json`, {
            method: 'PUT',
            body: JSON.stringify({ 
                judul: judulTugas,
                waktu_teks: formatWaktuLengkap,
                html: pagesHtml, 
                status: 'PENDING',
                timestamp: Date.now() 
            }),
            headers: { 'Content-Type': 'application/json' }
        });
        
        miuiAlert(`Proses Mencetak ${dataHariIni.length} Label ${jenisLabel}.`);
    } catch (e) {
        miuiAlert("Gagal mengirim perintah cetak label: " + e.message);
    }
};


// Variabel untuk simpan data master
let masterTujuanData = [];
let masterBarangData = [];

window.openKlaimModal = async () => {
    // 1. Fetch data tujuan (Tampil lengkap)
    const res = await fetch('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/master_tujuan.json');
    const data = await res.json();
    const select = document.getElementById('tujuanKlaim');
    
    masterTujuanData = Object.values(data);
    
    select.innerHTML = '<option value="-">- Pilih Tujuan -</option>';
    masterTujuanData.forEach(item => {
        if(item.TUJUAN) {
            select.innerHTML += `<option value="${item.TUJUAN}">${item.TUJUAN}</option>`;
        }
    });

    // 2. Fetch data barang (Tampil lengkap KODE - NAMA BARANG)
    const resBarang = await fetch('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/master_barang.json');
    const dataBarang = await resBarang.json();

    masterBarangData = Object.values(dataBarang)
        .filter(item => item.IS_ACTIVE === true)
        .sort((a, b) => {
            const inisialA = (a.INISIAL || "").toString().toLowerCase();
            const inisialB = (b.INISIAL || "").toString().toLowerCase();
            return inisialA.localeCompare(inisialB);
        });

    const selectBarang = document.getElementById('kodeRasaKlaim');
    selectBarang.innerHTML = '<option value="-">- Pilih Barang -</option>';

    masterBarangData.forEach(item => {
        if(item.KODE_BARANG) {
            selectBarang.innerHTML += `<option value="${item.KODE_BARANG}" data-name="${item.NAMA_BARANG}">${item.KODE_BARANG} - ${item.NAMA_BARANG}</option>`;
        }
    });
    
    document.getElementById('klaimModal').classList.remove('hidden');
};

// Fungsi saat tujuan dipilih di dropdown Klaim (Hanya isi otomatis kolom Kota)
window.isiAlamatOtomatis = () => {
    const selectElement = document.getElementById('tujuanKlaim');
    const selectedValue = selectElement.value; 
    const inputAlamat = document.getElementById('alamatKlaim');
    
    if (selectedValue === "-") {
        inputAlamat.value = "";
        return;
    }

    const ditemukan = masterTujuanData.find(item => item.TUJUAN === selectedValue);
    
    if (ditemukan) {
        inputAlamat.value = ditemukan.KOTA || "-";
    } else {
        inputAlamat.value = "";
    }
};

// Fungsi isi otomatis nama barang tanpa mengubah/memotong tampilan dropdown
window.isiBarangOtomatis = () => {
    const select = document.getElementById('kodeRasaKlaim');
    const inputNama = document.getElementById('namaBarangKlaim');
    const selectedOption = select.options[select.selectedIndex];
    
    if (select.value !== "-") {
        inputNama.value = selectedOption.getAttribute('data-name');
    } else {
        inputNama.value = "";
    }
};

// Fungsi Simpan: Di sinilah pemotongan nama depan tujuan dilakukan secara bersih
window.simpanDataKlaim = async () => {
    const tujuanLengkap = document.getElementById('tujuanKlaim').value;
    
    // Potong ambil nama depannya saja sebelum tanda '-' khusus untuk disimpan
    const tujuan = tujuanLengkap !== "-" ? tujuanLengkap.split('-')[0].trim() : "-";
    
    const kodeRasa = document.getElementById('kodeRasaKlaim').value;
    const alamat = document.getElementById('alamatKlaim').value;
    const ball = document.getElementById('qtyBall').value || "0";
    const renteng = document.getElementById('qtyRenteng').value || "0";
    const namaBarang = document.getElementById('namaBarangKlaim').value;

    if (tujuan === "-" || kodeRasa === "-") {
        return miuiAlert("Mohon pilih Tujuan dan Kode Barang dengan benar!");
    }

    const now = new Date();
    const tgl = now.toISOString().split('T')[0].replace(/-/g, '');
    const timeId = now.getHours().toString().padStart(2, '0') + 
                   now.getMinutes().toString().padStart(2, '0') + 
                   now.getSeconds().toString().padStart(2, '0');
    
    const tujuanFormatted = tujuan.replace(/\s+/g, '_').toUpperCase();
    const uniqueId = `KLAIM_${kodeRasa}_${tujuanFormatted}_${tgl}_${timeId}`;

    const data = {
        jenis: "KLAIM",
        tujuan: tujuan, // Berisi nama depan yang bersih (misal: BERKAT BUDI BERSAMA)
        alamat: alamat,
        kodeBarang: kodeRasa,
        namaBarang: namaBarang,
        ball: ball,
        renteng: renteng,
        timestamp: now.getTime()
    };

    try {
        await fetch(`https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/label_history/${uniqueId}.json`, {
            method: 'PUT',
            body: JSON.stringify(data),
            headers: { 'Content-Type': 'application/json' }
        });
        
        miuiAlert("Data Klaim Tersimpan!");
        
        // Reset form setelah simpan
        document.getElementById('tujuanKlaim').value = "-";
        document.getElementById('alamatKlaim').value = "";
        document.getElementById('kodeRasaKlaim').value = "-";
        document.getElementById('qtyBall').value = "0";
        document.getElementById('qtyRenteng').value = "0";
        document.getElementById('namaBarangKlaim').value = "";

    } catch (e) {
        miuiAlert("Gagal menyimpan: " + e.message);
    }
};

window.cetakKlaimHariIni = async () => {
    // 1. Ambil data dari label_history
    const res = await fetch('https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/label_history.json');
    const allData = await res.json();
    
    // Filter hanya data KLAIM hari ini
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const dataKlaim = Object.values(allData || {}).filter(item => {
        const itemDate = new Date(item.timestamp).toISOString().split('T')[0].replace(/-/g, '');
        return itemDate === today && item.jenis === "KLAIM";
    });

    if (dataKlaim.length === 0) return miuiAlert("Tidak ada data Klaim hari ini.");

    let pagesHtml = "";
    // 4 label per halaman F4
    for (let i = 0; i < dataKlaim.length; i += 4) {
        let chunk = dataKlaim.slice(i, i + 4);
        
        pagesHtml += `
        <div class="page" style="page-break-after: always; width: 210mm; height: 330mm; padding: 5mm 5mm; box-sizing: border-box; display: grid; grid-template-rows: repeat(4, 1fr); gap: 62px;">`;
        
        chunk.forEach(item => {
            // LOGIKA 3 KONDISI
            const b = parseInt(item.ball) || 0;
            const r = parseInt(item.renteng) || 0;
            let qtyStr = "";
            
            if (b > 0 && r > 0) qtyStr = `${b} BALL . ${r} RTG`;
            else if (b > 0) qtyStr = `${b} . BALL`;
            else if (r > 0) qtyStr = `${r} . RTG`;

            pagesHtml += `
            <div style="border: 2px solid #000; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; height: 75mm; width: 200mm; padding: 5px;">
                <div style="font-size: 35pt; font-family: Edo; line-height: 1;">${item.tujuan.toUpperCase()}</div>
                <div style="font-size: 45pt; font-family: Edo; line-height: 1;">- ${item.alamat.toUpperCase()} -</div>
                <div style="border-top: 2px dashed #000; width: 95%; margin: 8px 0;"></div>
                <div style="font-size: 45pt; font-family: Edo; line-height: 1;">${item.kodeBarang} . ${qtyStr}</div>
                <div style="border-top: 1px double #000; width: 95%; margin: 8px 0;"></div>
                <div style="font-size: 30pt; font-family: Edo; line-height: 1;">${item.namaBarang.toUpperCase()}</div>
            </div>`;
        });
        
        pagesHtml += `</div>`;
    }

    // 2. Panggil Modal Progress Universal
    if (typeof window.showCetakProgress === 'function') {
        window.showCetakProgress("Mengirim Dokumen Cetak Klaim...");
    }

    // 2. Kirim ke Print Server dengan Judul dan Format Waktu Baru (Metode PUT)
    try {
        const now = new Date();
        
        // Nama Hari dalam Bahasa Indonesia
        const daftarHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hari = daftarHari[now.getDay()];
        
        // Format tanggal dd-mm-yyyy
        const tgl = String(now.getDate()).padStart(2, '0');
        const bln = String(now.getMonth() + 1).padStart(2, '0');
        const thn = now.getFullYear();
        const tanggalStr = `${tgl}-${bln}-${thn}`;
        
        // Format jam hh.mm.ss (untuk teks tampilan bebas pakai titik)
        const jam = String(now.getHours()).padStart(2, '0');
        const menit = String(now.getMinutes()).padStart(2, '0');
        const detik = String(now.getSeconds()).padStart(2, '0');
        const formatWaktuLengkap = `${hari} / ${tanggalStr} / ${jam}.${menit}.${detik}`;
        
        // Teks judul untuk ditampilkan di tabel web
        const judulTugas = `Cetak Klaim (${dataKlaim.length} Label)`;

        // Buat nama kunci URL yang aman (Tanpa spasi dan tanpa titik, gunakan strip/underscore)
        const safeKeyName = `Cetak_Klaim_${dataKlaim.length}_Label_${tgl}-${bln}-${thn}_${jam}-${menit}-${detik}`;

        await fetch(`https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/print_jobs/${safeKeyName}.json`, {
            method: 'PUT',
            body: JSON.stringify({ 
                judul: judulTugas,
                waktu_teks: formatWaktuLengkap,
                html: pagesHtml, 
                status: 'PENDING',
                timestamp: Date.now() 
            }),
            headers: { 'Content-Type': 'application/json' }
        });
        
        miuiAlert(`Mencetak ${dataKlaim.length} label Klaim.`);
    } catch (e) {
        miuiAlert("Gagal mencetak label klaim: " + e.message);
    }
};


let jenisModePalet = 'PINJAM'; // Menyimpan status apakah sedang PINJAM atau KEMBALI

// 1. Membuka modal tunggal Surat Palet langsung dari menu utama
function bukaMenuSuratPalet() {
    setModePalet('PINJAM');
    const modal = document.getElementById('modalFormPalet');
    if (modal) modal.classList.remove('hidden');
    muatHistoriPalet(); // Ambil data histori dari Firebase
}

// Fungsi untuk menutup modal berdasarkan ID-nya
function tutupModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.classList.add('hidden');
}

// 2. Mengatur Mode Aktif (PINJAM / KEMBALI) dan Ubah Judul & Warna Tombol Atas (Tema Orange Aktif)
function setModePalet(mode) {
    jenisModePalet = mode;
    const titleForm = document.getElementById('titleFormPalet');
    const btnPinjam = document.getElementById('btnModePinjam');
    const btnKembali = document.getElementById('btnModeKembali');

    // Style Tombol Aktif (Orange) & Tidak Aktif (Putih)
    const activeStyle = "py-2 text-xs font-black rounded border transition shadow-sm bg-gradient-to-b from-amber-500 to-orange-600 text-white border-orange-400";
    const inactiveStyle = "py-2 text-xs font-black rounded border transition shadow-sm bg-white text-slate-700 border-slate-400 hover:bg-slate-100";

    if (mode === 'PINJAM') {
        if (titleForm) titleForm.innerHTML = `<i class="fa-solid fa-file-invoice text-orange-400 text-xs"></i> FORM PEMINJAMAN PALET`;
        
        if (btnPinjam) btnPinjam.className = activeStyle;
        if (btnKembali) btnKembali.className = inactiveStyle;
    } else {
        if (titleForm) titleForm.innerHTML = `<i class="fa-solid fa-file-invoice text-orange-400 text-xs"></i> FORM PENGEMBALIAN PALET`;
        
        if (btnPinjam) btnPinjam.className = inactiveStyle;
        if (btnKembali) btnKembali.className = activeStyle;
    }
}

// 2. Fungsi Mengambil dan Menampilkan Histori dari Firebase RTDB
async function muatHistoriPalet() {
    const container = document.getElementById('containerHistoriPalet');
    const badgeTotal = document.getElementById('totalHistoriCount'); // Elemen counter total data
    if (!container) return;

    container.innerHTML = `<div class="text-center text-xs text-slate-500 py-6 italic">Memuat histori data...</div>`;
    if (badgeTotal) badgeTotal.textContent = "[ 0 Transaksi ]";

    try {
        const rtdbUrl = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
        const res = await fetch(`${rtdbUrl}/palet_history.json`);
        const data = await res.json();

        if (!data) {
            container.innerHTML = `<div class="text-center text-xs text-slate-500 py-6 italic">Belum ada riwayat data palet.</div>`;
            if (badgeTotal) badgeTotal.textContent = "[ 0 Transaksi ]";
            return;
        }

        const listData = Object.values(data).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        
        // Perbarui teks total data pada judul
        if (badgeTotal) badgeTotal.textContent = `[ ${listData.length} Transaksi ]`;

        let htmlContent = '';
        listData.forEach((item, index) => {
            const id = item.id || '';
            const tgl = item.tanggal || '';
            const formatTgl = tgl.length === 8 ? `${tgl.substring(6,8)}/${tgl.substring(4,6)}/${tgl.substring(0,4)}` : tgl;
            const waktu = item.waktu || '';
            const jenis = item.jenis || 'PINJAM';
            const driver = item.driver || '-';
            const total = item.total || 0;

            const badgeColor = jenis === 'PINJAM' ? 'bg-orange-500 text-white' : 'bg-slate-800 text-white';

            const isLatest = index === 0;
            const cardBgClass = isLatest 
                ? 'bg-orange-100/50 border-orange-400 shadow' 
                : 'bg-white border-orange-400 shadow-sm';

            htmlContent += `
                <div class="relative mt-3.5">
                    <!-- Label Baju (Badge di luar pojok kiri atas kotak) -->
                    <div class="absolute -top-3.5 left-2 z-10 px-2.5 py-0.5 rounded-t-[5px] text-[10px] font-black uppercase tracking-wider shadow-sm border-t border-x ${badgeColor}">
                        ${jenis}
                    </div>

                    <!-- Kotak Kartu Utama -->
                    <div class="${cardBgClass} p-2.5 pt-3 rounded-[8px] border flex flex-col gap-1 text-xs transition-all shadow-sm">
                        <div class="flex items-center justify-between text-[11px] text-slate-600 font-semibold border-b border-slate-300/60 pb-1">
                            <span><i class="fa-regular fa-clock mr-1"></i>${formatTgl} - ${waktu}</span>
                            <div class="flex items-center gap-1.5">
                                <!-- Tombol Cetak Teks -->
                                <button onclick="cetakItemPalet('${id}')" class="bg-blue-600 hover:bg-blue-700 text-white px-2 py-0.5 rounded-[4px] text-[10px] font-bold shadow transition-all">
                                    Cetak
                                </button>
                                <!-- Tombol Hapus Teks -->
                                <button onclick="hapusHistoriPalet('${id}')" class="bg-red-600 hover:bg-red-700 text-white px-2 py-0.5 rounded-[4px] text-[10px] font-bold shadow transition-all">
                                    Hapus
                                </button>
                            </div>
                        </div>
                        <div class="flex justify-between items-center pt-0.5">
                            <span class="font-bold text-slate-800 uppercase"><i class="fa-solid fa-user-tag text-slate-400 mr-1"></i>${driver}</span>
                            <span class="font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">Total: ${total} Palet</span>
                        </div>
                    </div>
                </div>
            `;
        });

        container.innerHTML = htmlContent;

    } catch (error) {
        console.error("Gagal memuat histori palet:", error);
        container.innerHTML = `<div class="text-center text-xs text-red-700 py-6">Gagal memuat data dari server.</div>`;
        if (badgeTotal) badgeTotal.textContent = "[ 0 Transaksi ]";
    }
}

// 2. Fungsi untuk Menghapus Item Histori Tertentu berdasarkan ID-nya
async function hapusHistoriPalet(id) {
    const konfirmasi = confirm("Apakah Anda yakin ingin menghapus riwayat data palet ini?");
    if (!konfirmasi) return;

    try {
        const rtdbUrl = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
        const res = await fetch(`${rtdbUrl}/palet_history/${id}.json`, {
            method: 'DELETE'
        });

        if (res.ok) {
            if (typeof window.miuiAlert === 'function') {
                window.miuiAlert("Histori data berhasil dihapus!");
            } else {
                alert("Histori data berhasil dihapus!");
            }
            
            // Muat ulang daftar histori setelah dihapus
            muatHistoriPalet();
        } else {
            throw new Error("Gagal menghapus data dari server.");
        }
    } catch (error) {
        console.error("Error hapus histori:", error);
        if (typeof window.miuiAlert === 'function') {
            window.miuiAlert("Terjadi kesalahan saat menghapus data!");
        } else {
            alert("Terjadi kesalahan saat menghapus data!");
        }
    }
}

// Pastikan fungsi terdaftar secara global
window.hapusHistoriPalet = hapusHistoriPalet;

// 3. Tombol Aksi: SIMPAN ke Firebase Realtime Database
async function simpanDataPalet() {
    const driver = document.getElementById('inputDriverPalet').value.trim().toUpperCase();
    const nopol = document.getElementById('inputNopolPalet').value.trim().toUpperCase();
    const total = document.getElementById('inputTotalPalet').value.trim();

    if (!driver) {
        if (window.miuiAlert) window.miuiAlert("Nama driver harus diisi atau dipilih!");
        else alert("Nama driver harus diisi atau dipilih!");
        return;
    }
    if (!total) {
        if (window.miuiAlert) window.miuiAlert("Masukkan jumlah total palet!");
        else alert("Masukkan jumlah total palet!");
        return;
    }

    // Format Tanggal (YYYYMMDD) dan Waktu (HHMMSS)
    const now = new Date();
    const tahun = now.getFullYear();
    const bulan = String(now.getMonth() + 1).padStart(2, '0');
    const tanggalNum = String(now.getDate()).padStart(2, '0');
    const jam = String(now.getHours()).padStart(2, '0');
    const menit = String(now.getMinutes()).padStart(2, '0');
    const detik = String(now.getSeconds()).padStart(2, '0');

    const tglStr = `${tahun}${bulan}${tanggalNum}`;
    const waktuStr = `${jam}${menit}${detik}`;
    
    // Format Nama Driver tanpa spasi/karakter khusus agar aman untuk ID database (misal: TRI_KUNTORO)
    const cleanDriver = driver.replace(/[^a-zA-Z0-9]/g, '_');
    
    // Menyesuaikan prefix ID secara dinamis berdasarkan tombol aktif (PINJAM atau KEMBALI)
    const prefixId = jenisModePalet === 'PINJAM' ? 'PINJAM_PALET' : 'KEMBALI_PALET';
    
    // Format ID: [PREFIX]_[namadriver]_[totalpalet]_[tanggal]_[waktu]
    const uniqueId = `${prefixId}_${cleanDriver}_${total}_${tglStr}_${waktuStr}`;

    // Payload Data yang dikirim ke RTDB
    const payload = {
        id: uniqueId,
        jenis: jenisModePalet, // PINJAM atau KEMBALI
        driver: driver,
        nopol: nopol,
        total: Number(total),
        tanggal: tglStr,
        waktu: `${jam}:${menit}:${detik}`,
        timestamp: Date.now()
    };

    try {
        const rtdbUrl = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
        const responseUrl = `${rtdbUrl}/palet_history/${uniqueId}.json`;

        const res = await fetch(responseUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (res.ok) {
            if (window.miuiAlert) {
                window.miuiAlert(`Data ${jenisModePalet} Palet atas nama ${driver} berhasil disimpan!`);
            } else {
                alert(`Data ${jenisModePalet} Palet atas nama ${driver} berhasil disimpan!`);
            }

            // Reset form isian setelah sukses agar siap diisi kembali
            hapusFormPalet();
            muatHistoriPalet();
        } else {
            throw new Error("Gagal menyimpan ke server database.");
        }
    } catch (error) {
        console.error("Error RTDB:", error);
        if (window.miuiAlert) window.miuiAlert("Terjadi kesalahan saat menyimpan data ke database!");
        else alert("Terjadi kesalahan saat menyimpan data ke database!");
    }
}

// 4. Tombol Aksi: CETAK
window.cetakItemPalet = async (id) => {
    if (!id) {
        if (typeof window.miuiAlert === 'function') window.miuiAlert("ID Transaksi tidak valid.");
        else alert("ID Transaksi tidak valid.");
        return;
    }

    try {
        const rtdbUrl = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
        const res = await fetch(`${rtdbUrl}/palet_history/${id}.json`);
        const item = await res.json();

        if (!item) {
            if (typeof window.miuiAlert === 'function') window.miuiAlert("Data histori palet tidak ditemukan.");
            else alert("Data histori palet tidak ditemukan.");
            return;
        }

        const now = new Date();
        const daftarHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const hari = daftarHari[now.getDay()];
        const daftarBulan = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        
        const tglNum = String(now.getDate()).padStart(2, '0');
        const blnNum = String(now.getMonth() + 1).padStart(2, '0');
        const thnNum = now.getFullYear();
        const tanggalFormatIndo = `${tglNum} ${daftarBulan[now.getMonth()]} ${thnNum}`;

        const jenisSurat = item.jenis === 'PINJAM' ? 'PEMINJAMAN PALET' : 'PENGEMBALIAN PALET';
        const kalimatTujuan = item.jenis === 'PINJAM' 
            ? 'Bersama ini kami sampaikan untuk Peminjaman Palet ke Loscam yang akan dibawa oleh driver kami dengan data sebagai berikut:' 
            : 'Bersama ini kami sampaikan untuk Pengembalian Palet ke Loscam yang akan dibawa oleh driver kami dengan data sebagai berikut:';

        const pagesHtml = `
        <div class="page" style="page-break-after: always; width: 210mm; min-height: 330mm; padding: 20mm; box-sizing: border-box; font-family: Arial, sans-serif; font-size: 14pt; color: #000; background: #fff;">
            <div>
                <table style="width: 100%; font-size: 14pt; margin-bottom: 20px; border-collapse: collapse;">
                    <tr style="line-height: 1.2;">
                        <td style="width: 85px; padding: 4px 0;">Tanggal</td>
                        <td style="width: 15px; text-align: center; padding: 4px 0;">:</td>
                        <td style="font-weight: bold; padding: 4px 0;">${hari}, ${tanggalFormatIndo}</td>
                    </tr>
                    <tr style="line-height: 1.2;">
                        <td style="padding: 4px 0;">Kepada</td>
                        <td style="text-align: center; padding: 4px 0;">:</td>
                        <td style="font-weight: bold; padding: 4px 0;">PT LOSCAM</td>
                    </tr>
                    <tr style="line-height: 1.2;">
                        <td style="padding: 4px 0;">Dari</td>
                        <td style="text-align: center; padding: 4px 0;">:</td>
                        <td style="font-weight: bold; padding: 4px 0;">PT MARIMAS PUTERA KENCANA</td>
                    </tr>
                    <tr style="line-height: 4.0;">
                        <td style="padding: 4px 0; padding-top: 20px;">Hal</td>
                        <td style="text-align: center; padding: 4px 0; padding-top: 20px;">:</td>
                        <td style="font-weight: bold; text-decoration: underline; padding: 4px 0; padding-top: 20px;">${jenisSurat}</td>
                    </tr>
                </table>

                <div style="margin-bottom: 10px; line-height: 1.5;">Dengan Hormat,</div>
                <div style="margin-bottom: 20px; line-height: 1.5;">${kalimatTujuan}</div>

                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px; text-align: center;" border="1">
                    <thead>
                        <tr style="background-color: #f2f2f2;">
                            <th style="padding: 8px; border: 1px solid #000; font-size: 14pt;">NAMA DRIVER</th>
                            <th style="padding: 8px; border: 1px solid #000; font-size: 14pt; width: 180px;">NO POL</th>
                            <th style="padding: 8px; border: 1px solid #000; font-size: 14pt; width: 150px;">TOTAL</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style="padding: 8px; border: 1px solid #000; font-weight: bold; font-size: 14pt; text-transform: uppercase;">${item.driver || '-'}</td>
                            <td style="padding: 8px; border: 1px solid #000; font-weight: bold; font-size: 14pt;">${item.nopol || 'H 8604 JA'}</td>
                            <td style="padding: 8px; border: 1px solid #000; font-weight: bold; font-size: 14pt;">${item.total || 0}</td>
                        </tr>
                    </tbody>
                </table>
                <div>Demikian Informasi dari kami. Atas perhatian dan kerjasamanya kami ucapkan terima kasih.</div>
            </div>

            <div style="margin-top: 125px;">
                <table style="width: 100%; text-align: center; font-size: 14pt; border-collapse: collapse;">
                    <tr>
                        <td style="width: 33%;">Hormat kami,</td>
                        <td style="width: 33%;">Driver</td>
                        <td style="width: 33%;">Penerima</td>
                    </tr>
                    <tr>
                        <td style="height: 130px; vertical-align: bottom; font-weight: bold; font-size: 14pt;">FARIN</td>
                        <td style="height: 130px; vertical-align: bottom; font-weight: bold; font-size: 14pt; text-transform: uppercase;">${item.driver || ''}</td>
                        <td style="height: 130px; vertical-align: bottom; font-weight: bold; font-size: 14pt;">PT LOSCAM</td>
                    </tr>
                </table>
            </div>
        </div>`;

        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengirim Dokumen Cetak Palet...");
        }

        const jam = String(now.getHours()).padStart(2, '0');
        const menit = String(now.getMinutes()).padStart(2, '0');
        const detik = String(now.getSeconds()).padStart(2, '0');
        const formatWaktuLengkap = `${hari} / ${tglNum}-${blnNum}-${thnNum} / ${jam}.${menit}.${detik}`;
        
        const driverNameClean = (item.driver || 'Driver').replace(/[^a-zA-Z0-9]/g, '_');
        const judulTugas = `Cetak Surat Palet - ${item.driver}`;
        const safeKeyName = `Cetak_Palet_Item_${driverNameClean}_${tglNum}-${blnNum}-${thnNum}_${jam}-${menit}-${detik}`;

        //const win = window.open("", "_blank");
        //win.document.write(pagesHtml);
        //win.document.close();

        await fetch(`${rtdbUrl}/print_jobs/${safeKeyName}.json`, {
            method: 'PUT',
            body: JSON.stringify({ 
                judul: judulTugas,
                waktu_teks: formatWaktuLengkap,
                html: pagesHtml, 
                status: 'PENDING',
                timestamp: Date.now() 
            }),
            headers: { 'Content-Type': 'application/json' }
        });
        
        if (typeof window.miuiAlert === 'function') window.miuiAlert(`Berhasil mengirim dokumen cetak untuk ${item.driver}.`);
        else alert(`Berhasil mengirim dokumen cetak untuk ${item.driver}.`);

    } catch (e) {
        console.error("Gagal mencetak item palet:", e);
        if (typeof window.miuiAlert === 'function') window.miuiAlert("Gagal mencetak: " + e.message);
        else alert("Gagal mencetak: " + e.message);
    }
};

// 5. Tombol Aksi: HAPUS / RESET
function hapusFormPalet() {
    document.getElementById('inputDriverPalet').value = '';
    document.getElementById('inputNopolPalet').value = 'H 8604 JA';
    document.getElementById('inputTotalPalet').value = '';
    if (window.miuiAlert) window.miuiAlert("Form berhasil dibersihkan.");
}

// Daftarkan ke objek window agar bisa diakses lewat atribut onclick di HTML
window.bukaMenuSuratPalet = bukaMenuSuratPalet;
window.tutupModal = tutupModal;
window.setModePalet = setModePalet;
window.simpanDataPalet = simpanDataPalet;
window.hapusFormPalet = hapusFormPalet;
window.muatHistoriPalet = muatHistoriPalet;
window.hapusHistoriPalet = hapusHistoriPalet;



// Fungsi untuk membuka modal Berita Acara
const RTDB_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app";
let listSementaraItemBA = [];

window.bukaModalBeritaAcara = function() {
    const modal = document.getElementById('modalBeritaAcara');
    if (modal) {
        modal.classList.remove('hidden');
        window.muatHistoriBeritaAcara();
    }
};

window.tutupModal = function(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
    window.tutupPopupItemBarang();
};

// Fungsi untuk membuka popup form item barang & mengubah panel kanan menjadi tabel item
window.bukaPopupItemBarang = function() {
    const popup = document.getElementById('popupItemBarang');
    const panelHistori = document.getElementById('panelHistoriBA');
    const panelTabel = document.getElementById('panelTabelItem');
    
    // Munculkan modal popup form di kiri
    if (popup) popup.classList.remove('hidden');
    
    // Ubah panel kanan dari Riwayat menjadi Tabel Item Barang
    if (panelHistori) panelHistori.classList.add('hidden');
    if (panelTabel) panelTabel.classList.remove('hidden');

    // === TAMBAHKAN PENGECEKAN LOKASI DI SINI ===
    const lokasiVal = document.getElementById('ba_lokasi') ? document.getElementById('ba_lokasi').value : 'WH-2';
    const inputKode = document.getElementById('ba_itemKode'); // Sesuaikan ID input kode barang Anda
    const inputNama = document.getElementById('ba_itemNama'); // Sesuaikan ID input nama barang Anda

    if (inputKode && inputNama) {
        if (lokasiVal === 'WH-1') {
            // MODE WH-1: Bebas ketik manual karena tidak ada di master barang
            inputKode.removeAttribute('list'); // Lepas dari datalist master
            inputKode.value = '';
            inputKode.placeholder = "Ketik kode barang manual...";
            
            inputNama.removeAttribute('readonly'); // Buka kunci agar bisa diketik
            inputNama.value = '';
            inputNama.placeholder = "Ketik nama barang manual...";
            inputNama.className = "w-full bg-white border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs font-bold shadow-inner text-slate-700";
        } else {
            // MODE WH-2: Menggunakan daftar master barang sistem
            inputKode.setAttribute('list', 'listMasterKodeBarang'); // Pasang kembali datalist master
            inputKode.value = '';
            inputKode.placeholder = "Pilih / Ketik Kode...";
            
            inputNama.setAttribute('readonly', 'true'); // Dikunci karena otomatis dari master
            inputNama.value = '';
            inputNama.placeholder = "Otomatis terisi...";
            inputNama.className = "w-full bg-[#e6ffff] border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs font-bold shadow-inner text-slate-700";
        }
    }
};

// Fungsi untuk menutup popup form item barang & mengembalikan panel kanan ke riwayat
window.tutupPopupItemBarang = function() {
    const popup = document.getElementById('popupItemBarang');
    const panelHistori = document.getElementById('panelHistoriBA');
    const panelTabel = document.getElementById('panelTabelItem');
    
    // Sembunyikan modal popup form di kiri
    if (popup) popup.classList.add('hidden');
    
    // Kembalikan panel kanan dari Tabel Item ke Riwayat Berita Acara
    if (panelTabel) panelTabel.classList.add('hidden');
    if (panelHistori) panelHistori.classList.remove('hidden');
};

// Variabel cache untuk menyimpan data master driver beserta nopolnya
let cacheMasterDriver = {};

// Panggil fungsi ini di dalam fungsi utama saat tombol buka modal Berita Acara diklik
window.bukaModalBeritaAcara = function() {
    const modal = document.getElementById('modalBeritaAcara');
    if (modal) {
        modal.classList.remove('hidden');
        
        // PENTING: Eksekusi pemuatan data master saat modal terbuka
        window.muatDataMasterDropdown();
        
        if (typeof window.muatHistoriBeritaAcara === 'function') {
            window.muatHistoriBeritaAcara();
        }
    }
};

window.muatDataMasterDropdown = async function() {
    try {
        // 1. Ambil Data Master Tujuan dari RTDB
        const resTujuan = await fetch(`${RTDB_URL}/master_tujuan.json`);
        const dataTujuan = await resTujuan.json();
        const dlTujuan = document.getElementById('list_master_tujuan');

        if (dataTujuan && dlTujuan) {
            let htmlTujuan = '';
            
            // Cek apakah data berupa objek atau array
            Object.keys(dataTujuan).forEach(key => {
                const item = dataTujuan[key];
                let valTujuan = '';

                if (typeof item === 'object' && item !== null) {
                    // Ambil secara spesifik properti 'TUJUAN' (atau fallback ke key jika tidak ada)
                    valTujuan = item.TUJUAN || item.tujuan || item.nama || key;
                } else {
                    valTujuan = item; // Jika bentuknya string langsung
                }

                if (valTujuan) {
                    htmlTujuan += `<option value="${valTujuan}">`;
                }
            });
            
            dlTujuan.innerHTML = htmlTujuan;
        }

        // 2. Ambil Data Master Driver & Nopol dari RTDB
        const resDriver = await fetch(`${RTDB_URL}/master_driver.json`);
        const dataDriver = await resDriver.json();
        const dlDriver = document.getElementById('list_master_driver');
        
        if (dataDriver && dlDriver) {
            let htmlDriver = '';
            cacheMasterDriver = dataDriver; // Simpan untuk autofill Nopol
            
            Object.keys(dataDriver).forEach(key => {
                const driverObj = dataDriver[key];
                let namaDriver = '';

                if (typeof driverObj === 'object' && driverObj !== null) {
                    namaDriver = driverObj.nama || driverObj.driver || key;
                } else {
                    namaDriver = driverObj;
                }

                if (namaDriver) {
                    htmlDriver += `<option value="${namaDriver}">`;
                }
            });
            dlDriver.innerHTML = htmlDriver;
        }
    } catch (e) {
        console.error("Gagal memuat master dropdown:", e);
    }
};

// Fungsi otomatis mengisi Nopol dan Ekspedisi berdasarkan nama driver yang dipilih/diketik
window.autofillDriverData = function(namaDriverInput) {
    if (!cacheMasterDriver) return;
    const inputClean = namaDriverInput.trim().toUpperCase();
    const inputNopol = document.getElementById('ba_nopol');
    const inputEkspedisi = document.getElementById('ba_ekspedisi');
    
    Object.keys(cacheMasterDriver).forEach(key => {
        const driverObj = cacheMasterDriver[key];
        
        // Cek apakah data driver berupa objek
        if (typeof driverObj === 'object' && driverObj !== null) {
            const nama = (driverObj.driver || driverObj.nama || key).toUpperCase();
            
            if (nama === inputClean) {
                // Ambil data dari properti PLAT (atau nopol jika strukturnya beda)
                const rawPlat = driverObj.plat || driverObj.PLAT || driverObj.nopol || '';
                
                if (rawPlat.includes('-')) {
                    // Format misal: "PHILIP - BE 8036 AME"
                    const parts = rawPlat.split('-');
                    const ekspedisiPart = parts[0].trim();
                    const nopolPart = parts.slice(1).join('-').trim(); // Mengantisipasi jika ada strip ganda di nopol
                    
                    if (inputEkspedisi && ekspedisiPart) {
                        inputEkspedisi.value = ekspedisiPart;
                    }
                    if (inputNopol && nopolPart) {
                        inputNopol.value = nopolPart;
                    }
                } else {
                    // Jika tidak ada tanda strip, langsung masukkan apa adanya ke nopol
                    if (inputNopol && rawPlat) {
                        inputNopol.value = rawPlat.trim();
                    }
                }
            }
        }
    });
};

// Fungsi untuk merespon perubahan pilihan lokasi
function handleLokasiChange() {
    const lokasi = document.getElementById('ba_lokasi').value;
    const containerKodeNama = document.getElementById('container-kode-nama-barang'); // Sesuaikan ID container pembungkus input barang Anda

    if (lokasi === 'WH-1') {
        // Ubah ke mode input manual bebas karena diluar master data WH-2
        if (containerKodeNama) {
            containerKodeNama.innerHTML = `
                <div class="mb-2">
                    <label class="text-[10px] font-bold text-slate-600 uppercase">Kode Barang (Manual):</label>
                    <input type="text" id="input_kode_barang" placeholder="Ketik kode barang..." class="w-full bg-white border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs shadow-inner">
                </div>
                <div>
                    <label class="text-[10px] font-bold text-slate-600 uppercase">Nama Barang (Manual):</label>
                    <input type="text" id="input_nama_barang" placeholder="Ketik nama barang..." class="w-full bg-white border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs shadow-inner">
                </div>
            `;
        }
    } else {
        // Kembalikan ke mode master data / dropdown normal untuk WH-2
        if (containerKodeNama) {
            containerKodeNama.innerHTML = `
                <div class="mb-2">
                    <label class="text-[10px] font-bold text-slate-600 uppercase">Kode Barang:</label>
                    <select id="input_kode_barang" class="w-full bg-white border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs shadow-inner">
                        <!-- Opsi master data barang WH-2 Anda -->
                    </select>
                </div>
                <div>
                    <label class="text-[10px] font-bold text-slate-600 uppercase">Nama Barang:</label>
                    <input type="text" id="input_nama_barang" readonly placeholder="Otomatis terisi..." class="w-full bg-slate-100 border border-[#c8c8c8] rounded-[4px] py-1 px-2 text-xs shadow-inner">
                </div>
            `;
        }
    }
}

window.handleLokasiChange = handleLokasiChange;

// Global variabel penampung data master barang untuk pencarian cepat
let masterBarangCache = {};

// Fungsi untuk memuat data master barang ke Datalist saat form/aplikasi dibuka
async function muatMasterBarangUntukBA() {
    try {
        const res = await fetch(`${RTDB_URL}/master_barang.json`);
        const data = await res.json();
        const datalist = document.getElementById('listMasterKodeBarang');
        if (!datalist) return;
        
        datalist.innerHTML = '';
        masterBarangCache = {};

        if (data) {
            const items = Array.isArray(data) ? data : Object.values(data);
            
            items.forEach(item => {
                if (!item) return;
                const kode = (item.KODE_BARANG || item.kodebarang || item.kode || '').trim();
                const nama = (item.NAMA_BARANG || item.namabarang || item.nama || '').trim();
                
                if (kode) {
                    masterBarangCache[kode.toUpperCase()] = nama;
                    const opt = document.createElement('option');
                    opt.value = kode;
                    opt.textContent = nama;
                    datalist.appendChild(opt);
                }
            });
        }
        // console.log("Master Barang Berhasil Dimuat:", Object.keys(masterBarangCache).length, "item");
    } catch (e) {
        console.error("Gagal memuat master barang:", e);
    }
}

// Fungsi otomatis mengisi nama barang berdasarkan kode yang diketik/dipilih
window.handlePilihKodeBarang = function(kodeInput) {
    const inputNama = document.getElementById('ba_itemNama');
    if (!inputNama) return;
    
    const cleanKode = (kodeInput || '').trim().toUpperCase();
    
    if (masterBarangCache[cleanKode]) {
        inputNama.value = masterBarangCache[cleanKode];
    } else {
        inputNama.value = '';
    }
};

// Panggil fungsi ini saat pertama kali aplikasi/script dimuat agar datalist terisi
muatMasterBarangUntukBA();

window.resetFormBeritaAcara = function() {
    // Reset input informasi utama form
    document.getElementById('ba_tujuan').value = '';
    document.getElementById('ba_driver').value = '';
    document.getElementById('ba_ekspedisi').value = '';
    document.getElementById('ba_nopol').value = '';
    document.getElementById('ba_nosurat').value = '';
    document.getElementById('ba_lokasi').value = 'WH-2';

    // Reset input form item barang sementara
    const itemKode = document.getElementById('ba_itemKode');
    const itemNama = document.getElementById('ba_itemNama');
    const itemQtySurat = document.getElementById('ba_itemQtySurat');
    const itemQtySisa = document.getElementById('ba_itemQtySisa');
    const itemKet = document.getElementById('ba_itemKet');

    if (itemKode) itemKode.value = '';
    if (itemNama) itemNama.value = '';
    if (itemQtySurat) itemQtySurat.value = '';
    if (itemQtySisa) itemQtySisa.value = '';
    if (itemKet) itemKet.value = '';

    // Kosongkan array global dan perbarui tampilan tabel serta badge
    window.listSementaraItemBA = [];
    
    if (typeof window.renderTabelItemSementaraBA === 'function') {
        window.renderTabelItemSementaraBA();
    }
    
    if (typeof window.updateBadgeItemCount === 'function') {
        window.updateBadgeItemCount();
    }

    // Tutup popup item jika sedang terbuka
    if (typeof window.tutupPopupItemBarang === 'function') {
        window.tutupPopupItemBarang();
    }
};

// Perbarui fungsi tambah item agar mengambil nilai QTY Surat, Qty Muat, Qty Tinggalan, & Keterangan baru
window.tambahItemBarangBA = function() {
    const kodebarang = document.getElementById('ba_itemKode').value.trim();
    const namabarang = document.getElementById('ba_itemNama').value.trim();
    const qtysurat   = parseInt(document.getElementById('ba_itemQtySurat').value) || 0;
    const qtymuat    = parseInt(document.getElementById('ba_itemQtyMuat') ? document.getElementById('ba_itemQtyMuat').value : 0) || 0; 
    // Catatan: Jika input QTY Muat belum ada di HTML, bisa disesuaikan atau dihitung otomatis. Berdasarkan form di atas, kita gunakan input ba_itemQtySisa sebagai Qty Tinggalan:
    const qtysisa    = parseInt(document.getElementById('ba_itemQtySisa').value) || 0;
    const keterangan = document.getElementById('ba_itemKet').value.trim();

    if (!kodebarang || !namabarang) {
        miuiAlert("Silakan pilih kode barang yang valid!");
        return;
    }

    if (!window.listSementaraItemBA) window.listSementaraItemBA = [];

    window.listSementaraItemBA.push({
        kodebarang: kodebarang,
        namabarang: namabarang,
        qtysurat: qtysurat,
        qtymuat: qtymuat,
        qtysisa: qtysisa,
        keterangan: keterangan || '-'
    });

    // Reset input form item setelah ditambah
    document.getElementById('ba_itemKode').value = '';
    document.getElementById('ba_itemNama').value = '';
    document.getElementById('ba_itemQtySurat').value = '';
    document.getElementById('ba_itemQtySisa').value = '';
    document.getElementById('ba_itemKet').value = '';

    renderTabelItemSementaraBA();
    updateBadgeItemCount();
};

window.hapusItemSementaraBA = function(idx) {
    if (window.listSementaraItemBA) {
        window.listSementaraItemBA.splice(idx, 1);
        renderTabelItemSementaraBA();
        updateBadgeItemCount();
    }
};

// Perbarui fungsi render tabel item sementara di form utama
window.renderTabelItemSementaraBA = function() {
    const tbody = document.getElementById('ba_tabelItemBody');
    if (!tbody) return;

    if (!window.listSementaraItemBA || window.listSementaraItemBA.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" class="text-center text-slate-400 py-3 italic">Belum ada item barang.</td></tr>`;
        return;
    }

    let html = '';
    window.listSementaraItemBA.forEach((it, idx) => {
        let surat = parseInt(it.qtysurat) || 0;
        let sisa = parseInt(it.qtysisa) || 0;
        let muat = surat - sisa; // Hitung otomatis: Surat dikurangi Sisa/Tinggalan

        html += `
            <tr class="border-b border-slate-100 hover:bg-slate-50">
                <td class="p-1.5">
                    <div class="font-bold text-slate-800">${it.kodebarang || '-'}</div>
                    <div class="text-[10px] text-slate-500 truncate max-w-[130px]">${it.namabarang || '-'}</div>
                </td>
                <td class="p-1.5 text-center font-medium">${surat}</td>
                <td class="p-1.5 text-center font-medium text-emerald-600">${muat}</td>
                <td class="p-1.5 text-center font-bold text-orange-600">${sisa}</td>
                <td class="p-1.5 text-[10px] italic text-slate-600">${it.keterangan || '-'}</td>
                <td class="p-1.5 text-center">
                    <div class="flex items-center justify-center gap-1">
                        <button type="button" onclick="hapusItemSementaraBA(${idx})" class="text-red-500 hover:text-red-700 font-bold px-1.5 py-0.5 rounded bg-red-50 text-xs" title="Hapus Item">✕</button>
                    </div>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// Pastikan dideklarasikan secara global di root script
window.listSementaraItemBA = window.listSementaraItemBA || [];

window.updateBadgeItemCount = function() {
    const badge = document.getElementById('ba_badgeItemCount');
    if (badge) {
        const count = window.listSementaraItemBA ? window.listSementaraItemBA.length : 0;
        badge.innerText = `${count} Item`;
    }
};

window.simpanSemuaBeritaAcara = async function() {
    const tujuan = document.getElementById('ba_tujuan').value.trim();
    const driver = document.getElementById('ba_driver').value.trim().toUpperCase();
    const ekspedisi = document.getElementById('ba_ekspedisi').value.trim();
    const nopol = document.getElementById('ba_nopol').value.trim().toUpperCase();
    const nosurat = document.getElementById('ba_nosurat').value.trim();
    const lokasi = document.getElementById('ba_lokasi').value.trim();

    if (!driver || !nosurat) {
        miuiAlert("Mohon lengkapi Nama Driver dan No Surat / DO!");
        return;
    }

    // PERBAIKAN: Gunakan window. agar sinkron dengan deklarasi global
    if (!window.listSementaraItemBA || window.listSementaraItemBA.length === 0) {
        miuiAlert("Mohon buka popup dan tambahkan minimal 1 item barang!");
        return;
    }

    const timestamp = Date.now();
    
    const dateObj = new Date(timestamp);
    const tglStr = dateObj.getFullYear() + 
                   String(dateObj.getMonth() + 1).padStart(2, '0') + 
                   String(dateObj.getDate()).padStart(2, '0');
    const wktStr = String(dateObj.getHours()).padStart(2, '0') + 
                   String(dateObj.getMinutes()).padStart(2, '0') + 
                   String(dateObj.getSeconds()).padStart(2, '0');

    const cleanDriver = driver.replace(/[\.#\$\[\]\/]/g, '').replace(/\s+/g, '_');
    const cleanTujuan = (tujuan ? tujuan : 'UMUM').replace(/[\.#\$\[\]\/]/g, '').replace(/\s+/g, '_');

    const customId = `${cleanDriver}_${cleanTujuan}_${tglStr}_${wktStr}`;

    const dataPayload = {
        id: customId,
        tujuan: tujuan,
        driver: driver,
        ekspedisi: ekspedisi,
        nopol: nopol,
        nosurat: nosurat,
        lokasi: lokasi,
        items: window.listSementaraItemBA, // Pastikan payload juga merujuk ke window.
        timestamp: timestamp
    };

    try {
        const res = await fetch(`${RTDB_URL}/berita_acara_history/${customId}.json`, {
            method: 'PUT',
            body: JSON.stringify(dataPayload),
            headers: { 'Content-Type': 'application/json' }
        });

        if (res.ok) {
            miuiAlert("Berita Acara berhasil disimpan ke database!");
            window.resetFormBeritaAcara();
            window.muatHistoriBeritaAcara();
        } else {
            miuiAlert("Gagal menyimpan data ke database.");
        }
    } catch (e) {
        console.error(e);
        miuiAlert("Terjadi kesalahan koneksi saat menyimpan data.");
    }
};

// Fungsi untuk menampilkan popup detail item dengan gaya modal MIUI v5
window.tampilkanDetailItemBA = function(itemJsonStr) {
    try {
        const items = JSON.parse(decodeURIComponent(itemJsonStr));
        let daftarHtml = '';
        
        if (Array.isArray(items) && items.length > 0) {
            items.forEach((it, idx) => {
                // Mengambil data dengan fallback yang lengkap
                const kodeBrg = it.kodebarang || it.kode || '-';
                const namaBrg = it.namabarang || it.nama || it.barang || 'Item';
                const qtyBrg  = it.qtysisa ?? it.qty ?? it.jumlah ?? 1;
                const ketBrg  = it.keterangan || it.ket || '-';

                daftarHtml += `
                <div class="bg-white border border-slate-200 rounded-[12px] p-3 mb-2 shadow-sm">
                    <div class="flex items-center justify-between mb-1.5">
                        <span class="text-[12px] font-bold bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded border border-orange-100 uppercase">
                            ${idx + 1}. ${kodeBrg}
                        </span>
                        <span class="text-[12px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-100">
                            Qty Tinggalan: ${qtyBrg} Krt
                        </span>
                    </div>
                    <div class="font-bold text-slate-500 text-[11px] mb-1.5">${namaBrg}</div>
                    <div class="text-[12px] text-slate-500 bg-slate-50 p-1.5 rounded border border-slate-100 flex items-center gap-1">
                        <i class="fa-solid fa-circle-info text-orange-400"></i> Ket: ${ketBrg}
                    </div>
                </div>`;
            });
        } else {
            daftarHtml = '<div class="py-6 text-xs text-slate-400 italic text-center">Tidak ada detail item.</div>';
        }

        const existingModal = document.getElementById('miui_custom_modal');
        if (existingModal) existingModal.remove();

        const modal = document.createElement('div');
        modal.id = 'miui_custom_modal';
        modal.className = "fixed inset-0 bg-black/50 backdrop-blur-[2px] flex items-center justify-center z-[99999] px-4 animate-in fade-in duration-150";
        modal.innerHTML = `
            <div class="bg-[#f8f8f8] w-full max-w-sm rounded-[20px] shadow-2xl overflow-hidden border border-slate-200 transform scale-100 transition-all">
                <div class="bg-slate-900 text-white px-5 py-4 flex justify-between items-center">
                    <h3 class="font-bold text-xs uppercase tracking-wider flex items-center gap-2">
                        <i class="fa-solid fa-boxes-stacked text-orange-400"></i> Daftar Item Barang Tinggalan
                    </h3>
                    <button onclick="document.getElementById('miui_custom_modal').remove()" class="text-slate-400 hover:text-white text-lg font-bold">&times;</button>
                </div>
                <div class="p-3 max-h-[60vh] overflow-y-auto">
                    ${daftarHtml}
                </div>
                <div class="p-4 bg-white border-t border-slate-200">
                    <button onclick="document.getElementById('miui_custom_modal').remove()" class="w-full bg-orange-600 hover:bg-orange-700 text-white py-2.5 rounded-[12px] font-bold text-xs shadow-md transition active:scale-95">
                        Tutup
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

    } catch(e) {
        console.error("Gagal memproses detail item:", e);
    }
};

window.muatHistoriBeritaAcara = async function() {
    const container = document.getElementById('ba_containerHistori');
    const countLabel = document.getElementById('ba_historiCount');
    if (!container) return;

    // Menambahkan kelas miui-custom-scroll untuk scrollbar kustom ala MIUI v5
    container.className = "overflow-y-auto max-h-[380px] pr-1 flex flex-col gap-2 miui-custom-scroll";
    container.innerHTML = `<div class="text-center text-xs text-slate-500 py-3 italic">Memuat histori...</div>`;

    try {
        const res = await fetch(`${RTDB_URL}/berita_acara_history.json`);
        const data = await res.json();

        if (!data) {
            container.innerHTML = `<div class="text-center text-xs text-slate-500 py-3 italic">Belum ada riwayat.</div>`;
            if (countLabel) countLabel.innerText = "(0)";
            return;
        }

        // Urutkan keys berdasarkan timestamp murni (Terbaru di atas / DESC)
        const keys = Object.keys(data).sort((a, b) => {
            const timeA = data[a].timestamp || 0;
            const timeB = data[b].timestamp || 0;
            return timeB - timeA; // Urutan Menurun: Terbaru ke Terlama
        });

        if (countLabel) countLabel.innerText = `(${keys.length} Riwayat)`;

        let html = '';
        keys.forEach(key => {
            const item = data[key];
            
            // Format waktu lengkap: Hari, Tanggal Bulan Tahun, Pukul Jam:Menit
            const d = new Date(item.timestamp || Date.now());
            const tgl = d.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: false
            }).replace('.', ':');

            const jumlahItem = item.items ? item.items.length : 0;
            const itemsEncoded = encodeURIComponent(JSON.stringify(item.items || []));

            // Format driver: Ekspedisi - Driver - Nopol
            const ekspedisiStr = item.ekspedisi || '-';
            const driverStr = item.driver || '-';
            const nopolStr = item.nopol || '-';
            const gabunganDriver = `${ekspedisiStr} - ${driverStr} - ${nopolStr}`;

            html += `
            <div class="bg-orange-50 rounded-[8px] p-2.5 border border-orange-200 shadow-sm text-xs flex flex-col gap-1.5 shrink-0">
                <div class="flex items-center justify-between border-b border-slate-100 pb-1">
                    <span class="font-bold text-orange-600">📄 ${item.nosurat || '-'}</span>
                    <span class="text-[10px] text-slate-700">${tgl}</span>
                </div>
                
                <div class="flex items-center justify-between text-slate-700">
                    <div><b>Tujuan:</b> ${item.tujuan || '-'}</div>
                    <div class="cursor-pointer text-orange-600 hover:underline font-bold" onclick="tampilkanDetailItemBA('${itemsEncoded}')">
                        Item: <span class="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded">${jumlahItem} brg 🔍</span>
                    </div>
                </div>

                <div class="flex items-center justify-between pt-1 border-t border-orange-100 bg-orange-50 p-1.5 rounded">
                    <div class="text-[11px] text-slate-700 flex-1 truncate pr-2" title="${gabunganDriver}">
                        <b>Driver:</b> ${gabunganDriver}
                    </div>
                    <div class="flex gap-1 shrink-0">
                        <button onclick="window.cetakBeritaAcara2Kali('${key}')" class="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-[4px] text-[10px] font-bold shadow">Cetak</button>
                        <button onclick="window.hapusBeritaAcara('${key}')" class="bg-red-500 hover:bg-red-600 text-white px-2.5 py-1 rounded-[4px] text-[10px] font-bold shadow">Hapus</button>
                    </div>
                </div>
            </div>`;
        });

        container.innerHTML = html;
    } catch (e) {
        console.error(e);
        container.innerHTML = `<div class="text-center text-xs text-red-500 py-3">Gagal memuat histori.</div>`;
    }
};


window.hapusBeritaAcara = async function(key) {
    if (!confirm("Yakin ingin menghapus riwayat berita acara ini?")) return;
    try {
        await fetch(`${RTDB_URL}/berita_acara_history/${key}.json`, { method: 'DELETE' });
        window.muatHistoriBeritaAcara();
    } catch (e) {
        miuiAlert("Gagal menghapus data riwayat.");
    }
};

window.cetakBeritaAcara2Kali = async function(key) {
    if (!key) {
        window.miuiAlert("Key Berita Acara tidak valid!");
        return;
    }

    // Panggil modal progress universal jika ada
    if (typeof window.showCetakProgress === 'function') {
        window.showCetakProgress("Menyiapkan Dokumen Cetak (0/2)...");
    }

    try {
        // Salinan ke-1
        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengirim Salinan 1 Berita Acara (1/2)...");
        }
        await window.cetakBeritaAcara(key);
        
        // Jeda sejenak agar antrean cetak Firebase & browser stabil tidak bentrok
        await new Promise(resolve => setTimeout(resolve, 800));

        // Salinan ke-2
        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengirim Salinan 2 Berita Acara (2/2)...");
        }
        await window.cetakBeritaAcara(key);

        // Sembunyikan modal progress
        if (typeof window.hideCetakProgress === 'function') {
            window.hideCetakProgress();
        }

        window.miuiAlert("Berhasil mengirim 2 salinan Berita Acara ke antrean cetak!");

    } catch (error) {
        console.error("Gagal memproses cetak 2 salinan:", error);
        if (typeof window.hideCetakProgress === 'function') {
            window.hideCetakProgress();
        }
        window.miuiAlert("Terjadi kesalahan saat mencetak 2 salinan.");
    }
};

window.cetakBeritaAcara = async function(key) {
    try {
        const res = await fetch(`${RTDB_URL}/berita_acara_history/${key}.json`);
        const item = await res.json();

        if (!item) {
            miuiAlert("Data berita acara tidak ditemukan.");
            return;
        }

        // Format tanggal lengkap dengan hari untuk paragraf narasi
        const optionsFull = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const tanggalLengkap = new Date(item.timestamp || Date.now()).toLocaleDateString('id-ID', optionsFull);

        // Format tanggal tanpa hari (hanya tanggal, bulan, dan tahun) untuk bagian bawah
        const optionsShort = { year: 'numeric', month: 'long', day: 'numeric' };
        const tanggalCetak = new Date(item.timestamp || Date.now()).toLocaleDateString('id-ID', optionsShort);

        let totalSurat = 0;
        let totalMuat = 0;
        let totalSisa = 0;

        let rowsHtml = '';
        if (item.items && Array.isArray(item.items)) {
            item.items.forEach((it, idx) => {
                let surat = parseInt(it.qtysurat) || 0;
                let sisa = parseInt(it.qtysisa) || 0;
                let muat = surat - sisa;

                totalSurat += surat;
                totalMuat += (muat > 0 ? muat : 0);
                totalSisa += sisa;

                rowsHtml += `
                <tr>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: center; vertical-align: middle;">${idx + 1}</td>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: left; vertical-align: middle;">
                        <div style="font-weight: bold;">${it.kode || it.kodebarang || '-'}</div>
                        <div style="font-size: 10pt;">${it.namabarang || '-'}</div>
                    </td>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: center; font-weight: bold; vertical-align: middle;">${surat}</td>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: center; font-weight: bold; vertical-align: middle;">${muat > 0 ? muat : '-'}</td>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: center; font-weight: bold; vertical-align: middle;">${sisa}</td>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: left; vertical-align: middle; text-transform: uppercase;">${it.keterangan || '-'}</td>
                </tr>`;
            });
        }

        const minRows = 8;
        const currentRowsCount = item.items ? item.items.length : 0;
        if (currentRowsCount < minRows) {
            for (let i = currentRowsCount; i < minRows; i++) {
                rowsHtml += `
                <tr>
                    <td style="padding: 5px 6px; border: 1px solid #000; text-align: center; color: transparent;">${i + 1}</td>
                    <td style="padding: 5px 6px; border: 1px solid #000;">&nbsp;</td>
                    <td style="padding: 5px 6px; border: 1px solid #000;">&nbsp;</td>
                    <td style="padding: 5px 6px; border: 1px solid #000;">&nbsp;</td>
                    <td style="padding: 5px 6px; border: 1px solid #000;">&nbsp;</td>
                    <td style="padding: 5px 6px; border: 1px solid #000;">&nbsp;</td>
                </tr>`;
            }
        }

        const logoUrl = "https://raw.githubusercontent.com/komputerwh2-svg/warelogos.github.io/main/uth.png";

        const pagesHtml = `
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <title>Cetak Berita Acara - ${item.nosurat || ''}</title>
            <style>
                body {
                    margin: 0;
                    padding: 0;
                    background: #fff;
                    font-family: Arial, sans-serif;
                    font-size: 11pt;
                    color: #000;
                }
                .page {
                    width: 210mm;
                    min-height: 297mm;
                    padding: 15mm 20mm;
                    box-sizing: border-box;
                    background: #fff;
                    position: relative;
                }
                .header-container {
                    position: relative;
                    text-align: center;
                    border-bottom: 3px solid #000;
                    padding-bottom: 8px;
                    margin-bottom: 15px;
                }
                .logo-img {
                    position: absolute;
                    left: 0;
                    top: 2px;
                    width: 65px;
                    height: auto;
                }
                .company-name {
                    font-size: 16pt;
                    font-weight: bold;
                    letter-spacing: 0.5px;
                }
                .title-ba {
                    text-align: center;
                    font-size: 13pt;
                    font-weight: bold;
                    margin-bottom: 15px;
                }
                .narration {
                    margin-bottom: 12px;
                    line-height: 1.4;
                    text-align: justify;
                }
                .info-table {
                    width: 100%;
                    font-size: 11pt;
                    margin-bottom: 15px;
                    border-collapse: collapse;
                }
                .info-table td {
                    padding: 2px 0;
                    vertical-align: top;
                }
                .main-table {
                    width: 100%;
                    border-collapse: collapse;
                    margin-bottom: 15px;
                    font-size: 10.5pt;
                }
                .main-table th {
                    border: 1px solid #000;
                    background: #f2f2f2;
                    padding: 6px;
                    text-align: center;
                    font-size: 10pt;
                }
                .sign-table {
                    width: 100%;
                    text-align: center;
                    font-size: 10pt;
                    border-collapse: collapse;
                    margin-top: 40px;
                }
                @media print {
                    body { background: none; }
                    .page { padding: 10mm 15mm; margin: 0; width: initial; min-height: initial; }
                }
            </style>
        </head>
        <body>
        <div class="page">
            <!-- KOP SURAT RESMI -->
            <div class="header-container">
                <img src="${logoUrl}" alt="Logo UTH" class="logo-img">
                <div class="company-name">PT ULAM TIBA HALIM</div>
                <div style="font-size: 9.5pt; margin-top: 2px;">Jl. Candi I Blok D21, Kawasan Industri Candi - Gatot Subroto</div>
                <div style="font-size: 9.5pt;">Semarang 50148 - Indonesia</div>
                <div style="font-size: 9pt; margin-top: 1px;">Telp. (024) 7614027 (Hunting) | Fax. (024) 7614037</div>
            </div>

            <div class="title-ba">BERITA ACARA</div>

            <div class="narration">
                Bersama dengan ini kami dari <b>PT ULAM TIBA HALIM</b>, pada hari ini <b>${tanggalLengkap}</b> telah mengirimkan barang ke <b>${item.tujuan || '-'}</b> Berdasarkan Surat Jalan dan barang kiriman terdapat beberapa item produk yang tidak sesuai, dengan rincian sebagai berikut:
            </div>

            <!-- INFORMASI PENGIRIMAN -->
            <table class="info-table">
                <tr>
                    <td style="width: 160px;">Nama Expedisi</td>
                    <td style="width: 15px; text-align: center;">:</td>
                    <td><b>${item.ekspedisi || '-'}</b></td>
                </tr>
                <tr>
                    <td>Nama Driver</td>
                    <td style="text-align: center;">:</td>
                    <td><b>${item.driver || '-'}</b></td>
                </tr>
                <tr>
                    <td>No. Polisi</td>
                    <td style="text-align: center;">:</td>
                    <td><b>${item.nopol || '-'}</b></td>
                </tr>
                <tr>
                    <td>No. DO / Surat Jalan</td>
                    <td style="text-align: center;">:</td>
                    <td><b>${item.nosurat || '-'}</b></td>
                </tr>
                <tr>
                    <td>Lokasi Gudang</td>
                    <td style="text-align: center;">:</td>
                    <td><b>${item.lokasi || 'WH-2'}</b></td>
                </tr>
            </table>

            <!-- TABEL RINCIAN ITEM -->
            <table class="main-table">
                <thead>
                    <tr>
                        <th style="width: 35px;">NO</th>
                        <th>KODE/NAMA<br>BARANG</th>
                        <th style="width: 95px;">JML BARANG<br>SURAT JALAN</th>
                        <th style="width: 95px;">JML BARANG<br>YANG DIMUAT</th>
                        <th style="width: 95px;">JML BARANG<br>TINGGALAN</th>
                        <th style="width: 140px;">KETERANGAN</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    <!-- BARIS TOTAL -->
                    <tr style="font-weight: bold; background: #fafafa;">
                        <td colspan="2" style="text-align: center; border: 1px solid #000; padding: 6px;">TOTAL</td>
                        <td style="text-align: center; border: 1px solid #000; padding: 6px;">${totalSurat}</td>
                        <td style="text-align: center; border: 1px solid #000; padding: 6px;">${totalMuat > 0 ? totalMuat : '-'}</td>
                        <td style="text-align: center; border: 1px solid #000; padding: 6px;">${totalSisa}</td>
                        <td style="border: 1px solid #000; padding: 6px;"></td>
                    </tr>
                </tbody>
            </table>

            <div style="margin-bottom: 20px; font-size: 10.5pt; line-height: 1.4;">
                Demikian berita acara ini kami buat dengan sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya, Terima kasih atas perhatian dan kerjasamanya.
            </div>

            <div style="text-align: right; margin-bottom: 10px; font-size: 10.5pt;">Semarang, ${tanggalCetak}</div>

            <!-- TABEL TANDA TANGAN -->
            <table class="sign-table">
                <tr>
                    <td style="width: 25%; font-weight: bold;">Mengetahui,</td>
                    <td style="width: 25%;"></td>
                    <td style="width: 25%;"></td>
                    <td style="width: 25%;"></td>
                </tr>
                <tr>
                    <td style="padding-bottom: 3px;">Koordinator Gudang</td>
                    <td>Checker</td>
                    <td>Customer</td>
                    <td>Driver</td>
                </tr>
                <tr>
                    <td colspan="4" style="height: 70px;"></td>
                </tr>
                <tr>
                    <td style="font-weight: bold; text-decoration: underline;">ANTONIUS H.</td>
                    <td>( .................................... )</td>
                    <td>( .................................... )</td>
                    <td style="font-weight: bold; text-transform: uppercase;">${item.driver || '( .................................... )'}</td>
                </tr>
            </table>
        </div>
        <script>
            window.onload = function() {
                setTimeout(function() {
                    window.print();
                }, 500);
            };
        </script>
        </body>
        </html>`;

        const safeKeyName = `Cetak_BA_${(item.nosurat || 'DOC').replace(/[^a-zA-Z0-9]/g, '_')}_${Date.now()}`;

        if (typeof window.showCetakProgress === 'function') {
            window.showCetakProgress("Mengirim Dokumen Cetak Berita Acara...");
        }

        //const win = window.open("", "_blank");
        //win.document.write(pagesHtml);
        //win.document.close();

        await fetch(`${RTDB_URL}/print_jobs/${safeKeyName}.json`, {
            method: 'PUT',
            body: JSON.stringify({
                judul: `Cetak Berita Acara - ${item.nosurat}`,
                html: pagesHtml,
                status: 'PENDING',
                timestamp: Date.now()
            }),
            headers: { 'Content-Type': 'application/json' }
        });

        miuiAlert("Dokumen Berita Acara berhasil dikirim ke antrean cetak!");
    } catch (e) {
        console.error(e);
        miuiAlert("Gagal memproses cetak Berita Acara.");
    }
};


// Variabel Pilihan Forklift Aktif
let selectedForklift = "TOYOTA";
let cacheDataSolar = { TOYOTA: [], NISSAN: [] };

// --- BUKA MODAL SOLAR ---
window.bukaModalSolar = function() {
    const modal = document.getElementById("modalFormSolar");
    if (modal) modal.classList.remove("hidden");

    // Set default tanggal hari ini
    const todayStr = new Date().toISOString().split("T")[0];
    document.getElementById("solarTanggalIsi").value = todayStr;
    document.getElementById("solarQtyIsi").value = "1";
    document.getElementById("solarJamKerja").value = "";

    pilihForkliftSolar("TOYOTA");
    loadDataRealtimeSolar();
};

// --- PILIH FORKLIFT (TOYOTA / NISSAN) ---
window.pilihForkliftSolar = function(jenis) {
    selectedForklift = jenis;
    const btnToyota = document.getElementById("btnForkliftToyota");
    const btnNissan = document.getElementById("btnForkliftNissan");

    if (jenis === "TOYOTA") {
        btnToyota.className = "py-2 text-xs font-black rounded border transition shadow-sm bg-gradient-to-b from-amber-500 to-orange-600 text-white border-orange-400 flex items-center justify-center gap-1.5";
        btnNissan.className = "py-2 text-xs font-black rounded border transition shadow-sm bg-white text-slate-700 border-slate-400 hover:bg-slate-100 flex items-center justify-center gap-1.5";
    } else {
        btnNissan.className = "py-2 text-xs font-black rounded border transition shadow-sm bg-gradient-to-b from-amber-500 to-orange-600 text-white border-orange-400 flex items-center justify-center gap-1.5";
        btnToyota.className = "py-2 text-xs font-black rounded border transition shadow-sm bg-white text-slate-700 border-slate-400 hover:bg-slate-100 flex items-center justify-center gap-1.5";
    }

    hitungEstimasiPemakaian();
};

// --- SIMPAN DATA SOLAR KE FIREBASE (ID BERBASIS TANGGAL & WAKTU) ---
window.simpanDataSolar = function() {
    const tanggal = document.getElementById("solarTanggalIsi").value;
    const qty = parseInt(document.getElementById("solarQtyIsi").value) || 1;
    const jamKerja = parseFloat(document.getElementById("solarJamKerja").value);

    if (!tanggal) {
        miuiAlert("Tanggal pengisian solar wajib diisi!");
        return;
    }
    if (isNaN(jamKerja) || jamKerja <= 0) {
        miuiAlert("Masukkan nilai Jam Kerja / Hour Meter (HM) dengan benar!");
        return;
    }

    // Ambil record terakhir untuk hitung selisih pemakaian HM
    const listHistorical = cacheDataSolar[selectedForklift] || [];
    let pakaiHm = 0;
    if (listHistorical.length > 0) {
        const hmTerakhir = parseFloat(listHistorical[0].jamKerja || 0);
        if (jamKerja > hmTerakhir) {
            pakaiHm = parseFloat((jamKerja - hmTerakhir).toFixed(1));
        }
    }

    const now = new Date();
    const timestamp = now.getTime();
    
    // Format ID unik berbasis tanggal dan waktu: YYYY-MM-DD_HH-mm-ss-ms
    const jam = String(now.getHours()).padStart(2, '0');
    const menit = String(now.getMinutes()).padStart(2, '0');
    const detik = String(now.getSeconds()).padStart(2, '0');
    const idTanggalWaktu = `${tanggal}_${jam}-${menit}-${detik}_${timestamp}`;

    const payload = {
        forklift: selectedForklift,
        tanggal: tanggal,
        qty: qty,
        jamKerja: jamKerja,
        pakaiHm: pakaiHm,
        timestamp: timestamp
    };

    firebase.database().ref(`data_solar/${selectedForklift}/${idTanggalWaktu}`).set(payload)
        .then(() => {
            miuiAlert(`Data Pengisian Solar ${selectedForklift} Berhasil Disimpan!`);
            document.getElementById("solarJamKerja").value = "";
        })
        .catch(error => {
            miuiAlert("Gagal menyimpan data: " + error.message);
        });
};

// --- LOAD DATA REALTIME FIREBASE ---
function loadDataRealtimeSolar() {
    firebase.database().ref("data_solar").on("value", snapshot => {
        const data = snapshot.val() || {};
        cacheDataSolar = { TOYOTA: [], NISSAN: [] };

        if (data.TOYOTA) {
            Object.keys(data.TOYOTA).forEach(key => {
                cacheDataSolar.TOYOTA.push({ key, ...data.TOYOTA[key] });
            });
            cacheDataSolar.TOYOTA.sort((a, b) => b.timestamp - a.timestamp);
        }

        if (data.NISSAN) {
            Object.keys(data.NISSAN).forEach(key => {
                cacheDataSolar.NISSAN.push({ key, ...data.NISSAN[key] });
            });
            cacheDataSolar.NISSAN.sort((a, b) => b.timestamp - a.timestamp);
        }

        renderHistoriSolar("TOYOTA");
        renderHistoriSolar("NISSAN");
        hitungEstimasiPemakaian();
    });
}

// --- RENDER TABEL HISTORI SISI KIRI (NISSAN) & KANAN (TOYOTA) ---
function renderHistoriSolar(jenis) {
    const container = document.getElementById(jenis === "NISSAN" ? "containerHistoriNissan" : "containerHistoriToyota");
    const countBadge = document.getElementById(jenis === "NISSAN" ? "countHistoriNissan" : "countHistoriToyota");
    const avgBadge = document.getElementById(jenis === "NISSAN" ? "avgNissanLabel" : "avgToyotaLabel");

    if (!container) return;
    const list = cacheDataSolar[jenis] || [];

    countBadge.innerText = `(${list.length} DATA)`;

    if (list.length === 0) {
        container.innerHTML = `<div class="text-center text-[10px] text-slate-400 py-6 italic">Belum ada riwayat ${jenis}</div>`;
        avgBadge.innerText = `RATA-RATA: - H`;
        return;
    }

    // Hitung Rata-rata Pemakaian HM
    let totalPakai = 0;
    let countPakai = 0;
    let html = "";

    list.forEach(item => {
        if (item.pakaiHm > 0) {
            totalPakai += item.pakaiHm;
            countPakai++;
        }

        // Format tanggal ke DD-MM-YYYY
        let tglFmt = item.tanggal;
        if (item.tanggal && item.tanggal.includes("-")) {
            const p = item.tanggal.split("-");
            tglFmt = `${p[2]}-${p[1]}-${p[0]}`;
        }

        html += `
            <div class="bg-white border border-slate-200 rounded-lg p-2.5 shadow-xs flex flex-col gap-1 text-xs hover:border-orange-300 transition">
                <div class="flex justify-between items-center">
                    <span class="font-black text-slate-800"><i class="fa-regular fa-calendar-days text-orange-500 mr-1"></i>${tglFmt}</span>
                    <span class="bg-slate-100 text-slate-700 font-bold px-1.5 py-0.5 rounded text-[10px]">QTY: ${item.qty || 1}</span>
                </div>
                <div class="flex justify-between items-center text-[11px] pt-1 border-t border-slate-100">
                    <span class="text-slate-600">Jam Kerja: <b class="text-slate-900">${item.jamKerja}</b></span>
                    <span class="font-black ${item.pakaiHm > 0 ? 'text-emerald-600' : 'text-slate-400'}">
                        Pemakaian: ${item.pakaiHm > 0 ? item.pakaiHm : '-'}
                    </span>
                    <button onclick="hapusDataSolar('${jenis}', '${item.key}')" class="text-red-400 hover:text-red-600 ml-1" title="Hapus"><i class="fa-solid fa-trash text-[10px]"></i></button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;

    const avg = countPakai > 0 ? (totalPakai / countPakai).toFixed(1) : "-";
    avgBadge.innerText = `RATA-RATA: ${avg} H`;
}

// --- HITUNG ESTIMASI PEMAKAIAN SECARA REALTIME SAAT TYPING ---
document.getElementById("solarJamKerja")?.addEventListener("input", hitungEstimasiPemakaian);

function hitungEstimasiPemakaian() {
    const valHm = parseFloat(document.getElementById("solarJamKerja").value);
    const lblTerakhir = document.getElementById("lblHmTerakhir");
    const lblPakai = document.getElementById("lblEstimasiPakai");

    const list = cacheDataSolar[selectedForklift] || [];

    if (list.length > 0) {
        const hmTerakhir = parseFloat(list[0].jamKerja || 0);
        lblTerakhir.innerText = `${hmTerakhir}`;

        if (!isNaN(valHm) && valHm > hmTerakhir) {
            const selisih = (valHm - hmTerakhir).toFixed(1);
            lblPakai.innerText = `${selisih}`;
        } else {
            lblPakai.innerText = `0`;
        }
    } else {
        lblTerakhir.innerText = "Belum ada data";
        lblPakai.innerText = `0`;
    }
}

// --- HAPUS DATA SOLAR (MENGGUNAKAN MIUICONFIRM) ---
window.hapusDataSolar = function(jenis, key) {
    miuiConfirm(`Apakah Anda yakin ingin menghapus catatan solar ${jenis} ini?`, () => {
        firebase.database().ref(`data_solar/${jenis}/${key}`).remove()
            .then(() => miuiAlert("Catatan berhasil dihapus!"))
            .catch(err => miuiAlert("Gagal menghapus: " + err.message));
    });
};

window.resetFormSolar = function() {
    document.getElementById("solarJamKerja").value = "";
    tutupModal("modalFormSolar");
};


// ==========================================
// MODAL & CETAK LAPORAN SOLAR FORKLIFT
// ==========================================

function ekstrakDataRiwayatSolarDariDOM(containerId, jenisUnit) {
    const container = document.getElementById(containerId);
    if (!container) return [];

    const hasil = [];
    // Ambil tiap kartu riwayat di dalam containerHistoriNissan / containerHistoriToyota
    Array.from(container.children).forEach((card) => {
        const teks = (card.innerText || '').trim();
        if (!teks || /memuat riwayat|belum ada/i.test(teks)) return;

        // Pola tanggal DD-MM-YYYY atau DD/MM/YYYY
        const mTgl = teks.match(/(\d{2})[-\/](\d{2})[-\/](\d{4})/);
        const mQty = teks.match(/QTY\s*:\s*([0-9]+(?:\.[0-9]+)?)/i);
        const mHm = teks.match(/Jam\s*Kerja\s*:\s*([0-9]+(?:\.[0-9]+)?)/i);
        const mPakai = teks.match(/Pemakaian\s*:\s*([0-9]+(?:\.[0-9]+)?)/i);

        if (mTgl) {
            const tglYmd = `${mTgl[3]}-${mTgl[2]}-${mTgl[1]}`;
            const tglDmy = `${mTgl[1]}-${mTgl[2]}-${mTgl[3]}`;
            hasil.push({
                unit: jenisUnit,
                tanggalYmd: tglYmd,
                tanggalDmy: tglDmy,
                qty: mQty ? parseFloat(mQty[1]) : 1,
                hm: mHm ? parseFloat(mHm[1]) : 0,
                pemakaian: mPakai ? parseFloat(mPakai[1]) : 0
            });
        }
    });

    return hasil;
}

function ambilSemuaDataSolarTerstruktur() {
    // Jika Anda menyimpan cache global (misal window.cacheSolarNissan / window.cacheSolarToyota),
    // kode tetap kompatibel dan otomatis fallback membaca dari panel riwayat yang aktif.
    const nissan = Array.isArray(window.cacheSolarNissan) && window.cacheSolarNissan.length
        ? window.cacheSolarNissan
        : ekstrakDataRiwayatSolarDariDOM('containerHistoriNissan', 'NISSAN');

    const toyota = Array.isArray(window.cacheSolarToyota) && window.cacheSolarToyota.length
        ? window.cacheSolarToyota
        : ekstrakDataRiwayatSolarDariDOM('containerHistoriToyota', 'TOYOTA');

    return { nissan, toyota };
}

window.bukaModalLaporanSolar = function() {
    const modal = document.getElementById('modalLaporanSolar');
    if (!modal) return;

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    const elBulan = document.getElementById('lapSolarBulan');
    const elTahun = document.getElementById('lapSolarTahun');
    const elDari = document.getElementById('lapSolarTglDari');
    const elSampai = document.getElementById('lapSolarTglSampai');

    if (elBulan && !elBulan.value) elBulan.value = `${yyyy}-${mm}`;
    if (elTahun && !elTahun.value) elTahun.value = `${yyyy}`;
    if (elDari && !elDari.value) elDari.value = `${yyyy}-${mm}-01`;
    if (elSampai && !elSampai.value) elSampai.value = `${yyyy}-${mm}-${dd}`;

    ubahModePeriodeLaporanSolar();
    modal.classList.remove('hidden');
};

window.ubahModePeriodeLaporanSolar = function() {
    const mode = document.getElementById('lapSolarModePeriode')?.value || 'BULAN';
    document.getElementById('wrapLapSolarBulan')?.classList.toggle('hidden', mode !== 'BULAN');
    document.getElementById('wrapLapSolarTahun')?.classList.toggle('hidden', mode !== 'TAHUN');
    document.getElementById('wrapLapSolarTanggal')?.classList.toggle('hidden', mode !== 'TANGGAL');
    renderPreviewLaporanSolar();
};

function filterDataSolarSesuaiPeriode(list) {
    const mode = document.getElementById('lapSolarModePeriode')?.value || 'BULAN';
    const valBulan = document.getElementById('lapSolarBulan')?.value || '';
    const valTahun = (document.getElementById('lapSolarTahun')?.value || '').trim();
    const valDari = document.getElementById('lapSolarTglDari')?.value || '';
    const valSampai = document.getElementById('lapSolarTglSampai')?.value || '';

    return (list || [])
        .filter((item) => {
            const tgl = item.tanggalYmd || '';
            if (!tgl) return false;
            if (mode === 'BULAN' && valBulan) return tgl.startsWith(valBulan);
            if (mode === 'TAHUN' && valTahun) return tgl.startsWith(valTahun);
            if (mode === 'TANGGAL') {
                if (valDari && tgl < valDari) return false;
                if (valSampai && tgl > valSampai) return false;
                return true;
            }
            return true; // SEMUA
        })
        .sort((a, b) => (a.tanggalYmd || '').localeCompare(b.tanggalYmd || ''));
}

function getLabelPeriodeLaporanSolar() {
    const mode = document.getElementById('lapSolarModePeriode')?.value || 'BULAN';
    if (mode === 'BULAN') {
        const val = document.getElementById('lapSolarBulan')?.value || '';
        if (!val) return 'Semua Bulan';
        const [y, m] = val.split('-');
        const namaBulan = ['JANUARI','FEBRUARI','MARET','APRIL','MEI','JUNI','JULI','AGUSTUS','SEPTEMBER','OKTOBER','NOVEMBER','DESEMBER'][Number(m) - 1] || m;
        return `PERIODE BULAN ${namaBulan} ${y}`;
    }
    if (mode === 'TAHUN') {
        const val = document.getElementById('lapSolarTahun')?.value || '';
        return `PERIODE TAHUN ${val}`;
    }
    if (mode === 'TANGGAL') {
        const dari = (document.getElementById('lapSolarTglDari')?.value || '').split('-').reverse().join('/');
        const sampai = (document.getElementById('lapSolarTglSampai')?.value || '').split('-').reverse().join('/');
        return `PERIODE ${dari || '-'} S/D ${sampai || '-'}`;
    }
    return 'SEMUA PERIODE';
}

function renderBarisTabelLaporanSolar(tbodyId, dataList) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return { totalQty: 0, totalPakai: 0 };

    if (!dataList.length) {
        tbody.innerHTML = `<tr><td colspan="5" class="p-3 text-center text-slate-400 italic">Tidak ada data pengisian solar pada periode ini.</td></tr>`;
        return { totalQty: 0, totalPakai: 0 };
    }

    let totalQty = 0;
    let totalPakai = 0;

    const rowsHtml = dataList.map((item, idx) => {
        const qty = Number(item.qty) || 0;
        const hm = Number(item.hm) || 0;
        const pakai = Number(item.pemakaian) || 0;
        totalQty += qty;
        totalPakai += pakai;

        return `
            <tr class="border-b hover:bg-slate-50">
                <td class="p-2 border text-center font-bold text-slate-600">${idx + 1}</td>
                <td class="p-2 border text-center font-semibold text-slate-800">${item.tanggalDmy}</td>
                <td class="p-2 border text-center font-bold text-slate-800">${qty}</td>
                <td class="p-2 border text-right font-bold text-slate-800">${hm.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
                <td class="p-2 border text-right font-black text-orange-700">${pakai.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</td>
            </tr>
        `;
    }).join('');

    const avgPakai = dataList.length ? (totalPakai / dataList.length) : 0;

    tbody.innerHTML = rowsHtml + `
        <tr class="bg-slate-100 font-black text-slate-800">
            <td colspan="2" class="p-2 border text-right uppercase">Total / Rata-rata:</td>
            <td class="p-2 border text-center text-orange-700">${totalQty} Jerigen</td>
            <td class="p-2 border text-right text-slate-500">-</td>
            <td class="p-2 border text-right text-blue-700">${totalPakai.toFixed(1)} Jam (Avg: ${avgPakai.toFixed(1)})</td>
        </tr>
    `;

    return { totalQty, totalPakai };
}

window.renderPreviewLaporanSolar = function() {
    const unit = document.getElementById('lapSolarUnit')?.value || 'ALL';
    const { nissan, toyota } = ambilSemuaDataSolarTerstruktur();

    const dataNissan = filterDataSolarSesuaiPeriode(nissan);
    const dataToyota = filterDataSolarSesuaiPeriode(toyota);

    const tampilNissan = (unit === 'ALL' || unit === 'NISSAN');
    const tampilToyota = (unit === 'ALL' || unit === 'TOYOTA');

    document.getElementById('boxPreviewNissan')?.classList.toggle('hidden', !tampilNissan);
    document.getElementById('boxPreviewToyota')?.classList.toggle('hidden', !tampilToyota);

    document.getElementById('badgePreviewNissan').textContent = `${dataNissan.length} Data`;
    document.getElementById('badgePreviewToyota').textContent = `${dataToyota.length} Data`;

    const sumN = tampilNissan ? renderBarisTabelLaporanSolar('tbodyLaporanNissan', dataNissan) : { totalQty: 0, totalPakai: 0 };
    const sumT = tampilToyota ? renderBarisTabelLaporanSolar('tbodyLaporanToyota', dataToyota) : { totalQty: 0, totalPakai: 0 };

    const totalTransaksi = (tampilNissan ? dataNissan.length : 0) + (tampilToyota ? dataToyota.length : 0);
    const totalQty = sumN.totalQty + sumT.totalQty;
    const totalPakai = sumN.totalPakai + sumT.totalPakai;
    const avgAll = totalTransaksi > 0 ? (totalPakai / totalTransaksi) : 0;

    document.getElementById('lapSolarSumTransaksi').textContent = `${totalTransaksi} Kali`;
    document.getElementById('lapSolarSumQty').textContent = `${totalQty} Jerigen`;
    document.getElementById('lapSolarSumPakai').textContent = `${totalPakai.toFixed(1)} Jam`;
    document.getElementById('lapSolarAvgPakai').textContent = `${avgAll.toFixed(1)} Jam/Isi`;
};

window.cetakLaporanSolarSekarang = function() {
    const unit = document.getElementById('lapSolarUnit')?.value || 'ALL';
    const labelPeriode = getLabelPeriodeLaporanSolar();
    const { nissan, toyota } = ambilSemuaDataSolarTerstruktur();

    const dataNissan = filterDataSolarSesuaiPeriode(nissan);
    const dataToyota = filterDataSolarSesuaiPeriode(toyota);

    const tampilNissan = (unit === 'ALL' || unit === 'NISSAN');
    const tampilToyota = (unit === 'ALL' || unit === 'TOYOTA');

    const hitungStatUnit = (list) => {
        let qty = 0;
        let pakai = 0;
        (list || []).forEach((it) => {
            qty += Number(it.qty) || 0;
            pakai += Number(it.pemakaian) || 0;
        });
        return { count: (list || []).length, qty, pakai };
    };

    const stN = tampilNissan ? hitungStatUnit(dataNissan) : { count: 0, qty: 0, pakai: 0 };
    const stT = tampilToyota ? hitungStatUnit(dataToyota) : { count: 0, qty: 0, pakai: 0 };

    const totalTransaksi = stN.count + stT.count;
    const totalQty = stN.qty + stT.qty;
    const totalPakai = stN.pakai + stT.pakai;
    const avgPakai = totalTransaksi > 0 ? (totalPakai / totalTransaksi) : 0;

    const buatTabelPrint = (judul, list) => {
        if (!list.length) {
            return `
                <div class="section">
                    <h4>${judul}</h4>
                    <table>
                        <thead>
                            <tr>
                                <th style="width:36px;">No</th>
                                <th>Tanggal Isi</th>
                                <th>Qty (Jerigen)</th>
                                <th>Jam Kerja (HM)</th>
                                <th>Pemakaian (Jam)</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td colspan="5" style="text-align:center;font-style:italic;color:#666;">Tidak ada data pada periode ini.</td></tr>
                        </tbody>
                    </table>
                </div>
            `;
        }

        let tQty = 0;
        let tPakai = 0;
        const rows = list.map((it, i) => {
            tQty += Number(it.qty) || 0;
            tPakai += Number(it.pemakaian) || 0;
            return `
                <tr>
                    <td style="text-align:center;">${i + 1}</td>
                    <td style="text-align:center;">${it.tanggalDmy}</td>
                    <td style="text-align:center;">${it.qty}</td>
                    <td style="text-align:center;">${Number(it.hm).toFixed(1)}</td>
                    <td style="text-align:center;font-weight:bold;">${Number(it.pemakaian).toFixed(1)}</td>
                </tr>
            `;
        }).join('');

        const avg = (tPakai / list.length).toFixed(1);

        return `
            <div class="section">
                <h4>${judul} (${list.length} Kali Pengisian)</h4>
                <table>
                    <thead>
                        <tr>
                            <th style="width:36px;">No</th>
                            <th>Tanggal Isi</th>
                            <th>Qty (Jerigen)</th>
                            <th>Jam Kerja (HM)</th>
                            <th>Pemakaian (Jam)</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                        <tr class="total-row">
                            <td colspan="2" style="text-align:right;">TOTAL / RATA-RATA</td>
                            <td style="text-align:center;">${tQty} Jerigen</td>
                            <td style="text-align:center;">-</td>
                            <td style="text-align:center;">${tPakai.toFixed(1)} Jam (Rata-Rata: ${avg})</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    };

    const tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) return;

    win.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <title>Laporan Solar Forklift - ${labelPeriode}</title>
            <style>
                @page { size: A4 portrait; margin: 14mm; }
                body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; margin: 0; }
                .header { text-align: center; border-bottom: 2px solid #222; padding-bottom: 8px; margin-bottom: 14px; }
                .header h2 { margin: 0; font-size: 15px; letter-spacing: 0.5px; }
                .header p { margin: 3px 0 0; font-size: 11px; font-weight: bold; color: #444; }
                .section { margin-bottom: 14px; }
                .section h4 { margin: 0 0 6px; font-size: 12px; background: #f1f5f9; padding: 5px 8px; border-left: 4px solid #f97316; }
                table { width: 100%; border-collapse: collapse; }
                th, td { border: 1px solid #444; padding: 5px 7px; }
                th { background: #e2e8f0; font-size: 10px; text-transform: uppercase; }
                .total-row td { background: #f8fafc; font-weight: bold; }
                .footer-wrapper { margin-top: 16px; page-break-inside: avoid; }
                .summary-grid { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 16px; }
                .summary-box { flex: 1; border: 1px solid #94a3b8; border-radius: 6px; padding: 6px 8px; background: #f8fafc; }
                .summary-label { font-size: 9px; font-weight: bold; text-transform: uppercase; color: #475569; }
                .summary-val { font-size: 12px; font-weight: bold; color: #0f172a; margin-top: 2px; }
                .summary-val.orange { color: #c2410c; }
                .summary-val.blue { color: #1d4ed8; }
                .summary-val.green { color: #047857; }
                .tgl-cetak-bar { text-align: right; margin-bottom: 10px; padding-right: 18px; font-size: 11px; }
                .ttd-grid { display: flex; justify-content: space-between; align-items: flex-start; text-align: center; gap: 16px; }
                .ttd-col { flex: 1; }
                .ttd-label { font-weight: normal; }
                .ttd-space { height: 52px; }
                .ttd-nama { font-weight: bold; }
            </style>
        </head>
        <body>
            <div class="header">
                <h2>LAPORAN PEMAKAIAN SOLAR FORKLIFT (WH-2)</h2>
                <p>${labelPeriode}</p>
            </div>
            ${tampilNissan ? buatTabelPrint('FORKLIFT NISSAN', dataNissan) : ''}
            ${tampilToyota ? buatTabelPrint('FORKLIFT TOYOTA', dataToyota) : ''}
            <div class="footer-wrapper">
                <div class="summary-grid">
                    <div class="summary-box">
                        <div class="summary-label">Total Transaksi</div>
                        <div class="summary-val">${totalTransaksi} Kali</div>
                    </div>
                    <div class="summary-box">
                        <div class="summary-label">Total Isi Solar</div>
                        <div class="summary-val orange">${totalQty} Jerigen</div>
                    </div>
                    <div class="summary-box">
                        <div class="summary-label">Total Jam Kerja</div>
                        <div class="summary-val blue">${totalPakai.toFixed(1)} Jam</div>
                    </div>
                    <div class="summary-box">
                        <div class="summary-label">Rata-Rata Pemakaian</div>
                        <div class="summary-val green">${avgPakai.toFixed(1)} Jam/Isi</div>
                    </div>
                </div>
                <div class="tgl-cetak-bar">Semarang, ${tglCetak}</div>
                <div class="ttd-grid">
                    <div class="ttd-col">
                        <div class="ttd-label">Dibuat Oleh,</div>
                        <div class="ttd-space"></div>
                        <div class="ttd-nama">( Admin WH-2 )</div>
                    </div>
                    <div class="ttd-col">
                        <div class="ttd-label">PIC Teknik,</div>
                        <div class="ttd-space"></div>
                        <div class="ttd-nama">( .............................. )</div>
                    </div>
                    <div class="ttd-col">
                        <div class="ttd-label">Mengetahui,</div>
                        <div class="ttd-space"></div>
                        <div class="ttd-nama">( Kepala Gudang )</div>
                    </div>
                </div>
            </div>
            <script>
                function tutupJendelaCetak() {
                    try { window.close(); } catch (e) {}
                }
                window.onafterprint = tutupJendelaCetak;
                window.onload = function() {
                    window.focus();
                    window.print();
                    setTimeout(tutupJendelaCetak, 400);
                };
            <\/script>
        </body>
        </html>
    `);
    win.document.close();
};





// Helper Global Modal Progress Cetak (Hanya mengatur tampilan visual, tidak menghentikan proses latar belakang)
let waktuTutupProgressCetak = 0;
let pesanProgressCetakTerkunci = '';
const COOLDOWN_TUTUP_PROGRESS_MS = 2500;

window.showCetakProgress = function (pesan = 'Memproses Cetak...') {
    const teksPesan = String(pesan || 'Memproses Cetak...');
    const selisihWaktu = Date.now() - waktuTutupProgressCetak;

    // Hanya menahan tampilan visual agar modal tidak nongol ulang saat ditutup user
    if (waktuTutupProgressCetak > 0 && selisihWaktu < COOLDOWN_TUTUP_PROGRESS_MS) {
        return;
    }

    if (pesanProgressCetakTerkunci && teksPesan === pesanProgressCetakTerkunci && selisihWaktu < 15000) {
        return;
    }

    pesanProgressCetakTerkunci = '';
    const modal = document.getElementById('modal-progress-cetak');
    const textEl = document.getElementById('text-progress-cetak');
    if (textEl) textEl.innerText = teksPesan;
    if (modal) modal.style.display = 'flex';
};

window.hideCetakProgress = function () {
    const modal = document.getElementById('modal-progress-cetak');
    if (modal) modal.style.display = 'none';
};

window.tutupModalProgressCetak = function () {
    waktuTutupProgressCetak = Date.now();
    const textEl = document.getElementById('text-progress-cetak');
    pesanProgressCetakTerkunci = String(textEl?.innerText || '').trim();

    const modal = document.getElementById('modal-progress-cetak');
    if (modal) {
        modal.style.display = 'none';
    }
};

// --- LOGIKA PEMANTAUAN ANTREAN CETAK TERPADU (MODAL MIUI V5) ---
const printJobsRef = ref(dbPrinter, 'print_jobs');
let printTimeout = null;
let countdownInterval = null;

onValue(printJobsRef, (snapshot) => {
    const data = snapshot.val();
    const jobCount = data ? Object.keys(data).length : 0;
    
    console.log("Jumlah antrian cetak di Firebase:", jobCount);

    if (jobCount > 0) {
        let timeLeft = 10;

        // Panggil modal progress universal di tengah layar
        if (window.showCetakProgress) {
            window.showCetakProgress(`Sedang memproses ${jobCount} dokumen (${timeLeft}s)...`);
        }

        if (printTimeout) clearTimeout(printTimeout);
        if (countdownInterval) clearInterval(countdownInterval);

        // Hitung mundur waktu proses
        countdownInterval = setInterval(() => {
            timeLeft--;
            if (timeLeft > 0) {
                const textEl = document.getElementById('text-progress-cetak');
                if (textEl) {
                    textEl.innerText = `Sedang memproses ${jobCount} dokumen (${timeLeft}s)...`;
                }
            } else {
                clearInterval(countdownInterval);
            }
        }, 1000);

        // Timeout jika antrean macet lebih dari 10 detik
        printTimeout = setTimeout(() => {
            clearInterval(countdownInterval);
            const textEl = document.getElementById('text-progress-cetak');
            if (textEl) {
                textEl.innerText = "Antrian cetak mengalami masalah!";
                textEl.style.color = "#dc2626"; // Merah tanda error
            }
            setTimeout(() => {
                if (window.hideCetakProgress) window.hideCetakProgress();
                if (textEl) textEl.style.color = "#333";
            }, 3000);
        }, 10000); 

    } else {
        // Jika antrean kosong, sembunyikan modal progress dengan mulus
        if (printTimeout) clearTimeout(printTimeout);
        if (countdownInterval) clearInterval(countdownInterval);
        
        if (window.hideCetakProgress) {
            window.hideCetakProgress();
        }
        
        const textEl = document.getElementById('text-progress-cetak');
        if (textEl) textEl.style.color = "#333";
    }
});


// Fungsi Kontrol Modal Printer
window.bukaModalPrinter = function() {
    console.log("Membuka modal kontrol printer...");
    const modal = document.getElementById('modal-kontrol-printer');
    if (modal) {
        // Hapus kelas hidden jika ada dari Tailwind
        modal.classList.remove('hidden');
        // Paksa tampil menggunakan display flex secara inline
        modal.style.setProperty('display', 'flex', 'important');
        muatDataPrintJobs();
    } else {
        console.log("Elemen modal-kontrol-printer tidak ditemukan di HTML!");
    }
};

window.tutupModalPrinter = function() {
    const modal = document.getElementById('modal-kontrol-printer');
    if (modal) {
        modal.style.setProperty('display', 'none', 'important');
        modal.classList.add('hidden');
    }
};

window.muatDataPrintJobs = function() {
    const tbody = document.getElementById('tbody-print-jobs');
    if (!tbody) return;
    
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-6 text-slate-400">Mengambil data...</td></tr>`;

    const dbRef = firebase.database().ref('print_jobs');
    dbRef.once('value', (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            tbody.innerHTML = `<tr><td colspan="4" class="text-center py-6 text-slate-400">Tidak ada antrean.</td></tr>`;
            return;
        }

        let html = '';
        const now = Date.now();

        Object.entries(data).forEach(([jobId, job]) => {
            // Logika Deteksi Masalah (Jika lebih dari 15 detik masih ada di Firebase)
            const isTooOld = (now - job.timestamp) > 15000; 
            const status = isTooOld ? 'GAGAL' : 'PENDING';
            const badgeColor = isTooOld ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800';

            html += `<tr class="border-b hover:bg-slate-50">
                <td class="py-2.5 px-3 font-medium text-slate-700">${job.waktu_teks}</td>
                <td class="py-2.5 px-3 text-slate-800 font-semibold">
                    <span class="bg-blue-50 text-blue-600 px-2 py-1 rounded border border-blue-100 inline-block">${job.judul}</span>
                </td>
                <td class="py-2.5 px-3 text-center">
                    <span class="px-2 py-1 rounded-full text-[10px] font-bold ${badgeColor}">${status}</span>
                </td>
                <td class="py-2.5 px-3 text-center whitespace-nowrap">
                    <button onclick="cetakUlangJob('${jobId}')" class="bg-blue-500 hover:bg-white text-white px-2.5 py-1 rounded text-[11px] font-bold mr-1 transition"><i class="fa-solid fa-print"></i></button>
                    <button onclick="hapusJobPrinter('${jobId}')" class="bg-red-500 hover:bg-white text-white px-2.5 py-1 rounded text-[11px] font-bold transition"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>`;
        });
        tbody.innerHTML = html;
    });
};

window.cetakUlangJob = function(jobId) {
    if (!confirm(`Jalankan ulang / cetak ulang tugas ${jobId}?`)) return;
    firebase.database().ref(`print_jobs/${jobId}`).update({
        status: 'PENDING',
        updated_at: new Date().toISOString()
    }).then(() => {
        miuiAlert('Perintah cetak ulang dikirim!');
        muatDataPrintJobs();
    }).catch(err => miuiAlert('Gagal: ' + err.message));
};

window.hapusJobPrinter = function(jobId) {
    if (!confirm(`Hapus permanen tugas ${jobId} dari antrean?`)) return;
    firebase.database().ref(`print_jobs/${jobId}`).remove().then(() => {
        muatDataPrintJobs();
    }).catch(err => miuiAlert('Gagal menghapus: ' + err.message));
};

window.muatDataPrintJobs = muatDataPrintJobs;

// Pantau Status Listener & Jumlah Antrean untuk Menu Utama Printer
function initStatusMenuPrinter() {
    const dotEl = document.getElementById('menu-dot-listener');
    const badgeEl = document.getElementById('menu-badge-count');
    
    if (!dotEl || !badgeEl) return;

    // 1. Pantau Status Listener (Python) - 2 Indikator: Hijau (Aktif) / Abu-abu (Mati)
    firebase.database().ref('status_printer/wh_2').on('value', (snapshot) => {
        const data = snapshot.val();
        // Cek apakah data ada dan timestamp-nya di bawah 30 detik yang lalu
        if (data && data.timestamp && (Date.now() - data.timestamp < 30000)) {
            dotEl.className = "w-2.5 h-2.5 rounded-full bg-green-500 shadow-sm shadow-green-500/50";
            dotEl.title = "Python Listener: Aktif & Terhubung";
        } else {
            dotEl.className = "w-2.5 h-2.5 rounded-full bg-gray-400";
            dotEl.title = "Python Listener: Belum Aktif / Mati";
        }
    });

    // 2. Pantau Jumlah Antrean Cetak di Firebase
    firebase.database().ref('print_jobs').on('value', (snapshot) => {
        const data = snapshot.val();
        const count = data ? Object.keys(data).length : 0;
        
        badgeEl.innerText = count;
        badgeEl.classList.remove('hidden');
    });
}

// Panggil saat dokumen dimuat
document.addEventListener("DOMContentLoaded", () => {
    initStatusMenuPrinter();
});