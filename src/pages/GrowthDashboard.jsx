import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGrowth } from "../context/GrowthContext";
import {
  summarizeExperimentFromEvents,
  summarizeFunnelFromEvents,
} from "../growth/analytics";
import { calculateExperimentStats, formatPercent } from "../growth/stats";

const EXPERIMENT_PREVIEW_ROUTES = {
  exp_hero_value_prop: "/",
  exp_pdp_trust_urgency: "/product/1",
  exp_cart_shipping_nudge: "/cart",
};

function GrowthDashboard() {
  const {
    experiments,
    assignments,
    setOverride,
    setAllVariants,
    events,
    clearEvents,
  } = useGrowth();
  const navigate = useNavigate();
  const [includeDemoBaseline, setIncludeDemoBaseline] = useState(true);

  const experimentResults = useMemo(() => {
    return experiments.map((exp) => {
      const live = summarizeExperimentFromEvents(exp, events);
      const base = exp.baselineData;

      const controlVisitors =
        (includeDemoBaseline ? base.control.visitors : 0) +
        live.control.visitors;
      const controlConversions =
        (includeDemoBaseline ? base.control.conversions : 0) +
        live.control.conversions;
      const variantVisitors =
        (includeDemoBaseline ? base.variant_b.visitors : 0) +
        live.variant_b.visitors;
      const variantConversions =
        (includeDemoBaseline ? base.variant_b.conversions : 0) +
        live.variant_b.conversions;

      const stats = calculateExperimentStats(
        controlVisitors,
        controlConversions,
        variantVisitors,
        variantConversions,
      );

      return {
        experiment: exp,
        control: { visitors: controlVisitors, conversions: controlConversions },
        variant: { visitors: variantVisitors, conversions: variantConversions },
        live,
        stats,
      };
    });
  }, [experiments, events, includeDemoBaseline]);

  const funnel = useMemo(() => summarizeFunnelFromEvents(events), [events]);
  const maxFunnelCount = Math.max(1, ...funnel.map((s) => s.count));

  const winnersCount = experimentResults.filter(
    (r) => r.stats.recommendation === "Ship Variant B",
  ).length;

  function handlePreview(experimentId, variant) {
    setOverride(experimentId, variant);
    navigate(EXPERIMENT_PREVIEW_ROUTES[experimentId] || "/");
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:px-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-block rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-800">
            Growth &amp; CRO Lab
          </span>
          <h1 className="mt-2 font-heading text-2xl font-bold text-slate-900 md:text-3xl">
            Experimentation &amp; Funnel Dashboard
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            End-to-end A/B testing framework with deterministic bucketing,
            real-time funnel event tracking, and two-proportion z-test
            significance evaluation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIncludeDemoBaseline((v) => !v)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Mode:{" "}
            {includeDemoBaseline ? "Demo Baseline + Live" : "Live Session Only"}
          </button>
          <button
            type="button"
            onClick={() => setAllVariants("control")}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Force All Control
          </button>
          <button
            type="button"
            onClick={() => setAllVariants("variant_b")}
            className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Force All Variant B
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Active Experiments
          </p>
          <p className="mt-1 font-heading text-3xl font-bold text-slate-900">
            {experiments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Hero, PDP, and Cart/Checkout surfaces
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Statistically Significant Winners
          </p>
          <p className="mt-1 font-heading text-3xl font-bold text-emerald-700">
            {winnersCount} / {experiments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Threshold: p &lt; 0.05 (95% confidence)
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Live Events Tracked
          </p>
          <p className="mt-1 font-heading text-3xl font-bold text-blue-700">
            {events.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Captured in real time as you browse
          </p>
        </div>
      </div>

      {/* Experiment Cards */}
      <section className="mt-8 space-y-6">
        <h2 className="font-heading text-xl font-bold text-slate-900">
          Active A/B Experiments
        </h2>

        {experimentResults.map(({ experiment, control, variant, stats }) => {
          const activeVariant = assignments[experiment.id] || "control";
          const upliftPositive = stats.relativeUplift >= 0;

          return (
            <div
              key={experiment.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                      {experiment.id}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {experiment.surface}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        stats.recommendation === "Ship Variant B"
                          ? "bg-emerald-100 text-emerald-800"
                          : stats.recommendation === "Keep Control"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {stats.recommendation}
                    </span>
                  </div>
                  <h3 className="mt-2 font-heading text-lg font-bold text-slate-900">
                    {experiment.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    <strong className="text-slate-800">Hypothesis:</strong>{" "}
                    {experiment.hypothesis}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handlePreview(experiment.id, "control")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeVariant === "control"
                        ? "bg-slate-900 text-white"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    Preview Control
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreview(experiment.id, "variant_b")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      activeVariant === "variant_b"
                        ? "bg-blue-600 text-white"
                        : "border border-blue-300 text-blue-700 hover:bg-blue-50"
                    }`}
                  >
                    Preview Variant B
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
                <span>
                  <strong className="text-slate-800">Primary Metric:</strong>{" "}
                  {experiment.primaryMetric}
                </span>
                <span>
                  <strong className="text-slate-800">Guardrail:</strong>{" "}
                  {experiment.guardrailMetric}
                </span>
                <span>
                  <strong className="text-slate-800">Your Session:</strong>{" "}
                  <code className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-800">
                    {activeVariant}
                  </code>
                </span>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2 pr-4">Variant</th>
                      <th className="py-2 pr-4">Exposures</th>
                      <th className="py-2 pr-4">Conversions</th>
                      <th className="py-2 pr-4">Conv. Rate</th>
                      <th className="py-2 pr-4">Relative Uplift</th>
                      <th className="py-2">Confidence (p-value)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 pr-4 font-semibold text-slate-800">
                        Control
                      </td>
                      <td className="py-2.5 pr-4">{control.visitors}</td>
                      <td className="py-2.5 pr-4">{control.conversions}</td>
                      <td className="py-2.5 pr-4 font-semibold">
                        {formatPercent(stats.controlRate, 2)}
                      </td>
                      <td className="py-2.5 pr-4 text-slate-400">Baseline</td>
                      <td className="py-2.5 text-slate-400">—</td>
                    </tr>
                    <tr className="bg-blue-50/40">
                      <td className="py-2.5 pr-4 font-semibold text-blue-900">
                        Variant B
                      </td>
                      <td className="py-2.5 pr-4">{variant.visitors}</td>
                      <td className="py-2.5 pr-4">{variant.conversions}</td>
                      <td className="py-2.5 pr-4 font-semibold text-blue-900">
                        {formatPercent(stats.variantRate, 2)}
                      </td>
                      <td
                        className={`py-2.5 pr-4 font-semibold ${
                          upliftPositive ? "text-emerald-700" : "text-red-600"
                        }`}
                      >
                        {upliftPositive ? "+" : ""}
                        {formatPercent(stats.relativeUplift, 1)}
                      </td>
                      <td className="py-2.5 font-medium text-slate-800">
                        {stats.confidence.toFixed(1)}%{" "}
                        <span className="text-xs text-slate-500">
                          (p = {stats.pValue.toFixed(4)})
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}
      </section>

      {/* Live Session Funnel */}
      <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-heading text-xl font-bold text-slate-900">
              Live Session Conversion Funnel
            </h2>
            <p className="text-xs text-slate-500">
              Updates in real time as you navigate Home → Product → Add to Cart
              → Cart → Checkout → Order.
            </p>
          </div>
          {events.length > 0 && (
            <button
              type="button"
              onClick={clearEvents}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
            >
              Reset Live Events
            </button>
          )}
        </div>

        <div className="mt-5 space-y-3">
          {funnel.map((step, idx) => {
            const widthPct =
              step.count > 0
                ? Math.max(6, Math.round((step.count / maxFunnelCount) * 100))
                : 0;
            return (
              <div key={step.event} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">
                    {idx + 1}. {step.label}{" "}
                    <code className="ml-1 font-mono font-normal text-slate-400">
                      ({step.event})
                    </code>
                  </span>
                  <span className="font-semibold text-slate-700">
                    {step.count} events
                    {idx > 0 && (
                      <span className="ml-2 text-slate-500">
                        ({formatPercent(step.stepRate, 0)} from prev step)
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-all duration-300"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Event QA Table */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="font-heading text-xl font-bold text-slate-900">
          Event Tracking QA Log
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Verifies that every funnel interaction fires with the expected
          properties and experiment variant tags.
        </p>

        {events.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No live events recorded yet. Visit the storefront, inspect a
            product, or add an item to cart to verify tracking.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 uppercase text-slate-500">
                  <th className="py-2 pr-4">Time</th>
                  <th className="py-2 pr-4">Event</th>
                  <th className="py-2 pr-4">Properties</th>
                  <th className="py-2">Active Variants</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {events.slice(0, 25).map((evt) => (
                  <tr key={evt.id}>
                    <td className="whitespace-nowrap py-2 pr-4 text-slate-500">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-4 font-semibold text-blue-700">
                      {evt.name}
                    </td>
                    <td className="max-w-xs truncate py-2 pr-4 text-slate-700">
                      {JSON.stringify(evt.properties)}
                    </td>
                    <td className="max-w-xs truncate py-2 text-slate-500">
                      {JSON.stringify(evt.assignments)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default GrowthDashboard;
