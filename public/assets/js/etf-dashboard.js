// public/assets/js/etf-dashboard.js

async function fetchJSON(path) {
  const res = await fetch(path, { cache: "no-cache" });
  if (!res.ok) {
    throw new Error("데이터 로드 실패: " + path);
  }
  return await res.json();
}

function fmtPct(v) {
  if (v === null || v === undefined) return "-";
  return (v > 0 ? "+" : "") + v.toFixed(2) + "%";
}

function fmtUsd(v) {
  if (v === null || v === undefined) return "-";
  return "$" + v.toFixed(2);
}

function getSymbolFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const s = params.get("symbol");
  return s ? s.toUpperCase() : "JEPQ"; // 기본값 JEPQ
}

async function loadDashboard() {
  const symbol = getSymbolFromQuery();
  const dashboardPath = `./data/dashboards/${symbol}.json`;

  try {
    const data = await fetchJSON(dashboardPath);

    renderHeader(data);
    renderPricePanel(data);
    renderDividendsPanel(data);
    renderSummaryPanel(data);
    renderPriceChart(data);

  } catch (err) {
    console.error(err);
    document.getElementById("summaryPanel").innerHTML =
      "데이터를 불러오지 못했습니다. 잠시 후 다시 시도해주세요.";
  }
}

function renderHeader(data) {
  const titleEl = document.getElementById("dashboardTitle");
  const subtitleEl = document.getElementById("dashboardSubtitle");
  const updatedEl = document.getElementById("lastUpdated");

  titleEl.textContent = `${data.symbol} Dashboard`;

  const typeLabel = data.type || "배당 ETF";
  subtitleEl.textContent = `${data.symbol} · ${typeLabel} · JH Dividend Hub`;

  if (data.last_updated) {
    updatedEl.textContent = `마지막 업데이트: ${data.last_updated}`;
  } else {
    updatedEl.textContent = "";
  }
}

function renderPricePanel(data) {
  const root = document.getElementById("pricePanel");
  const panel = data.price_panel || {};
  const perf = panel.performance || {};

  const price = panel.price ?? null;
  const ch1D = panel.change_pct ?? perf["1D"] ?? 0;

  const chClass = ch1D >= 0 ? "trend-up" : "trend-down";

  root.innerHTML = `
    <div class="panel-card">
      <div class="panel-title">현재가</div>
      <div class="panel-value">${price !== null ? fmtUsd(price) : "-"}</div>
      <div class="panel-sub ${chClass}">1D: ${fmtPct(ch1D)}</div>
    </div>
    <div class="panel-card">
      <div class="panel-title">1주 수익률</div>
      <div class="panel-value ${perf["1W"] >= 0 ? "trend-up" : "trend-down"}">
        ${fmtPct(perf["1W"] ?? 0)}
      </div>
      <div class="panel-sub">1개월: ${fmtPct(perf["1M"] ?? 0)}</div>
    </div>
    <div class="panel-card">
      <div class="panel-title">3개월 수익률</div>
      <div class="panel-value ${perf["3M"] >= 0 ? "trend-up" : "trend-down"}">
        ${fmtPct(perf["3M"] ?? 0)}
      </div>
      <div class="panel-sub">1년: ${fmtPct(perf["1Y"] ?? 0)}</div>
    </div>
  `;
}

function renderDividendsPanel(data) {
  const root = document.getElementById("dividendsPanel");
  const panel = data.dividends_panel || {};

  const ttmYield = panel.ttm_yield ?? 0;
  const ttmTotal = panel.ttm_total ?? 0;
  const currentEst = panel.current_month_est ?? 0;
  const nextEx = panel.next_ex_date || "-";

  root.innerHTML = `
    <div class="panel-card">
      <div class="panel-title">TTM 배당수익률</div>
      <div class="panel-value">${(ttmYield * 100).toFixed(2)}%</div>
      <div class="panel-sub">최근 12개월 기준</div>
    </div>
    <div class="panel-card">
      <div class="panel-title">TTM 분배금 합계</div>
      <div class="panel-value">${fmtUsd(ttmTotal)}</div>
      <div class="panel-sub">1주 기준 총합</div>
    </div>
    <div class="panel-card">
      <div class="panel-title">이번 달 예상 분배금</div>
      <div class="panel-value">${fmtUsd(currentEst)}</div>
      <div class="panel-sub">다음 배당락일: ${nextEx}</div>
    </div>
  `;
}

function renderSummaryPanel(data) {
  const root = document.getElementById("summaryPanel");
  const sp = data.summary_panel || {};
  const comment =
    sp.comment ||
    `${data.symbol}의 가격·수익률·배당 정보를 한 번에 모아둔 요약 대시보드입니다. 시간이 지날수록 데이터가 자동으로 쌓이도록 설계되었습니다.`;

  // 나중에 risk_tone, premium_level 등 추가해도 됨
  const riskTone = sp.risk_tone || null;
  const premium = sp.premium_level || null;

  const badgeRow = [];

  if (riskTone) badgeRow.push(`<span class="summary-badge">시장 톤: ${riskTone}</span>`);
  if (premium) badgeRow.push(`<span class="summary-badge">프리미엄: ${premium}</span>`);

  root.innerHTML = `
    <div class="summary-badge-row">
      ${badgeRow.join("")}
    </div>
    <div class="summary-main">
      ${comment}
    </div>
  `;
}

function renderPriceChart(data) {
  const panel = data.price_panel || {};
  const history = panel.history || [];
  const ctx = document.getElementById("priceChart")?.getContext("2d");
  if (!ctx || history.length === 0 || typeof Chart === "undefined") return;

  const labels = history.map(d => d.date);
  const prices = history.map(d => d.close);

  new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [{
        label: `${data.symbol} 종가`,
        data: prices,
        tension: 0.2,
        borderWidth: 1.5,
        pointRadius: 0
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { display: false },
        y: {
          ticks: {
            callback: v => "$" + v
          }
        }
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", loadDashboard);
