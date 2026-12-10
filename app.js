// ==========================================
// FINANZAS STS - LÓGICA Y ESTADO GLOBAL
// ==========================================

const STORAGE_KEY = "finanzas_sts_data_v1";

// Países de Norte, Centro y Sur América con tasa aproximada respecto a 1 USD
const AMERICAS_COUNTRIES = [
  { code: "sv", name: "El Salvador", currency: "USD", rate: 1 },
  { code: "us", name: "Estados Unidos", currency: "USD", rate: 1 },
  { code: "mx", name: "México", currency: "MXN", rate: 20.15 },
  { code: "ca", name: "Canadá", currency: "CAD", rate: 1.41 },
  { code: "gt", name: "Guatemala", currency: "GTQ", rate: 7.72 },
  { code: "hn", name: "Honduras", currency: "HNL", rate: 25.35 },
  { code: "ni", name: "Nicaragua", currency: "NIO", rate: 36.80 },
  { code: "cr", name: "Costa Rica", currency: "CRC", rate: 508.00 },
  { code: "pa", name: "Panamá", currency: "PAB", rate: 1 },
  { code: "co", name: "Colombia", currency: "COP", rate: 4380.00 },
  { code: "pe", name: "Perú", currency: "PEN", rate: 3.74 },
  { code: "cl", name: "Chile", currency: "CLP", rate: 975.00 },
  { code: "ar", name: "Argentina", currency: "ARS", rate: 1015.00 },
  { code: "br", name: "Brasil", currency: "BRL", rate: 6.05 },
  { code: "ec", name: "Ecuador", currency: "USD", rate: 1 },
  { code: "uy", name: "Uruguay", currency: "UYU", rate: 43.20 },
  { code: "py", name: "Paraguay", currency: "PYG", rate: 7810.00 },
  { code: "bo", name: "Bolivia", currency: "BOB", rate: 6.91 }
];

// Catálogo base de referencia para búsqueda rápida + consulta en vivo
const ASSET_CATALOG = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", type: "cripto", source: "coingecko", fallbackPrice: 97500 },
  { id: "ethereum", symbol: "ETH", name: "Ethereum", type: "cripto", source: "coingecko", fallbackPrice: 3650 },
  { id: "ripple", symbol: "XRP", name: "XRP", type: "cripto", source: "coingecko", fallbackPrice: 0.80 },
  { id: "solana", symbol: "SOL", name: "Solana", type: "cripto", source: "coingecko", fallbackPrice: 225 },
  { id: "tether-gold", symbol: "XAUT", name: "Oro (Gold)", type: "etf", source: "coingecko", fallbackPrice: 2650 },
  { id: "SPY", symbol: "SPY", name: "State Street SPDR S&P 500 ETF Trust", type: "etf", source: "yahoo", fallbackPrice: 724.07 },
  { id: "VOO", symbol: "VOO", name: "Vanguard S&P 500 ETF", type: "etf", source: "yahoo", fallbackPrice: 554 },
  { id: "QQQ", symbol: "QQQ", name: "Invesco QQQ Trust", type: "etf", source: "yahoo", fallbackPrice: 522 },
  { id: "CVX", symbol: "CVX", name: "Chevron Corporation", type: "acciones", source: "yahoo", fallbackPrice: 158 },
  { id: "VZ", symbol: "VZ", name: "Verizon Communications Inc.", type: "acciones", source: "yahoo", fallbackPrice: 48.38 },
  { id: "AAPL", symbol: "AAPL", name: "Apple Inc.", type: "acciones", source: "yahoo", fallbackPrice: 243 },
  { id: "MSFT", symbol: "MSFT", name: "Microsoft Corp.", type: "acciones", source: "yahoo", fallbackPrice: 442 },
  { id: "NVDA", symbol: "NVDA", name: "NVIDIA Corp.", type: "acciones", source: "yahoo", fallbackPrice: 142 },
  { id: "TOKHN-RENACER", symbol: "TOKHN", name: "TOKHN Renacer (El Salvador)", type: "acciones", source: "manual", fallbackPrice: 100 }
];

// Estado por defecto (todo almacenado internamente en USD para precisión)
let state = {
  countryCode: "sv",
  currencyMode: "USD",
  carryoverBalance: 0,
  fixedIncome: 0,
  extraIncomes: [],
  expenses: [],
  portfolio: [],
  monthlyInvestedUsd: 0,
  savings: [],
  monthlySavedUsd: 0,
  goals: [],
  projInvMonthly: 0,
  projInvApy: 10
};

let currentInvMode = "add";
let selectedAsset = null;

// ==========================================
// INICIALIZACIÓN
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  initSplashScreen();
  initNetworkMonitor();
  initDate();
  populateCountries();
  generateMotivationalQuote();
  bindEvents();
  renderAll();
  registerServiceWorker();
});

function initSplashScreen() {
  setTimeout(() => {
    const splash = document.getElementById("splash-screen");
    if (splash) splash.classList.add("fade-out");
  }, 2400);
}

function initNetworkMonitor() {
  const offlineScreen = document.getElementById("offline-screen");
  const btnRetry = document.getElementById("btn-retry-online");
  const btnContinue = document.getElementById("btn-continue-offline");
  if (!offlineScreen) return;

  const updateStatus = () => {
    if (!navigator.onLine) {
      offlineScreen.classList.remove("hidden");
    } else {
      offlineScreen.classList.add("hidden");
    }
  };

  window.addEventListener("offline", updateStatus);
  window.addEventListener("online", () => {
    offlineScreen.classList.add("hidden");
  });

  if (btnRetry) {
    btnRetry.addEventListener("click", () => {
      if (navigator.onLine) {
        offlineScreen.classList.add("hidden");
        refreshPortfolioLivePrices();
      } else {
        alert("Aún sin conexión. Verifica tus datos móviles o Wi-Fi.");
      }
    });
  }

  if (btnContinue) {
    btnContinue.addEventListener("click", () => {
      offlineScreen.classList.add("hidden");
    });
  }

  updateStatus();
}

function initDate() {
  const now = new Date();
  const options = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
  document.getElementById("current-date").textContent = now.toLocaleDateString("es-ES", options);
}

// ==========================================
// PERSISTENCIA LOCAL Y JSON
// ==========================================
function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      state = { ...state, ...JSON.parse(raw) };
    } catch (e) {
      console.error("Error leyendo almacenamiento local", e);
    }
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const badge = document.getElementById("save-status");
  badge.innerHTML = `<span class="dot-green"></span> Guardado`;
}

// ==========================================
// GENERADOR DE FRASES DINÁMICAS
// ==========================================
async function generateMotivationalQuote() {
  const el = document.getElementById("motivational-quote");
  const openings = [
    "Cada dólar que administras con disciplina",
    "Dios ordena los pasos y multiplica los días",
    "La constancia silenciosa de hoy",
    "Cuando honras lo poco con sabiduría,",
    "El futuro financiero que sueñas"
  ];
  const middles = [
    "prepara el terreno para tu libertad",
    "abre puertas que hoy aún no ves",
    "construye el patrimonio de tu familia",
    "transforma el esfuerzo diario en propósito",
    "alinea cada decisión a tu favor"
  ];
  const closings = [
    "sigue firme, tu cosecha tiene fecha.",
    "confía en el proceso y no detengas tu paso.",
    "cada meta cumplida empezó con un pequeño ahorro.",
    "la paciencia y la fe siempre vencen la prisa.",
    "hoy estás más cerca de tus sueños que ayer."
  ];

  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  el.textContent = `"${pick(openings)} ${pick(middles)}; ${pick(closings)}"`;
}

// ==========================================
// CONVERSIÓN DE MONEDA Y PAÍS
// ==========================================
function getActiveCountry() {
  return AMERICAS_COUNTRIES.find((c) => c.code === state.countryCode) || AMERICAS_COUNTRIES[0];
}

function formatMoney(amountUsd, showSign = false) {
  const country = getActiveCountry();
  const isLocal = state.currencyMode === "LOCAL";
  const rate = isLocal ? country.rate : 1;
  const code = isLocal ? country.currency : "USD";
  const converted = amountUsd * rate;

  const formatted = new Intl.NumberFormat("es-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(Math.abs(converted));

  const sign = showSign ? (converted >= 0 ? "+" : "-") : converted < 0 ? "-" : "";
  return `${sign}$${formatted} ${isLocal ? code : ""}`.trim();
}

function populateCountries() {
  const sel = document.getElementById("select-country");
  sel.innerHTML = AMERICAS_COUNTRIES.map(
    (c) => `<option value="${c.code}">${c.name} (${c.code.toUpperCase()} - ${c.currency})</option>`
  ).join("");
  sel.value = state.countryCode;
}

// ==========================================
// CÁLCULOS FINANCIEROS CENTRALES
// ==========================================
function calculateMetrics() {
  const extraIncTotal = state.extraIncomes.reduce((acc, i) => acc + i.amount, 0);
  const totalIncome = state.fixedIncome + extraIncTotal + state.carryoverBalance;
  const totalExpenses = state.expenses.reduce((acc, e) => acc + e.amount, 0);

  const portfolioTotalValue = state.portfolio.reduce((acc, asset) => {
    return acc + asset.units * (asset.livePrice || 0);
  }, 0);

  const savingsTotalAccumulated = state.savings.reduce((acc, s) => acc + s.totalSaved, 0);
  const liquidity = totalIncome - totalExpenses - state.monthlyInvestedUsd - state.monthlySavedUsd;

  return {
    totalIncome,
    totalExpenses,
    portfolioTotalValue,
    savingsTotalAccumulated,
    liquidity
  };
}

// ==========================================
// COMISIONES DE BROKERS
// ==========================================
function calculateBrokerFee(broker, method, amountUsd) {
  if (!amountUsd || amountUsd <= 0) return 0;

  if (broker === "hapi") {
    if (method === "card") {
      return amountUsd <= 80 ? 2.99 : +(amountUsd * 0.0385).toFixed(2);
    }
    if (method === "airtm") return +(amountUsd * 0.015).toFixed(2);
    if (method === "swift") return 25.00;
    if (method === "bac") return 5.00;
    return 0.99;
  }
  if (broker === "tokhn") {
    return method === "card" ? +(amountUsd * 0.035).toFixed(2) : 1.50;
  }
  if (broker === "gbm") {
    return +(amountUsd * 0.0025).toFixed(2);
  }
  if (broker === "coinbase") {
    return method === "card" ? +(amountUsd * 0.0399).toFixed(2) : +(amountUsd * 0.0149).toFixed(2);
  }
  if (broker === "binance") {
    return method === "card" ? +(amountUsd * 0.02).toFixed(2) : +(amountUsd * 0.001).toFixed(2);
  }
  if (broker === "interactive") {
    return method === "swift" ? 15.00 : 1.00;
  }
  return 0;
}

// ==========================================
// CONSULTA DE PRECIOS EN VIVO (BAJO DEMANDA)
// ==========================================
async function fetchLivePrice(asset) {
  try {
    if (asset.source === "coingecko") {
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(asset.id)}&vs_currencies=usd`
      );
      if (res.ok) {
        const data = await res.json();
        if (data[asset.id] && data[asset.id].usd) {
          return Number(data[asset.id].usd);
        }
      }
    } else if (asset.source === "yahoo") {
      const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(asset.symbol)}?interval=1d&range=1d`;
      const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(targetUrl)}`);
      if (res.ok) {
        const wrapper = await res.json();
        const parsed = JSON.parse(wrapper.contents);
        const price = parsed?.chart?.result?.[0]?.meta?.regularMarketPrice;
        if (price) return Number(price);
      }
    }
  } catch (err) {
    console.warn("Usando precio de respaldo para", asset.symbol);
  }
  return asset.fallbackPrice || 1;
}

async function refreshPortfolioLivePrices() {
  const activeAssets = state.portfolio.filter((a) => a.units > 0);
  for (const asset of activeAssets) {
    const newPrice = await fetchLivePrice(asset);
    if (newPrice > 0) asset.livePrice = newPrice;
  }
  saveState();
  renderAll();
}

// ==========================================
// RENDERIZADO GENERAL DE LA UI
// ==========================================
function renderAll() {
  const m = calculateMetrics();
  const country = getActiveCountry();

  document.getElementById("country-code").textContent = country.code;
  document.getElementById("currency-code").textContent =
    state.currencyMode === "LOCAL" ? country.currency : "USD";

  const liqEl = document.getElementById("val-liquidez");
  liqEl.textContent = formatMoney(m.liquidity);
  liqEl.className = `liq-amount ${m.liquidity >= 0 ? "pos" : "neg"}`;

  document.getElementById("summary-ingresos").textContent = formatMoney(m.totalIncome, true);
  document.getElementById("summary-gastos").textContent = formatMoney(-m.totalExpenses, true);
  document.getElementById("summary-inversiones").textContent = formatMoney(m.portfolioTotalValue);
  document.getElementById("summary-ahorro").textContent = formatMoney(m.savingsTotalAccumulated);
  document.getElementById("summary-metas").textContent = `${state.goals.length} metas`;

  renderIncomes();
  renderExpenses();
  renderPortfolio();
  renderSavings();
  renderGoals();
  renderSavingsProjections();
  renderInvestmentProjections();
}

function renderIncomes() {
  document.getElementById("input-fixed-income").value = state.fixedIncome || "";
  const list = document.getElementById("list-extra-incomes");
  list.innerHTML = "";

  if (state.carryoverBalance !== 0) {
    const liCarry = document.createElement("li");
    liCarry.innerHTML = `<span>Saldo mes anterior <span class="badge-type">Arrastre</span></span><strong class="pos">${formatMoney(state.carryoverBalance, true)}</strong>`;
    list.appendChild(liCarry);
  }

  state.extraIncomes.forEach((inc) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${inc.name}</span>
      <div>
        <strong class="pos">${formatMoney(inc.amount, true)}</strong>
        <button class="btn-icon-small" onclick="deleteExtraIncome('${inc.id}')">✕</button>
      </div>
    `;
    list.appendChild(li);
  });
}

function renderExpenses() {
  const list = document.getElementById("list-expenses");
  list.innerHTML = "";
  state.expenses.forEach((exp) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>${exp.name} <span class="badge-type">${exp.type.toUpperCase()}</span></span>
      <div>
        <strong class="neg">${formatMoney(-exp.amount, true)}</strong>
        ${exp.linkedTxId ? "" : `<button class="btn-icon-small" onclick="deleteExpense('${exp.id}')">✕</button>`}
      </div>
    `;
    list.appendChild(li);
  });
}

function renderPortfolio() {
  const container = document.getElementById("portfolio-list");
  const visibleAssets = state.portfolio.filter((a) => a.units > 0);

  if (visibleAssets.length === 0) {
    container.innerHTML = `<p class="hint">Tu portafolio está vacío. Usa "Importar Portafolio" o "Agregar Fondos" para comenzar.</p>`;
    return;
  }

  container.innerHTML = visibleAssets
    .map((asset) => {
      const currentValue = asset.units * asset.livePrice;
      const investedCost = asset.transactions.reduce(
        (sum, tx) => sum + (tx.type === "buy" ? tx.amountUsd : -tx.amountUsd),
        0
      );
      const pnl = currentValue - investedCost;
      return `
        <div class="asset-card">
          <div class="card-top">
            <div>
              <strong>${asset.name} (${asset.symbol})</strong>
              <div class="hint">${asset.units.toFixed(6)} títulos · Precio vivo: ${formatMoney(asset.livePrice)}</div>
            </div>
            <div style="text-align:right;">
              <strong>${formatMoney(currentValue)}</strong>
              <div class="${pnl >= 0 ? "pos" : "neg"}" style="font-size:0.78rem;">${formatMoney(pnl, true)}</div>
            </div>
          </div>
          <div class="card-actions">
            <button class="btn-icon-small" onclick="openAssetHistory('${asset.id}')">📜 Historial</button>
            <button class="btn-icon-small" onclick="openEditPosition('${asset.id}')">✏️ Editar Posición</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSavings() {
  const container = document.getElementById("savings-list");
  if (state.savings.length === 0) {
    container.innerHTML = `<div class="glass-panel"><p class="hint">Aún no has creado cuentas de ahorro.</p></div>`;
    return;
  }

  container.innerHTML = state.savings
    .map((sav) => {
      const annualReturnEst = sav.totalSaved * ((sav.apy || 0) / 100);
      return `
        <div class="saving-card glass-panel">
          <div class="card-top">
            <div>
              <strong>${sav.name}</strong>
              <div class="hint">Aporte fijo: ${sav.pct}% (${formatMoney(sav.monthlyAmount)}/mes) · Retorno: ${sav.apy}% anual (~${formatMoney(annualReturnEst)}/año)</div>
            </div>
            <strong class="pos" style="font-size:1.1rem;">${formatMoney(sav.totalSaved)}</strong>
          </div>
          <div class="card-actions">
            <button class="btn-icon-small" onclick="addExtraToSaving('${sav.id}')">+ Ahorro Extra</button>
            <button class="btn-icon-small" onclick="withdrawFromSaving('${sav.id}')">- Retirar</button>
            <button class="btn-icon-small" onclick="editSavingConfig('${sav.id}')">✏️ Editar</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function getSourceValueUsd(src, metrics) {
  if (!src || src.sourceType === "efectivo") {
    return Math.max(0, metrics.liquidity);
  }
  if (src.sourceType === "ahorro") {
    const sav = state.savings.find((s) => s.id === src.subSourceId);
    return sav ? sav.totalSaved : 0;
  }
  const asset = state.portfolio.find((a) => a.id === src.subSourceId);
  return asset ? asset.units * (asset.livePrice || 0) : 0;
}

function renderGoals() {
  const container = document.getElementById("goals-list");
  if (state.goals.length === 0) {
    container.innerHTML = `<div class="glass-panel"><p class="hint">Crea una meta y vincúlala a una o varias fuentes (efectivo, ahorro, acciones, ETF o cripto).</p></div>`;
    return;
  }

  const metrics = calculateMetrics();

  container.innerHTML = state.goals
    .map((goal) => {
      const sourcesList =
        Array.isArray(goal.sources) && goal.sources.length > 0
          ? goal.sources
          : [
              {
                sourceType: goal.sourceType || "efectivo",
                subSourceId: goal.subSourceId || null,
                label:
                  goal.sourceType === "efectivo" || !goal.sourceType
                    ? "Efectivo (Liquidez)"
                    : goal.sourceType.toUpperCase()
              }
            ];

      const currentSourceUsd = sourcesList.reduce(
        (sum, src) => sum + getSourceValueUsd(src, metrics),
        0
      );

      const sourcesText = sourcesList.map((s) => s.label).join(" + ");
      const pct = goal.targetUsd > 0 ? Math.min(100, (currentSourceUsd / goal.targetUsd) * 100) : 0;

      return `
        <div class="goal-card glass-panel">
          <div class="card-top">
            <div>
              <strong>${goal.name}</strong>
              <div class="hint">Fuentes: ${sourcesText}</div>
            </div>
            <button class="btn-icon-small" onclick="deleteGoal('${goal.id}')">✕</button>
          </div>
          <div style="display:flex; justify-content:space-between; font-size:0.84rem;">
            <span>${formatMoney(currentSourceUsd)} / ${formatMoney(goal.targetUsd)}</span>
            <strong class="pos">${pct.toFixed(1)}%</strong>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
        </div>
      `;
    })
    .join("");
}

// ==========================================
// EVENTOS E INTERACCIONES
// ==========================================
function bindEvents() {
  document.querySelectorAll(".glass-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".glass-tab").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const target = document.getElementById(btn.dataset.target);
      if (target) {
        target.classList.add("active");
        target.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });

  document.getElementById("btn-new-quote").addEventListener("click", generateMotivationalQuote);

  document.getElementById("btn-country-modal").addEventListener("click", () => {
    updateLocalCurrencyRadioLabel();
    document.getElementById("modal-country").classList.remove("hidden");
  });
  document.getElementById("btn-close-country").addEventListener("click", () => {
    document.getElementById("modal-country").classList.add("hidden");
  });
  document.getElementById("select-country").addEventListener("change", updateLocalCurrencyRadioLabel);
  document.getElementById("btn-apply-country").addEventListener("click", () => {
    state.countryCode = document.getElementById("select-country").value;
    state.currencyMode = document.querySelector('input[name="currency-mode"]:checked').value;
    saveState();
    renderAll();
    document.getElementById("modal-country").classList.add("hidden");
  });

  document.getElementById("btn-export-json").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finanzas-sts-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("input-import-json").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const imported = JSON.parse(ev.target.result);
        state = { ...state, ...imported };
        saveState();
        renderAll();
        alert("Datos importados correctamente.");
      } catch {
        alert("El archivo JSON no es válido.");
      }
    };
    reader.readAsText(file);
  });

  document.getElementById("btn-close-month").addEventListener("click", () => {
    if (!confirm("¿Cerrar el mes actual? Se conservarán tus ingresos fijos, gastos fijos, portafolio y ahorros acumulados. Tu liquidez actual pasará al nuevo mes.")) return;
    const metrics = calculateMetrics();
    state.carryoverBalance = metrics.liquidity;
    state.extraIncomes = [];
    state.expenses = state.expenses.filter((e) => e.type === "fijo" && !e.linkedTxId);
    state.monthlyInvestedUsd = 0;
    state.monthlySavedUsd = 0;
    saveState();
    renderAll();
  });

  document.getElementById("btn-save-fixed-income").addEventListener("click", () => {
    const val = parseFloat(document.getElementById("input-fixed-income").value) || 0;
    state.fixedIncome = val;
    saveState();
    renderAll();
  });

  document.getElementById("btn-add-extra-income").addEventListener("click", () => {
    const name = document.getElementById("input-extra-inc-name").value.trim() || "Ingreso extra";
    const amount = parseFloat(document.getElementById("input-extra-inc-amount").value);
    if (!amount || amount <= 0) return;
    state.extraIncomes.push({ id: Date.now().toString(), name, amount });
    document.getElementById("input-extra-inc-name").value = "";
    document.getElementById("input-extra-inc-amount").value = "";
    saveState();
    renderAll();
  });

  document.getElementById("btn-add-expense").addEventListener("click", () => {
    const name = document.getElementById("input-exp-name").value.trim();
    const amount = parseFloat(document.getElementById("input-exp-amount").value);
    const type = document.querySelector('input[name="exp-type"]:checked').value;
    if (!name || !amount || amount <= 0) return;
    state.expenses.push({ id: Date.now().toString(), name, amount, type });
    document.getElementById("input-exp-name").value = "";
    document.getElementById("input-exp-amount").value = "";
    saveState();
    renderAll();
  });

  document.getElementById("btn-open-import-portfolio").addEventListener("click", () => openInvDrawer("import"));
  document.getElementById("btn-open-add-funds").addEventListener("click", () => openInvDrawer("add"));
  document.getElementById("btn-open-search-assets").addEventListener("click", () => openInvDrawer("add"));
  document.getElementById("btn-close-inv-drawer").addEventListener("click", () => {
    document.getElementById("inv-operation-drawer").classList.add("hidden");
  });

  document.getElementById("btn-refresh-portfolio-prices").addEventListener("click", refreshPortfolioLivePrices);
  document.getElementById("btn-fetch-asset").addEventListener("click", searchAssetsOnDemand);

  const invAmt = document.getElementById("inv-amount-usd");
  const invBroker = document.getElementById("inv-broker");
  const invMethod = document.getElementById("inv-payment-method");
  const invFeeUsd = document.getElementById("inv-fee-usd");
  const invFeePct = document.getElementById("inv-fee-pct");

  const recalcFee = () => {
    const amt = parseFloat(invAmt.value) || 0;
    const fee = calculateBrokerFee(invBroker.value, invMethod.value, amt);
    invFeeUsd.value = fee.toFixed(2);
    invFeePct.value = amt > 0 ? ((fee / amt) * 100).toFixed(2) : "0.00";
  };

  invAmt.addEventListener("input", recalcFee);
  invBroker.addEventListener("change", recalcFee);
  invMethod.addEventListener("change", recalcFee);

  invFeeUsd.addEventListener("input", () => {
    const amt = parseFloat(invAmt.value) || 0;
    const fee = parseFloat(invFeeUsd.value) || 0;
    invFeePct.value = amt > 0 ? ((fee / amt) * 100).toFixed(2) : "0.00";
  });

  invFeePct.addEventListener("input", () => {
    const amt = parseFloat(invAmt.value) || 0;
    const pct = parseFloat(invFeePct.value) || 0;
    invFeeUsd.value = ((amt * pct) / 100).toFixed(2);
  });

  document.getElementById("btn-confirm-investment").addEventListener("click", confirmInvestmentOperation);

  document.getElementById("btn-toggle-add-saving").addEventListener("click", () => {
    document.getElementById("add-saving-drawer").classList.toggle("hidden");
  });

  const savPct = document.getElementById("sav-pct");
  const savAmt = document.getElementById("sav-amount");

  savPct.addEventListener("input", () => {
    const pct = parseFloat(savPct.value) || 0;
    savAmt.value = ((state.fixedIncome * pct) / 100).toFixed(2);
  });

  savAmt.addEventListener("input", () => {
    const amt = parseFloat(savAmt.value) || 0;
    savPct.value = state.fixedIncome > 0 ? ((amt / state.fixedIncome) * 100).toFixed(2) : "0";
  });

  document.getElementById("btn-save-new-saving").addEventListener("click", () => {
    const name = document.getElementById("sav-name").value.trim();
    const pct = parseFloat(savPct.value) || 0;
    const monthlyAmount = parseFloat(savAmt.value) || 0;
    const apy = parseFloat(document.getElementById("sav-apy").value) || 0;
    if (!name || monthlyAmount <= 0) return;

    state.savings.push({
      id: Date.now().toString(),
      name,
      pct,
      monthlyAmount,
      apy,
      totalSaved: 0
    });
    document.getElementById("sav-name").value = "";
    savPct.value = "";
    savAmt.value = "";
    document.getElementById("sav-apy").value = "";
    document.getElementById("add-saving-drawer").classList.add("hidden");
    saveState();
    renderAll();
  });

  document.getElementById("btn-apply-monthly-savings").addEventListener("click", () => {
    if (state.savings.length === 0) return alert("Primero crea una cuenta de ahorro.");
    let added = 0;
    state.savings.forEach((s) => {
      s.totalSaved += s.monthlyAmount;
      added += s.monthlyAmount;
    });
    state.monthlySavedUsd += added;
    saveState();
    renderAll();
  });

  // ==========================================
  // METAS CON MÚLTIPLES FUENTES
  // ==========================================
  let pendingGoalSources = [];

  const renderPendingGoalSources = () => {
    const box = document.getElementById("goal-selected-sources-list");
    if (!box) return;
    if (pendingGoalSources.length === 0) {
      box.innerHTML = `<p class="hint">Aún no has añadido fuentes. Si dejas vacío, se usará Efectivo (Liquidez).</p>`;
      return;
    }
    box.innerHTML = pendingGoalSources
      .map(
        (src, idx) => `
        <li>
          <span>${src.label}</span>
          <button type="button" class="btn-icon-small" onclick="removePendingGoalSource(${idx})">✕</button>
        </li>
      `
      )
      .join("");
  };

  window.removePendingGoalSource = function (idx) {
    pendingGoalSources.splice(idx, 1);
    renderPendingGoalSources();
  };

  document.getElementById("btn-toggle-add-goal").addEventListener("click", () => {
    document.getElementById("add-goal-drawer").classList.toggle("hidden");
    updateGoalSubsources();
    renderPendingGoalSources();
  });

  document.getElementById("goal-source-type").addEventListener("change", updateGoalSubsources);

  const btnAddSourceToGoal = document.getElementById("btn-add-goal-source");
  if (btnAddSourceToGoal) {
    btnAddSourceToGoal.addEventListener("click", () => {
      const sourceType = document.getElementById("goal-source-type").value;
      const subSelect = document.getElementById("goal-subsource-id");
      const rawSubId = subSelect ? subSelect.value : "";
      const subSourceId = sourceType === "efectivo" ? null : (rawSubId || null);

      if (sourceType !== "efectivo" && !subSourceId) {
        return alert("No hay un origen con fondos disponible para esa categoría.");
      }

      let label = "Efectivo (Liquidez)";
      if (sourceType === "ahorro") {
        const sav = state.savings.find((s) => s.id === subSourceId);
        label = `Ahorro: ${sav ? sav.name : "Cuenta"}`;
      } else if (sourceType !== "efectivo") {
        const asset = state.portfolio.find((a) => a.id === subSourceId);
        label = `${sourceType.toUpperCase()}: ${asset ? asset.symbol : "Activo"}`;
      }

      const exists = pendingGoalSources.some(
        (s) => s.sourceType === sourceType && String(s.subSourceId) === String(subSourceId)
      );

      if (exists) {
        return alert("Esa fuente ya está agregada a la meta.");
      }

      pendingGoalSources.push({ sourceType, subSourceId, label });
      renderPendingGoalSources();
    });
  }

  document.getElementById("btn-save-goal").addEventListener("click", () => {
    const name = document.getElementById("goal-name").value.trim();
    const targetUsd = parseFloat(document.getElementById("goal-target").value);
    if (!name || !targetUsd || targetUsd <= 0) {
      return alert("Ingresa un nombre y un monto objetivo válido.");
    }

    const finalSources =
      pendingGoalSources.length > 0
        ? [...pendingGoalSources]
        : [{ sourceType: "efectivo", subSourceId: null, label: "Efectivo (Liquidez)" }];

    state.goals.push({
      id: Date.now().toString(),
      name,
      targetUsd,
      sources: finalSources
    });

    pendingGoalSources = [];
    renderPendingGoalSources();
    document.getElementById("goal-name").value = "";
    document.getElementById("goal-target").value = "";
    document.getElementById("add-goal-drawer").classList.add("hidden");
    saveState();
    renderAll();
  });

  document.getElementById("btn-close-history").addEventListener("click", () => {
    document.getElementById("modal-asset-history").classList.add("hidden");
  });

  // Inputs de proyección de inversiones
  const projInvMonthlyInput = document.getElementById("proj-inv-monthly");
  const projInvApyInput = document.getElementById("proj-inv-apy");

  if (projInvMonthlyInput && projInvApyInput) {
    projInvMonthlyInput.addEventListener("input", () => {
      state.projInvMonthly = parseFloat(projInvMonthlyInput.value) || 0;
      saveState();
      renderInvestmentProjections();
    });

    projInvApyInput.addEventListener("input", () => {
      state.projInvApy = parseFloat(projInvApyInput.value) || 0;
      saveState();
      renderInvestmentProjections();
    });
  }
}

// ==========================================
// FUNCIONES AUXILIARES DE ACCIÓN
// ==========================================
function updateLocalCurrencyRadioLabel() {
  const code = document.getElementById("select-country").value;
  const c = AMERICAS_COUNTRIES.find((x) => x.code === code);
  if (c) document.getElementById("label-local-currency").textContent = `Moneda Local (${c.currency})`;
}

window.deleteExtraIncome = function (id) {
  state.extraIncomes = state.extraIncomes.filter((i) => i.id !== id);
  saveState();
  renderAll();
};

window.deleteExpense = function (id) {
  state.expenses = state.expenses.filter((e) => e.id !== id);
  saveState();
  renderAll();
};

function openInvDrawer(mode) {
  currentInvMode = mode;
  const drawer = document.getElementById("inv-operation-drawer");
  const title = document.getElementById("inv-drawer-title");
  const brokerSection = document.getElementById("broker-fee-section");

  drawer.classList.remove("hidden");
  if (mode === "import") {
    title.textContent = "Importar Portafolio Existente";
    brokerSection.classList.add("hidden");
  } else {
    title.textContent = "Agregar Fondos / Comprar Activo";
    brokerSection.classList.remove("hidden");
  }
}

async function searchAssetsOnDemand() {
  const q = document.getElementById("inv-asset-query").value.trim().toLowerCase();
  const box = document.getElementById("inv-search-results");
  if (!q) return;

  box.innerHTML = `<div class="hint">Buscando en vivo...</div>`;

  let matches = ASSET_CATALOG.filter(
    (a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
  );

  if (matches.length === 0) {
    matches.push({
      id: q.toUpperCase(),
      symbol: q.toUpperCase(),
      name: q.toUpperCase(),
      type: "acciones",
      source: "yahoo",
      fallbackPrice: 0
    });
  }

  box.innerHTML = "";
  for (const item of matches) {
    const livePrice = await fetchLivePrice(item);
    item.livePrice = livePrice;

    const div = document.createElement("div");
    div.className = "search-result-item";
    div.innerHTML = `<span><strong>${item.symbol}</strong> - ${item.name}</span><span>${formatMoney(livePrice)}</span>`;
    div.onclick = () => {
      selectedAsset = { ...item };
      document.getElementById("selected-asset-banner").classList.remove("hidden");
      document.getElementById("sel-asset-label").textContent = `${item.name} (${item.symbol})`;
      document.getElementById("sel-asset-live-price").textContent = `Precio vivo: ${formatMoney(livePrice)}`;
      box.innerHTML = "";
    };
    box.appendChild(div);
  }
}

function confirmInvestmentOperation() {
  if (!selectedAsset) return alert("Busca y selecciona un activo primero.");
  const amountUsd = parseFloat(document.getElementById("inv-amount-usd").value);
  if (!amountUsd || amountUsd <= 0) return alert("Ingresa un capital válido.");

  const customBuyPrice = parseFloat(document.getElementById("inv-buy-price").value);
  const executionPrice = customBuyPrice > 0 ? customBuyPrice : selectedAsset.livePrice;
  if (!executionPrice || executionPrice <= 0) return alert("No se pudo determinar el precio del activo.");

  const units = amountUsd / executionPrice;
  const feeUsd = currentInvMode === "add" ? parseFloat(document.getElementById("inv-fee-usd").value) || 0 : 0;
  const broker = currentInvMode === "add" ? document.getElementById("inv-broker").value : "Importado";
  const method = currentInvMode === "add" ? document.getElementById("inv-payment-method").value : "-";

  const txId = "tx_" + Date.now();
  let assetInPort = state.portfolio.find((a) => a.id === selectedAsset.id);

  if (!assetInPort) {
    assetInPort = {
      id: selectedAsset.id,
      symbol: selectedAsset.symbol,
      name: selectedAsset.name,
      type: selectedAsset.type,
      source: selectedAsset.source,
      units: 0,
      livePrice: selectedAsset.livePrice,
      transactions: []
    };
    state.portfolio.push(assetInPort);
  }

  assetInPort.units += units;
  assetInPort.livePrice = selectedAsset.livePrice;
  assetInPort.transactions.push({
    id: txId,
    date: new Date().toLocaleDateString("es-ES"),
    type: "buy",
    amountUsd,
    price: executionPrice,
    units,
    feeUsd,
    broker,
    method
  });

  if (currentInvMode === "add") {
    state.monthlyInvestedUsd += amountUsd;
    if (feeUsd > 0) {
      state.expenses.push({
        id: "exp_" + txId,
        name: `Comisión ${broker.toUpperCase()} (${selectedAsset.symbol})`,
        amount: feeUsd,
        type: "variable",
        linkedTxId: txId
      });
    }
  }

  document.getElementById("inv-amount-usd").value = "";
  document.getElementById("inv-buy-price").value = "";
  document.getElementById("inv-operation-drawer").classList.add("hidden");
  saveState();
  renderAll();
}

window.openAssetHistory = function (assetId) {
  const asset = state.portfolio.find((a) => a.id === assetId);
  if (!asset) return;

  document.getElementById("modal-asset-title").textContent = `Historial: ${asset.name} (${asset.symbol})`;
  const content = document.getElementById("modal-asset-content");

  if (asset.transactions.length === 0) {
    content.innerHTML = `<p class="hint">Sin movimientos registrados.</p>`;
  } else {
    content.innerHTML =
      `<ul class="item-list">` +
      asset.transactions
        .map(
          (tx) => `
        <li>
          <div>
            <strong>${tx.type === "buy" ? "Compra" : "Retiro/Venta"}</strong> (${tx.date})<br/>
            <span class="hint">${tx.units.toFixed(6)} títulos @ ${formatMoney(tx.price)} · Com: ${formatMoney(tx.feeUsd)}</span>
          </div>
          <div>
            <strong>${formatMoney(tx.amountUsd)}</strong>
            <button class="btn-icon-small" onclick="deleteAssetTransaction('${asset.id}', '${tx.id}')">🗑️</button>
          </div>
        </li>`
        )
        .join("") +
      `</ul>`;
  }

  document.getElementById("modal-asset-history").classList.remove("hidden");
};

window.deleteAssetTransaction = function (assetId, txId) {
  const asset = state.portfolio.find((a) => a.id === assetId);
  if (!asset) return;

  const txIndex = asset.transactions.findIndex((t) => t.id === txId);
  if (txIndex === -1) return;
  const tx = asset.transactions[txIndex];

  asset.units = Math.max(0, asset.units - tx.units);
  if (tx.broker !== "Importado") {
    state.monthlyInvestedUsd = Math.max(0, state.monthlyInvestedUsd - tx.amountUsd);
  }

  state.expenses = state.expenses.filter((e) => e.linkedTxId !== txId);
  asset.transactions.splice(txIndex, 1);

  saveState();
  renderAll();
  openAssetHistory(assetId);
};

window.openEditPosition = function (assetId) {
  const asset = state.portfolio.find((a) => a.id === assetId);
  if (!asset) return;
  const newUnits = prompt(`Editar cantidad exacta de títulos de ${asset.symbol}:`, asset.units);
  if (newUnits !== null && !isNaN(parseFloat(newUnits))) {
    asset.units = Math.max(0, parseFloat(newUnits));
  }
  const newPrice = prompt(`Editar precio actual (USD) de ${asset.symbol} (dejar igual para mantener):`, asset.livePrice);
  if (newPrice !== null && !isNaN(parseFloat(newPrice)) && parseFloat(newPrice) > 0) {
    asset.livePrice = parseFloat(newPrice);
  }
  saveState();
  renderAll();
};

// Ahorros: Extra, Retirar y Editar
window.addExtraToSaving = function (id) {
  const sav = state.savings.find((s) => s.id === id);
  if (!sav) return;
  const extra = parseFloat(prompt(`Monto extra a sumar en "${sav.name}" (USD):`));
  if (extra > 0) {
    sav.totalSaved += extra;
    state.monthlySavedUsd += extra;
    saveState();
    renderAll();
  }
};

window.withdrawFromSaving = function (id) {
  const sav = state.savings.find((s) => s.id === id);
  if (!sav) return;
  const amount = parseFloat(prompt(`Monto a retirar de "${sav.name}" (Disponible: ${formatMoney(sav.totalSaved)}):`));
  if (amount > 0 && amount <= sav.totalSaved) {
    sav.totalSaved -= amount;
    state.carryoverBalance += amount;
    saveState();
    renderAll();
  }
};

window.editSavingConfig = function (id) {
  const sav = state.savings.find((s) => s.id === id);
  if (!sav) return;
  const newMonthly = parseFloat(prompt(`Nuevo aporte mensual fijo para "${sav.name}" (USD):`, sav.monthlyAmount));
  if (!isNaN(newMonthly) && newMonthly >= 0) {
    sav.monthlyAmount = newMonthly;
    sav.pct = state.fixedIncome > 0 ? +((newMonthly / state.fixedIncome) * 100).toFixed(2) : sav.pct;
    saveState();
    renderAll();
  }
};

function updateGoalSubsources() {
  const type = document.getElementById("goal-source-type").value;
  const container = document.getElementById("goal-subsource-container");
  const select = document.getElementById("goal-subsource-id");

  if (type === "efectivo") {
    container.classList.add("hidden");
    select.innerHTML = "";
    return;
  }

  container.classList.remove("hidden");
  if (type === "ahorro") {
    if (state.savings.length === 0) {
      select.innerHTML = `<option value="">Sin cuentas de ahorro</option>`;
      return;
    }
    select.innerHTML = state.savings
      .map((s) => `<option value="${s.id}">${s.name} (${formatMoney(s.totalSaved)})</option>`)
      .join("");
  } else {
    const filtered = state.portfolio.filter((a) => a.units > 0 && a.type === type);
    if (filtered.length === 0) {
      select.innerHTML = `<option value="">Sin activos con fondos en esta categoría</option>`;
      return;
    }
    select.innerHTML = filtered
      .map((a) => `<option value="${a.id}">${a.name} (${a.symbol}) - ${formatMoney(a.units * a.livePrice)}</option>`)
      .join("");
  }
}

window.deleteGoal = function (id) {
  state.goals = state.goals.filter((g) => g.id !== id);
  saveState();
  renderAll();
};

// ==========================================
// PROYECCIONES A 5, 10 Y 20 AÑOS
// ==========================================
function calculateCompoundProjection(principal, monthlyContribution, annualRatePct, years) {
  const months = years * 12;
  const rMonthly = (annualRatePct / 100) / 12;
  const totalContributed = principal + monthlyContribution * months;

  if (rMonthly === 0) {
    return {
      futureValue: totalContributed,
      totalContributed,
      interestEarned: 0
    };
  }

  const compoundFactor = Math.pow(1 + rMonthly, months);
  const futureValue =
    principal * compoundFactor +
    monthlyContribution * ((compoundFactor - 1) / rMonthly);

  return {
    futureValue,
    totalContributed,
    interestEarned: Math.max(0, futureValue - totalContributed)
  };
}

function renderSavingsProjections() {
  const container = document.getElementById("savings-projections-grid");
  if (!container) return;

  const horizons = [5, 10, 20];
  container.innerHTML = horizons
    .map((years) => {
      let totalFuture = 0;
      let totalCapital = 0;
      let totalGain = 0;

      state.savings.forEach((sav) => {
        const res = calculateCompoundProjection(
          sav.totalSaved || 0,
          sav.monthlyAmount || 0,
          sav.apy || 0,
          years
        );
        totalFuture += res.futureValue;
        totalCapital += res.totalContributed;
        totalGain += res.interestEarned;
      });

      return `
        <div class="proj-card">
          <div class="proj-year">${years} Años</div>
          <div class="proj-total">${formatMoney(totalFuture)}</div>
          <div class="proj-sub">
            Aportado: ${formatMoney(totalCapital)}<br/>
            <span class="pos">Ganancia: ${formatMoney(totalGain, true)}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderInvestmentProjections() {
  const container = document.getElementById("investment-projections-grid");
  const monthlyInput = document.getElementById("proj-inv-monthly");
  const apyInput = document.getElementById("proj-inv-apy");
  if (!container) return;

  const currentPortfolioUsd = state.portfolio.reduce(
    (acc, a) => acc + a.units * (a.livePrice || 0),
    0
  );

  const monthlyAmt =
    state.projInvMonthly > 0 ? state.projInvMonthly : state.monthlyInvestedUsd || 0;
  const apy = state.projInvApy !== undefined ? state.projInvApy : 10;

  if (monthlyInput && document.activeElement !== monthlyInput) {
    monthlyInput.value = state.projInvMonthly || "";
  }
  if (apyInput && document.activeElement !== apyInput) {
    apyInput.value = apy;
  }

  const horizons = [5, 10, 20];
  container.innerHTML = horizons
    .map((years) => {
      const res = calculateCompoundProjection(currentPortfolioUsd, monthlyAmt, apy, years);
      return `
        <div class="proj-card">
          <div class="proj-year">${years} Años</div>
          <div class="proj-total">${formatMoney(res.futureValue)}</div>
          <div class="proj-sub">
            Capital: ${formatMoney(res.totalContributed)}<br/>
            <span class="pos">Rendimiento: ${formatMoney(res.interestEarned, true)}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.log("SW error:", err));
  }
}
