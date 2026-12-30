(function () {
    "use strict";

    var STORAGE_KEY = "marimas_wms_report_rows_v1";
    var WMS_RTDB_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/stok_cache.json";
    var wmsRows = [];
    var selectedSlotKey = null;
    var toastTimer = null;
    var MASTER_BARANG_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/master_barang.json";
    var penyiapanRows = [];
    var masterBarangMap = {};
    window.penyiapanRows = penyiapanRows;
    window.masterBarangMap = masterBarangMap;

    function getTodayISO() {
        var now = new Date();
        var y = now.getFullYear();
        var m = String(now.getMonth() + 1).padStart(2, "0");
        var d = String(now.getDate()).padStart(2, "0");
        return y + "-" + m + "-" + d;
    }

    function getYesterdayISO() {
        var now = new Date();
        now.setDate(now.getDate() - 1);
        var y = now.getFullYear();
        var m = String(now.getMonth() + 1).padStart(2, "0");
        var d = String(now.getDate()).padStart(2, "0");
        return y + "-" + m + "-" + d;
    }

    function isPenyiapanTanggalKosong(targetDateISO) {
        var iso = normalizeDateToISO(targetDateISO);
        if (!iso || !Array.isArray(penyiapanRows) || !penyiapanRows.length) {
            return true;
        }
        var sisaAktif = penyiapanRows.filter(function (row) {
            if (!row) return false;
            var tglRow = normalizeDateToISO(row.TANGGAL || row.tanggal || "");
            if (tglRow !== iso) return false;
            var statusDoc = String(row.STATUS || row.status || row.KET_STATUS || "").trim().toUpperCase();
            var isSelesai = statusDoc === "SELESAI" || statusDoc === "DONE" || statusDoc === "BATAL" || statusDoc === "VOID";
            var outQty = Number(row.OUT ?? row.QTY ?? 0);
            return !isSelesai && outQty > 0;
        });
        return sisaAktif.length === 0;
    }

    function normalizeDateToISO(raw) {
        if (!raw) return "";
        var s = String(raw).trim();
        var dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
        if (dmy) {
            return dmy[3] + "-" + String(dmy[2]).padStart(2, "0") + "-" + String(dmy[1]).padStart(2, "0");
        }
        var ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
        if (ymd) {
            return ymd[1] + "-" + String(ymd[2]).padStart(2, "0") + "-" + String(ymd[3]).padStart(2, "0");
        }
        return s;
    }

    function extractLokasiFromPenyiapan(row) {
        var raw = row.LOKASI_PALET || row.lokasi_palet || "";
        if (!raw && row.KODE_PALLET) {
            var parts = String(row.KODE_PALLET).split(";");
            if (parts.length >= 5) raw = parts[4].trim();
        }
        return normalizeLokasi(raw);
    }

    function buildMasterQtyMap(rawMaster) {
        var map = {};
        var source = rawMaster || window.masterBarangData || window.MASTER_BARANG || null;
        if (!source) return map;

        var arr = Array.isArray(source)
            ? source
            : Object.keys(source).map(function (k) {
                var obj = source[k];
                if (obj && typeof obj === "object" && !obj.KODE_BARANG) {
                    obj.KODE_BARANG = k;
                }
                return obj;
            });

        arr.forEach(function (it) {
            if (!it) return;
            var kode = String(it.KODE_BARANG || it.KODE || it.kode || "").trim().toUpperCase();
            var qtyUtuh = Number(it.QTY ?? it.qty ?? 0);
            if (kode && qtyUtuh > 0) {
                map[kode] = qtyUtuh;
            }
        });
        return map;
    }

    function buildIndentUtuhanMap(targetDateISO) {
        var map = {};
        if (!Array.isArray(penyiapanRows) || !penyiapanRows.length) return map;

        var qtyMap = Object.keys(masterBarangMap).length ? masterBarangMap : buildMasterQtyMap(null);
        var selesaiMap = typeof readSelesaiMuatSlots === "function" ? readSelesaiMuatSlots() : {};

        penyiapanRows.forEach(function (row) {
            if (!row) return;
            var tglISO = normalizeDateToISO(row.TANGGAL || row.tanggal || "");
            if (targetDateISO && tglISO !== targetDateISO) return;

            var kodeBrg = String(row.KODEBRG || row.KODE || row.kode || "").trim().toUpperCase();
            var outQty = Number(row.OUT ?? row.QTY ?? 0);
            var qtyUtuh = qtyMap[kodeBrg];

            // Hanya hitung jika OUT sama persis dengan QTY utuhan di master_barang (bukan beceran)
            if (!qtyUtuh || Math.abs(outQty - qtyUtuh) >= 1e-6) {
                return;
            }

            var locKey = normalizeLokasi(extractLokasiFromPenyiapan(row));
            if (!locKey) return;

            // Lewati slot yang sudah ditandai selesai muat / kosong
            if (selesaiMap[locKey]) return;

            if (!map[locKey]) map[locKey] = [];
            map[locKey].push({
                tanggal: row.TANGGAL || tglISO,
                kodeTrans: row.KODE_TRANS || "-",
                namaCustomer: row.NAMA_CUSTOMER || "-",
                kotaShipping: row.KOTA_SHIPPING || "-",
                kodeBrg: kodeBrg,
                outQty: outQty,
                qtyUtuh: qtyUtuh,
                kodePallet: row.KODE_PALLET || ""
            });
        });

        return map;
    }

    var SLOT_1_TO_6 = [1, 2, 3, 4, 5, 6];
    var LORONG_11_12 = [11, 12];
    var LORONG_25_26 = [25, 26];
    var LORONG_AB = LORONG_11_12.concat(LORONG_25_26);

    function uniq(arr) {
        return Array.from(new Set(arr));
    }

    // Rak 4 s/d 14: lorong A & B di 11, 12, 25, 26
    // Rak 15: lorong A & B di 11, 12 (dan C di 11, 12)
    var WH2_LAYOUT = [
        {
            rak: 15,
            maxSlot: 26,
            levels: ["D", "C", "B", "A"],
            talang: ["D"],
            skip: {
                "C": LORONG_11_12,
                "B": LORONG_11_12,
                "A": LORONG_11_12
            }
        },
        {
            rak: 14,
            maxSlot: 26,
            levels: ["A", "B", "C", "D"],
            skip: {
                "A": LORONG_AB,
                "B": LORONG_AB
            }
        },
        {
            rak: 13,
            maxSlot: 30,
            levels: ["D", "C", "B", "A"],
            skip: {
                "B": LORONG_AB,
                "A": LORONG_AB
            }
        },
        {
            rak: 12,
            maxSlot: 30,
            levels: ["A", "B", "C", "D"],
            skip: {
                "A": uniq(SLOT_1_TO_6.concat(LORONG_AB)),
                "B": uniq(SLOT_1_TO_6.concat(LORONG_AB)),
                "C": SLOT_1_TO_6,
                "D": SLOT_1_TO_6
            }
        },
        {
            rak: 11,
            maxSlot: 30,
            levels: ["D", "C", "B", "A"],
            skip: {
                "D": SLOT_1_TO_6,
                "C": SLOT_1_TO_6,
                "B": uniq(SLOT_1_TO_6.concat(LORONG_AB)),
                "A": uniq(SLOT_1_TO_6.concat(LORONG_AB))
            },
            transitRange: { level: "A", from: 13, to: 24, label: "AREA TRANSIT BARANG MASUK WH" },
            netralRange: { level: "A", from: 7, to: 10 }
        },
        {
            rak: 10,
            maxSlot: 30,
            levels: ["A", "B", "C", "D"],
            skip: {
                "A": LORONG_AB,
                "B": LORONG_AB
            },
            transitRange: { level: "A", from: 13, to: 24, label: "AREA TRANSIT BARANG MASUK WH" },
            netralRange: { level: "A", from: 1, to: 10 }
        },
        {
            rak: 9,
            maxSlot: 30,
            levels: ["D", "C", "B", "A"],
            skip: {
                "B": LORONG_AB,
                "A": LORONG_AB
            }
        },
        {
            rak: 8,
            maxSlot: 30,
            levels: ["A", "B", "C", "D"],
            talang: ["D"],
            skip: {
                "A": LORONG_AB,
                "B": LORONG_AB
            }
        },
        {
            rak: 7,
            maxSlot: 30,
            levels: ["D", "C", "B", "A"],
            talang: ["D"],
            skip: {
                "B": LORONG_AB,
                "A": LORONG_AB
            }
        },
        {
            rak: 6,
            maxSlot: 30,
            levels: ["A", "B", "C", "D"],
            skip: {
                "A": LORONG_AB,
                "B": LORONG_AB
            }
        },
        {
            rak: 5,
            maxSlot: 36,
            levels: ["D", "C", "B", "A"],
            skip: {
                "B": LORONG_AB,
                "A": LORONG_AB
            }
        },
        {
            rak: 4,
            maxSlot: 36,
            levels: ["A", "B", "C", "D"],
            skip: {
                "A": LORONG_AB,
                "B": LORONG_AB
            }
        }
    ];

    function showMappingToast(msg) {
        var el = document.getElementById("mapping-toast");
        if (!el) return;
        el.textContent = msg;
        el.classList.remove("hidden");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            el.classList.add("hidden");
        }, 2800);
    }

    function normalizeLokasi(raw) {
        if (!raw) return "";
        var parts = String(raw).trim().toUpperCase().split(/\s+/);
        if (parts.length >= 3) {
            var rakNum = parseInt(parts[0], 10);
            var lvl = parts[1];
            var slotNum = parseInt(parts[2], 10);
            if (!isNaN(rakNum) && !isNaN(slotNum)) {
                return rakNum + "-" + lvl + "-" + slotNum;
            }
        }
        return String(raw).trim().toUpperCase().replace(/\s+/g, "-");
    }

    function extractRowsFromPayload(payload) {
        if (!payload) return [];
        var rawData = payload.data || payload;
        if (Array.isArray(rawData)) {
            return rawData.filter(Boolean);
        }
        if (typeof rawData === "object") {
            return Object.values(rawData).filter(Boolean);
        }
        return [];
    }

    function populateRakFilter() {
        var sel = document.getElementById("map-filter-rak");
        if (!sel || sel.options.length > 1) return;
        WH2_LAYOUT.forEach(function (cfg) {
            var opt = document.createElement("option");
            opt.value = String(cfg.rak);
            opt.textContent = "Rak " + String(cfg.rak).padStart(2, "0");
            sel.appendChild(opt);
        });
    }

    function readRowsFromStorage() {
        try {
            var raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            var parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : null;
        } catch (_err) {
            return null;
        }
    }

    function saveRowsToStorage(rows) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
        } catch (_err) {
            // Abaikan jika kuota storage penuh
        }
    }

    window.renderMappingRakWH2 = function () {
        populateRakFilter();
        var grid = document.getElementById("map-rak-grid");
        if (!grid) return;

        var rakFilter = document.getElementById("map-filter-rak")?.value || "ALL";
        var statusFilter = document.getElementById("map-filter-status")?.value || "all";
        var search = (document.getElementById("map-search-input")?.value || "").trim().toUpperCase();

        var dateEl = document.getElementById("map-filter-date");
        var selectedDateISO = "";
        if (dateEl && dateEl.value) {
            selectedDateISO = normalizeDateToISO(dateEl.value);
        } else {
            var todayISO = getTodayISO();
            var yesterdayISO = getYesterdayISO();
            if (!isPenyiapanTanggalKosong(todayISO)) {
                selectedDateISO = todayISO;
            } else if (!isPenyiapanTanggalKosong(yesterdayISO)) {
                selectedDateISO = yesterdayISO;
            } else {
                selectedDateISO = "";
            }
        }
        var indentMap = buildIndentUtuhanMap(selectedDateISO);
        var selesaiMap = typeof readSelesaiMuatSlots === "function" ? readSelesaiMuatSlots() : {};

        var locMap = {};
        var totalStok = 0;

        (wmsRows || []).forEach(function (item) {
            var rawLok = item.LOKASI_PALET || item.KODE_LOKASI || item.kode_lokasi || item.lokasi;
            var key = normalizeLokasi(rawLok);
            if (!key) return;
            if (!locMap[key]) locMap[key] = [];
            locMap[key].push(item);
            totalStok += Number(item.QTY_STOK ?? item.STOK ?? item.stok ?? 0) || 0;
        });

        var filledSlots = 0;
        var totalSlots = 0;
        grid.innerHTML = "";

        var visibleLayouts = WH2_LAYOUT.filter(function (cfg) {
            return rakFilter === "ALL" || String(cfg.rak) === rakFilter;
        });

        visibleLayouts.forEach(function (cfg) {
            var isRak45 = cfg.rak === 4 || cfg.rak === 5;
            var card = document.createElement("div");
            card.className = isRak45
                ? "bg-[#121315] border border-[#2A2D32] rounded-2xl p-2.5 w-fit min-w-[980px]"
                : "bg-[#121315] border border-[#2A2D32] rounded-2xl p-2.5 min-w-[980px]";

            var hasProduksi = cfg.rak >= 6 && cfg.rak <= 15;

            var headerWrap = document.createElement("div");
            headerWrap.className = "flex items-center justify-between gap-1 mb-1.5 w-full";

            var leftHeader = document.createElement("div");
            leftHeader.className = "flex items-center gap-1 shrink-0";

            var leftSpacer = document.createElement("div");
            leftSpacer.className = "w-11 shrink-0";
            leftHeader.appendChild(leftSpacer);

            var rakBadge = document.createElement("div");
            rakBadge.className = "flex-1 text-center text-[11px] font-bold text-gray-300";
            rakBadge.textContent = "RAK " + String(cfg.rak).padStart(2, "0");

            if (hasProduksi) {
                var prodBanner = document.createElement("div");
                prodBanner.className = "w-28 h-5 rounded bg-sky-400/20 border border-sky-400/30 text-[9px] font-bold text-sky-200 flex items-center justify-center shrink-0";
                prodBanner.textContent = "AREA PRODUKSI";
                leftHeader.appendChild(prodBanner);
            }

            headerWrap.appendChild(leftHeader);
            headerWrap.appendChild(rakBadge);

            card.appendChild(headerWrap);

            cfg.levels.forEach(function (lvl) {
                var line = document.createElement("div");
                line.className = "flex items-center gap-1 mb-1 w-full";

                var lvlTag = document.createElement("div");
                lvlTag.className = "w-11 text-[10px] font-bold text-gray-300 shrink-0";
                lvlTag.textContent = cfg.rak + " " + lvl;
                line.appendChild(lvlTag);

                if (hasProduksi) {
                    var prodCol = document.createElement("div");
                    prodCol.className = "w-36 h-4 rounded bg-sky-400/10 border border-sky-400/15 shrink-0";
                    line.appendChild(prodCol);
                }

                var slotsRow = document.createElement("div");
                slotsRow.className = isRak45
                    ? "ml-auto flex items-center justify-end gap-1 pr-1 shrink-0"
                    : "ml-auto flex items-center justify-end gap-1";

                var isTalang = Array.isArray(cfg.talang) && cfg.talang.indexOf(lvl) !== -1;
                var skipArr = (cfg.skip && cfg.skip[lvl]) || [];

                for (var s = cfg.maxSlot; s >= 1; s--) {
                    var inTransit =
                        cfg.transitRange &&
                        cfg.transitRange.level === lvl &&
                        s >= cfg.transitRange.from &&
                        s <= cfg.transitRange.to;

                    var inNetral =
                        cfg.netralRange &&
                        cfg.netralRange.level === lvl &&
                        s >= cfg.netralRange.from &&
                        s <= cfg.netralRange.to;

                    if (skipArr.indexOf(s) !== -1 && !inTransit && !inNetral) {
                        var hole = document.createElement("div");
                        hole.className = "w-6 h-5 shrink-0 bg-transparent border border-transparent";
                        slotsRow.appendChild(hole);
                        continue;
                    }

                    totalSlots++;
                    var key = cfg.rak + "-" + lvl + "-" + s;
                    var pretty = cfg.rak + " " + lvl + " " + String(s).padStart(2, "0");
                    var items = locMap[key] || [];
                    var isFilled = items.length > 0;
                    if (isFilled) filledSlots++;

                    var indentItems = indentMap[key] || [];
                    var isIndentKosong = !isFilled && !isTalang && indentItems.length > 0;

                    var matchSearch =
                        !search ||
                        pretty.indexOf(search) !== -1 ||
                        key.indexOf(search) !== -1 ||
                        items.some(function (it) {
                            return String(it.KODE || it.kode || "").toUpperCase().indexOf(search) !== -1;
                        }) ||
                        indentItems.some(function (ind) {
                            return (
                                String(ind.kodeBrg || "").toUpperCase().indexOf(search) !== -1 ||
                                String(ind.kodeTrans || "").toUpperCase().indexOf(search) !== -1 ||
                                String(ind.namaCustomer || "").toUpperCase().indexOf(search) !== -1
                            );
                        });

                    var matchStatus =
                        statusFilter === "all" ||
                        (statusFilter === "filled" && isFilled) ||
                        (statusFilter === "empty" && !isFilled) ||
                        (statusFilter === "indent" && isIndentKosong);

                    var btn = document.createElement("button");
                    btn.type = "button";
                    var slotKodeLabel = lvl + String(s).padStart(2, "0");
                    btn.textContent = slotKodeLabel;

                    var cls = "w-6 h-5 text-[9px] font-bold rounded flex items-center justify-center border shrink-0 transition cursor-pointer ";
                    if (isTalang) {
                        cls += "bg-red-600 text-white border-red-400";
                    } else if (inTransit) {
                        cls += isFilled
                            ? "bg-yellow-300 text-black border-yellow-100 ring-1 ring-[#B8F230]"
                            : (isIndentKosong ? "bg-orange-500 text-black border-orange-300 ring-1 ring-orange-200" : "bg-yellow-400/90 text-black border-yellow-200");
                    } else if (inNetral) {
                        cls += isFilled
                            ? "bg-purple-400 text-black border-purple-200 ring-1 ring-[#B8F230]"
                            : (isIndentKosong ? "bg-orange-500 text-black border-orange-300 ring-1 ring-orange-200" : "bg-purple-500/75 text-white border-purple-300/60");
                    } else if (isIndentKosong) {
                        cls += "bg-orange-500 text-black border-orange-300 hover:bg-orange-400";
                    } else if (isFilled) {
                        cls += "bg-[#B8F230] text-black border-[#B8F230] hover:bg-[#a6e022]";
                    } else {
                        cls += "bg-white text-black border-gray-300 hover:bg-gray-100";
                    }

                    if (selectedSlotKey === key) {
                        cls += " ring-2 ring-orange-400";
                    } else if (!matchSearch || !matchStatus) {
                        cls += " opacity-20";
                    } else if (search) {
                        cls += " ring-2 ring-white";
                    }

                    btn.className = cls;
                    var tagArea = inTransit ? " [TRANSIT]" : (inNetral ? " [NETRAL]" : "");
                    var selesaiInfoSlot = selesaiMap[key] || null;

                    if (isFilled) {
                        btn.title = pretty + tagArea + " • " + items.map(function (it) {
                            return (it.KODE || it.kode) + " (" + (it.QTY_STOK ?? it.STOK ?? it.stok ?? 0) + ")";
                        }).join(", ");
                    } else if (isIndentKosong) {
                        btn.title = pretty + tagArea + " • Penyiapan/Indent: " + indentItems.map(function (ind) {
                            return ind.kodeTrans + " - " + ind.namaCustomer + " (" + ind.kodeBrg + " x" + ind.outQty + ")";
                        }).join("; ");
                    } else if (selesaiInfoSlot && selesaiInfoSlot.selesaiAt) {
                        btn.title = pretty + tagArea + " • Kosong (Selesai muat: " + selesaiInfoSlot.selesaiAt + ")";
                    } else {
                        btn.title = pretty + tagArea + " • Kosong";
                    }

                    (function (pCode, listItems, k, areaLabel, listIndent, currentIndentMap, infoSelesai) {
                        btn.addEventListener("click", function () {
                            selectedSlotKey = k;
                            updateDetailPanel(pCode, listItems, k, areaLabel, listIndent, currentIndentMap, infoSelesai);
                            window.renderMappingRakWH2();
                        });
                    })(pretty, items, key, inTransit ? "TRANSIT" : (inNetral ? "NETRAL" : ""), indentItems, indentMap, selesaiInfoSlot);

                    slotsRow.appendChild(btn);
                }

                line.appendChild(slotsRow);
                card.appendChild(line);
            });

            grid.appendChild(card);
        });

        var emptySlots = Math.max(totalSlots - filledSlots, 0);
        var occ = totalSlots > 0 ? ((filledSlots / totalSlots) * 100).toFixed(1) : "0.0";

        var elFilled = document.getElementById("map-stat-filled");
        var elEmpty = document.getElementById("map-stat-empty");
        var elStok = document.getElementById("map-stat-stok");
        var elOcc = document.getElementById("map-stat-occ");
        var elSummary = document.getElementById("map-source-summary");

        if (elFilled) elFilled.textContent = String(filledSlots);
        if (elEmpty) elEmpty.textContent = String(emptySlots);
        if (elStok) elStok.textContent = totalStok.toLocaleString("id-ID");
        if (elOcc) elOcc.textContent = occ + "%";
        if (elSummary) elSummary.textContent = (wmsRows || []).length + " baris WMS • " + totalSlots + " slot";
    };

    function updateDetailPanel(pCode, listItems, k, areaLabel, listIndent, indentMap, selesaiInfo) {
        var titleEl = document.getElementById("map-detail-title");
        var badgeEl = document.getElementById("map-detail-badge");
        var locEl = document.getElementById("map-detail-loc");
        var qtyEl = document.getElementById("map-detail-qty");
        var bodyEl = document.getElementById("map-detail-body");
        if (!titleEl || !bodyEl) return;

        if (!k) {
            titleEl.textContent = "Belum ada slot";
            if (badgeEl) {
                badgeEl.textContent = "-";
                badgeEl.className = "px-1.5 py-0.5 rounded text-[8px] font-bold bg-white/10 text-gray-300 shrink-0";
            }
            if (locEl) locEl.textContent = "-";
            if (qtyEl) qtyEl.textContent = "0";
            bodyEl.innerHTML = '<div class="text-gray-400 text-[9px] bg-[#1B1D20] border border-white/10 rounded-lg p-2 leading-snug">Klik kotak slot di kiri untuk melihat rincian barang, stok, dan expdate.</div>';
            renderDoGroupPanel(null, [], null);
            return;
        }

        var items = Array.isArray(listItems) ? listItems : [];
        var indents = Array.isArray(listIndent) ? listIndent : [];
        var totalQtySlot = items.reduce(function (acc, it) {
            return acc + (Number(it.QTY_STOK ?? it.STOK ?? it.stok ?? 0) || 0);
        }, 0);

        titleEl.textContent = "Rak " + pCode + (areaLabel ? " [" + areaLabel + "]" : "");
        if (locEl) locEl.textContent = pCode;
        if (qtyEl) qtyEl.textContent = totalQtySlot.toLocaleString("id-ID");

        if (badgeEl) {
            if (items.length > 0) {
                badgeEl.textContent = "TERISI (" + items.length + ")";
                badgeEl.className = "px-1.5 py-0.5 rounded text-[8px] font-bold bg-[#B8F230] text-black shrink-0";
            } else if (indents.length > 0) {
                badgeEl.textContent = "PENYIAPAN (" + indents.length + ")";
                badgeEl.className = "px-1.5 py-0.5 rounded text-[8px] font-bold bg-orange-500 text-black shrink-0";
            } else {
                badgeEl.textContent = "KOSONG";
                badgeEl.className = "px-1.5 py-0.5 rounded text-[8px] font-bold bg-white text-black shrink-0";
            }
        }

        if (!items.length) {
            if (indents.length > 0) {
                bodyEl.innerHTML = indents.map(function (it, idx) {
                    return (
                        '<div class="bg-orange-500/10 border border-orange-400/40 rounded-lg p-2 space-y-0.5">' +
                            '<div class="font-mono font-bold text-orange-300 text-[9px] break-all">' + (idx + 1) + ". " + it.kodeTrans + '</div>' +
                            '<div class="text-[9px] font-bold text-white leading-snug">' + it.namaCustomer + '</div>' +
                            '<div class="text-[8px] text-gray-400">Tujuan: ' + it.kotaShipping + ' • Tgl: ' + it.tanggal + '</div>' +
                            '<div class="text-[9px] text-orange-200 font-mono">Barang: ' + it.kodeBrg + ' • Out: ' + it.outQty.toLocaleString("id-ID") + '</div>' +
                        '</div>'
                    );
                }).join("");
            } else {
                var infoSelesai = (selesaiInfo && selesaiInfo.selesaiAt)
                    ? '<div class="text-[8px] text-[#B8F230] mt-0.5">Selesai muat: ' + selesaiInfo.selesaiAt + '</div>'
                    : "";
                bodyEl.innerHTML = '<div class="text-gray-300 text-[9px] bg-[#1B1D20] border border-white/10 rounded-lg p-2">Slot <b>' + pCode + '</b> kosong.' + infoSelesai + '</div>';
            }
            renderDoGroupPanel(k, indents, indentMap);
            return;
        }

        bodyEl.innerHTML = items.map(function (it, idx) {
            var kd = it.KODE || it.kode || "-";
            var nama = it.NAMA_BARANG || it.nama_barang || it.NAMA || it.nama || "";
            var st = Number(it.QTY_STOK ?? it.STOK ?? it.stok ?? 0) || 0;
            var ex = it.EXPDATE || it.expdate || "-";

            return (
                '<div class="bg-[#1B1D20] border border-white/10 rounded-lg p-2 space-y-0.5">' +
                    '<div class="font-mono font-bold text-white text-[10px] break-all">' + (idx + 1) + ". " + kd + '</div>' +
                    (nama ? '<div class="text-[9px] text-gray-300 leading-snug">' + nama + '</div>' : '') +
                    '<div class="text-[9px] text-[#B8F230] font-mono font-bold">Qty: ' + st.toLocaleString("id-ID") + '</div>' +
                    '<div class="text-[9px] text-gray-400">Exp: <span class="text-gray-200">' + ex + '</span></div>' +
                '</div>'
            );
        }).join("");

        renderDoGroupPanel(k, indents, indentMap);
    }

    var SELESAI_MUAT_SLOTS_KEY = "marimas_wms_selesai_muat_slots_v1";
    var RIWAYAT_MUAT_KEY = "marimas_wms_riwayat_muat_v1";
    var currentDoGroupRakKeys = [];

    function readSelesaiMuatSlots() {
        try {
            var raw = localStorage.getItem(SELESAI_MUAT_SLOTS_KEY);
            var parsed = raw ? JSON.parse(raw) : {};
            return (parsed && typeof parsed === "object") ? parsed : {};
        } catch (_err) {
            return {};
        }
    }

    function saveSelesaiMuatSlots(mapObj) {
        try {
            localStorage.setItem(SELESAI_MUAT_SLOTS_KEY, JSON.stringify(mapObj || {}));
        } catch (_err) {}
    }

    function readRiwayatMuat() {
        try {
            var raw = localStorage.getItem(RIWAYAT_MUAT_KEY);
            var parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_err) {
            return [];
        }
    }

    function saveRiwayatMuat(arr) {
        try {
            localStorage.setItem(RIWAYAT_MUAT_KEY, JSON.stringify(arr || []));
        } catch (_err) {}
    }

    function formatJamSelesaiMuat() {
        var now = new Date();
        var jam = String(now.getHours()).padStart(2, "0");
        var mnt = String(now.getMinutes()).padStart(2, "0");
        var dtk = String(now.getSeconds()).padStart(2, "0");
        var tgl = String(now.getDate()).padStart(2, "0");
        var bln = String(now.getMonth() + 1).padStart(2, "0");
        return jam + ":" + mnt + ":" + dtk + " (" + tgl + "/" + bln + ")";
    }

    function renderRiwayatMuatMapping() {
        var listEl = document.getElementById("map-riwayat-muat-list");
        if (!listEl) return;

        var riwayat = readRiwayatMuat();
        if (!riwayat.length) {
            listEl.innerHTML = '<div class="text-[8px] text-gray-500 italic">Belum ada riwayat selesai muat.</div>';
            return;
        }

        listEl.innerHTML = riwayat.map(function (item) {
            return (
                '<div class="bg-[#1B1D20] border border-white/10 rounded-lg p-1.5 space-y-0.5">' +
                    '<div class="flex items-center justify-between gap-1 text-[8px]">' +
                        '<span class="font-bold text-[#B8F230]">Selesai Muat</span>' +
                        '<span class="font-mono text-gray-400">' + item.jam + '</span>' +
                    '</div>' +
                    '<div class="text-[8px] font-bold text-white truncate">' + item.referensi + '</div>' +
                    '<div class="text-[8px] text-gray-300 break-words">Rak: ' + item.rakLabels.join(", ") + '</div>' +
                '</div>'
            );
        }).join("");
    }

    window.renderRiwayatMuatMapping = renderRiwayatMuatMapping;

    window.hapusRiwayatMuatMapping = function () {
        saveRiwayatMuat([]);
        renderRiwayatMuatMapping();
        showMappingToast("Riwayat selesai muat dibersihkan.");
    };

    function renderDoGroupPanel(k, listIndent, indentMap) {
        var boxEl = document.getElementById("map-do-group-box");
        var labelEl = document.getElementById("map-do-group-label");
        var listEl = document.getElementById("map-do-rak-list");
        var checkAllEl = document.getElementById("map-do-check-all");
        if (!boxEl || !listEl) return;

        currentDoGroupRakKeys = [];
        if (checkAllEl) checkAllEl.checked = false;

        var indents = Array.isArray(listIndent) ? listIndent : [];
        if (!k || !indents.length || !indentMap) {
            boxEl.classList.add("hidden");
            listEl.innerHTML = "";
            return;
        }

        var acuan = indents[0];
        var targetDO = String(acuan.kodeTrans || "").trim().toUpperCase();
        var targetTujuan = String(acuan.namaCustomer || acuan.kotaShipping || "").trim().toUpperCase();

        var cocok = [];
        Object.keys(indentMap).forEach(function (locKey) {
            var entries = indentMap[locKey] || [];
            var sama = entries.some(function (ent) {
                var doMatch = targetDO && targetDO !== "-" &&
                    String(ent.kodeTrans || "").trim().toUpperCase() === targetDO;
                var tujuanMatch = targetTujuan && targetTujuan !== "-" &&
                    String(ent.namaCustomer || ent.kotaShipping || "").trim().toUpperCase() === targetTujuan;
                return doMatch || tujuanMatch;
            });
            if (sama) {
                var parts = locKey.split("-");
                var pretty = parts.length === 3
                    ? parts[0] + " " + parts[1] + " " + String(parts[2]).padStart(2, "0")
                    : locKey;
                cocok.push({
                    key: locKey,
                    pretty: pretty,
                    entries: entries
                });
            }
        });

        if (!cocok.length) {
            boxEl.classList.add("hidden");
            listEl.innerHTML = "";
            return;
        }

        currentDoGroupRakKeys = cocok.map(function (c) { return c.key; });
        if (labelEl) {
            var teksLabel = (targetDO && targetDO !== "-") ? targetDO : targetTujuan;
            if (targetDO && targetDO !== "-" && targetTujuan && targetTujuan !== "-") {
                teksLabel = targetDO + " • " + targetTujuan;
            }
            labelEl.textContent = teksLabel;
        }

        listEl.innerHTML = cocok.map(function (c) {
            var checkedAttr = c.key === k ? " checked" : "";
            var ringkasanBrg = c.entries.map(function (e) {
                return e.kodeBrg + " (" + e.outQty + ")";
            }).join(", ");

            return (
                '<label class="flex items-start gap-1.5 bg-[#1B1D20] border border-orange-400/30 rounded-lg p-1.5 cursor-pointer hover:border-orange-400">' +
                    '<input type="checkbox" class="map-do-rak-cb mt-0.5 accent-[#B8F230]" value="' + c.key + '" data-pretty="' + c.pretty + '"' + checkedAttr + '>' +
                    '<div class="min-w-0 flex-1">' +
                        '<div class="flex items-center justify-between gap-1">' +
                            '<span class="font-mono font-bold text-orange-300 text-[9px]">' + c.pretty + '</span>' +
                            '<span class="text-[7px] px-1 rounded bg-orange-500/20 text-orange-300 font-bold">INDENT</span>' +
                        '</div>' +
                        '<div class="text-[8px] text-gray-300 truncate">' + ringkasanBrg + '</div>' +
                    '</div>' +
                '</label>'
            );
        }).join("");

        boxEl.classList.remove("hidden");
    }

    window.toggleSemuaRakDoMapping = function (checked) {
        document.querySelectorAll(".map-do-rak-cb").forEach(function (cb) {
            cb.checked = !!checked;
        });
    };

    window.simpanRakKosongDariDO = function () {
        var checkedBoxes = Array.from(document.querySelectorAll(".map-do-rak-cb:checked"));
        if (!checkedBoxes.length) {
            showMappingToast("Centang minimal 1 rak yang sudah kosong / selesai muat.");
            return;
        }

        var jamSelesai = formatJamSelesaiMuat();
        var selesaiMap = readSelesaiMuatSlots();
        var rakLabels = [];
        var selectedKeysSet = {};

        checkedBoxes.forEach(function (cb) {
            var keyVal = cb.value;
            var prettyVal = cb.getAttribute("data-pretty") || keyVal;
            selesaiMap[keyVal] = {
                selesaiAt: jamSelesai,
                doRef: document.getElementById("map-do-group-label")?.textContent || "-"
            };
            rakLabels.push(prettyVal);
            selectedKeysSet[keyVal] = true;
        });

        saveSelesaiMuatSlots(selesaiMap);

        // Jika slot yang dikosongkan juga punya baris di wmsRows, bersihkan agar statusnya benar-benar kosong (putih)
        if (Array.isArray(wmsRows) && wmsRows.length) {
            wmsRows = wmsRows.filter(function (row) {
                var rawLok = row && (row.LOKASI_PALET || row.KODE_LOKASI || row.kode_lokasi || row.lokasi);
                var rowKey = normalizeLokasi(rawLok);
                return !selectedKeysSet[rowKey];
            });
            window.wmsGlobalData = wmsRows;
            saveRowsToStorage(wmsRows);
        }

        var refText = document.getElementById("map-do-group-label")?.textContent || "DO / Tujuan";
        var riwayat = readRiwayatMuat();
        riwayat.unshift({
            jam: jamSelesai,
            referensi: refText,
            rakLabels: rakLabels
        });
        saveRiwayatMuat(riwayat.slice(0, 40));
        renderRiwayatMuatMapping();

        window.renderMappingRakWH2();

        if (selectedSlotKey && selectedKeysSet[selectedSlotKey]) {
            updateDetailPanel(
                selectedSlotKey.split("-")[0] + " " + selectedSlotKey.split("-")[1] + " " + String(selectedSlotKey.split("-")[2]).padStart(2, "0"),
                [],
                selectedSlotKey,
                "",
                []
            );
        }

        showMappingToast("Selesai muat " + jamSelesai + " • " + rakLabels.length + " rak kosong.");
    };

    window.setDataWmsReportMapping = function (rows, persistToStorage) {
        wmsRows = Array.isArray(rows) ? rows : [];
        if (persistToStorage !== false) {
            saveRowsToStorage(wmsRows);
        }
        window.renderMappingRakWH2();
    };

    window.fetchWmsReportFromFirebase = async function (notifyUser) {
        var badge = document.getElementById("mapping-wms-status-badge");
        if (badge) badge.textContent = "MEMUAT WMS...";

        try {
            var res = await fetch(WMS_RTDB_URL + "?t=" + Date.now());
            if (!res.ok) {
                throw new Error("HTTP " + res.status);
            }
            var json = await res.json();
            var rows = extractRowsFromPayload(json);

            penyiapanRows = Array.isArray(json && json.penyiapan)
                ? json.penyiapan
                : (json && json.penyiapan && typeof json.penyiapan === "object" ? Object.values(json.penyiapan) : []);

            try {
                var resMaster = await fetch(MASTER_BARANG_URL + "?t=" + Date.now());
                if (resMaster.ok) {
                    var masterJson = await resMaster.json();
                    window.masterBarangData = masterJson;
                    masterBarangMap = buildMasterQtyMap(masterJson);
                }
            } catch (_errMaster) {
                masterBarangMap = buildMasterQtyMap(null);
            }

            window.penyiapanRows = penyiapanRows;
            window.masterBarangMap = masterBarangMap;

            wmsRows = rows;
            saveRowsToStorage(rows);
            window.wmsGlobalData = rows;
            if (badge) badge.textContent = "WMS REPORT (" + rows.length + ")";
            window.renderMappingRakWH2();
            if (notifyUser) {
                showMappingToast("WMS Report dimuat (" + rows.length + " baris).");
            }
            return rows;
        } catch (_err) {
            var fallback = (Array.isArray(window.wmsGlobalData) && window.wmsGlobalData.length)
                ? window.wmsGlobalData
                : (readRowsFromStorage() || []);
            window.penyiapanRows = penyiapanRows;
            window.masterBarangMap = masterBarangMap;
            wmsRows = fallback;
            if (badge) badge.textContent = "WMS CACHE (" + fallback.length + ")";
            window.renderMappingRakWH2();
            if (notifyUser) {
                showMappingToast("Gagal fetch langsung, memakai cache (" + fallback.length + " baris).");
            }
            return fallback;
        }
    };

    window.muatUlangWmsMapping = function () {
        return window.fetchWmsReportFromFirebase(true);
    };

    window.resetFilterMappingRak = function () {
        var rakSel = document.getElementById("map-filter-rak");
        var stSel = document.getElementById("map-filter-status");
        var qInput = document.getElementById("map-search-input");
        if (rakSel) rakSel.value = "ALL";
        if (stSel) stSel.value = "all";
        if (qInput) qInput.value = "";
        selectedSlotKey = null;
        window.renderMappingRakWH2();
    };

    window.togglePanelJsonMapping = function (forceState) {
        var panel = document.getElementById("mapping-json-panel");
        if (!panel) return;
        var shouldShow = typeof forceState === "boolean" ? forceState : panel.classList.contains("hidden");
        if (shouldShow) {
            panel.classList.remove("hidden");
        } else {
            panel.classList.add("hidden");
        }
    };

    window.terapkanJsonMappingManual = function () {
        var ta = document.getElementById("mapping-json-input");
        if (!ta) return;
        try {
            var parsed = JSON.parse(ta.value);
            if (!Array.isArray(parsed)) {
                showMappingToast("Format harus berupa array JSON [...]");
                return;
            }
            window.setDataWmsReportMapping(parsed, true);
            window.togglePanelJsonMapping(false);
            showMappingToast("Berhasil memuat " + parsed.length + " baris WMS Report.");
        } catch (_err) {
            showMappingToast("JSON tidak valid, periksa tanda kutip/koma.");
        }
    };

    window.initMappingRakWH2 = function (initialQuery) {
        populateRakFilter();
        var qInput = document.getElementById("map-search-input");
        if (typeof initialQuery === "string" && qInput) {
            qInput.value = initialQuery;
        }

        if (Array.isArray(window.wmsGlobalData) && window.wmsGlobalData.length) {
            wmsRows = window.wmsGlobalData;
            saveRowsToStorage(wmsRows);
        } else {
            var stored = readRowsFromStorage();
            if (stored && stored.length) {
                wmsRows = stored;
            }
        }

        window.renderMappingRakWH2();
        window.fetchWmsReportFromFirebase(false);
        if (typeof window.renderRiwayatMuatMapping === "function") {
            window.renderRiwayatMuatMapping();
        }
    };

    window.bukaSubPageMappingRak = function (initialQuery) {
        var subpage = document.getElementById("subpage-mapping-rak");
        if (subpage) {
            subpage.classList.remove("translate-x-full");
            subpage.classList.add("translate-x-0");
        }
        window.initMappingRakWH2(initialQuery);
    };

    window.tutupSubPageMappingRak = function () {
        var subpage = document.getElementById("subpage-mapping-rak");
        if (subpage) {
            subpage.classList.add("translate-x-full");
            subpage.classList.remove("translate-x-0");
        }
    };

    window.addEventListener("message", function (event) {
        var data = event && event.data;
        if (data && data.type === "WMS_REPORT_DATA" && Array.isArray(data.rows)) {
            window.setDataWmsReportMapping(data.rows, true);
        }
    });

    if (document.getElementById("map-rak-grid")) {
        window.initMappingRakWH2();
    }

    function getSelectedModalLevels() {
        return Array.from(document.querySelectorAll(".map-modal-level:checked")).map(function (el) {
            return String(el.value || "").trim().toUpperCase();
        });
    }

    function getSelectedRakRange() {
        var dariEl = document.getElementById("map-modal-rak-dari");
        var keEl = document.getElementById("map-modal-rak-ke");
        var dari = dariEl ? parseInt(dariEl.value, 10) : 4;
        var ke = keEl ? parseInt(keEl.value, 10) : 15;

        if (isNaN(dari)) dari = 4;
        if (isNaN(ke)) ke = 15;

        if (dari > ke) {
            var tmp = dari;
            dari = ke;
            ke = tmp;
        }
        return { dari: dari, ke: ke };
    }

    function isSlotExcludedFromEmptyPrint(rak, lvl, slot) {
        var lv = String(lvl || "").trim().toUpperCase();
        var s = Number(slot);

        // QC: 13 A 27 - 13 A 30
        if (String(rak) === "13" && lv === "A" && s >= 27 && s <= 30) return true;

        // Transit: 10 A 13 - 10 A 24 dan 11 A 13 - 11 A 24
        if (String(rak) === "10" && lv === "A" && s >= 13 && s <= 24) return true;
        if (String(rak) === "11" && lv === "A" && s >= 13 && s <= 24) return true;

        // Netral: 10 A 01 - 10 A 10 dan 11 A 07 - 11 A 10
        if (String(rak) === "10" && lv === "A" && s >= 1 && s <= 10) return true;
        if (String(rak) === "11" && lv === "A" && s >= 7 && s <= 10) return true;

        return false;
    }

    function isSlotIndentPenyiapan(key, indentMap, items) {
        if (indentMap && Array.isArray(indentMap[key]) && indentMap[key].length > 0) {
            return true;
        }

        if (typeof window.indentUtuhanMap === "object" && window.indentUtuhanMap) {
            var winIndents = window.indentUtuhanMap[key];
            if (Array.isArray(winIndents) && winIndents.length > 0) return true;
        }

        if (Array.isArray(items) && items.length > 0) {
            var hasIndentItem = items.some(function (it) {
                var raw = [
                    it && it.STATUS,
                    it && it.status,
                    it && it.KETERANGAN,
                    it && it.keterangan,
                    it && it.JENIS,
                    it && it.jenis
                ].join(" ").toUpperCase();
                return raw.indexOf("INDENT") !== -1;
            });
            if (hasIndentItem) return true;
        }

        return false;
    }

    function getEmptySlotsForPrint(options) {
        var opts = options || {};
        var allowedLevels = Array.isArray(opts.levels) && opts.levels.length
            ? opts.levels.map(function (lv) { return String(lv).trim().toUpperCase(); })
            : ["A", "B", "C"];

        var range = getSelectedRakRange();
        var rakMin = typeof opts.rakMin === "number" ? opts.rakMin : range.dari;
        var rakMax = typeof opts.rakMax === "number" ? opts.rakMax : range.ke;

        var dateEl = document.getElementById("map-filter-date");
        var selectedDateISO = dateEl && dateEl.value && typeof normalizeDateToISO === "function"
            ? normalizeDateToISO(dateEl.value)
            : "";
        var indentMap = typeof buildIndentUtuhanMap === "function"
            ? buildIndentUtuhanMap(selectedDateISO)
            : {};

        var sourceRows = typeof wmsRows !== "undefined" ? wmsRows : (window.wmsRows || []);
        var locMap = {};
        (sourceRows || []).forEach(function (item) {
            var rawLok = item.LOKASI_PALET || item.KODE_LOKASI || item.kode_lokasi || item.lokasi;
            var key = normalizeLokasi(rawLok);
            if (!key) return;
            if (!locMap[key]) locMap[key] = [];
            locMap[key].push(item);
        });

        var levelOrder = { A: 1, B: 2, C: 3, D: 4 };
        var hasil = [];

        (WH2_LAYOUT || []).forEach(function (cfg) {
            var rakNum = parseInt(cfg.rak, 10);
            if (isNaN(rakNum) || rakNum < rakMin || rakNum > rakMax) return;

            (cfg.levels || []).forEach(function (lvl) {
                var lvUpper = String(lvl).trim().toUpperCase();
                if (allowedLevels.indexOf(lvUpper) === -1) return;

                // Abaikan level talang air
                var isTalang = Array.isArray(cfg.talang) && cfg.talang.indexOf(lvl) !== -1;
                if (isTalang) return;

                var skipArr = (cfg.skip && cfg.skip[lvl]) || [];

                for (var s = 1; s <= cfg.maxSlot; s++) {
                    if (skipArr.indexOf(s) !== -1) continue;
                    if (isSlotExcludedFromEmptyPrint(rakNum, lvUpper, s)) continue;

                    var key = rakNum + "-" + lvUpper + "-" + s;
                    var items = locMap[key] || [];
                    if (items.length > 0) continue;

                    // Kecualikan slot yang masuk indent utuhan penyiapan
                    if (isSlotIndentPenyiapan(key, indentMap, items)) continue;

                    var pretty = rakNum + " " + lvUpper + " " + String(s).padStart(2, "0");
                    hasil.push({
                        key: key,
                        lokasi: pretty,
                        rak: rakNum,
                        level: lvUpper,
                        slot: s
                    });
                }
            });
        });

        // Urutkan: Rak kecil -> besar (4..15), lalu Nomor Slot kecil -> besar, lalu Level (A..D)
        hasil.sort(function (a, b) {
            if (a.rak !== b.rak) return a.rak - b.rak;
            if (a.slot !== b.slot) return a.slot - b.slot;
            var lva = levelOrder[a.level] || 99;
            var lvb = levelOrder[b.level] || 99;
            return lva - lvb;
        });

        return hasil;
    }

    function getPrintedTimestampLabel() {
        var now = new Date();
        var hariList = ["minggu", "senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];
        var hari = hariList[now.getDay()] || "";
        var tgl = String(now.getDate()).padStart(2, "0");
        var bln = String(now.getMonth() + 1).padStart(2, "0");
        var thn = now.getFullYear();
        var jam = String(now.getHours()).padStart(2, "0");
        var mnt = String(now.getMinutes()).padStart(2, "0");

        return "dicetak : " + hari + ", " + tgl + "/" + bln + "/" + thn + "-" + jam + ":" + mnt;
    }

    function buildEmptySlotGridHTML(rows, forPrint) {
        var list = Array.isArray(rows) ? rows : [];
        var colsPerRow = 10;
        var rowsPerBlock = 15;
        var slotsPerBlock = colsPerRow * rowsPerBlock;

        var totalBlocks = Math.max(1, Math.ceil(list.length / slotsPerBlock));
        var printedLabel = getPrintedTimestampLabel();
        var blocksHtml = "";

        for (var b = 0; b < totalBlocks; b++) {
            var blockStart = b * slotsPerBlock;
            var blockRowsHtml = "";

            for (var rIdx = 0; rIdx < rowsPerBlock; rIdx++) {
                var rowNum = rIdx + 1;
                var tdsHtml = "<td>" + rowNum + "</td>";

                for (var cIdx = 0; cIdx < colsPerRow; cIdx++) {
                    var slotIndex = blockStart + (rIdx * colsPerRow) + cIdx;
                    var item = list[slotIndex] || null;
                    tdsHtml += "<td>" + (item ? item.lokasi : "") + "</td>";
                }

                blockRowsHtml += "<tr>" + tdsHtml + "</tr>";
            }

            var extraStyle = (!forPrint && b > 0) ? " style='margin-top:24px;'" : "";

            blocksHtml +=
                "<div class='print-block-container'" + extraStyle + ">" +
                "<h3 class='print-form-main-title'>DAFTAR RAK KOSONG</h3>" +
                "<div style='text-align:right;font-size:8pt;color:#000000;margin:0 0 2px 0;line-height:1.2;'>" + printedLabel + "</div>" +
                "<table class='print-table-pure-excel'>" +
                "<thead>" +
                "<tr>" +
                "<th style='width: 6%;'>No</th>" +
                "<th style='width: 9.4%;'>1</th>" +
                "<th style='width: 9.4%;'>2</th>" +
                "<th style='width: 9.4%;'>3</th>" +
                "<th style='width: 9.4%;'>4</th>" +
                "<th style='width: 9.4%;'>5</th>" +
                "<th style='width: 9.4%;'>6</th>" +
                "<th style='width: 9.4%;'>7</th>" +
                "<th style='width: 9.4%;'>8</th>" +
                "<th style='width: 9.4%;'>9</th>" +
                "<th style='width: 9.4%;'>10</th>" +
                "</tr>" +
                "</thead>" +
                "<tbody>" + blockRowsHtml + "</tbody>" +
                "</table>" +
                "</div>";
        }

        return blocksHtml;
    }

    window.updatePreviewCetakRakKosong = function () {
        var levels = getSelectedModalLevels();
        var range = getSelectedRakRange();

        var rows = levels.length
            ? getEmptySlotsForPrint({ levels: levels, rakMin: range.dari, rakMax: range.ke })
            : [];

        var summaryEl = document.getElementById("map-preview-summary");
        var previewEl = document.getElementById("map-cetak-preview-body");

        var levelText = levels.length ? levels.join(", ") : "Tidak ada level dipilih";
        var rakText = range.dari === range.ke ? "Rak " + range.dari : "Rak " + range.dari + " - " + range.ke;

        if (summaryEl) {
            summaryEl.textContent = rakText + " • Level: " + levelText + " • Total Kosong: " + rows.length + " slot";
        }

        if (previewEl) {
            previewEl.innerHTML = buildEmptySlotGridHTML(rows, false);
        }

        return { rows: rows, levels: levels, range: range };
    };

    window.openModalCetakRakKosong = function () {
        var modal = document.getElementById("modal-cetak-rak-kosong");
        if (!modal) return;
        window.updatePreviewCetakRakKosong();
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    };

    window.closeModalCetakRakKosong = function () {
        var modal = document.getElementById("modal-cetak-rak-kosong");
        if (!modal) return;
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    };

    window.cetakRakKosongDariModal = function () {
        var data = window.updatePreviewCetakRakKosong();
        if (!data || !data.levels.length) {
            alert("Pilih minimal satu level (misalnya A, B, atau C) sebelum mencetak.");
            return;
        }

        var printArea = document.getElementById("map-print-empty-area");
        if (!printArea) {
            printArea = document.createElement("div");
            printArea.id = "map-print-empty-area";
            document.body.appendChild(printArea);
        } else if (printArea.parentElement !== document.body) {
            document.body.appendChild(printArea);
        }

        printArea.innerHTML = buildEmptySlotGridHTML(data.rows, true);

        setTimeout(function () {
            window.print();
        }, 80);
    };
})();