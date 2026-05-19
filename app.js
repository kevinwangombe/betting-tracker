/* ════════════════════════════════════════════════════════════════════
   BetTrack Pro — app.js
   Single-file application logic
   ════════════════════════════════════════════════════════════════════ */

"use strict";

/* ─── Constants ──────────────────────────────────────────────────── */
const STORAGE_KEY_BETS = "bettrack_bets";
const STORAGE_KEY_SETTINGS = "bettrack_settings";
const RECENT_BETS_LIMIT = 5;

const SPORT_ICONS = {
  Football: "⚽",
  Basketball: "🏀",
  Tennis: "🎾",
  "Horse Racing": "🏇",
  Cricket: "🏏",
  Boxing: "🥊",
  Golf: "⛳",
  Other: "🎲",
};

const CHART_PALETTE = [
  "#6366f1",
  "#22c55e",
  "#ef4444",
  "#f59e0b",
  "#14b8a6",
  "#a855f7",
  "#f97316",
  "#3b82f6",
  "#ec4899",
  "#84cc16",
];

/* ─── State ──────────────────────────────────────────────────────── */
let bets = [];
let settings = { currency: "KShs", bankroll: 0 };

// History table state
let historyFilter = "All";
let historySport = "All";
let historySearch = "";
let historySortKey = "date";
let historySortDir = "desc"; // 'asc' | 'desc'

// Chart instances (kept so we can destroy before re-render)
const charts = {
  dashPie: null,
  dashLine: null,
  pie: null,
  line: null,
  bar: null,
  doughnut: null,
};

// Modal callback
let modalConfirmCallback = null;

/* ════════════════════════════════════════════════════════════════════
   INITIALISATION
   ════════════════════════════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  loadData();
  bindNavigation();
  bindSidebarToggle();
  bindForm();
  bindHistoryControls();
  bindSettingsControls();
  bindModal();
  bindExportImport();
  bindInlineNavLinks();
  refreshAll();
  setTodayAsDefault();
});

/* ════════════════════════════════════════════════════════════════════
   PERSISTENCE
   ════════════════════════════════════════════════════════════════════ */
function loadData() {
  try {
    const rawBets = localStorage.getItem(STORAGE_KEY_BETS);
    const rawSettings = localStorage.getItem(STORAGE_KEY_SETTINGS);
    bets = rawBets ? JSON.parse(rawBets) : [];
    settings = rawSettings
      ? JSON.parse(rawSettings)
      : { currency: "KShs", bankroll: 0 };
  } catch (e) {
    bets = [];
    settings = { currency: "KShs", bankroll: 0 };
  }
}

function saveBets() {
  localStorage.setItem(STORAGE_KEY_BETS, JSON.stringify(bets));
}
function saveSettings() {
  localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
}

/* ════════════════════════════════════════════════════════════════════
   NAVIGATION
   ════════════════════════════════════════════════════════════════════ */
function bindNavigation() {
  document.querySelectorAll(".nav-link[data-section]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      navigateTo(link.dataset.section);
      // Close mobile sidebar
      closeMobileSidebar();
    });
  });
}

function bindInlineNavLinks() {
  document
    .querySelectorAll(".nav-link-inline[data-section]")
    .forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        navigateTo(link.dataset.section);
      });
    });
}

function navigateTo(sectionId) {
  // Hide all sections
  document
    .querySelectorAll(".page-section")
    .forEach((s) => s.classList.remove("active"));
  // Deactivate all nav links
  document
    .querySelectorAll(".nav-link")
    .forEach((l) => l.classList.remove("active"));

  // Show target section
  const section = document.getElementById(sectionId);
  if (section) section.classList.add("active");

  // Activate nav link
  const navLink = document.querySelector(
    `.nav-link[data-section="${sectionId}"]`,
  );
  if (navLink) navLink.classList.add("active");

  // Update topbar title
  const titles = {
    dashboard: "Dashboard",
    "add-bet": "Add Bet",
    history: "History",
    analysis: "Analysis",
    settings: "Settings",
  };
  const topbarTitle = document.getElementById("topbarTitle");
  if (topbarTitle) topbarTitle.textContent = titles[sectionId] || sectionId;

  // Refresh analysis charts when navigating there
  if (sectionId === "analysis") renderAnalysisCharts();
  if (sectionId === "settings") refreshSettingsSummary();
}

/* ─── Sidebar Toggle ─────────────────────────────────────────────── */
function bindSidebarToggle() {
  const sidebar = document.getElementById("sidebar");
  const mainContent = document.getElementById("mainContent");
  const sidebarToggle = document.getElementById("sidebarToggle");
  const topbarToggle = document.getElementById("topbarToggle");
  const overlay = document.getElementById("sidebarOverlay");

  // Desktop collapse
  if (sidebarToggle) {
    sidebarToggle.addEventListener("click", () => {
      sidebar.classList.toggle("collapsed");
      mainContent.classList.toggle("sidebar-collapsed");
    });
  }

  // Mobile open
  if (topbarToggle) {
    topbarToggle.addEventListener("click", openMobileSidebar);
  }

  // Overlay click → close
  if (overlay) {
    overlay.addEventListener("click", closeMobileSidebar);
  }
}

function openMobileSidebar() {
  document.getElementById("sidebar").classList.add("mobile-open");
  document.getElementById("sidebarOverlay").classList.add("active");
  document.body.style.overflow = "hidden";
}

function closeMobileSidebar() {
  document.getElementById("sidebar").classList.remove("mobile-open");
  document.getElementById("sidebarOverlay").classList.remove("active");
  document.body.style.overflow = "";
}

/* ════════════════════════════════════════════════════════════════════
   FORM — ADD / EDIT BET
   ════════════════════════════════════════════════════════════════════ */
function bindForm() {
  const form = document.getElementById("betForm");
  const resultSel = document.getElementById("betResult");
  const lossGroup = document.getElementById("lossReasonGroup");
  const stakeInput = document.getElementById("betStake");
  const oddsInput = document.getElementById("betOdds");
  const notesInput = document.getElementById("betNotes");
  const cancelBtn = document.getElementById("cancelEditBtn");

  // Show / hide loss reason based on result
  resultSel.addEventListener("change", () => {
    const isLoss = resultSel.value === "Loss";
    lossGroup.style.display = isLoss ? "flex" : "none";
    updateBetPreview();
  });

  // Live bet preview
  stakeInput.addEventListener("input", updateBetPreview);
  oddsInput.addEventListener("input", updateBetPreview);

  // Notes char count
  notesInput.addEventListener("input", () => {
    document.getElementById("notesCharCount").textContent =
      `${notesInput.value.length} / 500`;
  });

  // Form submit
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    const editId = document.getElementById("editBetId").value;
    if (editId) {
      updateBet(editId);
    } else {
      addBet();
    }
  });

  // Cancel edit
  if (cancelBtn) {
    cancelBtn.addEventListener("click", resetForm);
  }
}

function setTodayAsDefault() {
  const dateInput = document.getElementById("betDate");
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
}

function updateBetPreview() {
  const stake = parseFloat(document.getElementById("betStake").value) || 0;
  const odds = parseFloat(document.getElementById("betOdds").value) || 0;
  const cur = settings.currency || "KShs";

  const potReturn = stake * odds;
  const potProfit = potReturn - stake;

  document.getElementById("previewReturn").textContent =
    `${cur}${potReturn.toFixed(2)}`;
  document.getElementById("previewProfit").textContent =
    `${cur}${potProfit.toFixed(2)}`;
}

function validateForm() {
  let valid = true;

  const fields = [
    { id: "betDate", errorId: "betDateError", msg: "Please select a date." },
    { id: "betSport", errorId: "betSportError", msg: "Please select a sport." },
    {
      id: "betDescription",
      errorId: "betDescriptionError",
      msg: "Please enter a description.",
    },
    {
      id: "betStake",
      errorId: "betStakeError",
      msg: "Please enter a valid stake (> 0).",
    },
    {
      id: "betOdds",
      errorId: "betOddsError",
      msg: "Please enter valid odds (≥ 1.01).",
    },
    {
      id: "betResult",
      errorId: "betResultError",
      msg: "Please select a result.",
    },
  ];

  fields.forEach((f) => {
    const el = document.getElementById(f.id);
    const err = document.getElementById(f.errorId);
    let fieldValid = true;

    if (!el.value || el.value.trim() === "") {
      fieldValid = false;
    }

    if (
      f.id === "betStake" &&
      (parseFloat(el.value) <= 0 || isNaN(parseFloat(el.value)))
    ) {
      fieldValid = false;
    }

    if (
      f.id === "betOdds" &&
      (parseFloat(el.value) < 1.01 || isNaN(parseFloat(el.value)))
    ) {
      fieldValid = false;
    }

    if (!fieldValid) {
      el.classList.add("invalid");
      if (err) err.textContent = f.msg;
      valid = false;
    } else {
      el.classList.remove("invalid");
      if (err) err.textContent = "";
    }
  });

  return valid;
}

function clearValidation() {
  document
    .querySelectorAll(".form-control.invalid")
    .forEach((el) => el.classList.remove("invalid"));
  document
    .querySelectorAll(".form-error")
    .forEach((el) => (el.textContent = ""));
}

function getBetFromForm() {
  return {
    id: Date.now().toString(),
    date: document.getElementById("betDate").value,
    description: document.getElementById("betDescription").value.trim(),
    sport: document.getElementById("betSport").value,
    stake: parseFloat(document.getElementById("betStake").value),
    odds: parseFloat(document.getElementById("betOdds").value),
    result: document.getElementById("betResult").value,
    lossReason: document.getElementById("betLossReason").value || "",
    notes: document.getElementById("betNotes").value.trim(),
  };
}

function addBet() {
  const bet = getBetFromForm();
  bets.unshift(bet);
  saveBets();
  refreshAll();
  resetForm();
  showToast("Bet added successfully! 🎯", "success");
  navigateTo("dashboard");
}

function updateBet(id) {
  const updated = { ...getBetFromForm(), id };
  const idx = bets.findIndex((b) => b.id === id);
  if (idx !== -1) {
    bets[idx] = updated;
    saveBets();
    refreshAll();
    resetForm();
    showToast("Bet updated! ✏️", "info");
    navigateTo("history");
  }
}

function resetForm() {
  document.getElementById("betForm").reset();
  document.getElementById("editBetId").value = "";
  document.getElementById("lossReasonGroup").style.display = "none";
  document.getElementById("cancelEditBtn").style.display = "none";
  document.getElementById("submitBetBtn").innerHTML =
    '<span class="btn-icon">➕</span> Add Bet';
  document.getElementById("notesCharCount").textContent = "0 / 500";
  document.getElementById("previewReturn").textContent =
    `${settings.currency}0.00`;
  document.getElementById("previewProfit").textContent =
    `${settings.currency}0.00`;

  // Restore today's date
  const dateInput = document.getElementById("betDate");
  dateInput.value = new Date().toISOString().split("T")[0];

  clearValidation();
}

function populateFormForEdit(bet) {
  document.getElementById("editBetId").value = bet.id;
  document.getElementById("betDate").value = bet.date;
  document.getElementById("betDescription").value = bet.description;
  document.getElementById("betSport").value = bet.sport;
  document.getElementById("betStake").value = bet.stake;
  document.getElementById("betOdds").value = bet.odds;
  document.getElementById("betResult").value = bet.result;
  document.getElementById("betNotes").value = bet.notes || "";
  document.getElementById("notesCharCount").textContent =
    `${(bet.notes || "").length} / 500`;

  const lossGroup = document.getElementById("lossReasonGroup");
  if (bet.result === "Loss") {
    lossGroup.style.display = "flex";
    document.getElementById("betLossReason").value = bet.lossReason || "";
  } else {
    lossGroup.style.display = "none";
  }

  document.getElementById("cancelEditBtn").style.display = "inline-flex";
  document.getElementById("submitBetBtn").innerHTML =
    '<span class="btn-icon">💾</span> Save Changes';
  updateBetPreview();
  clearValidation();
}

/* ════════════════════════════════════════════════════════════════════
   STATISTICS CALCULATIONS
   ════════════════════════════════════════════════════════════════════ */
function computeStats(betList) {
  const settled = betList.filter((b) => b.result !== "Pending");
  const wins = settled.filter((b) => b.result === "Win");
  const losses = settled.filter((b) => b.result === "Loss");
  const pending = betList.filter((b) => b.result === "Pending");

  const totalStaked = settled.reduce((s, b) => s + b.stake, 0);
  const totalReturns = wins.reduce((s, b) => s + b.stake * b.odds, 0);
  const netProfit = totalReturns - totalStaked;
  const roi = totalStaked > 0 ? (netProfit / totalStaked) * 100 : 0;
  const winRate = settled.length > 0 ? (wins.length / settled.length) * 100 : 0;

  const currentBankroll = (settings.bankroll || 0) + netProfit;

  return {
    totalBets: betList.length,
    wins: wins.length,
    losses: losses.length,
    pending: pending.length,
    settled: settled.length,
    winRate,
    totalStaked,
    totalReturns,
    netProfit,
    roi,
    currentBankroll,
  };
}

function calcPnL(bet) {
  if (bet.result === "Win")
    return +(bet.stake * bet.odds - bet.stake).toFixed(2);
  if (bet.result === "Loss") return -bet.stake;
  return 0; // Pending
}

/* ════════════════════════════════════════════════════════════════════
   REFRESH ALL UI
   ════════════════════════════════════════════════════════════════════ */
function refreshAll() {
  const stats = computeStats(bets);
  refreshDashboard(stats);
  refreshHistory();
  updateCurrencyPrefixes();
}

/* ─── Dashboard ──────────────────────────────────────────────────── */
function refreshDashboard(stats) {
  const cur = settings.currency || "KShs";

  setText("statTotalBets", stats.totalBets);
  setText("statWins", stats.wins);
  setText("statLosses", stats.losses);
  setText("statWinRate", `${stats.winRate.toFixed(1)}%`);
  setText("statTotalStaked", `${cur}${stats.totalStaked.toFixed(2)}`);
  setText("statTotalReturns", `${cur}${stats.totalReturns.toFixed(2)}`);
  setText(
    "statNetProfit",
    `${stats.netProfit >= 0 ? "+" : ""}${cur}${stats.netProfit.toFixed(2)}`,
  );
  setText("statROI", `${stats.roi >= 0 ? "+" : ""}${stats.roi.toFixed(2)}%`);

  // Update bankroll displays
  const bankrollStr = `${cur}${stats.currentBankroll.toFixed(2)}`;
  setText("sidebarBankroll", bankrollStr);
  setText("topbarBankroll", bankrollStr);

  // Dynamic colouring for Net Profit and ROI cards
  setDynamicCardColor(
    "statNetProfitCard",
    "statNetProfitIcon",
    stats.netProfit,
    "📈",
    "📉",
  );
  setDynamicCardColor("statROICard", "statROIIcon", stats.roi, "📈", "📉");

  // Recent bets table
  renderRecentBets();

  // Dashboard mini charts
  renderDashboardCharts(stats);
}

function setDynamicCardColor(
  cardId,
  iconId,
  value,
  positiveIcon,
  negativeIcon,
) {
  const card = document.getElementById(cardId);
  const icon = document.getElementById(iconId);
  if (!card) return;
  if (value > 0) {
    card.dataset.color = "positive";
    if (icon) icon.textContent = positiveIcon;
  } else if (value < 0) {
    card.dataset.color = "negative";
    if (icon) icon.textContent = negativeIcon;
  } else {
    card.dataset.color = "dynamic";
    if (icon) icon.textContent = "💵";
  }
}

function renderRecentBets() {
  const tbody = document.getElementById("recentBetsBody");
  const recent = [...bets]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, RECENT_BETS_LIMIT);

  if (recent.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">No bets recorded yet.
      <a href="#add-bet" class="nav-link-inline" data-section="add-bet">Add your first bet →</a></td></tr>`;
    bindInlineNavLinks();
    return;
  }

  tbody.innerHTML = recent.map((bet) => betToTableRow(bet, false)).join("");
}

/* ─── History ────────────────────────────────────────────────────── */
function bindHistoryControls() {
  // Filter pills
  document.querySelectorAll(".filter-pills .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document
        .querySelectorAll(".filter-pills .pill")
        .forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      historyFilter = pill.dataset.filter;
      renderHistory();
    });
  });

  // Sport filter
  document.getElementById("filterSport").addEventListener("change", (e) => {
    historySport = e.target.value;
    renderHistory();
  });

  // Search
  document.getElementById("searchBets").addEventListener("input", (e) => {
    historySearch = e.target.value.toLowerCase();
    renderHistory();
  });

  // Sortable headers
  document.querySelectorAll("#historyTable th.sortable").forEach((th) => {
    th.addEventListener("click", () => {
      const key = th.dataset.sort;
      if (historySortKey === key) {
        historySortDir = historySortDir === "asc" ? "desc" : "asc";
      } else {
        historySortKey = key;
        historySortDir = "asc";
      }
      // Update header classes
      document.querySelectorAll("#historyTable th.sortable").forEach((h) => {
        h.classList.remove("sort-asc", "sort-desc");
      });
      th.classList.add(historySortDir === "asc" ? "sort-asc" : "sort-desc");
      renderHistory();
    });
  });
}

function refreshHistory() {
  renderHistory();
}

function renderHistory() {
  let filtered = [...bets];

  // Result filter
  if (historyFilter !== "All") {
    filtered = filtered.filter((b) => b.result === historyFilter);
  }
  // Sport filter
  if (historySport !== "All") {
    filtered = filtered.filter((b) => b.sport === historySport);
  }
  // Search
  if (historySearch) {
    filtered = filtered.filter(
      (b) =>
        b.description.toLowerCase().includes(historySearch) ||
        b.sport.toLowerCase().includes(historySearch) ||
        (b.notes && b.notes.toLowerCase().includes(historySearch)),
    );
  }

  // Sort
  filtered.sort((a, b) => {
    let av, bv;
    switch (historySortKey) {
      case "date":
        av = a.date;
        bv = b.date;
        break;
      case "description":
        av = a.description;
        bv = b.description;
        break;
      case "sport":
        av = a.sport;
        bv = b.sport;
        break;
      case "stake":
        av = a.stake;
        bv = b.stake;
        break;
      case "odds":
        av = a.odds;
        bv = b.odds;
        break;
      case "result":
        av = a.result;
        bv = b.result;
        break;
      case "pnl":
        av = calcPnL(a);
        bv = calcPnL(b);
        break;
      default:
        av = a.date;
        bv = b.date;
    }
    if (av < bv) return historySortDir === "asc" ? -1 : 1;
    if (av > bv) return historySortDir === "asc" ? 1 : -1;
    return 0;
  });

  setText("historyCount", filtered.length);

  const tbody = document.getElementById("historyBody");
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="8">No bets match your filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map((bet) => betToTableRow(bet, true)).join("");

  // Bind action buttons
  tbody.querySelectorAll(".action-btn-edit").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bet = bets.find((b) => b.id === btn.dataset.id);
      if (bet) {
        populateFormForEdit(bet);
        navigateTo("add-bet");
      }
    });
  });

  tbody.querySelectorAll(".action-btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => {
      showModal(
        "Delete Bet",
        "Are you sure you want to delete this bet? This cannot be undone.",
        () => {
          deleteBet(btn.dataset.id);
        },
      );
    });
  });
}

function betToTableRow(bet, showActions) {
  const cur = settings.currency || "KShs";
  const pnl = calcPnL(bet);
  const pnlClass =
    pnl > 0 ? "pnl-positive" : pnl < 0 ? "pnl-negative" : "pnl-zero";
  const pnlStr =
    bet.result === "Pending"
      ? `<span class="pnl-zero">—</span>`
      : `<span class="${pnlClass}">${pnl >= 0 ? "+" : ""}${cur}${pnl.toFixed(2)}</span>`;

  const badge = resultBadge(bet.result);
  const sport = `<span class="sport-tag">${SPORT_ICONS[bet.sport] || "🎲"} ${escHtml(bet.sport)}</span>`;
  const desc = `<span class="truncate" title="${escHtml(bet.description)}">${escHtml(bet.description)}</span>`;
  const date = formatDate(bet.date);

  const actions = showActions
    ? `
    <td>
      <button class="action-btn action-btn-edit"   data-id="${bet.id}" title="Edit">✏️</button>
      <button class="action-btn action-btn-delete" data-id="${bet.id}" title="Delete">🗑️</button>
    </td>`
    : "";

  return `<tr>
    <td style="white-space:nowrap">${date}</td>
    <td>${desc}</td>
    <td>${sport}</td>
    <td>${cur}${bet.stake.toFixed(2)}</td>
    <td>${bet.odds.toFixed(2)}</td>
    <td>${badge}</td>
    <td>${pnlStr}</td>
    ${actions}
  </tr>`;
}

function deleteBet(id) {
  bets = bets.filter((b) => b.id !== id);
  saveBets();
  refreshAll();
  showToast("Bet deleted.", "warning");
}

/* ════════════════════════════════════════════════════════════════════
   CHARTS
   ════════════════════════════════════════════════════════════════════ */

/* ─── Chart.js global defaults ───────────────────────────────────── */
function applyChartDefaults() {
  Chart.defaults.color = "#94a3b8";
  Chart.defaults.font.family = "'Segoe UI', system-ui, sans-serif";
  Chart.defaults.borderColor = "#334155";
  Chart.defaults.plugins.legend.labels.boxWidth = 12;
}

/* ─── Dashboard mini charts ──────────────────────────────────────── */
function renderDashboardCharts(stats) {
  applyChartDefaults();

  // Mini pie
  destroyChart("dashPie");
  const pieCtx = document.getElementById("dashboardPieChart");
  if (pieCtx) {
    charts.dashPie = new Chart(pieCtx, buildPieConfig(stats, true));
  }

  // Mini line
  destroyChart("dashLine");
  const lineCtx = document.getElementById("dashboardLineChart");
  if (lineCtx) {
    charts.dashLine = new Chart(lineCtx, buildLineConfig(true));
  }
}

/* ─── Analysis charts ────────────────────────────────────────────── */
function renderAnalysisCharts() {
  applyChartDefaults();
  const stats = computeStats(bets);

  destroyChart("pie");
  const pieCtx = document.getElementById("pieChart");
  if (pieCtx) charts.pie = new Chart(pieCtx, buildPieConfig(stats, false));

  destroyChart("line");
  const lineCtx = document.getElementById("lineChart");
  if (lineCtx) charts.line = new Chart(lineCtx, buildLineConfig(false));

  destroyChart("bar");
  const barCtx = document.getElementById("barChart");
  if (barCtx) charts.bar = new Chart(barCtx, buildBarConfig());

  destroyChart("doughnut");
  const dCtx = document.getElementById("doughnutChart");
  if (dCtx) charts.doughnut = new Chart(dCtx, buildDoughnutConfig());

  renderSmartAnalysis(stats);
}

function destroyChart(key) {
  if (charts[key]) {
    charts[key].destroy();
    charts[key] = null;
  }
}

/* ── Pie: Win / Loss / Pending ───────────────────────────────────── */
function buildPieConfig(stats, mini) {
  const data = [stats.wins, stats.losses, stats.pending];
  const noData = data.every((v) => v === 0);
  return {
    type: "pie",
    data: {
      labels: ["Wins", "Losses", "Pending"],
      datasets: [
        {
          data: noData ? [1, 0, 0] : data,
          backgroundColor: noData
            ? ["#334155", "#334155", "#334155"]
            : ["#22c55e", "#ef4444", "#f59e0b"],
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: mini ? "bottom" : "right",
          labels: { padding: 16, font: { size: 12 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${noData ? 0 : ctx.parsed} bets`,
          },
        },
      },
    },
  };
}

/* ── Line: Cumulative profit over time ───────────────────────────── */
function buildLineConfig(mini) {
  const sorted = [...bets]
    .filter((b) => b.result !== "Pending")
    .sort((a, b) => new Date(a.date) - new Date(b.date));

  const labels = [];
  const data = [];
  let cumPnl = 0;

  sorted.forEach((bet) => {
    cumPnl += calcPnL(bet);
    labels.push(formatDate(bet.date));
    data.push(+cumPnl.toFixed(2));
  });

  if (labels.length === 0) {
    labels.push("No data");
    data.push(0);
  }

  const positive = data[data.length - 1] >= 0;
  const lineColor = positive ? "#22c55e" : "#ef4444";
  const fillColor = positive ? "rgba(34,197,94,0.12)" : "rgba(239,68,68,0.12)";

  return {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "Cumulative P&L",
          data,
          borderColor: lineColor,
          backgroundColor: fillColor,
          fill: true,
          tension: 0.35,
          pointRadius: mini ? 2 : 4,
          pointHoverRadius: mini ? 4 : 6,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: !mini },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ` P&L: ${settings.currency}${ctx.parsed.y.toFixed(2)}`,
          },
        },
      },
      scales: {
        x: {
          ticks: {
            maxTicksLimit: mini ? 5 : 8,
            maxRotation: 45,
            font: { size: 11 },
          },
          grid: { color: "#1e293b" },
        },
        y: {
          grid: { color: "#1e293b" },
          ticks: {
            callback: (v) => `${settings.currency}${v}`,
            font: { size: 11 },
          },
        },
      },
    },
  };
}

/* ── Bar: Net profit by sport ────────────────────────────────────── */
function buildBarConfig() {
  const sports = [...new Set(bets.map((b) => b.sport))];
  const settled = bets.filter((b) => b.result !== "Pending");

  const sportData = sports
    .map((sport) => {
      const sportBets = settled.filter((b) => b.sport === sport);
      const profit = sportBets.reduce((s, b) => s + calcPnL(b), 0);
      return { sport, profit: +profit.toFixed(2) };
    })
    .sort((a, b) => b.profit - a.profit);

  const labels = sportData.map((d) => d.sport);
  const data = sportData.map((d) => d.profit);
  const bgColors = data.map((v) =>
    v >= 0 ? "rgba(34,197,94,0.7)" : "rgba(239,68,68,0.7)",
  );
  const borderClrs = data.map((v) => (v >= 0 ? "#22c55e" : "#ef4444"));

  return {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Net Profit",
          data,
          backgroundColor: labels.length ? bgColors : ["#334155"],
          borderColor: labels.length ? borderClrs : ["#334155"],
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              ` Net Profit: ${settings.currency}${ctx.parsed.y.toFixed(2)}`,
          },
        },
      },
      scales: {
        x: { grid: { color: "#1e293b" }, ticks: { font: { size: 12 } } },
        y: {
          grid: { color: "#1e293b" },
          ticks: {
            callback: (v) => `${settings.currency}${v}`,
            font: { size: 11 },
          },
        },
      },
    },
  };
}

/* ── Doughnut: Loss reasons ──────────────────────────────────────── */
function buildDoughnutConfig() {
  const lostBets = bets.filter((b) => b.result === "Loss" && b.lossReason);
  const reasonMap = {};
  lostBets.forEach((b) => {
    reasonMap[b.lossReason] = (reasonMap[b.lossReason] || 0) + 1;
  });

  const labels = Object.keys(reasonMap);
  const data = Object.values(reasonMap);
  const noData = labels.length === 0;

  return {
    type: "doughnut",
    data: {
      labels: noData ? ["No loss reasons logged"] : labels,
      datasets: [
        {
          data: noData ? [1] : data,
          backgroundColor: noData
            ? ["#334155"]
            : CHART_PALETTE.slice(0, labels.length),
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "65%",
      plugins: {
        legend: {
          position: "right",
          labels: { padding: 14, font: { size: 11 }, boxWidth: 12 },
        },
        tooltip: {
          callbacks: {
            label: (ctx) =>
              noData
                ? " No data"
                : ` ${ctx.label}: ${ctx.parsed} loss${ctx.parsed !== 1 ? "es" : ""}`,
          },
        },
      },
    },
  };
}

/* ════════════════════════════════════════════════════════════════════
   SMART ANALYSIS
   ════════════════════════════════════════════════════════════════════ */
function renderSmartAnalysis(stats) {
  const container = document.getElementById("smartAnalysis");
  const settled = bets.filter((b) => b.result !== "Pending");

  if (settled.length < 5) {
    container.innerHTML = `<p class="analysis-placeholder">
      Add at least 5 settled bets to unlock personalised recommendations.
      You have ${settled.length} so far.</p>`;
    return;
  }

  const insights = [];
  const cur = settings.currency || "KShs";

  /* 1 — Overall performance */
  if (stats.netProfit > 0) {
    insights.push({
      type: "positive",
      icon: "🏆",
      title: "Profitable Overall",
      text: `Great work! You're ${cur}${stats.netProfit.toFixed(2)} in profit across ${stats.settled} settled bets, giving you an ROI of ${stats.roi.toFixed(1)}%. Keep up the disciplined approach.`,
    });
  } else {
    insights.push({
      type: "danger",
      icon: "⚠️",
      title: "Currently in Negative Territory",
      text: `You're ${cur}${Math.abs(stats.netProfit).toFixed(2)} down with an ROI of ${stats.roi.toFixed(1)}%. Review your selection strategy and consider reducing stake sizes until form improves.`,
    });
  }

  /* 2 — Win rate */
  if (stats.winRate >= 55) {
    insights.push({
      type: "positive",
      icon: "🎯",
      title: "Strong Win Rate",
      text: `Your win rate of ${stats.winRate.toFixed(1)}% is above average. Focus on maintaining selection discipline to sustain this performance.`,
    });
  } else if (stats.winRate < 40) {
    insights.push({
      type: "warning",
      icon: "📉",
      title: "Low Win Rate",
      text: `At ${stats.winRate.toFixed(1)}% your win rate is below 40%. Consider tightening your selection criteria and focusing on higher-probability outcomes rather than longshots.`,
    });
  }

  /* 3 — Best performing sport */
  const sportProfits = {};
  settled.forEach((b) => {
    sportProfits[b.sport] = (sportProfits[b.sport] || 0) + calcPnL(b);
  });
  const sportEntries = Object.entries(sportProfits).sort((a, b) => b[1] - a[1]);
  if (sportEntries.length > 0) {
    const [bestSport, bestProfit] = sportEntries[0];
    const [worstSport, worstPnl] = sportEntries[sportEntries.length - 1];
    if (bestProfit > 0) {
      insights.push({
        type: "positive",
        icon: SPORT_ICONS[bestSport] || "🎲",
        title: `${bestSport} Is Your Best Sport`,
        text: `You've made ${cur}${bestProfit.toFixed(2)} net profit betting on ${bestSport}. This is your strongest area — consider allocating more of your bankroll here.`,
      });
    }
    if (sportEntries.length > 1 && worstPnl < 0) {
      insights.push({
        type: "warning",
        icon: SPORT_ICONS[worstSport] || "🎲",
        title: `${worstSport} Needs Attention`,
        text: `You've lost ${cur}${Math.abs(worstPnl).toFixed(2)} on ${worstSport} bets. Consider reducing your exposure or improving research in this area.`,
      });
    }
  }

  /* 4 — Loss reasons analysis */
  const lossReasons = {};
  bets
    .filter((b) => b.result === "Loss" && b.lossReason)
    .forEach((b) => {
      lossReasons[b.lossReason] = (lossReasons[b.lossReason] || 0) + 1;
    });
  const topReason = Object.entries(lossReasons).sort((a, b) => b[1] - a[1])[0];
  if (topReason) {
    const [reason, count] = topReason;
    const adviceMap = {
      "Poor Odds Selection":
        "Take more time comparing odds across multiple bookmakers before placing a bet.",
      "Lack of Research":
        "Spend at least 15–20 minutes researching each selection. Form, head-to-head, and team news are essential.",
      "Emotional Betting":
        "Set strict rules for when you bet. Never place a bet immediately after a loss or when frustrated.",
      "Bad Form Analysis":
        "Prioritise recent form (last 5 matches) and pay special attention to home/away records.",
      "Unexpected Events":
        "Unexpected events are part of betting. Manage your stake sizes to ensure no single loss is catastrophic.",
      Overconfidence:
        'Even "certainties" lose. Cap your maximum stake size regardless of confidence level.',
      "Chasing Losses":
        "Implement a strict daily/weekly loss limit. Walk away when you hit it — no exceptions.",
      "Poor Bankroll Management":
        "Use fixed stake sizing (e.g. 1–3% of bankroll per bet) to protect your capital long-term.",
      "Injury/Team News Missed":
        "Always check for late team news within 2 hours of kick-off before confirming your bet.",
      "Weather Conditions":
        "Check the weather forecast for outdoor sports, especially for Horse Racing, Golf, and Cricket.",
      Other:
        "Keep detailed notes on your losses to identify patterns and improve future decisions.",
    };
    insights.push({
      type: "warning",
      icon: "🔍",
      title: `Top Loss Reason: ${reason} (${count}×)`,
      text:
        adviceMap[reason] ||
        "Review your betting process to address this recurring issue.",
    });
  }

  /* 5 — Odds value check */
  const avgOddsWin =
    settled.filter((b) => b.result === "Win").reduce((s, b) => s + b.odds, 0) /
    (stats.wins || 1);
  const avgOddsLoss =
    settled.filter((b) => b.result === "Loss").reduce((s, b) => s + b.odds, 0) /
    (stats.losses || 1);
  if (stats.wins > 2 && stats.losses > 2 && avgOddsLoss > avgOddsWin * 1.4) {
    insights.push({
      type: "warning",
      icon: "📊",
      title: "Losing Bets Have Higher Average Odds",
      text: `Your winning bets average ${avgOddsWin.toFixed(2)} while your losing bets average ${avgOddsLoss.toFixed(2)}. You may be overreaching for big prices — consider focusing on shorter-priced, higher-probability selections.`,
    });
  }

  /* 6 — Bankroll health */
  if (settings.bankroll > 0) {
    const bankrollChange = (stats.netProfit / settings.bankroll) * 100;
    if (bankrollChange < -20) {
      insights.push({
        type: "danger",
        icon: "🚨",
        title: "Significant Bankroll Drawdown",
        text: `Your bankroll has decreased by ${Math.abs(bankrollChange).toFixed(1)}% from your starting point. Consider pausing, reviewing your strategy, and reducing stake sizes.`,
      });
    } else if (bankrollChange > 20) {
      insights.push({
        type: "positive",
        icon: "💰",
        title: "Strong Bankroll Growth",
        text: `Your bankroll has grown by ${bankrollChange.toFixed(1)}%. Consider whether to withdraw some profits to lock in gains, or maintain your current approach.`,
      });
    }
  }

  container.innerHTML = insights
    .map(
      (ins) => `
    <div class="analysis-insight insight-${ins.type}">
      <span class="analysis-insight-icon">${ins.icon}</span>
      <div class="analysis-insight-body">
        <div class="analysis-insight-title">${ins.title}</div>
        <div class="analysis-insight-text">${ins.text}</div>
      </div>
    </div>
  `,
    )
    .join("");
}

/* ════════════════════════════════════════════════════════════════════
   SETTINGS
   ════════════════════════════════════════════════════════════════════ */
function bindSettingsControls() {
  // Pre-populate from stored settings
  const currInput = document.getElementById("currencySymbol");
  const bankrollInp = document.getElementById("startingBankroll");

  if (currInput) currInput.value = settings.currency || "KShs";
  if (bankrollInp) bankrollInp.value = settings.bankroll || "";

  // Save button
  document.getElementById("saveSettingsBtn").addEventListener("click", () => {
    const newCur = (
      document.getElementById("currencySymbol").value || "KShs"
    ).trim();
    const newBankroll =
      parseFloat(document.getElementById("startingBankroll").value) || 0;

    settings.currency = newCur;
    settings.bankroll = newBankroll;
    saveSettings();
    refreshAll();
    updateCurrencyPrefixes();
    refreshSettingsSummary();
    showToast("Settings saved! ⚙️", "success");
  });

  // Clear all data
  document.getElementById("clearAllDataBtn").addEventListener("click", () => {
    showModal(
      "⚠️ Clear All Data",
      "This will permanently delete ALL your bets and reset your settings. This action cannot be undone. Are you absolutely sure?",
      () => {
        bets = [];
        settings = { currency: "KShs", bankroll: 0 };
        saveBets();
        saveSettings();

        // Reset settings fields
        document.getElementById("currencySymbol").value = "KShs";
        document.getElementById("startingBankroll").value = "";

        refreshAll();
        refreshSettingsSummary();
        showToast("All data cleared.", "warning");
        navigateTo("dashboard");
      },
    );
  });
}

function refreshSettingsSummary() {
  const cur = settings.currency || "KShs";
  const stats = computeStats(bets);

  setText("settingsTotalBets", bets.length);

  const dates = bets.map((b) => b.date).sort();
  setText("settingsFirstBet", dates.length ? formatDate(dates[0]) : "—");
  setText(
    "settingsLastBet",
    dates.length ? formatDate(dates[dates.length - 1]) : "—",
  );
  setText(
    "settingsBankroll",
    settings.bankroll > 0 ? `${cur}${settings.bankroll.toFixed(2)}` : "—",
  );
  setText(
    "settingsCurrentBankroll",
    `${cur}${stats.currentBankroll.toFixed(2)}`,
  );
}

function updateCurrencyPrefixes() {
  const cur = settings.currency || "KShs";
  document
    .querySelectorAll(".input-prefix")
    .forEach((el) => (el.textContent = cur));
  updateBetPreview();
}

/* ════════════════════════════════════════════════════════════════════
   EXPORT / IMPORT
   ════════════════════════════════════════════════════════════════════ */
function bindExportImport() {
  document
    .getElementById("exportDataBtn")
    .addEventListener("click", exportData);
  document
    .getElementById("importDataFile")
    .addEventListener("change", importData);
}

function exportData() {
  const payload = { bets, settings, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bettrack-export-${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast("Data exported! ⬇️", "success");
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (evt) => {
    try {
      const parsed = JSON.parse(evt.target.result);
      if (!parsed.bets || !Array.isArray(parsed.bets))
        throw new Error("Invalid format");

      showModal(
        "⬆️ Import Data",
        `Import ${parsed.bets.length} bets? This will REPLACE your current data.`,
        () => {
          bets = parsed.bets;
          settings = parsed.settings || { currency: "KShs", bankroll: 0 };
          saveBets();
          saveSettings();
          document.getElementById("currencySymbol").value =
            settings.currency || "KShs";
          document.getElementById("startingBankroll").value =
            settings.bankroll || "";
          refreshAll();
          refreshSettingsSummary();
          showToast(`Imported ${bets.length} bets successfully! ⬆️`, "success");
        },
      );
    } catch {
      showToast(
        "Invalid file format. Please use a BetTrack JSON export.",
        "error",
      );
    }
  };
  reader.readAsText(file);
  // Reset file input
  e.target.value = "";
}

/* ════════════════════════════════════════════════════════════════════
   MODAL
   ════════════════════════════════════════════════════════════════════ */
function bindModal() {
  document.getElementById("modalClose").addEventListener("click", hideModal);
  document.getElementById("modalCancel").addEventListener("click", hideModal);
  document.getElementById("modalConfirm").addEventListener("click", () => {
    if (typeof modalConfirmCallback === "function") modalConfirmCallback();
    hideModal();
  });
  // Close on overlay click
  document.getElementById("modalOverlay").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) hideModal();
  });
  // Escape key
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hideModal();
  });
}

function showModal(title, message, onConfirm) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalMessage").textContent = message;
  modalConfirmCallback = onConfirm;
  document.getElementById("modalOverlay").classList.add("modal-open");
}

function hideModal() {
  document.getElementById("modalOverlay").classList.remove("modal-open");
  modalConfirmCallback = null;
}

/* ════════════════════════════════════════════════════════════════════
   TOAST NOTIFICATIONS
   ════════════════════════════════════════════════════════════════════ */
function showToast(message, type = "info", duration = 3500) {
  const container = document.getElementById("toastContainer");
  const icons = { success: "✅", error: "❌", warning: "⚠️", info: "ℹ️" };

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span>${icons[type] || "ℹ️"}</span><span>${escHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("toast-exit");
    toast.addEventListener("animationend", () => toast.remove());
  }, duration);
}

/* ════════════════════════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════════════════════════ */
function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const [y, m, d] = dateStr.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
}

function resultBadge(result) {
  switch (result) {
    case "Win":
      return `<span class="badge badge-win">✅ Win</span>`;
    case "Loss":
      return `<span class="badge badge-loss">❌ Loss</span>`;
    case "Pending":
      return `<span class="badge badge-pending">⏳ Pending</span>`;
    default:
      return `<span class="badge">${escHtml(result)}</span>`;
  }
}
