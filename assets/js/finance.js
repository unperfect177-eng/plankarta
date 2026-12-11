/* ==========================================================================
   PLANKARTA — Indian Personal Finance Calculation Engine
   All calculations run locally in the browser.
   ========================================================================== */

(function (global) {
  "use strict";

  const inrFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  function formatINR(value) {
    if (!Number.isFinite(value)) return "₹0";
    return inrFormatter.format(Math.round(value));
  }

  function formatCompactINR(value) {
    if (!Number.isFinite(value)) return "₹0";
    const abs = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    if (abs >= 1e7) {
      return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    }
    if (abs >= 1e5) {
      return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    }
    if (abs >= 1e3) {
      return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
    }
    return `${sign}₹${Math.round(abs)}`;
  }

  function adjustForInflation(nominalValue, inflationPct, years) {
    const inf = Math.max(0, inflationPct) / 100;
    return nominalValue / Math.pow(1 + inf, years);
  }

  function inflateTarget(todaysMoneyValue, inflationPct, years) {
    const inf = Math.max(0, inflationPct) / 100;
    return todaysMoneyValue * Math.pow(1 + inf, years);
  }

  /**
   * Goal Planner:
   * Given target amount, years, annual return %, inflation %, and whether the
   * entered target is in today's purchasing power, returns required monthly SIP.
   */
  function calculateGoalPlan({
    targetAmount,
    years,
    annualReturnPct,
    inflationPct,
    targetInTodaysMoney = true,
  }) {
    const cleanYears = Math.max(1, Math.min(50, Math.round(years)));
    const r = Math.max(0, annualReturnPct) / 100;
    const inf = Math.max(0, inflationPct) / 100;
    const cleanTarget = Math.max(1000, targetAmount);

    const nominalTarget = targetInTodaysMoney
      ? inflateTarget(cleanTarget, inflationPct, cleanYears)
      : cleanTarget;

    const realTargetAtEnd = adjustForInflation(nominalTarget, inflationPct, cleanYears);

    const n = cleanYears * 12;
    const monthlyRate = r / 12;

    let monthlyRequired = 0;
    if (monthlyRate === 0) {
      monthlyRequired = nominalTarget / n;
    } else {
      // Beginning-of-month SIP (standard Indian SIP calculator convention)
      const factor = ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate) * (1 + monthlyRate);
      monthlyRequired = nominalTarget / factor;
    }

    const totalInvested = monthlyRequired * n;
    const estimatedGains = Math.max(0, nominalTarget - totalInvested);
    const lumpSumToday = nominalTarget / Math.pow(1 + r, cleanYears);

    const yearlySchedule = [];
    for (let y = 1; y <= cleanYears; y++) {
      const m = y * 12;
      const investedY = monthlyRequired * m;
      let nominalY = investedY;
      if (monthlyRate > 0) {
        nominalY =
          monthlyRequired *
          ((Math.pow(1 + monthlyRate, m) - 1) / monthlyRate) *
          (1 + monthlyRate);
      }
      const realY = nominalY / Math.pow(1 + inf, y);
      yearlySchedule.push({
        year: y,
        invested: investedY,
        nominalValue: nominalY,
        realValue: realY,
        gains: Math.max(0, nominalY - investedY),
      });
    }

    return {
      years: cleanYears,
      annualReturnPct,
      inflationPct,
      targetInTodaysMoney,
      enteredTarget: cleanTarget,
      nominalTarget,
      realTargetAtEnd,
      monthlyRequired,
      lumpSumToday,
      totalInvested,
      estimatedGains,
      yearlySchedule,
    };
  }

  // ---------- Individual Scheme Compounding Simulators ----------

  // 1. FD (Quarterly compounding: standard Indian bank FD)
  function simulateFD({ mode, amount, years, ratePct }) {
    const r = Math.max(0, ratePct) / 100;
    const series = [];
    if (mode === "lumpsum") {
      for (let y = 1; y <= years; y++) {
        const nominal = amount * Math.pow(1 + r / 4, 4 * y);
        series.push({ year: y, invested: amount, nominal });
      }
    } else {
      // In monthly comparison mode, model placing each year's ₹12*amount into an FD
      // compounding quarterly until the horizon.
      const annualTranche = amount * 12;
      for (let y = 1; y <= years; y++) {
        let totalNominal = 0;
        for (let k = 0; k < y; k++) {
          const remainingYears = y - k;
          totalNominal += annualTranche * Math.pow(1 + r / 4, 4 * remainingYears);
        }
        series.push({ year: y, invested: annualTranche * y, nominal: totalNominal });
      }
    }
    return series;
  }

  // 2. RD (Monthly deposit, quarterly compounding per Indian bank convention)
  function simulateRD({ mode, amount, years, ratePct }) {
    const r = Math.max(0, ratePct) / 100;
    const series = [];
    if (mode === "lumpsum") {
      // RD is strictly monthly; for lump-sum parity show quarterly-compounded deposit equivalent
      for (let y = 1; y <= years; y++) {
        const nominal = amount * Math.pow(1 + r / 4, 4 * y);
        series.push({ year: y, invested: amount, nominal });
      }
    } else {
      for (let y = 1; y <= years; y++) {
        const months = y * 12;
        let nominal = 0;
        for (let m = 0; m < months; m++) {
          const remMonths = months - m;
          nominal += amount * Math.pow(1 + r / 4, (4 * remMonths) / 12);
        }
        series.push({ year: y, invested: amount * months, nominal });
      }
    }
    return series;
  }

  // 3. PPF (Monthly interest on deposit, compounded annually at year-end)
  function simulatePPF({ mode, amount, years, ratePct }) {
    const r = Math.max(0, ratePct) / 100;
    const series = [];
    if (mode === "lumpsum") {
      for (let y = 1; y <= years; y++) {
        const nominal = amount * Math.pow(1 + r, y);
        series.push({ year: y, invested: amount, nominal });
      }
    } else {
      let balance = 0;
      let totalInvested = 0;
      for (let y = 1; y <= years; y++) {
        let yearlyInterest = 0;
        for (let m = 1; m <= 12; m++) {
          balance += amount;
          totalInvested += amount;
          yearlyInterest += balance * (r / 12);
        }
        balance += yearlyInterest;
        series.push({ year: y, invested: totalInvested, nominal: balance });
      }
    }
    return series;
  }

  // 4. Monthly-compounded market-linked schemes (NPS & Mutual Fund SIP)
  function simulateMarketScheme({ mode, amount, years, ratePct }) {
    const r = Math.max(0, ratePct) / 100;
    const i = r / 12;
    const series = [];
    if (mode === "lumpsum") {
      for (let y = 1; y <= years; y++) {
        const nominal = amount * Math.pow(1 + r, y);
        series.push({ year: y, invested: amount, nominal });
      }
    } else {
      for (let y = 1; y <= years; y++) {
        const m = y * 12;
        const invested = amount * m;
        const nominal =
          i === 0
            ? invested
            : amount * ((Math.pow(1 + i, m) - 1) / i) * (1 + i);
        series.push({ year: y, invested, nominal });
      }
    }
    return series;
  }

  const SCHEME_META = {
    fd: {
      id: "fd",
      name: "Fixed Deposit (FD)",
      shortName: "FD",
      defaultRate: 7.0,
      color: "#64748b",
      lockIn: "7 days – 10 yrs (5 yrs for tax-saver)",
      risk: "Very Low (DICGC up to ₹5L)",
      taxNote: "Interest taxed at slab rate; TDS applies",
    },
    rd: {
      id: "rd",
      name: "Recurring Deposit (RD)",
      shortName: "RD",
      defaultRate: 6.8,
      color: "#0284c7",
      lockIn: "6 months – 10 yrs",
      risk: "Very Low (Bank deposit)",
      taxNote: "Interest taxed at slab rate; TDS applies",
    },
    ppf: {
      id: "ppf",
      name: "Public Provident Fund (PPF)",
      shortName: "PPF",
      defaultRate: 7.1,
      color: "#0f4c81",
      lockIn: "15 years (partial withdrawal from yr 7)",
      risk: "Sovereign Guaranteed",
      taxNote: "EEE (Exempt-Exempt-Exempt under Old Regime; max ₹1.5L/yr)",
    },
    nps: {
      id: "nps",
      name: "National Pension System (NPS)",
      shortName: "NPS",
      defaultRate: 10.0,
      color: "#0d9488",
      lockIn: "Till age 60 (40% mandatory annuity)",
      risk: "Moderate (Equity + Corporate/Govt Debt)",
      taxNote: "Sec 80CCD(1B)/80CCD(2) benefits; 60% lump sum tax-free",
    },
    sip: {
      id: "sip",
      name: "Mutual Fund SIP (Equity)",
      shortName: "MF SIP",
      defaultRate: 12.0,
      color: "#059669",
      lockIn: "No lock-in (3 yrs for ELSS)",
      risk: "Market-linked (High short-term, strong long-term)",
      taxNote: "LTCG > ₹1.25L/yr taxed at 12.5% (>12 months)",
    },
  };

  function compareSchemes({ mode = "monthly", amount = 10000, years = 15, inflationPct = 6, rates = {} }) {
    const cleanYears = Math.max(1, Math.min(45, Math.round(years)));
    const cleanAmount = Math.max(500, amount);
    const inf = Math.max(0, inflationPct) / 100;

    const mergedRates = {
      fd: rates.fd ?? SCHEME_META.fd.defaultRate,
      rd: rates.rd ?? SCHEME_META.rd.defaultRate,
      ppf: rates.ppf ?? SCHEME_META.ppf.defaultRate,
      nps: rates.nps ?? SCHEME_META.nps.defaultRate,
      sip: rates.sip ?? SCHEME_META.sip.defaultRate,
    };

    const runners = {
      fd: simulateFD,
      rd: simulateRD,
      ppf: simulatePPF,
      nps: simulateMarketScheme,
      sip: simulateMarketScheme,
    };

    const results = Object.keys(SCHEME_META).map((key) => {
      const meta = SCHEME_META[key];
      const ratePct = mergedRates[key];
      const rawSeries = runners[key]({
        mode,
        amount: cleanAmount,
        years: cleanYears,
        ratePct,
      });

      const yearlySeries = rawSeries.map((pt) => ({
        year: pt.year,
        invested: pt.invested,
        nominal: pt.nominal,
        real: pt.nominal / Math.pow(1 + inf, pt.year),
      }));

      const last = yearlySeries[yearlySeries.length - 1];
      const nominalGain = Math.max(0, last.nominal - last.invested);
      const realGain = last.real - last.invested;
      const realAnnualizedPct = ((1 + ratePct / 100) / (1 + inf) - 1) * 100;

      const flags = [];
      if (key === "ppf" && mode === "monthly" && cleanAmount * 12 > 150000) {
        flags.push("Exceeds ₹1.5L/yr PPF cap");
      }
      if (key === "ppf" && mode === "lumpsum" && cleanAmount > 150000) {
        flags.push("PPF annual cap is ₹1.5L/yr");
      }
      if (key === "ppf" && cleanYears < 15) {
        flags.push("PPF has a 15-yr lock-in");
      }
      if (key === "fd" && mode === "monthly") {
        flags.push("Modeled as annual ₹12×monthly FD tranches");
      }
      if (key === "rd" && mode === "lumpsum") {
        flags.push("RD is monthly; shown as bank deposit equivalent");
      }

      return {
        ...meta,
        ratePct,
        realAnnualizedPct,
        totalInvested: last.invested,
        nominalMaturity: last.nominal,
        realMaturity: last.real,
        nominalGain,
        realGain,
        yearlySeries,
        flags,
      };
    });

    return {
      mode,
      amount: cleanAmount,
      years: cleanYears,
      inflationPct,
      results,
    };
  }

  global.PlankartaFinance = {
    SCHEME_META,
    formatINR,
    formatCompactINR,
    adjustForInflation,
    inflateTarget,
    calculateGoalPlan,
    compareSchemes,
  };
})(window);
