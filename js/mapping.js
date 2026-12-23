(function () {
    "use strict";

    var STORAGE_KEY = "marimas_wms_report_rows_v1";
    var WMS_RTDB_URL = "https://bank-data-cbd97-default-rtdb.asia-southeast1.firebasedatabase.app/stok_cache.json";
    var wmsRows = [];
    var selectedSlotKey = null;
    var toastTimer = null;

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
            netralRange: { level: "A", from: 7, to: 10 }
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
            var card = document.createElement("div");
            card.className = "bg-[#121315] border border-[#2A2D32] rounded-2xl p-2.5 min-w-[980px]";

            var headerWrap = document.createElement("div");
            headerWrap.className = "flex items-center gap-1 mb-1.5";

            var rakBadge = document.createElement("div");
            rakBadge.className = "w-11 text-[11px] font-bold text-gray-300 shrink-0";
            rakBadge.textContent = "RAK " + String(cfg.rak).padStart(2, "0");
            headerWrap.appendChild(rakBadge);

            var prodBanner = document.createElement("div");
            prodBanner.className = "w-28 h-5 rounded bg-sky-400/20 border border-sky-400/30 text-[9px] font-bold text-sky-200 flex items-center justify-center shrink-0";
            prodBanner.textContent = "AREA PRODUKSI";
            headerWrap.appendChild(prodBanner);

            card.appendChild(headerWrap);

            cfg.levels.forEach(function (lvl) {
                var line = document.createElement("div");
                line.className = "flex items-center gap-1 mb-1 w-full";

                var lvlTag = document.createElement("div");
                lvlTag.className = "w-11 text-[10px] font-bold text-gray-300 shrink-0";
                lvlTag.textContent = cfg.rak + " " + lvl;
                line.appendChild(lvlTag);

                var prodCol = document.createElement("div");
                prodCol.className = "w-28 h-5 rounded bg-sky-400/10 border border-sky-400/15 shrink-0";
                line.appendChild(prodCol);

                var slotsRow = document.createElement("div");
                slotsRow.className = "ml-auto flex items-center justify-end gap-1";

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

                    var matchSearch =
                        !search ||
                        pretty.indexOf(search) !== -1 ||
                        key.indexOf(search) !== -1 ||
                        items.some(function (it) {
                            return String(it.KODE || it.kode || "").toUpperCase().indexOf(search) !== -1;
                        });

                    var matchStatus =
                        statusFilter === "all" ||
                        (statusFilter === "filled" && isFilled) ||
                        (statusFilter === "empty" && !isFilled);

                    var btn = document.createElement("button");
                    btn.type = "button";
                    btn.textContent = String(s);

                    var cls = "w-6 h-5 text-[9px] font-bold rounded flex items-center justify-center border shrink-0 transition cursor-pointer ";
                    if (isTalang) {
                        cls += "bg-red-600 text-white border-red-400";
                    } else if (inTransit) {
                        cls += isFilled
                            ? "bg-yellow-300 text-black border-yellow-100 ring-1 ring-[#B8F230]"
                            : "bg-yellow-400/90 text-black border-yellow-200";
                    } else if (inNetral) {
                        cls += isFilled
                            ? "bg-purple-400 text-black border-purple-200 ring-1 ring-[#B8F230]"
                            : "bg-purple-500/75 text-white border-purple-300/60";
                    } else if (isFilled) {
                        cls += "bg-[#B8F230] text-black border-[#B8F230] hover:bg-[#a6e022]";
                    } else {
                        cls += "bg-[#1B1D20] text-gray-400 border-white/10 hover:border-white/30";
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
                    btn.title = isFilled
                        ? pretty + tagArea + " • " + items.map(function (it) {
                            return (it.KODE || it.kode) + " (" + (it.QTY_STOK ?? it.STOK ?? it.stok ?? 0) + ")";
                        }).join(", ")
                        : pretty + tagArea + " • Kosong";

                    (function (pCode, listItems, k, areaLabel) {
                        btn.addEventListener("click", function () {
                            selectedSlotKey = k;
                            var prefix = "Rak " + pCode + (areaLabel ? " [" + areaLabel + "]" : "");
                            if (!listItems || !listItems.length) {
                                showMappingToast(prefix + " • Kosong");
                            } else {
                                var ringkas = listItems.map(function (it) {
                                    var kd = it.KODE || it.kode || "-";
                                    var st = it.QTY_STOK ?? it.STOK ?? it.stok ?? 0;
                                    var ex = it.EXPDATE || it.expdate || "-";
                                    return kd + " (" + st + ", Exp: " + ex + ")";
                                }).join(" | ");
                                showMappingToast(prefix + " • " + ringkas);
                            }
                            window.renderMappingRakWH2();
                        });
                    })(pretty, items, key, inTransit ? "TRANSIT" : (inNetral ? "NETRAL" : ""));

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
})();