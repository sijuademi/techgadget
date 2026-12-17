import { useState } from "react";
import { Link } from "react-router-dom";
import { useGrowth } from "../context/GrowthContext";

function GrowthQaDrawer() {
  const {
    experiments,
    assignments,
    setOverride,
    setAllVariants,
    events,
    clearEvents,
    isQaOpen,
    setIsQaOpen,
  } = useGrowth();

  const [copied, setCopied] = useState(false);

  function handleCopyShareUrl() {
    const url = new URL(window.location.href);
    for (const exp of experiments) {
      url.searchParams.set(exp.id, assignments[exp.id] || "control");
    }
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url.toString()).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      });
    }
  }

  if (!isQaOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsQaOpen(true)}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        aria-label="Open Growth QA Inspector"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span>Growth QA</span>
        <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[11px]">
          {events.length}
        </span>
      </button>
    );
  }

  return (
    <aside
      aria-label="Growth QA Inspector"
      className="fixed bottom-4 right-4 z-50 flex max-h-[82vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3 text-white">
        <div>
          <p className="text-sm font-bold">Growth QA Inspector</p>
          <p className="text-[11px] text-slate-300">
            Live A/B variant switcher &amp; event debugger
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsQaOpen(false)}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          Close
        </button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setAllVariants("control")}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
            >
              All Control
            </button>
            <button
              type="button"
              onClick={() => setAllVariants("variant_b")}
              className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
            >
              All Variant B
            </button>
          </div>
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className="rounded-lg border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            {copied ? "✓ Link Copied" : "Copy QA Link"}
          </button>
        </div>

        <div className="space-y-2.5">
          <p className="font-semibold uppercase tracking-wide text-slate-500">
            Active Experiments
          </p>
          {experiments.map((exp) => {
            const active = assignments[exp.id] || "control";
            return (
              <div
                key={exp.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{exp.name}</p>
                    <p className="text-[11px] text-slate-500">{exp.surface}</p>
                  </div>
                  <div className="flex shrink-0 overflow-hidden rounded-lg border border-slate-300 bg-white">
                    <button
                      type="button"
                      onClick={() => setOverride(exp.id, "control")}
                      className={`px-2 py-1 text-[11px] font-semibold transition ${
                        active === "control"
                          ? "bg-slate-900 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Control
                    </button>
                    <button
                      type="button"
                      onClick={() => setOverride(exp.id, "variant_b")}
                      className={`px-2 py-1 text-[11px] font-semibold transition ${
                        active === "variant_b"
                          ? "bg-blue-600 text-white"
                          : "text-slate-600 hover:bg-slate-100"
                      }`}
                    >
                      Var B
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold uppercase tracking-wide text-slate-500">
              Live Event Stream ({events.length})
            </p>
            {events.length > 0 && (
              <button
                type="button"
                onClick={clearEvents}
                className="text-[11px] font-medium text-red-600 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
          {events.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 p-3 text-center text-slate-500">
              Browse products or click Add to Cart to see events fire here.
            </p>
          ) : (
            <ul className="max-h-44 space-y-1.5 overflow-y-auto">
              {events.slice(0, 15).map((evt) => (
                <li
                  key={evt.id}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-blue-700">
                      {evt.name}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {new Date(evt.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  {evt.properties && Object.keys(evt.properties).length > 0 && (
                    <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                      {JSON.stringify(evt.properties)}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
        <Link
          to="/growth"
          onClick={() => setIsQaOpen(false)}
          className="inline-block w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Open Full Growth Dashboard →
        </Link>
      </div>
    </aside>
  );
}

export default GrowthQaDrawer;
