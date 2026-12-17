// Two-proportion z-test for A/B experiment evaluation

function normalCdf(z) {
  // Abramowitz and Stegun approximation (formula 7.1.26)
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.sqrt(2);
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf =
    1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

export function calculateExperimentStats(
  controlVisitors,
  controlConversions,
  variantVisitors,
  variantConversions,
) {
  const cVis = Math.max(0, Number(controlVisitors) || 0);
  const cConv = Math.min(cVis, Math.max(0, Number(controlConversions) || 0));
  const vVis = Math.max(0, Number(variantVisitors) || 0);
  const vConv = Math.min(vVis, Math.max(0, Number(variantConversions) || 0));

  const controlRate = cVis > 0 ? cConv / cVis : 0;
  const variantRate = vVis > 0 ? vConv / vVis : 0;
  const absoluteDiff = variantRate - controlRate;
  const relativeUplift =
    controlRate > 0 ? (variantRate - controlRate) / controlRate : 0;

  if (cVis === 0 || vVis === 0) {
    return {
      controlRate,
      variantRate,
      absoluteDiff,
      relativeUplift,
      zScore: 0,
      pValue: 1,
      confidence: 0,
      isSignificant: false,
      recommendation: "Collect More Data",
    };
  }

  const pooled = (cConv + vConv) / (cVis + vVis);
  const se = Math.sqrt(pooled * (1 - pooled) * (1 / cVis + 1 / vVis));
  const zScore = se > 0 ? (variantRate - controlRate) / se : 0;
  const pValue = Math.min(1, Math.max(0, 2 * (1 - normalCdf(Math.abs(zScore)))));
  const confidence = (1 - pValue) * 100;
  const isSignificant = pValue < 0.05 && cVis >= 30 && vVis >= 30;

  let recommendation = "Collect More Data";
  if (isSignificant && variantRate > controlRate) {
    recommendation = "Ship Variant B";
  } else if (isSignificant && variantRate < controlRate) {
    recommendation = "Keep Control";
  } else if (cVis >= 500 && vVis >= 500) {
    recommendation = "Inconclusive — Iterate";
  }

  return {
    controlRate,
    variantRate,
    absoluteDiff,
    relativeUplift,
    zScore,
    pValue,
    confidence,
    isSignificant,
    recommendation,
  };
}

export function formatPercent(ratio, digits = 1) {
  return `${(ratio * 100).toFixed(digits)}%`;
}
