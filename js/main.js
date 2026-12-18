const SHEET_ID = "17QH5BKXgwZJexRd34iD4tC_nJckI4HVT1TrK3yGiCOA";

function getSheetUrl(sheetName) {
    return `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}&_t=${Date.now()}`;
}

const SHEETS = {
    PRINCIPAL: "Hoja 1",
    PANOL: "Pañol",
    RRHH: "RRHH_Sectores",
    COMBUSTIBLE: "Combustible",
    EQUIPOS: "Equipos_Criticos"
};

let rawDataPrincipal = [];
let charts = {};

const COORDS_MAPA_PLANTA = [
    // Zona Izquierda Superior (Digestión, Deshidratación M2, Gasómetro, etc.)
    { sector: "Antorcha", x: 3.5, y: 12 },
    { sector: "Almacenador", x: 8.5, y: 16 },
    { sector: "Deshidratación M2", x: 5.5, y: 31 },
    { sector: "Drenajes de Deshidratación", x: 11.5, y: 24 },
    { sector: "Caldera", x: 14.5, y: 26 },
    { sector: "Gasómetro", x: 17.5, y: 15 },
    { sector: "Digestión", x: 16.5, y: 34 },
    { sector: "Mixtos", x: 21.5, y: 21 },
    { sector: "Aguas Excedentes", x: 20.5, y: 28 },
    { sector: "Flotación", x: 23.0, y: 28 },
    { sector: "Drenajes Generales", x: 22.0, y: 36 },
    { sector: "Espesador", x: 27.5, y: 29 },
    { sector: "Parshall Descarga al río", x: 36.5, y: 23 },

    // Zona Izquierda Inferior (Reactores 1-4, Clarificadores 1-4, Soplantes M2)
    { sector: "Grupo Electrógeno", x: 11.5, y: 56 },
    { sector: "Sala de Soplantes M2", x: 10.5, y: 71 },
    { sector: "Reactor 1", x: 15.0, y: 53 },
    { sector: "Reactor 2", x: 15.0, y: 59 },
    { sector: "Reactor 3", x: 15.0, y: 65 },
    { sector: "Reactor 4", x: 15.0, y: 71 },
    { sector: "Cámara de Recirculación de Lodos", x: 20.5, y: 63 },
    { sector: "Clarificador 1", x: 24.5, y: 49 },
    { sector: "Clarificador 2", x: 31.0, y: 50 },
    { sector: "Cámara Distribución Clarificadores", x: 28.0, y: 58 },
    { sector: "Clarificador 3", x: 24.5, y: 68 },
    { sector: "Clarificador 4", x: 31.0, y: 68 },

    // Zona Central (M1: Deshidratación M1, Clarificadores A/B/C, Reactores A/B/C)
    { sector: "Parshall Descarga al río", x: 40.5, y: 42 },
    { sector: "Sistema de Lavado", x: 44.5, y: 43 },
    { sector: "Deshidratación M1", x: 40.0, y: 54 },
    { sector: "Torre Tanque", x: 37.5, y: 66 },
    { sector: "Grupo Electrógeno", x: 40.5, y: 66 },
    { sector: "Sala de Soplantes M1", x: 43.5, y: 67 },
    { sector: "Clarificador C", x: 47.5, y: 49 },
    { sector: "Clarificador B", x: 52.5, y: 46 },
    { sector: "Clarificador A", x: 57.5, y: 49 },
    { sector: "Recirculación", x: 54.5, y: 57 },
    { sector: "Partidora a Sedimentadores", x: 52.0, y: 63 },
    { sector: "Reactor C", x: 48.0, y: 73 },
    { sector: "Reactor B", x: 53.5, y: 73 },
    { sector: "Reactor A", x: 59.0, y: 73 },
    { sector: "Partidora a Reactores", x: 54.5, y: 82 },
    { sector: "Pretratamiento M1", x: 65.5, y: 79 },

    // Zona Derecha (Sedimentadores M2, Pretratamiento M2, Desarenador, Grasa)
    { sector: "Sedimentador 2 M2", x: 83.5, y: 72 },
    { sector: "Recirculación", x: 87.5, y: 64 },
    { sector: "Sedimentador 1 M2", x: 90.5, y: 72 },
    { sector: "Sistema de Drenajes", x: 88.5, y: 81 },
    { sector: "Grasa", x: 96.0, y: 62 },
    { sector: "Desarenador", x: 96.0, y: 71 },
    { sector: "Pretratamiento M2", x: 96.0, y: 80 }
];

// ============================================================================
// UTILIDADES
// ============================================================================
function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
}

function num(val) {
    if (val === null || val === undefined || val === "") return 0;
    if (typeof val === "number") return isNaN(val) ? 0 : val;
    let s = String(val).replace(/\$/g, "").replace(/%/g, "").replace(/\s+/g, "").trim();
    if (s.includes(",") && s.includes(".")) {
        if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
            s = s.replace(/\./g, "").replace(",", ".");
        } else {
            s = s.replace(/,/g, "");
        }
    } else if (s.includes(",")) {
        s = s.replace(",", ".");
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, "");
    }
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
}

function col(row, name) {
    if (!row) return "";
    if (row[name] !== undefined) return row[name];
    const target = String(name).toLowerCase().trim();
    for (const k of Object.keys(row)) {
        if (String(k).toLowerCase().trim() === target) return row[k];
    }
    return "";
}

function sumCol(rows, colName) {
    return rows.reduce((acc, r) => acc + num(col(r, colName)), 0);
}

function avgCol(rows, colName) {
    const valid = rows.map(r => num(col(r, colName))).filter(v => v > 0);
    if (!valid.length) return 0;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
}

function lastNonZero(rows, colName) {
    for (let i = rows.length - 1; i >= 0; i--) {
        const v = num(col(rows[i], colName));
        if (v > 0) return v;
    }
    return 0;
}

function fmtInt(n) {
    return Math.round(n || 0).toLocaleString("es-AR");
}

function fmtDec(n, dec = 1) {
    return (n || 0).toLocaleString("es-AR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function fmtMoney(n) {
    return "$ " + Math.round(n || 0).toLocaleString("es-AR");
}

function normalizeTxt(str) {
    return String(str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[()]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function getMonthIndex(fechaStr) {
    if (!fechaStr) return -1;
    const s = String(fechaStr).trim();
    const m1 = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
    if (m1) {
        const idx = parseInt(m1[2], 10) - 1;
        if (idx >= 0 && idx < 12) return idx;
    }
    const m2 = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
    if (m2) {
        const idx = parseInt(m2[2], 10) - 1;
        if (idx >= 0 && idx < 12) return idx;
    }
    return -1;
}

function getMonthKey(fechaStr) {
    if (!fechaStr) return "Sin fecha";
    const s = String(fechaStr).trim();
    const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const m1 = s.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})/);
    if (m1) {
        const idx = parseInt(m1[2], 10) - 1;
        const yr = m1[3].slice(-2);
        if (idx >= 0 && idx < 12) return `${meses[idx]} ${yr}`;
    }
    const m2 = s.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
    if (m2) {
        const idx = parseInt(m2[2], 10) - 1;
        const yr = m2[1].slice(-2);
        if (idx >= 0 && idx < 12) return `${meses[idx]} ${yr}`;
    }
    return s;
}

function destroyChart(id) {
    if (charts[id]) {
        charts[id].destroy();
        delete charts[id];
    }
}

function baseOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { labels: { color: "#ffffff", font: { size: 11 } } }
        },
        scales: {
            x: { ticks: { color: "#94a3b8", font: { size: 11 } }, grid: { color: "#1e293b" } },
            y: { ticks: { color: "#94a3b8", font: { size: 11 } }, grid: { color: "#1e293b" }, beginAtZero: true }
        }
    };
}

function renderSimpleBar(canvasId, labels, data, label, color) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    charts[canvasId] = new Chart(ctx, {
        type: "bar",
        data: {
            labels,
            datasets: [{
                label,
                data,
                backgroundColor: color,
                borderRadius: 6
            }]
        },
        options: baseOptions()
    });
}

function renderDoughnut(canvasId, labels, data, colors) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;
    charts[canvasId] = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "60%",
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "#ffffff",
                        font: { size: 12 },
                        padding: 14
                    }
                }
            }
        }
    });
}

function renderHorizontalBar(canvasId, labels, data, color, minRows = 0) {
    destroyChart(canvasId);
    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    const pares = labels.map((lbl, i) => ({ lbl, val: data[i] })).sort((a, b) => b.val - a.val);
    const sortedLabels = pares.map(p => p.lbl);
    const sortedData = pares.map(p => p.val);

    const filasEfectivas = Math.max(sortedLabels.length, minRows, 8);
    const alturaPx = Math.max(340, filasEfectivas * 28 + 60);
    if (ctx.parentElement) {
        ctx.parentElement.style.height = `${alturaPx}px`;
    }

    charts[canvasId] = new Chart(ctx, {
        type: "bar",
        data: {
            labels: sortedLabels,
            datasets: [{
                label: "Intervenciones",
                data: sortedData,
                backgroundColor: color,
                borderRadius: 4,
                barThickness: 16,
                maxBarThickness: 18
            }]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: { precision: 0, color: "#94a3b8" },
                    grid: { color: "#1e293b" }
                },
                y: {
                    ticks: {
                        color: "#e2e8f0",
                        font: { size: 11 },
                        autoSkip: false
                    },
                    grid: { display: false }
                }
            }
        }
    });
}

// ============================================================================
// PESTAÑAS
// ============================================================================
function openTab(tabId, evt) {
    document.querySelectorAll(".tab-content").forEach(t => {
        t.classList.add("hidden");
        t.classList.remove("block");
    });
    const target = document.getElementById(tabId);
    if (target) {
        target.classList.remove("hidden");
        target.classList.add("block");
    }

    document.querySelectorAll(".tab-btn").forEach(b => {
        b.classList.remove("border-cyan-500", "text-cyan-400");
        b.classList.add("border-transparent", "text-slate-400");
    });
    if (evt && evt.currentTarget) {
        evt.currentTarget.classList.remove("border-transparent", "text-slate-400");
        evt.currentTarget.classList.add("border-cyan-500", "text-cyan-400");
    }

    setTimeout(() => {
        Object.values(charts).forEach(ch => ch && ch.resize());
    }, 50);
}

// ============================================================================
// CARGA DE DATOS
// ============================================================================
function fetchSheet(sheetName) {
    return new Promise((resolve) => {
        Papa.parse(getSheetUrl(sheetName), {
            download: true,
            header: true,
            skipEmptyLines: true,
            complete: (res) => resolve(res.data || []),
            error: () => resolve([])
        });
    });
}

window.onload = async () => {
    if (typeof lucide !== "undefined") lucide.createIcons();
    const label = document.getElementById("dataSourceLabel");

    try {
        const [rowsPrincipal, rowsPanol, rowsRrhh, rowsCombustible, rowsEquipos] = await Promise.all([
            fetchSheet(SHEETS.PRINCIPAL),
            fetchSheet(SHEETS.PANOL),
            fetchSheet(SHEETS.RRHH),
            fetchSheet(SHEETS.COMBUSTIBLE),
            fetchSheet(SHEETS.EQUIPOS)
        ]);

        if (!rowsPrincipal.length) {
            throw new Error("No se pudieron leer registros de Hoja 1");
        }

        rawDataPrincipal = rowsPrincipal;

        renderResumen(rowsPrincipal);
        renderProceso(rowsPrincipal);
        renderFuncionamiento(rowsPrincipal, rowsEquipos);
        renderMantenimiento(rowsPrincipal);
        renderControlYGestion(rowsPrincipal, rowsPanol, rowsRrhh, rowsCombustible);

        if (label) {
            label.textContent = "Datos en vivo (Google Sheets)";
            label.className = "text-xs font-medium px-3 py-1.5 bg-emerald-950/80 text-emerald-400 rounded-full border border-emerald-700/60";
        }
    } catch (e) {
        console.error(e);
        if (label) {
            label.textContent = "Error de conexión con Google Sheets";
            label.className = "text-xs font-medium px-3 py-1.5 bg-red-950/80 text-red-400 rounded-full border border-red-700/60";
        }
    }
};

// ============================================================================
// 1. RESUMEN GENERAL
// ============================================================================
function renderResumen(rows) {
    const m1DboEnt = avgCol(rows, "dbo_ent_m1"), m1DboSal = avgCol(rows, "dbo_sal_m1");
    const m1DqoEnt = avgCol(rows, "dqo_ent_m1"), m1DqoSal = avgCol(rows, "dqo_sal_m1");
    const m1MesEnt = avgCol(rows, "mes_ent_m1"), m1MesSal = avgCol(rows, "mes_sal_m1");

    const m2DboEnt = avgCol(rows, "dbo_ent_m2"), m2DboSal = avgCol(rows, "dbo_sal_m2");
    const m2DqoEnt = avgCol(rows, "dqo_ent_m2"), m2DqoSal = avgCol(rows, "dqo_sal_m2");
    const m2MesEnt = avgCol(rows, "mes_ent_m2"), m2MesSal = avgCol(rows, "mes_sal_m2");

    const qDisM1 = lastNonZero(rows, "caudal_dis_m1") || 0.3;
    const qTratM1 = avgCol(rows, "caudal_trat_m1") / 86400;
    const qDisM2 = lastNonZero(rows, "caudal_dis_m2") || 0.9;
    const qTratM2 = avgCol(rows, "caudal_trat_m2") / 86400;

    // Módulo 1: TS1, TS2, TS3
    const eM1Ts1 = sumCol(rows, "energia_m1_ts1");
    const eM1Ts2 = sumCol(rows, "energia_m1_ts2");
    const eM1Ts3 = sumCol(rows, "energia_m1_ts3");
    const eM1 = eM1Ts1 + eM1Ts2 + eM1Ts3;

    // Módulo 2: SET1, SET2, SET3
    const eM2Set1 = sumCol(rows, "energia_m2_set1");
    const eM2Set2 = sumCol(rows, "energia_m2_set2");
    const eM2Set3 = sumCol(rows, "energia_m2_set3");
    const eM2 = eM2Set1 + eM2Set2 + eM2Set3;

    const eTotal = sumCol(rows, "energia_total") || (eM1 + eM2);

    const volM1 = rows.reduce((a, r) => a + num(col(r, "caudal_trat_m1")), 0);
    const volM2 = rows.reduce((a, r) => a + num(col(r, "caudal_trat_m2")), 0);

    setText("m1_dbo_ent", fmtInt(m1DboEnt));
    setText("m1_dbo_sal", fmtInt(m1DboSal));
    setText("m1_dqo_ent", fmtInt(m1DqoEnt));
    setText("m1_dqo_sal", fmtInt(m1DqoSal));
    setText("m1_mes_ent", fmtInt(m1MesEnt));
    setText("m1_mes_sal", fmtInt(m1MesSal));
    setText("m1_caudal_dis", fmtDec(qDisM1, 1));
    setText("m1_caudal_trat", fmtDec(qTratM1, 2));
    setText("m1_energia_val", fmtInt(eM1));
    setText("m1_kw_m3", fmtDec(volM1 > 0 ? eM1 / volM1 : 0, 3));

    setText("m2_dbo_ent", fmtInt(m2DboEnt));
    setText("m2_dbo_sal", fmtInt(m2DboSal));
    setText("m2_dqo_ent", fmtInt(m2DqoEnt));
    setText("m2_dqo_sal", fmtInt(m2DqoSal));
    setText("m2_mes_ent", fmtInt(m2MesEnt));
    setText("m2_mes_sal", fmtInt(m2MesSal));
    setText("m2_caudal_dis", fmtDec(qDisM2, 1));
    setText("m2_caudal_trat", fmtDec(qTratM2, 2));
    setText("m2_energia_val", fmtInt(eM2));
    setText("m2_kw_m3", fmtDec(volM2 > 0 ? eM2 / volM2 : 0, 3));

    const admin = sumCol(rows, "rrhh_admin");
    const oper = sumCol(rows, "rrhh_operativo");
    setText("rrhh_total_lbl", fmtInt(admin + oper));
    setText("rrhh_admin_lbl", fmtInt(admin));
    setText("rrhh_operativo_lbl", fmtInt(oper));
    setText("hs_extra_lbl", fmtInt(sumCol(rows, "hs_extra")));
    setText("hs_normales_lbl", fmtInt(sumCol(rows, "hs_normales")));

    const hsPrev = sumCol(rows, "horas_prev");
    const hsCorr = sumCol(rows, "horas_corr");
    const hsTareas = sumCol(rows, "horas_tareas");
    setText("mant_prev", fmtInt(sumCol(rows, "mant_preventivos")));
    setText("mant_corr", fmtInt(sumCol(rows, "mant_correctivos")));
    setText("mant_act", fmtInt(sumCol(rows, "mant_actividades") + sumCol(rows, "mant_generales")));
    setText("res_hs_prev", fmtInt(hsPrev));
    setText("res_hs_corr", fmtInt(hsCorr));
    setText("res_hs_tareas", fmtInt(hsTareas));
    setText("res_hs_total", fmtInt(hsPrev + hsCorr + hsTareas));

    const bioTot = sumCol(rows, "biosolidos_ton") || (sumCol(rows, "biosolidos_ton_m1") + sumCol(rows, "biosolidos_ton_m2"));
    setText("tot_energia", fmtInt(eTotal));
    setText("tot_biosolidos", fmtInt(bioTot));
    setText("tot_arenas", fmtInt(sumCol(rows, "arenas_ton")));
    setText("tot_polimero", fmtInt(sumCol(rows, "polimero_kg")));

    const mensual = {};
    rows.forEach(r => {
        const f = col(r, "fecha");
        if (!f) return;
        const k = getMonthKey(f);
        if (!mensual[k]) mensual[k] = { energia: 0, biosolidos: 0, arenas: 0, polimero: 0 };
        mensual[k].energia += num(col(r, "energia_total"));
        mensual[k].biosolidos += (num(col(r, "biosolidos_ton")) || (num(col(r, "biosolidos_ton_m1")) + num(col(r, "biosolidos_ton_m2"))));
        mensual[k].arenas += num(col(r, "arenas_ton"));
        mensual[k].polimero += num(col(r, "polimero_kg"));
    });

    const mLabels = Object.keys(mensual);
    renderSimpleBar("chartMensualEnergia", mLabels, mLabels.map(k => mensual[k].energia), "Energía (kWh)", "#facc15");
    renderSimpleBar("chartMensualBiosolidos", mLabels, mLabels.map(k => mensual[k].biosolidos), "Biosólidos (Ton)", "#d97706");
    renderSimpleBar("chartMensualArenas", mLabels, mLabels.map(k => mensual[k].arenas), "RSU (Ton)", "#fb923c");
    renderSimpleBar("chartMensualPolimero", mLabels, mLabels.map(k => mensual[k].polimero), "Polímero (Kg)", "#818cf8");

    destroyChart("chartEnergiaSectores");
    const ctxES = document.getElementById("chartEnergiaSectores");
    if (ctxES) {
        const valoresSets = [eM1Ts1, eM1Ts2, eM1Ts3, eM2Set1, eM2Set2, eM2Set3];
        const totalSets = valoresSets.reduce((a, b) => a + b, 0);

        charts["chartEnergiaSectores"] = new Chart(ctxES, {
            type: "doughnut",
            data: {
                labels: [
                    "M1 - TS1 - Módulo 1",
                    "M1 - TS2 - Módulo 1",
                    "M1 - TS3 - Módulo 1",
                    "M2 - SET1 - Pretratamiento",
                    "M2 - SET2 - Recirculación de Lodos",
                    "M2 - SET3 -"
                ],
                datasets: [{
                    data: valoresSets,
                    backgroundColor: [
                        "#22d3ee",
                        "#06b6d4",
                        "#0284c7",
                        "#34d399",
                        "#10b981",
                        "#059669"
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "60%",
                plugins: {
                    legend: {
                        position: "right",
                        align: "center",
                        labels: {
                            color: "#ffffff",
                            font: { size: 12 },
                            padding: 14
                        }
                    },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleColor: "#ffffff",
                        bodyColor: "#ffffff",
                        borderWidth: 0,
                        padding: 10,
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed || 0;
                                const pct = totalSets > 0 ? ((val / totalSets) * 100).toFixed(1) : "0.0";
                                return ` ${fmtInt(val)} kWh (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }
}

// ============================================================================
// 2. PROCESO
// ============================================================================
function renderProceso(rows) {
    const calcRem = (ent, sal) => (ent > 0 ? Math.max(0, ((ent - sal) / ent) * 100) : 0);

    const m1DboEntAvg = avgCol(rows, "dbo_ent_m1");
    const m1DboSalAvg = avgCol(rows, "dbo_sal_m1");
    const m1DqoEntAvg = avgCol(rows, "dqo_ent_m1");
    const m1DqoSalAvg = avgCol(rows, "dqo_sal_m1");
    const m1MesEntAvg = avgCol(rows, "mes_ent_m1");
    const m1MesSalAvg = avgCol(rows, "mes_sal_m1");

    setText("proc_dbo_ent_m1", fmtInt(m1DboEntAvg));
    setText("proc_dbo_sal_m1", fmtInt(m1DboSalAvg));
    setText("proc_rem_dbo_m1", fmtDec(calcRem(sumCol(rows, "dbo_ent_m1"), sumCol(rows, "dbo_sal_m1")), 1));

    setText("proc_dqo_ent_m1", fmtInt(m1DqoEntAvg));
    setText("proc_dqo_sal_m1", fmtInt(m1DqoSalAvg));
    setText("proc_rem_dqo_m1", fmtDec(calcRem(sumCol(rows, "dqo_ent_m1"), sumCol(rows, "dqo_sal_m1")), 1));

    setText("proc_mes_ent_m1", fmtInt(m1MesEntAvg));
    setText("proc_mes_sal_m1", fmtInt(m1MesSalAvg));
    setText("proc_rem_mes_m1", fmtDec(calcRem(sumCol(rows, "mes_ent_m1"), sumCol(rows, "mes_sal_m1")), 1));

    setText("proc_norma_m1", fmtInt(sumCol(rows, "fuera_norma_m1")));

    const m2DboEntAvg = avgCol(rows, "dbo_ent_m2");
    const m2DboSalAvg = avgCol(rows, "dbo_sal_m2");
    const m2DqoEntAvg = avgCol(rows, "dqo_ent_m2");
    const m2DqoSalAvg = avgCol(rows, "dqo_sal_m2");
    const m2MesEntAvg = avgCol(rows, "mes_ent_m2");
    const m2MesSalAvg = avgCol(rows, "mes_sal_m2");

    setText("proc_dbo_ent_m2", fmtInt(m2DboEntAvg));
    setText("proc_dbo_sal_m2", fmtInt(m2DboSalAvg));
    setText("proc_rem_dbo_m2", fmtDec(calcRem(sumCol(rows, "dbo_ent_m2"), sumCol(rows, "dbo_sal_m2")), 1));

    setText("proc_dqo_ent_m2", fmtInt(m2DqoEntAvg));
    setText("proc_dqo_sal_m2", fmtInt(m2DqoSalAvg));
    setText("proc_rem_dqo_m2", fmtDec(calcRem(sumCol(rows, "dqo_ent_m2"), sumCol(rows, "dqo_sal_m2")), 1));

    setText("proc_mes_ent_m2", fmtInt(m2MesEntAvg));
    setText("proc_mes_sal_m2", fmtInt(m2MesSalAvg));
    setText("proc_rem_mes_m2", fmtDec(calcRem(sumCol(rows, "mes_ent_m2"), sumCol(rows, "mes_sal_m2")), 1));

    setText("proc_norma_m2", fmtInt(sumCol(rows, "fuera_norma_m2")));

    const volM1 = sumCol(rows, "biosolidos_ton_m1") || sumCol(rows, "biosolidos_m1") || sumCol(rows, "bio_vol_m1");
    const msM1 = avgCol(rows, "porc_ms_m1") || avgCol(rows, "bio_ms_m1");
    const tonM1 = sumCol(rows, "ton_ms_m1") || sumCol(rows, "bio_ton_m1") || (volM1 * (msM1 / 100));

    const volM2 = sumCol(rows, "biosolidos_ton_m2") || sumCol(rows, "biosolidos_m2") || sumCol(rows, "bio_vol_m2");
    const msM2 = avgCol(rows, "porc_ms_m2") || avgCol(rows, "bio_ms_m2");
    const tonM2 = sumCol(rows, "ton_ms_m2") || sumCol(rows, "bio_ton_m2") || (volM2 * (msM2 / 100));

    setText("bio_vol_m1", fmtInt(volM1));
    setText("bio_ms_m1", fmtDec(msM1, 1));
    setText("bio_ton_m1", fmtDec(tonM1, 1));
    setText("bio_vol_m2", fmtInt(volM2));
    setText("bio_ms_m2", fmtDec(msM2, 1));
    setText("bio_ton_m2", fmtDec(tonM2, 1));

    const rowsF = rows.filter(r => col(r, "fecha") !== "");
    const fLabels = rowsF.map(r => col(r, "fecha"));
    destroyChart("chartCaudalesLine");
    const ctxC = document.getElementById("chartCaudalesLine");
    if (ctxC) {
        charts["chartCaudalesLine"] = new Chart(ctxC, {
            type: "line",
            data: {
                labels: fLabels,
                datasets: [
                    { label: "Caudal M1 (m³/s)", data: rowsF.map(r => num(col(r, "caudal_trat_m1")) / 86400), borderColor: "#22d3ee", tension: 0.3 },
                    { label: "Caudal M2 (m³/s)", data: rowsF.map(r => num(col(r, "caudal_trat_m2")) / 86400), borderColor: "#34d399", tension: 0.3 }
                ]
            },
            options: baseOptions()
        });
    }

    updateChartLimites("dbo_ent", null);

    const desvios = [];
    rows.forEach(r => {
        const f = col(r, "fecha");
        const fn1 = num(col(r, "fuera_norma_m1"));
        const fn2 = num(col(r, "fuera_norma_m2"));
        const mot = col(r, "motivo_desvio") || col(r, "motivo_norma") || col(r, "observaciones") || "Desvío registrado en parámetro de vuelco";
        if (fn1 > 0 || fn2 > 0) {
            desvios.push({ fecha: f || "Fecha s/d", motivo: mot });
        }
    });

    const restantes = 37 - desvios.length;
    setText("dias_restantes_norma", restantes);
    const elRestantes = document.getElementById("dias_restantes_norma");
    if (elRestantes) {
        elRestantes.classList.toggle("text-red-400", restantes < 0);
        elRestantes.classList.toggle("text-white", restantes >= 0);
    }

    const contFechas = document.getElementById("fechas_fuera_norma");
    if (contFechas) {
        if (!desvios.length) {
            contFechas.innerHTML = `<span class="text-emerald-400 text-xs bg-emerald-950/60 border border-emerald-800 px-3 py-1.5 rounded-full">Sin días fuera de norma registrados</span>`;
        } else {
            contFechas.innerHTML = desvios.map(d => `
                <button type="button" onclick="abrirModalDesvio('${String(d.fecha).replace(/'/g, "")}', '${String(d.motivo).replace(/'/g, "")}')"
                    class="text-xs font-semibold bg-red-950/70 hover:bg-red-900 text-red-300 px-3 py-1.5 rounded-full border border-red-700/60 transition">
                    ${d.fecha}
                </button>
            `).join("");
        }
    }
}

function updateChartLimites(param, btn) {
    if (btn) {
        document.querySelectorAll(".chart-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
    }

    const limites = { dbo_ent: 200, dbo_sal: 30, dqo_sal: 125, mes_sal: 35 };
    const limiteVal = limites[param] || 30;

    const rowsF = rawDataPrincipal.filter(r => col(r, "fecha") !== "");
    const labels = rowsF.map(r => col(r, "fecha"));
    const dataM1 = rowsF.map(r => { const v = num(col(r, `${param}_m1`)); return v === 0 ? null : v; });
    const dataM2 = rowsF.map(r => { const v = num(col(r, `${param}_m2`)); return v === 0 ? null : v; });

    destroyChart("chartLimitesLine");
    const ctx = document.getElementById("chartLimitesLine");
    if (!ctx) return;

    charts["chartLimitesLine"] = new Chart(ctx, {
        type: "line",
        data: {
            labels,
            datasets: [
                {
                    label: "Módulo 1",
                    data: dataM1,
                    showLine: false,
                    borderColor: "#22d3ee",
                    backgroundColor: "#22d3ee",
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: "Módulo 2",
                    data: dataM2,
                    showLine: false,
                    borderColor: "#34d399",
                    backgroundColor: "#34d399",
                    pointRadius: 4,
                    pointHoverRadius: 6
                },
                {
                    label: `Límite Norma (${limiteVal} mg/L)`,
                    data: labels.map(() => limiteVal),
                    borderColor: "#ef4444",
                    borderDash: [6, 6],
                    pointRadius: 0,
                    pointHoverRadius: 0
                }
            ]
        },
        options: baseOptions()
    });
}

function abrirModalDesvio(fecha, motivo) {
    setText("modalFecha", fecha);
    setText("modalMotivo", motivo);
    const m = document.getElementById("modalDesvio");
    if (m) m.classList.remove("hidden");
}

// ============================================================================
// 3. FUNCIONAMIENTO
// ============================================================================
function renderFuncionamiento(rowsPrincipal, rowsEquipos) {
    const rsuTot = sumCol(rowsPrincipal, "arenas_ton");
    setText("func_cant_rsu", fmtInt(rsuTot));
    setText("func_cant_ot", fmtInt(sumCol(rowsPrincipal, "cant_ot")));

    const equipos = (rowsEquipos || [])
        .filter(r => String(col(r, "equipo")).trim() !== "")
        .map(r => {
            const nombre = String(col(r, "equipo")).trim();
            const sector = String(col(r, "sector_mapa") || "").trim();
            const estado = String(col(r, "estado") || "OPERATIVO").trim();
            const detalle = String(col(r, "detalle") || "").trim();
            const estNorm = normalizeTxt(estado);

            let nivel = 1;
            if (estNorm.includes("reparaci")) nivel = 2;
            if (estNorm.includes("fuera")) nivel = 3;

            return { nombre, sector, estado, detalle, nivel };
        });

    setText("total_eq_criticos", `${equipos.length} equipos`);

    const capa = document.getElementById("capa_marcadores_planta");
    if (capa) {
        capa.innerHTML = COORDS_MAPA_PLANTA.map(pt => {
            const ptNorm = normalizeTxt(pt.sector);
            const relacionados = equipos.filter(eq => {
                const secNorm = normalizeTxt(eq.sector);
                if (!secNorm) return false;
                return secNorm.includes(ptNorm) || ptNorm.includes(secNorm);
            });

            let dotClass = "bg-slate-400 border-slate-950";
            if (relacionados.length > 0) {
                const maxNivel = Math.max(...relacionados.map(e => e.nivel));
                if (maxNivel === 3) {
                    dotClass = "bg-red-500 border-slate-950 shadow-[0_0_8px_#ef4444]";
                } else if (maxNivel === 2) {
                    dotClass = "bg-amber-400 border-slate-950 shadow-[0_0_8px_#fbbf24]";
                } else {
                    dotClass = "bg-emerald-400 border-slate-950 shadow-[0_0_8px_#10b981]";
                }
            }

            return `
                <div style="left:${pt.x}%; top:${pt.y}%;" class="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10">
                    <span class="w-3 h-3 rounded-full border-2 ${dotClass} mb-0.5"></span>
                    <span class="bg-slate-950/90 border border-slate-600/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow-md whitespace-nowrap">
                        ${pt.sector}
                    </span>
                </div>
            `;
        }).join("");
    }

    const lista = document.getElementById("lista_equipos_criticos");
    if (lista) {
        if (!equipos.length) {
            lista.innerHTML = `<div class="text-center py-8 text-slate-500 text-sm italic col-span-full">Sin equipos críticos registrados</div>`;
        } else {
            lista.innerHTML = equipos.map(eq => {
                let badgeClass = "bg-emerald-500/15 text-emerald-400 border-emerald-500/30";
                let dotClass = "bg-emerald-400";

                if (eq.nivel === 2) {
                    badgeClass = "bg-amber-500/15 text-amber-300 border-amber-500/30";
                    dotClass = "bg-amber-400 animate-pulse";
                } else if (eq.nivel === 3) {
                    badgeClass = "bg-red-500/15 text-red-400 border-red-500/30";
                    dotClass = "bg-red-500";
                }

                const mostrarRecuadro = eq.nivel === 2 || eq.nivel === 3 || eq.detalle !== "";
                const textoDetalle = eq.detalle || (eq.nivel === 3 ? "EQUIPO FUERA DE SERVICIO" : "EN REPARACIÓN");

                const detalleHTML = mostrarRecuadro
                    ? `<div class="mt-3 text-xs bg-slate-950/80 text-amber-200 px-3 py-2 rounded-lg border border-amber-500/30 flex items-center gap-2">
                           <i data-lucide="wrench" class="w-3.5 h-3.5 text-amber-400 shrink-0"></i>
                           <span class="font-medium uppercase tracking-wide">${textoDetalle}</span>
                       </div>`
                    : "";

                return `
                    <div class="bg-slate-900 rounded-xl p-4 border border-slate-700/80 hover:border-slate-600 transition flex flex-col justify-between">
                        <div class="flex justify-between items-start gap-2">
                            <div>
                                <div class="font-bold text-white text-sm uppercase">${eq.nombre}</div>
                                <div class="text-[11px] text-slate-400 uppercase mt-0.5">${eq.sector || "SECTOR GENERAL"}</div>
                            </div>
                            <span class="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase border flex items-center gap-1.5 shrink-0 ${badgeClass}">
                                <span class="w-2 h-2 rounded-full ${dotClass}"></span>
                                ${eq.estado}
                            </span>
                        </div>
                        ${detalleHTML}
                    </div>
                `;
            }).join("");

            if (typeof lucide !== "undefined") lucide.createIcons();
        }
    }
}

// ============================================================================
// 4. MANTENIMIENTO
// ============================================================================
function renderMantenimiento(rows) {
    const prev = sumCol(rows, "mant_preventivos");
    const corr = sumCol(rows, "mant_correctivos");
    const act = sumCol(rows, "mant_actividades") + sumCol(rows, "mant_generales");
    const tot = prev + corr + act;

    const hsPrev = sumCol(rows, "horas_prev");
    const hsCorr = sumCol(rows, "horas_corr");
    const hsAct = sumCol(rows, "horas_tareas");
    const hsTot = hsPrev + hsCorr + hsAct;

    setText("kpi_mant_total", fmtInt(tot));
    setText("kpi_mant_prev", fmtInt(prev));
    setText("kpi_mant_corr", fmtInt(corr));
    setText("kpi_mant_act", fmtInt(act));

    setText("kpi_horas_total", fmtInt(hsTot));
    setText("kpi_horas_prev", fmtInt(hsPrev));
    setText("kpi_horas_corr", fmtInt(hsCorr));
    setText("kpi_horas_act", fmtInt(hsAct));

    setText("kpi_prom_total", fmtDec(tot > 0 ? hsTot / tot : 0, 2));
    setText("kpi_prom_prev", fmtDec(prev > 0 ? hsPrev / prev : 0, 2));
    setText("kpi_prom_corr", fmtDec(corr > 0 ? hsCorr / corr : 0, 2));
    setText("kpi_prom_act", fmtDec(act > 0 ? hsAct / act : 0, 2));

    const mensual = {};
    rows.forEach(r => {
        const f = col(r, "fecha");
        if (!f) return;
        const k = getMonthKey(f);
        if (!mensual[k]) mensual[k] = { prev: 0, corr: 0, act: 0 };
        mensual[k].prev += num(col(r, "mant_preventivos"));
        mensual[k].corr += num(col(r, "mant_correctivos"));
        mensual[k].act += num(col(r, "mant_actividades")) + num(col(r, "mant_generales"));
    });
    const mLabels = Object.keys(mensual);

    destroyChart("chartMantMensual");
    const ctxMM = document.getElementById("chartMantMensual");
    if (ctxMM) {
        charts["chartMantMensual"] = new Chart(ctxMM, {
            type: "bar",
            data: {
                labels: mLabels,
                datasets: [
                    { label: "Preventivos", data: mLabels.map(k => mensual[k].prev), backgroundColor: "#10b981", borderRadius: 4 },
                    { label: "Correctivos", data: mLabels.map(k => mensual[k].corr), backgroundColor: "#ef4444", borderRadius: 4 },
                    { label: "Actividades", data: mLabels.map(k => mensual[k].act), backgroundColor: "#06b6d4", borderRadius: 4 }
                ]
            },
            options: baseOptions()
        });
    }

    renderDoughnut("chartMantTortas", ["Preventivos", "Correctivos", "Actividades"], [prev, corr, act], ["#10b981", "#ef4444", "#06b6d4"]);

    const critCorr = [sumCol(rows, "corr_alto"), sumCol(rows, "corr_medio"), sumCol(rows, "corr_bajo")];
    const critPrev = [sumCol(rows, "prev_alto"), sumCol(rows, "prev_medio"), sumCol(rows, "prev_bajo")];

    window._datosCriticidad = {
        correctivos: critCorr,
        preventivos: critPrev
    };

    setText("crit_tot_corr", fmtInt(critCorr[0] + critCorr[1] + critCorr[2]));
    setText("crit_tot_prev", fmtInt(critPrev[0] + critPrev[1] + critPrev[2]));
    cambiarVistaCriticidad("correctivos");

    const ubicM1 = {}, ubicM2 = {}, equiposMap = {};

    rows.forEach(r => {
        const ubiStr = String(col(r, "ubicacion_intervenida") || col(r, "sectores_intervenidos") || "").trim();
        if (ubiStr) {
            ubiStr.split(",").map(s => s.trim()).filter(Boolean).forEach(u => {
                const esM2 = /\(\s*m\s*2\s*\)|\bm2\b|\b020\b/i.test(u);
                const etiquetaGrafico = u
                    .replace(/\(\s*m\s*[12]\s*\)/gi, "")
                    .replace(/\s+\b(m1|m2)\b$/i, "")
                    .replace(/[()]/g, "")
                    .trim();
                if (!etiquetaGrafico) return;

                if (esM2) {
                    ubicM2[etiquetaGrafico] = (ubicM2[etiquetaGrafico] || 0) + 1;
                } else {
                    ubicM1[etiquetaGrafico] = (ubicM1[etiquetaGrafico] || 0) + 1;
                }
            });
        }

        const eqStr = String(col(r, "equipos_intervenidos") || "").trim();
        if (!eqStr) return;

        eqStr.split(",").map(s => s.trim()).filter(Boolean).forEach(item => {
            let eqNombre = item;
            let ubiDelEquipo = "Sin ubicación esp.";

            const idxAbre = item.indexOf("(");
            if (idxAbre !== -1) {
                eqNombre = item.substring(0, idxAbre).trim();
                ubiDelEquipo = item.substring(idxAbre + 1).replace(/\)+$/, "").trim() || "Sin ubicación esp.";
            }

            if (!eqNombre) return;

            const k = `${eqNombre}|||${ubiDelEquipo}`;
            equiposMap[k] = (equiposMap[k] || 0) + 1;
        });
    });

    const maxUbicaciones = Math.max(Object.keys(ubicM1).length, Object.keys(ubicM2).length);
    renderHorizontalBar("chartUbicacionesM1", Object.keys(ubicM1), Object.values(ubicM1), "#22d3ee", maxUbicaciones);
    renderHorizontalBar("chartUbicacionesM2", Object.keys(ubicM2), Object.values(ubicM2), "#34d399", maxUbicaciones);

    const top10 = Object.entries(equiposMap).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const tbody = document.getElementById("tabla_equipos_body");
    if (tbody) {
        if (!top10.length) {
            tbody.innerHTML = `<tr><td colspan="4" class="text-center py-6 text-slate-500 italic">Sin intervenciones registradas</td></tr>`;
        } else {
            tbody.innerHTML = top10.map(([k, cant], i) => {
                const [eqName, secName] = k.split("|||");
                return `
                    <tr class="border-b border-slate-700/50 hover:bg-slate-800/60">
                        <td class="py-3 px-4 text-cyan-400 font-bold">#${i + 1}</td>
                        <td class="py-3 px-4 text-white font-medium">${eqName}</td>
                        <td class="py-3 px-4 text-slate-400 text-xs">${secName}</td>
                        <td class="py-3 px-4 text-right text-amber-400 font-bold">${cant}</td>
                    </tr>
                `;
            }).join("");
        }
    }
}

function cambiarVistaCriticidad(tipo) {
    const btnCorr = document.getElementById("btn_crit_corr");
    const btnPrev = document.getElementById("btn_crit_prev");
    const lblPrev = document.getElementById("lbl_crit_prev");
    const datos = (window._datosCriticidad && window._datosCriticidad[tipo]) || [0, 0, 0];

    if (tipo === "preventivos") {
        if (btnPrev) btnPrev.className = "bg-slate-900 px-3 py-1.5 rounded-xl border-2 border-emerald-400 text-right transition cursor-pointer shadow-lg";
        if (lblPrev) lblPrev.className = "text-[10px] uppercase tracking-wider text-emerald-300 font-semibold";
        if (btnCorr) btnCorr.className = "bg-slate-900/70 hover:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-600 text-right transition cursor-pointer";
    } else {
        if (btnCorr) btnCorr.className = "bg-slate-900 px-3 py-1.5 rounded-xl border-2 border-red-400 text-right transition cursor-pointer shadow-lg";
        if (btnPrev) btnPrev.className = "bg-slate-900/70 hover:bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-600 text-right transition cursor-pointer";
        if (lblPrev) lblPrev.className = "text-[10px] uppercase tracking-wider text-slate-400 font-semibold";
    }

    renderDoughnut(
        "chartCriticidad",
        ["Alto", "Medio", "Bajo"],
        datos,
        ["#ef4444", "#f59e0b", "#38bdf8"]
    );
}

// ============================================================================
// 5. CONTROL Y GESTIÓN
// ============================================================================
function renderControlYGestion(rowsPrincipal, rowsPanol, rowsRrhh, rowsCombustible) {
    const panolValorizado = rowsPanol.reduce((acc, r) => {
        const valTot = num(col(r, "valor_total"));
        if (valTot > 0) return acc + valTot;
        return acc + (num(col(r, "stock")) * num(col(r, "valor_unitario") || col(r, "precio_unitario")));
    }, 0);

    const panolMes = {};
    let totItems = 0, totPlata = 0;

    rowsPrincipal.forEach(r => {
        const f = col(r, "fecha");
        const items = num(col(r, "panol_items_consumidos"));
        const plata = num(col(r, "panol_plata_consumida"));
        if (!f && items === 0 && plata === 0) return;
        const k = getMonthKey(f);
        if (!panolMes[k]) panolMes[k] = { items: 0, plata: 0 };
        panolMes[k].items += items;
        panolMes[k].plata += plata;
        totItems += items;
        totPlata += plata;
    });

    setText("gest_panol_valorizado", fmtMoney(panolValorizado));
    setText("gest_panol_items_tot", fmtInt(totItems));
    setText("gest_panol_plata_tot", fmtMoney(totPlata));
    setText("gest_plata_panol_consumo", fmtMoney(totPlata));

    setText("tabla_panol_tot_items", fmtInt(totItems));
    setText("tabla_panol_tot_plata", fmtMoney(totPlata));

    const mPanolLabels = Object.keys(panolMes);

    const tbodyPanolMes = document.getElementById("tabla_panol_mensual");
    if (tbodyPanolMes) {
        if (!mPanolLabels.length) {
            tbodyPanolMes.innerHTML = `<tr><td colspan="3" class="text-center py-6 text-slate-500 italic">Sin consumos registrados</td></tr>`;
        } else {
            tbodyPanolMes.innerHTML = mPanolLabels.map(m => `
                <tr class="border-b border-slate-700/60 hover:bg-slate-900/50">
                    <td class="py-2.5 px-3 text-slate-200 font-medium">${m}</td>
                    <td class="py-2.5 px-3 text-right text-cyan-400 font-semibold">${fmtInt(panolMes[m].items)}</td>
                    <td class="py-2.5 px-3 text-right text-emerald-400 font-semibold">${fmtMoney(panolMes[m].plata)}</td>
                </tr>
            `).join("");
        }
    }

    destroyChart("chartPanolItemsVsPlata");
    const ctxPanolLine = document.getElementById("chartPanolItemsVsPlata");
    if (ctxPanolLine) {
        charts["chartPanolItemsVsPlata"] = new Chart(ctxPanolLine, {
            type: "line",
            data: {
                labels: mPanolLabels,
                datasets: [
                    {
                        label: "Consumo Plata ($)",
                        data: mPanolLabels.map(m => panolMes[m].plata),
                        borderColor: "#10b981",
                        backgroundColor: "rgba(16, 185, 129, 0.14)",
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        yAxisID: "y"
                    },
                    {
                        label: "Consumo Ítems (Cant.)",
                        data: mPanolLabels.map(m => panolMes[m].items),
                        borderColor: "#22d3ee",
                        backgroundColor: "rgba(34, 211, 238, 0.10)",
                        fill: false,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        yAxisID: "y1"
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: {
                    legend: { labels: { color: "#ffffff", font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed.y || 0;
                                return ctx.dataset.yAxisID === "y"
                                    ? `${ctx.dataset.label}: ${fmtMoney(val)}`
                                    : `${ctx.dataset.label}: ${fmtInt(val)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: { ticks: { color: "#94a3b8", font: { size: 11 } }, grid: { color: "#1e293b" } },
                    y: {
                        type: "linear",
                        position: "left",
                        beginAtZero: true,
                        ticks: { color: "#34d399", font: { size: 11 } },
                        grid: { color: "#1e293b" }
                    },
                    y1: {
                        type: "linear",
                        position: "right",
                        beginAtZero: true,
                        ticks: { color: "#22d3ee", font: { size: 11 } },
                        grid: { drawOnChartArea: false }
                    }
                }
            }
        });
    }

    const itemsPanol = rowsPanol.filter(r => col(r, "codigo") !== "" || col(r, "descripcion") !== "");
    const menosRot = [...itemsPanol].sort((a, b) => num(col(a, "salidas")) - num(col(b, "salidas"))).slice(0, 10);
    const masCaros = [...itemsPanol].sort((a, b) => num(col(b, "valor_unitario") || col(b, "precio_unitario")) - num(col(a, "valor_unitario") || col(a, "precio_unitario"))).slice(0, 5);

    const tbRot = document.getElementById("tabla_panol_menos_rotacion");
    if (tbRot && menosRot.length) {
        tbRot.innerHTML = menosRot.map((it, i) => `
            <tr class="border-b border-slate-700/60 text-xs">
                <td class="py-2 px-3 text-slate-400">#${i + 1}</td>
                <td class="py-2 px-3 text-cyan-400 font-mono">${col(it, "codigo")}</td>
                <td class="py-2 px-3 text-slate-200">${col(it, "descripcion")}</td>
                <td class="py-2 px-3 text-right text-white font-semibold">${fmtInt(num(col(it, "stock")))}</td>
                <td class="py-2 px-3 text-right text-amber-400 font-semibold">${fmtInt(num(col(it, "salidas")))}</td>
            </tr>
        `).join("");
    }

    const tbCaros = document.getElementById("tabla_panol_mas_caros");
    if (tbCaros && masCaros.length) {
        tbCaros.innerHTML = masCaros.map((it, i) => `
            <tr class="border-b border-slate-700/60 text-xs">
                <td class="py-2 px-3 text-slate-400">#${i + 1}</td>
                <td class="py-2 px-3 text-cyan-400 font-mono">${col(it, "codigo")}</td>
                <td class="py-2 px-3 text-slate-200">${col(it, "descripcion")}</td>
                <td class="py-2 px-3 text-right text-amber-400 font-bold">${fmtMoney(num(col(it, "valor_unitario") || col(it, "precio_unitario")))}</td>
            </tr>
        `).join("");
    }

    const hsNormTot = sumCol(rowsPrincipal, "hs_normales");
    const hsExtTot = sumCol(rowsPrincipal, "hs_extra");
    setText("gest_rrhh_hs_normales_tot", fmtInt(hsNormTot));
    setText("gest_rrhh_hs_extra_tot", fmtInt(hsExtTot));

    const rrhhMes = {};
    rowsPrincipal.forEach(r => {
        const f = col(r, "fecha");
        if (!f) return;
        const k = getMonthKey(f);
        if (!rrhhMes[k]) rrhhMes[k] = { norm: 0, ext: 0 };
        rrhhMes[k].norm += num(col(r, "hs_normales"));
        rrhhMes[k].ext += num(col(r, "hs_extra"));
    });
    const mRrhhLabels = Object.keys(rrhhMes);
    renderSimpleBar("chartRrhhHsNormalesMensual", mRrhhLabels, mRrhhLabels.map(k => rrhhMes[k].norm), "Hs Normales", "#10b981");
    renderSimpleBar("chartRrhhHsExtraMensual", mRrhhLabels, mRrhhLabels.map(k => rrhhMes[k].ext), "Hs Extra", "#f59e0b");

    const secMap = {};
    rowsRrhh.forEach(r => {
        const s = col(r, "sector");
        if (!s) return;
        if (!secMap[s]) secMap[s] = { norm: 0, ext: 0 };
        secMap[s].norm += num(col(r, "hs_normales"));
        secMap[s].ext += num(col(r, "hs_extra"));
    });
    const secLabels = Object.keys(secMap);
    renderSimpleBar("chartRrhhHsNormalesSector", secLabels, secLabels.map(s => secMap[s].norm), "Hs Normales", "#10b981");
    renderSimpleBar("chartRrhhHsExtraSector", secLabels, secLabels.map(s => secMap[s].ext), "Hs Extra", "#f59e0b");

    const pNorm = sumCol(rowsPrincipal, "plata_hs_normales") || sumCol(rowsRrhh, "plata_hs_normales");
    const pExt = sumCol(rowsPrincipal, "plata_hs_extra") || sumCol(rowsRrhh, "plata_hs_extra");
    const pLic = sumCol(rowsPrincipal, "plata_hs_licencia") || sumCol(rowsRrhh, "plata_hs_licencia");
    setText("gest_plata_rrhh_normales", fmtMoney(pNorm));
    setText("gest_plata_rrhh_extra", fmtMoney(pExt));
    setText("gest_plata_rrhh_licencia", fmtMoney(pLic));
    setText("gest_plata_rrhh_total", fmtMoney(pNorm + pExt + pLic));

    const cM1Ts1 = sumCol(rowsPrincipal, "costo_energia_m1_ts1");
    const cM1Ts2 = sumCol(rowsPrincipal, "costo_energia_m1_ts2");
    const cM1Ts3 = sumCol(rowsPrincipal, "costo_energia_m1_ts3");
    const cM2Set1 = sumCol(rowsPrincipal, "costo_energia_m2_set1");
    const cM2Set2 = sumCol(rowsPrincipal, "costo_energia_m2_set2");
    const cM2Set3 = sumCol(rowsPrincipal, "costo_energia_m2_set3");
    const costoEnergiaTot = sumCol(rowsPrincipal, "costo_energia_total") || (cM1Ts1 + cM1Ts2 + cM1Ts3 + cM2Set1 + cM2Set2 + cM2Set3);
    setText("gest_plata_energia_total", fmtMoney(costoEnergiaTot));

    destroyChart("chartCostoEnergiaSectores");
    const ctxCE = document.getElementById("chartCostoEnergiaSectores");
    if (ctxCE) {
        charts["chartCostoEnergiaSectores"] = new Chart(ctxCE, {
            type: "bar",
            data: {
                labels: ["M1 - TS1", "M1 - TS2", "M1 - TS3", "M2 - SET1", "M2 - SET2", "M2 - SET3"],
                datasets: [{
                    label: "Coste ($)",
                    data: [cM1Ts1, cM1Ts2, cM1Ts3, cM2Set1, cM2Set2, cM2Set3],
                    backgroundColor: "#facc15",
                    borderRadius: 6
                }]
            },
            options: { ...baseOptions(), plugins: { legend: { display: false } } }
        });
    }

    const costosMes = {};
    rowsPrincipal.forEach(r => {
        const f = col(r, "fecha");
        if (!f) return;
        const k = getMonthKey(f);
        if (!costosMes[k]) costosMes[k] = { bio: 0, rsu: 0 };
        costosMes[k].bio += num(col(r, "costo_biosolidos"));
        costosMes[k].rsu += num(col(r, "costo_rsu"));
    });
    const mCostosLabels = Object.keys(costosMes);

    destroyChart("chartCostoBiosolidosYRSU");
    const ctxCostos = document.getElementById("chartCostoBiosolidosYRSU");
    if (ctxCostos) {
        charts["chartCostoBiosolidosYRSU"] = new Chart(ctxCostos, {
            type: "bar",
            data: {
                labels: mCostosLabels,
                datasets: [
                    {
                        label: "Coste Biosólidos ($)",
                        data: mCostosLabels.map(k => costosMes[k].bio),
                        backgroundColor: "#f59e0b",
                        borderRadius: 6
                    },
                    {
                        label: "Coste RSU ($)",
                        data: mCostosLabels.map(k => costosMes[k].rsu),
                        backgroundColor: "#38bdf8",
                        borderRadius: 6
                    }
                ]
            },
            options: {
                ...baseOptions(),
                plugins: {
                    legend: { labels: { color: "#ffffff", font: { size: 11 } } },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => `${ctx.dataset.label}: ${fmtMoney(ctx.parsed.y || 0)}`
                        }
                    }
                }
            }
        });
    }

    const totBioM1 = sumCol(rowsPrincipal, "biosolidos_ton_m1");
    const totBioM2 = sumCol(rowsPrincipal, "biosolidos_ton_m2");
    const totRsuUnificado = sumCol(rowsPrincipal, "cant_rsu") || (sumCol(rowsPrincipal, "cant_rsu_m1") + sumCol(rowsPrincipal, "cant_rsu_m2"));

    destroyChart("chartTotalizadoBiosolidosYRSU");
    const ctxTotBioRsu = document.getElementById("chartTotalizadoBiosolidosYRSU");
    if (ctxTotBioRsu) {
        charts["chartTotalizadoBiosolidosYRSU"] = new Chart(ctxTotBioRsu, {
            type: "bar",
            data: {
                labels: ["Biosólidos M1", "Biosólidos M2", "RSU (M1 y M2)"],
                datasets: [{
                    label: "Totalizado",
                    data: [totBioM1, totBioM2, totRsuUnificado],
                    backgroundColor: ["#f59e0b", "#d97706", "#22d3ee"],
                    borderRadius: 6
                }]
            },
            options: {
                ...baseOptions(),
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed.y || 0;
                                const unidad = ctx.dataIndex < 2 ? "Ton" : "unidades";
                                return `${ctx.label}: ${fmtDec(val, 1)} ${unidad}`;
                            }
                        }
                    }
                }
            }
        });
    }

    const totLitros = sumCol(rowsCombustible, "litros");
    const totPlataComb = sumCol(rowsCombustible, "plata");
    setText("gest_litros_combustible_total", `${fmtInt(totLitros)} L`);
    setText("gest_plata_combustible_total", fmtMoney(totPlataComb));

    const vehiculos = rowsCombustible.filter(r => col(r, "marca") !== "" || col(r, "modelo") !== "");
    const tbComb = document.getElementById("tabla_combustible_vehiculos");
    if (tbComb && vehiculos.length) {
        tbComb.innerHTML = vehiculos.map(v => `
            <tr class="border-b border-slate-700/60 text-sm">
                <td class="py-3 px-4 text-white font-semibold">${col(v, "marca")}</td>
                <td class="py-3 px-4 text-slate-300">${col(v, "modelo")}</td>
                <td class="py-3 px-4 text-slate-400">${col(v, "tipo_vehiculo") || col(v, "tipo")}</td>
                <td class="py-3 px-4 text-right text-cyan-400 font-semibold">${fmtInt(num(col(v, "litros")))} L</td>
                <td class="py-3 px-4 text-right text-rose-400 font-bold">${fmtMoney(num(col(v, "plata")))}</td>
            </tr>
        `).join("");
    }

    setText("gest_inv_obras", fmtMoney(sumCol(rowsPrincipal, "inv_obras")));
    setText("gest_inv_equipamiento", fmtMoney(sumCol(rowsPrincipal, "inv_equipamiento")));
    setText("gest_exp_reparaciones", fmtMoney(sumCol(rowsPrincipal, "exp_reparaciones")));

    renderCostePlantaInteractivo(rowsPrincipal, rowsRrhh, rowsCombustible);
}

// ============================================================================
// ALTERNAR VISTA EN COSTE TOTAL DE PLANTA (ACUMULADO vs PROMEDIO MENSUAL)
// ============================================================================
function cambiarVistaCostePlanta(vista) {
    const vAcum = document.getElementById("vistaCosteAcumulado");
    const vMens = document.getElementById("vistaCosteMensual");
    const btnAcum = document.getElementById("btn_vista_acumulado");
    const btnMens = document.getElementById("btn_vista_mensual");
    const lblMens = document.getElementById("lbl_vista_mensual");

    if (!vAcum || !vMens) return;

    if (vista === "mensual") {
        vAcum.classList.add("hidden");
        vMens.classList.remove("hidden");

        if (btnMens) {
            btnMens.className = "bg-slate-900 px-5 py-3 rounded-xl border-2 border-emerald-400 text-right transition cursor-pointer shadow-lg";
        }
        if (lblMens) {
            lblMens.className = "text-[11px] uppercase tracking-wider text-emerald-300 font-semibold";
        }
        if (btnAcum) {
            btnAcum.className = "bg-slate-900/70 hover:bg-slate-900 px-5 py-3 rounded-xl border border-slate-600 text-right transition cursor-pointer";
        }
    } else {
        vMens.classList.add("hidden");
        vAcum.classList.remove("hidden");

        if (btnAcum) {
            btnAcum.className = "bg-slate-900 px-5 py-3 rounded-xl border-2 border-cyan-400 text-right transition cursor-pointer shadow-lg";
        }
        if (btnMens) {
            btnMens.className = "bg-slate-900/70 hover:bg-slate-900 px-5 py-3 rounded-xl border border-slate-600 text-right transition cursor-pointer";
        }
        if (lblMens) {
            lblMens.className = "text-[11px] uppercase tracking-wider text-slate-400 font-semibold";
        }
    }

    setTimeout(() => {
        Object.values(charts).forEach(ch => ch && ch.resize());
    }, 30);
}

// ============================================================================
// GRÁFICO INTERACTIVO DE DOBLE NIVEL: COSTE TOTAL DE PLANTA (5 SECTORES)
// ============================================================================
function renderCostePlantaInteractivo(rowsPrincipal, rowsRrhh, rowsCombustible) {
    const eM1Ts1 = sumCol(rowsPrincipal, "costo_energia_m1_ts1");
    const eM1Ts2 = sumCol(rowsPrincipal, "costo_energia_m1_ts2");
    const eM1Ts3 = sumCol(rowsPrincipal, "costo_energia_m1_ts3");
    const eM2Set1 = sumCol(rowsPrincipal, "costo_energia_m2_set1");
    const eM2Set2 = sumCol(rowsPrincipal, "costo_energia_m2_set2");
    const eM2Set3 = sumCol(rowsPrincipal, "costo_energia_m2_set3");
    const totEnergia = eM1Ts1 + eM1Ts2 + eM1Ts3 + eM2Set1 + eM2Set2 + eM2Set3;

    const hsNorm = sumCol(rowsPrincipal, "plata_hs_normales") || sumCol(rowsRrhh, "plata_hs_normales");
    const hsExt = sumCol(rowsPrincipal, "plata_hs_extra") || sumCol(rowsRrhh, "plata_hs_extra");
    const hsLic = sumCol(rowsPrincipal, "plata_hs_licencia") || sumCol(rowsRrhh, "plata_hs_licencia");
    const totRrhh = hsNorm + hsExt + hsLic;

    const cBioTot = sumCol(rowsPrincipal, "costo_biosolidos");
    const cBioM1Directo = sumCol(rowsPrincipal, "costo_biosolidos_m1");
    const cBioM2Directo = sumCol(rowsPrincipal, "costo_biosolidos_m2");
    let cBioM1 = 0;
    let cBioM2 = 0;
    if ((cBioM1Directo + cBioM2Directo) > 0) {
        cBioM1 = cBioM1Directo;
        cBioM2 = cBioM2Directo;
    } else {
        const tonBioM1 = sumCol(rowsPrincipal, "biosolidos_ton_m1") || sumCol(rowsPrincipal, "biosolidos_m1");
        const tonBioM2 = sumCol(rowsPrincipal, "biosolidos_ton_m2") || sumCol(rowsPrincipal, "biosolidos_m2");
        const tonBioSum = tonBioM1 + tonBioM2;
        cBioM1 = tonBioSum > 0 ? cBioTot * (tonBioM1 / tonBioSum) : cBioTot / 2;
        cBioM2 = tonBioSum > 0 ? cBioTot * (tonBioM2 / tonBioSum) : cBioTot / 2;
    }
    const cRsuArenas = sumCol(rowsPrincipal, "costo_rsu");
    const totSubproductos = cBioM1 + cBioM2 + cRsuArenas;

    const cPanol = sumCol(rowsPrincipal, "panol_plata_consumida");
    const cCombustible = sumCol(rowsCombustible, "plata");
    const cPolimero = sumCol(rowsPrincipal, "costo_polimero") || sumCol(rowsPrincipal, "costo_insumos");
    const totCostesGenerales = cPanol + cCombustible + cPolimero;

    const cExplotaciones = sumCol(rowsPrincipal, "exp_reparaciones");
    const cInversiones = sumCol(rowsPrincipal, "inv_obras") + sumCol(rowsPrincipal, "inv_equipamiento");
    const totObras = cExplotaciones + cInversiones;

    const totalPlanta = totEnergia + totRrhh + totSubproductos + totCostesGenerales + totObras;
    setText("coste_planta_total", fmtMoney(totalPlanta));

    const mesesNombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const detMes = Array.from({ length: 12 }, () => ({
        eM1Ts1: 0, eM1Ts2: 0, eM1Ts3: 0, eM2Set1: 0, eM2Set2: 0, eM2Set3: 0,
        hsNorm: 0, hsExt: 0, hsLic: 0,
        bioM1: 0, bioM2: 0, rsu: 0,
        panol: 0, comb: 0, pol: 0,
        exp: 0, inv: 0
    }));

    rowsPrincipal.forEach(r => {
        const mIdx = getMonthIndex(col(r, "fecha"));
        if (mIdx < 0) return;
        const d = detMes[mIdx];

        d.eM1Ts1 += num(col(r, "costo_energia_m1_ts1"));
        d.eM1Ts2 += num(col(r, "costo_energia_m1_ts2"));
        d.eM1Ts3 += num(col(r, "costo_energia_m1_ts3"));
        d.eM2Set1 += num(col(r, "costo_energia_m2_set1"));
        d.eM2Set2 += num(col(r, "costo_energia_m2_set2"));
        d.eM2Set3 += num(col(r, "costo_energia_m2_set3"));

        d.hsNorm += num(col(r, "plata_hs_normales"));
        d.hsExt += num(col(r, "plata_hs_extra"));
        d.hsLic += num(col(r, "plata_hs_licencia"));

        const bioFila = num(col(r, "costo_biosolidos"));
        const bioM1Dir = num(col(r, "costo_biosolidos_m1"));
        const bioM2Dir = num(col(r, "costo_biosolidos_m2"));
        if ((bioM1Dir + bioM2Dir) > 0) {
            d.bioM1 += bioM1Dir;
            d.bioM2 += bioM2Dir;
        } else {
            const t1 = num(col(r, "biosolidos_ton_m1")) || num(col(r, "biosolidos_m1"));
            const t2 = num(col(r, "biosolidos_ton_m2")) || num(col(r, "biosolidos_m2"));
            const tSum = t1 + t2;
            d.bioM1 += tSum > 0 ? bioFila * (t1 / tSum) : bioFila / 2;
            d.bioM2 += tSum > 0 ? bioFila * (t2 / tSum) : bioFila / 2;
        }
        d.rsu += num(col(r, "costo_rsu"));

        d.panol += num(col(r, "panol_plata_consumida"));
        d.pol += num(col(r, "costo_polimero")) || num(col(r, "costo_insumos"));

        d.exp += num(col(r, "exp_reparaciones"));
        d.inv += num(col(r, "inv_obras")) + num(col(r, "inv_equipamiento"));
    });

    if (detMes.reduce((acc, d) => acc + d.hsNorm + d.hsExt + d.hsLic, 0) === 0) {
        rowsRrhh.forEach(r => {
            const mIdx = getMonthIndex(col(r, "fecha"));
            if (mIdx >= 0) {
                detMes[mIdx].hsNorm += num(col(r, "plata_hs_normales"));
                detMes[mIdx].hsExt += num(col(r, "plata_hs_extra"));
                detMes[mIdx].hsLic += num(col(r, "plata_hs_licencia"));
            }
        });
    }

    rowsCombustible.forEach(r => {
        const mIdx = getMonthIndex(col(r, "fecha"));
        if (mIdx >= 0) {
            detMes[mIdx].comb += num(col(r, "plata"));
        }
    });

    const arrEnergia = detMes.map(d => d.eM1Ts1 + d.eM1Ts2 + d.eM1Ts3 + d.eM2Set1 + d.eM2Set2 + d.eM2Set3);
    const arrRrhh = detMes.map(d => d.hsNorm + d.hsExt + d.hsLic);
    const arrSubproductos = detMes.map(d => d.bioM1 + d.bioM2 + d.rsu);
    const arrCostesGen = detMes.map(d => d.panol + d.comb + d.pol);
    const arrObras = detMes.map(d => d.exp + d.inv);

    let mesesConDatos = 0;
    for (let i = 0; i < 12; i++) {
        if ((arrEnergia[i] + arrRrhh[i] + arrSubproductos[i] + arrCostesGen[i] + arrObras[i]) > 0) {
            mesesConDatos++;
        }
    }
    const promedioMensual = mesesConDatos > 0 ? totalPlanta / mesesConDatos : totalPlanta;
    setText("coste_planta_promedio_mensual", fmtMoney(promedioMensual));

    destroyChart("chartCostePlantaMensual");
    const ctxMens = document.getElementById("chartCostePlantaMensual");
    if (ctxMens) {
        charts["chartCostePlantaMensual"] = new Chart(ctxMens, {
            type: "bar",
            data: {
                labels: mesesNombres,
                datasets: [
                    { label: "Energía", data: arrEnergia, backgroundColor: "#facc15", borderWidth: 0 },
                    { label: "Recursos Humanos", data: arrRrhh, backgroundColor: "#10b981", borderWidth: 0 },
                    { label: "SubProductos", data: arrSubproductos, backgroundColor: "#fb923c", borderWidth: 0 },
                    { label: "Costes Generales", data: arrCostesGen, backgroundColor: "#a78bfa", borderWidth: 0 },
                    { label: "Obras", data: arrObras, backgroundColor: "#38bdf8", borderWidth: 0, borderRadius: { topLeft: 4, topRight: 4 } }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "nearest", intersect: true },
                plugins: {
                    legend: {
                        position: "top",
                        labels: { color: "#ffffff", font: { size: 12 }, padding: 14 }
                    },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleColor: "#ffffff",
                        bodyColor: "#e2e8f0",
                        footerColor: "#38bdf8",
                        borderColor: "#334155",
                        borderWidth: 1,
                        padding: 12,
                        callbacks: {
                            title: (items) => {
                                if (!items.length) return "";
                                return `${items[0].label} — ${items[0].dataset.label}`;
                            },
                            label: (ctx) => {
                                const mIdx = ctx.dataIndex;
                                const dsIdx = ctx.datasetIndex;
                                const d = detMes[mIdx];

                                if (dsIdx === 0) {
                                    return [
                                        ` M1 - TS1: ${fmtMoney(d.eM1Ts1)}`,
                                        ` M1 - TS2: ${fmtMoney(d.eM1Ts2)}`,
                                        ` M1 - TS3: ${fmtMoney(d.eM1Ts3)}`,
                                        ` M2 - SET1: ${fmtMoney(d.eM2Set1)}`,
                                        ` M2 - SET2: ${fmtMoney(d.eM2Set2)}`,
                                        ` M2 - SET3: ${fmtMoney(d.eM2Set3)}`
                                    ];
                                }
                                if (dsIdx === 1) {
                                    return [
                                        ` Horas Normales: ${fmtMoney(d.hsNorm)}`,
                                        ` Horas Extra: ${fmtMoney(d.hsExt)}`,
                                        ` Horas Licencia: ${fmtMoney(d.hsLic)}`
                                    ];
                                }
                                if (dsIdx === 2) {
                                    return [
                                        ` Biosólidos M1: ${fmtMoney(d.bioM1)}`,
                                        ` Biosólidos M2: ${fmtMoney(d.bioM2)}`,
                                        ` RSU (Arenas M1 y M2): ${fmtMoney(d.rsu)}`
                                    ];
                                }
                                if (dsIdx === 3) {
                                    return [
                                        ` Pañol: ${fmtMoney(d.panol)}`,
                                        ` Combustible: ${fmtMoney(d.comb)}`,
                                        ` Insumos (Polímero): ${fmtMoney(d.pol)}`
                                    ];
                                }
                                return [
                                    ` Explotaciones: ${fmtMoney(d.exp)}`,
                                    ` Inversiones: ${fmtMoney(d.inv)}`
                                ];
                            },
                            footer: (items) => {
                                if (!items.length) return "";
                                return `Total ${items[0].dataset.label}: ${fmtMoney(items[0].parsed.y || 0)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        ticks: { color: "#ffffff", font: { size: 11 } },
                        grid: { color: "#1e293b" }
                    },
                    y: {
                        stacked: true,
                        beginAtZero: true,
                        ticks: {
                            color: "#94a3b8",
                            font: { size: 11 },
                            callback: (val) => "$ " + Number(val).toLocaleString("es-AR")
                        },
                        grid: { color: "#1e293b" }
                    }
                }
            }
        });
    }

    const subgraficos = [
        {
            titulo: "Desglose: Energía (M1 y M2)",
            subtotal: totEnergia,
            labels: ["M1 - TS1", "M1 - TS2", "M1 - TS3", "M2 - SET1", "M2 - SET2", "M2 - SET3"],
            data: [eM1Ts1, eM1Ts2, eM1Ts3, eM2Set1, eM2Set2, eM2Set3],
            colors: ["#fde047", "#facc15", "#eab308", "#38bdf8", "#0284c7", "#0369a1"]
        },
        {
            titulo: "Desglose: Recursos Humanos",
            subtotal: totRrhh,
            labels: ["Horas Normales", "Horas Extra", "Horas Licencia"],
            data: [hsNorm, hsExt, hsLic],
            colors: ["#10b981", "#34d399", "#059669"]
        },
        {
            titulo: "Desglose: SubProductos",
            subtotal: totSubproductos,
            labels: ["Biosólidos M1", "Biosólidos M2", "RSU (Arenas M1 y M2)"],
            data: [cBioM1, cBioM2, cRsuArenas],
            colors: ["#f59e0b", "#d97706", "#38bdf8"]
        },
        {
            titulo: "Desglose: Costes Generales",
            subtotal: totCostesGenerales,
            labels: ["Pañol", "Combustible", "Insumos (Polímero)"],
            data: [cPanol, cCombustible, cPolimero],
            colors: ["#a78bfa", "#f43f5e", "#c084fc"]
        },
        {
            titulo: "Desglose: Obras",
            subtotal: totObras,
            labels: ["Explotaciones", "Inversiones"],
            data: [cExplotaciones, cInversiones],
            colors: ["#6366f1", "#22d3ee"]
        }
    ];

    function dibujarSubgrafico(indice) {
        const cfg = subgraficos[indice] || subgraficos[0];
        setText("titulo_subgrafico_costes", cfg.titulo);
        setText("subtotal_subgrafico_costes", fmtMoney(cfg.subtotal));

        destroyChart("chartCostePlantaDetalle");
        const ctxDet = document.getElementById("chartCostePlantaDetalle");
        if (!ctxDet) return;

        charts["chartCostePlantaDetalle"] = new Chart(ctxDet, {
            type: "doughnut",
            data: {
                labels: cfg.labels,
                datasets: [{
                    data: cfg.data,
                    backgroundColor: cfg.colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "55%",
                plugins: {
                    legend: {
                        position: "right",
                        labels: { color: "#ffffff", font: { size: 11 }, padding: 12 }
                    },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleColor: "#ffffff",
                        bodyColor: "#ffffff",
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed || 0;
                                const pct = cfg.subtotal > 0 ? ((val / cfg.subtotal) * 100).toFixed(1) : "0.0";
                                return ` ${fmtMoney(val)} (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    destroyChart("chartCostePlantaPrincipal");
    const ctxPrin = document.getElementById("chartCostePlantaPrincipal");
    if (ctxPrin) {
        charts["chartCostePlantaPrincipal"] = new Chart(ctxPrin, {
            type: "doughnut",
            data: {
                labels: ["Energía", "Recursos Humanos", "SubProductos", "Costes Generales", "Obras"],
                datasets: [{
                    data: [totEnergia, totRrhh, totSubproductos, totCostesGenerales, totObras],
                    backgroundColor: ["#facc15", "#10b981", "#fb923c", "#a78bfa", "#38bdf8"],
                    hoverOffset: 10,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "55%",
                onHover: (event, elements) => {
                    if (event.native && event.native.target) {
                        event.native.target.style.cursor = elements.length ? "pointer" : "default";
                    }
                },
                onClick: (event, elements) => {
                    if (elements.length > 0) {
                        const idx = elements[0].index;
                        dibujarSubgrafico(idx);
                    }
                },
                plugins: {
                    legend: {
                        position: "right",
                        labels: { color: "#ffffff", font: { size: 12, weight: "bold" }, padding: 14 }
                    },
                    tooltip: {
                        backgroundColor: "#0f172a",
                        titleColor: "#ffffff",
                        bodyColor: "#ffffff",
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.parsed || 0;
                                const pct = totalPlanta > 0 ? ((val / totalPlanta) * 100).toFixed(1) : "0.0";
                                return ` ${fmtMoney(val)} (${pct}%) — Clic para ver detalle`;
                            }
                        }
                    }
                }
            }
        });
    }

    dibujarSubgrafico(0);
}
