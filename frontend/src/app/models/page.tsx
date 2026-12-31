"use client";

import { useEffect, useState } from "react";
import { Award, CheckCircle2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch, type ScopeModelsReport } from "@/lib/api";
import { formatINR, formatLakhs } from "@/lib/format";

export default function ModelsPage() {
  const [data, setData] = useState<{ core: ScopeModelsReport; v4: ScopeModelsReport } | null>(null);
  const [scope, setScope] = useState<"core" | "v4">("core");
  const [selectedModel, setSelectedModel] = useState<string>("gradient_boosting");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ core: ScopeModelsReport; v4: ScopeModelsReport }>("/api/models")
      .then((res) => {
        setData(res);
        setSelectedModel(res.core.best_model);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load ML evaluation metrics."));
  }, []);

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-xl border border-[#f87171]/40 bg-[#2a1518] p-4 text-sm text-[#fecaca]">{error}</div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 space-y-6">
        <div className="h-10 w-72 rounded bg-[#181c24] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="surface-card h-36 animate-pulse" />)}
        </div>
      </div>
    );
  }

  const report = data[scope];
  const modelsList = Object.values(report.models);
  const activeModel = report.models[selectedModel] || report.models[report.best_model];

  const r2Chart = modelsList.map((m) => ({
    name: m.name.replace(" Regression", ""),
    key: m.key,
    r2: Number(m.test_metrics.r2.toFixed(4)),
    cv: Number(m.cv_r2_mean.toFixed(4)),
  }));

  const scatterData = activeModel.actual_vs_predicted.map((p) => ({
    actual: Number((p.actual / 100000).toFixed(2)),
    predicted: Number((p.predicted / 100000).toFixed(2)),
  }));
  const maxAxis = Math.max(
    1,
    ...scatterData.map((d) => Math.max(d.actual, d.predicted))
  );

  const featData = activeModel.feature_importance.slice(0, 10).map((f) => ({
    feature: f.feature.length > 20 ? `${f.feature.slice(0, 18)}…` : f.feature,
    value: Math.abs(Number(f.importance.toFixed(4))),
    raw: f.importance,
  })).reverse();

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">ML Evaluation Lab</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
            Model Performance Comparison
          </h1>
          <p className="text-sm text-[#9ca3af] mt-2 max-w-2xl">
            Evaluated on the identical held-out 80/20 stratified split ({report.train_rows.toLocaleString("en-IN")} train /{" "}
            {report.test_rows.toLocaleString("en-IN")} test records). Zero leakage — imputation, scaling, and encoding fit strictly on training folds.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#13161c] border border-[#232934] shrink-0">
          <button
            type="button"
            id="models-scope-core"
            onClick={() => { setScope("core"); setSelectedModel(data.core.best_model); }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${scope === "core" ? "bg-[#d4a853] text-[#101216]" : "text-[#a2aab8]"}`}
          >
            Core 15K ({data.core.total_rows.toLocaleString("en-IN")})
          </button>
          <button
            type="button"
            id="models-scope-v4"
            onClick={() => { setScope("v4"); setSelectedModel(data.v4.best_model); }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${scope === "v4" ? "bg-[#d4a853] text-[#101216]" : "text-[#a2aab8]"}`}
          >
            v4 Owner/City ({data.v4.total_rows.toLocaleString("en-IN")})
          </button>
        </div>
      </div>

      {/* Model Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modelsList.map((m) => {
          const isBest = m.key === report.best_model;
          const isSel = m.key === activeModel.key;
          return (
            <button
              key={m.key}
              type="button"
              onClick={() => setSelectedModel(m.key)}
              className={`surface-card p-5 text-left space-y-3 transition-all ${
                isSel ? "border-[#d4a853] bg-[#191d25]" : "hover:border-[#323a4a]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded ${
                  isBest
                    ? "bg-[#34d399]/15 text-[#34d399]"
                    : m.mandatory
                      ? "bg-[#d4a853]/15 text-[#d4a853]"
                      : "bg-[#38bdf8]/15 text-[#7dd3fc]"
                }`}>
                  {isBest ? "Top Selected" : m.mandatory ? "Mandatory" : "Benchmark"}
                </span>
                {isBest && <Award className="w-4 h-4 text-[#34d399]" />}
              </div>
              <h2 className="text-sm font-bold text-[#f3f4f6]">{m.name}</h2>
              <div>
                <p className="text-[11px] text-[#707988]">Held-Out Test R²</p>
                <p className="font-mono text-2xl font-bold text-[#f8fafc] tabular-nums">{m.test_metrics.r2.toFixed(4)}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1e242f] text-[11px]">
                <div>
                  <p className="text-[#707988]">MAE</p>
                  <p className="font-mono text-[#d1d5db] tabular-nums">{formatLakhs(m.test_metrics.mae)}</p>
                </div>
                <div>
                  <p className="text-[#707988]">RMSE</p>
                  <p className="font-mono text-[#d1d5db] tabular-nums">{formatLakhs(m.test_metrics.rmse)}</p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Full Metrics Table */}
      <div className="surface-card p-6 space-y-4 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#f3f4f6]">Complete Evaluation Table</h2>
          <span className="text-xs text-[#34d399] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" /> {report.selection_criterion}
          </span>
        </div>
        <table className="w-full min-w-[760px] text-xs">
          <thead>
            <tr className="border-b border-[#232934] text-[#707988] text-left">
              <th className="py-2.5 pr-3">Algorithm</th>
              <th className="py-2.5 px-3 text-right">Test R²</th>
              <th className="py-2.5 px-3 text-right">5-Fold CV R²</th>
              <th className="py-2.5 px-3 text-right">Train R²</th>
              <th className="py-2.5 px-3 text-right">Test MAE</th>
              <th className="py-2.5 px-3 text-right">Test RMSE</th>
              <th className="py-2.5 px-3 text-right">MAPE</th>
              <th className="py-2.5 pl-3 text-right">Fit Time</th>
            </tr>
          </thead>
          <tbody>
            {modelsList.map((m) => (
              <tr key={m.key} className="border-b border-[#181d26] text-[#e5e7eb]">
                <td className="py-3 pr-3 font-medium">
                  {m.name}
                  {m.mandatory && <span className="ml-1.5 text-[10px] text-[#d4a853]">Mandatory</span>}
                </td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#34d399] font-semibold">{m.test_metrics.r2.toFixed(4)}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">{m.cv_r2_mean.toFixed(4)} ± {m.cv_r2_std.toFixed(3)}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-[#9ca3af]">{m.train_metrics.r2.toFixed(4)}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(m.test_metrics.mae)}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(m.test_metrics.rmse)}</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums">{m.test_metrics.mape_pct.toFixed(1)}%</td>
                <td className="py-3 pl-3 text-right font-mono tabular-nums text-[#9ca3af]">{m.train_time_sec}s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Diagnostic Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f3f4f6]">Test R² vs 5-Fold Cross-Validation R²</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={r2Chart}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis domain={[0, 1]} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="r2" name="Test R²" fill="#34d399" radius={[5, 5, 0, 0]} />
                <Bar dataKey="cv" name="5-Fold CV R²" fill="#38bdf8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f3f4f6]">
            Actual vs. Predicted — <span className="text-[#d4a853]">{activeModel.name}</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: 0 }}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" />
                <XAxis type="number" dataKey="actual" name="Actual" unit="L" domain={[0, Math.ceil(maxAxis)]} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <YAxis type="number" dataKey="predicted" name="Predicted" unit="L" domain={[0, Math.ceil(maxAxis)]} tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} formatter={(v) => `₹${v}L`} />
                <ReferenceLine segment={[{ x: 0, y: 0 }, { x: Math.ceil(maxAxis), y: Math.ceil(maxAxis) }]} stroke="#34d399" strokeDasharray="4 4" />
                <Scatter data={scatterData} fill="#d4a853" fillOpacity={0.75} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f3f4f6]">
            Residual Error Distribution — <span className="text-[#d4a853]">{activeModel.name}</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeModel.residual_histogram}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="range_label" hide />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Listings" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] text-[#707988]">
            Error bins clipped to the 2nd–98th percentile residuals for clear visualization. Negative raw test predictions: {activeModel.negative_test_predictions}.
          </p>
        </div>

        <div className="surface-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#f3f4f6]">
            Top Feature Drivers — <span className="text-[#d4a853]">{activeModel.name}</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={featData} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fill: "#9ca3af", fontSize: 10 }} />
                <YAxis type="category" dataKey="feature" width={120} tick={{ fill: "#cbd5e1", fontSize: 10 }} />
                <Tooltip contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }} />
                <Bar dataKey="value" name="Importance / |Coef|" radius={[0, 4, 4, 0]}>
                  {featData.map((_, i) => <Cell key={i} fill={i === featData.length - 1 ? "#d4a853" : "#64748b"} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
