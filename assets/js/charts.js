/* ==========================================================================
   PLANKARTA — Dependency-Free HiDPI Interactive Canvas Charts
   ========================================================================== */

(function (global) {
  "use strict";

  const { formatINR, formatCompactINR } = global.PlankartaFinance;

  function setupCanvas(canvas) {
    const parent = canvas.parentElement;
    const width = parent ? parent.clientWidth : 640;
    const height = parent ? parent.clientHeight : 320;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }

  function niceMax(val) {
    if (val <= 0) return 100;
    const pow = Math.pow(10, Math.floor(Math.log10(val)));
    const norm = val / pow;
    let nice = 10;
    if (norm <= 1.2) nice = 1.2;
    else if (norm <= 1.5) nice = 1.5;
    else if (norm <= 2) nice = 2;
    else if (norm <= 2.5) nice = 2.5;
    else if (norm <= 3) nice = 3;
    else if (norm <= 4) nice = 4;
    else if (norm <= 5) nice = 5;
    else if (norm <= 6) nice = 6;
    else if (norm <= 8) nice = 8;
    return nice * pow;
  }

  /**
   * Multi-Series Line Chart
   * series: [{ name, color, dashed?, values: number[] }]
   * labels: string[] (e.g. ["Yr 1", "Yr 2", ...])
   */
  function drawLineChart(canvas, tooltipEl, { labels, series, titleSuffix = "" }) {
    if (!canvas || !labels.length || !series.length) return;

    let hoverIndex = -1;

    function render() {
      const { ctx, width, height } = setupCanvas(canvas);
      const pad = { top: 18, right: 20, bottom: 36, left: 74 };
      const plotW = Math.max(80, width - pad.left - pad.right);
      const plotH = Math.max(80, height - pad.top - pad.bottom);

      let maxVal = 0;
      series.forEach((s) => {
        s.values.forEach((v) => {
          if (v > maxVal) maxVal = v;
        });
      });
      const yMax = niceMax(maxVal * 1.05);

      ctx.clearRect(0, 0, width, height);

      // Grid lines & Y labels
      const ticks = 5;
      ctx.font = "12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";

      for (let t = 0; t <= ticks; t++) {
        const ratio = t / ticks;
        const val = yMax * ratio;
        const y = pad.top + plotH - ratio * plotH;

        ctx.strokeStyle = t === 0 ? "#cbd5e1" : "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.fillText(formatCompactINR(val), pad.left - 8, y);
      }

      // X labels
      const count = labels.length;
      const stepX = count > 1 ? plotW / (count - 1) : plotW;
      const labelStep = Math.max(1, Math.ceil(count / 8));
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let i = 0; i < count; i++) {
        if (i === 0 || i === count - 1 || i % labelStep === 0) {
          const x = pad.left + (count > 1 ? i * stepX : plotW / 2);
          ctx.fillStyle = "#64748b";
          ctx.fillText(labels[i], x, pad.top + plotH + 10);
        }
      }

      // Hover guideline
      if (hoverIndex >= 0 && hoverIndex < count) {
        const hx = pad.left + (count > 1 ? hoverIndex * stepX : plotW / 2);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(hx, pad.top);
        ctx.lineTo(hx, pad.top + plotH);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Lines
      series.forEach((s) => {
        ctx.save();
        ctx.strokeStyle = s.color;
        ctx.lineWidth = s.width || 2.5;
        if (s.dashed) ctx.setLineDash([6, 4]);

        ctx.beginPath();
        s.values.forEach((v, idx) => {
          const x = pad.left + (count > 1 ? idx * stepX : plotW / 2);
          const y = pad.top + plotH - (v / yMax) * plotH;
          if (idx === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();
        ctx.restore();

        // Point marker on hover or endpoint
        const activeIdx = hoverIndex >= 0 ? hoverIndex : count - 1;
        const px = pad.left + (count > 1 ? activeIdx * stepX : plotW / 2);
        const py = pad.top + plotH - (s.values[activeIdx] / yMax) * plotH;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(px, py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    function updateTooltip(clientX, clientY) {
      if (!tooltipEl) return;
      const rect = canvas.getBoundingClientRect();
      const padLeft = 74;
      const padRight = 20;
      const plotW = Math.max(80, rect.width - padLeft - padRight);
      const relX = clientX - rect.left - padLeft;
      const count = labels.length;
      const idx =
        count > 1
          ? Math.max(0, Math.min(count - 1, Math.round((relX / plotW) * (count - 1))))
          : 0;

      if (idx !== hoverIndex) {
        hoverIndex = idx;
        render();
      }

      const rows = series
        .map(
          (s) =>
            `<div style="display:flex;justify-content:space-between;gap:12px;">
              <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${s.color};margin-right:5px;"></span>${s.name}</span>
              <strong style="font-variant-numeric:tabular-nums;">${formatINR(s.values[idx])}</strong>
            </div>`
        )
        .join("");

      tooltipEl.innerHTML = `<div style="font-weight:700;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,0.2);padding-bottom:2px;">${labels[idx]} ${titleSuffix}</div>${rows}`;
      tooltipEl.style.display = "block";

      const tipW = tooltipEl.offsetWidth || 190;
      const tipH = tooltipEl.offsetHeight || 110;
      let left = clientX - rect.left + 14;
      if (left + tipW > rect.width) left = clientX - rect.left - tipW - 14;
      let top = clientY - rect.top - tipH / 2;
      top = Math.max(8, Math.min(rect.height - tipH - 8, top));

      tooltipEl.style.left = `${Math.max(8, left)}px`;
      tooltipEl.style.top = `${top}px`;
    }

    canvas.onmousemove = (e) => updateTooltip(e.clientX, e.clientY);
    canvas.ontouchmove = (e) => {
      if (e.touches && e.touches[0]) {
        updateTooltip(e.touches[0].clientX, e.touches[0].clientY);
      }
    };
    canvas.onmouseleave = () => {
      hoverIndex = -1;
      if (tooltipEl) tooltipEl.style.display = "none";
      render();
    };

    render();
    canvas._rerender = render;
  }

  /**
   * Bar Chart for Final Value Comparison (Invested vs Gains OR Nominal vs Today's Money)
   * bars: [{ label, color, primaryValue, secondaryValue, primaryLabel, secondaryLabel }]
   */
  function drawComparisonBarChart(canvas, tooltipEl, { bars, mode = "stacked" }) {
    if (!canvas || !bars.length) return;
    let hoverIdx = -1;

    function render() {
      const { ctx, width, height } = setupCanvas(canvas);
      const pad = { top: 18, right: 20, bottom: 42, left: 74 };
      const plotW = Math.max(80, width - pad.left - pad.right);
      const plotH = Math.max(80, height - pad.top - pad.bottom);

      let maxVal = 0;
      bars.forEach((b) => {
        const v = mode === "stacked" ? b.primaryValue + b.secondaryValue : Math.max(b.primaryValue, b.secondaryValue);
        if (v > maxVal) maxVal = v;
      });
      const yMax = niceMax(maxVal * 1.1);

      ctx.clearRect(0, 0, width, height);

      // Grid lines
      const ticks = 5;
      ctx.font = "12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      for (let t = 0; t <= ticks; t++) {
        const ratio = t / ticks;
        const val = yMax * ratio;
        const y = pad.top + plotH - ratio * plotH;
        ctx.strokeStyle = t === 0 ? "#cbd5e1" : "#e2e8f0";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(pad.left + plotW, y);
        ctx.stroke();

        ctx.fillStyle = "#64748b";
        ctx.fillText(formatCompactINR(val), pad.left - 8, y);
      }

      const groupW = plotW / bars.length;
      const barW = Math.min(52, Math.max(22, groupW * 0.56));

      bars.forEach((b, i) => {
        const cx = pad.left + groupW * i + groupW / 2;

        if (hoverIdx === i) {
          ctx.fillStyle = "rgba(15, 76, 129, 0.06)";
          ctx.fillRect(pad.left + groupW * i + 4, pad.top, groupW - 8, plotH);
        }

        if (mode === "stacked") {
          const h1 = (b.primaryValue / yMax) * plotH;
          const h2 = (b.secondaryValue / yMax) * plotH;
          const x = cx - barW / 2;

          // Base (Invested)
          ctx.fillStyle = "#94a3b8";
          ctx.fillRect(x, pad.top + plotH - h1, barW, h1);

          // Top (Wealth Gained)
          ctx.fillStyle = b.color;
          ctx.fillRect(x, pad.top + plotH - h1 - h2, barW, h2);

          // Value label above bar
          ctx.fillStyle = "#0f172a";
          ctx.font = "bold 11px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillText(
            formatCompactINR(b.primaryValue + b.secondaryValue),
            cx,
            pad.top + plotH - h1 - h2 - 4
          );
        } else {
          // Grouped: Nominal vs Today's Money
          const subW = Math.max(12, barW * 0.46);
          const gap = 4;
          const hNom = (b.primaryValue / yMax) * plotH;
          const hReal = (b.secondaryValue / yMax) * plotH;

          ctx.fillStyle = b.color;
          ctx.fillRect(cx - subW - gap / 2, pad.top + plotH - hNom, subW, hNom);

          ctx.fillStyle = "#0f172a";
          ctx.fillRect(cx + gap / 2, pad.top + plotH - hReal, subW, hReal);

          ctx.font = "bold 10.5px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "bottom";
          ctx.fillStyle = "#334155";
          ctx.fillText(formatCompactINR(b.primaryValue), cx - subW / 2 - gap / 2, pad.top + plotH - hNom - 3);
        }

        // X-axis label
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(b.label, cx, pad.top + plotH + 10);
      });
    }

    function updateTooltip(clientX, clientY) {
      if (!tooltipEl) return;
      const rect = canvas.getBoundingClientRect();
      const padLeft = 74;
      const padRight = 20;
      const plotW = Math.max(80, rect.width - padLeft - padRight);
      const relX = clientX - rect.left - padLeft;
      const idx = Math.max(0, Math.min(bars.length - 1, Math.floor((relX / plotW) * bars.length)));

      if (idx !== hoverIdx) {
        hoverIdx = idx;
        render();
      }

      const b = bars[idx];
      const total = mode === "stacked" ? b.primaryValue + b.secondaryValue : b.primaryValue;
      tooltipEl.innerHTML = `
        <div style="font-weight:700;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,0.2);padding-bottom:2px;">${b.fullName || b.label}</div>
        <div style="display:flex;justify-content:space-between;gap:12px;"><span>${b.primaryLabel}:</span><strong>${formatINR(b.primaryValue)}</strong></div>
        <div style="display:flex;justify-content:space-between;gap:12px;"><span>${b.secondaryLabel}:</span><strong>${formatINR(b.secondaryValue)}</strong></div>
        ${
          mode === "stacked"
            ? `<div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;border-top:1px solid rgba(255,255,255,0.18);padding-top:3px;"><span>Total Maturity:</span><strong>${formatINR(total)}</strong></div>`
            : ""
        }
      `;
      tooltipEl.style.display = "block";

      const tipW = tooltipEl.offsetWidth || 195;
      const tipH = tooltipEl.offsetHeight || 90;
      let left = clientX - rect.left + 14;
      if (left + tipW > rect.width) left = clientX - rect.left - tipW - 14;
      let top = clientY - rect.top - tipH / 2;
      top = Math.max(8, Math.min(rect.height - tipH - 8, top));
      tooltipEl.style.left = `${Math.max(8, left)}px`;
      tooltipEl.style.top = `${top}px`;
    }

    canvas.onmousemove = (e) => updateTooltip(e.clientX, e.clientY);
    canvas.ontouchmove = (e) => {
      if (e.touches && e.touches[0]) updateTooltip(e.touches[0].clientX, e.touches[0].clientY);
    };
    canvas.onmouseleave = () => {
      hoverIdx = -1;
      if (tooltipEl) tooltipEl.style.display = "none";
      render();
    };

    render();
    canvas._rerender = render;
  }

  window.addEventListener("resize", () => {
    document.querySelectorAll("canvas").forEach((c) => {
      if (typeof c._rerender === "function") c._rerender();
    });
  });

  global.PlankartaCharts = {
    drawLineChart,
    drawComparisonBarChart,
  };
})(window);
