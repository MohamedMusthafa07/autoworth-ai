"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, Download, Trash2, Calculator } from "lucide-react";
import { API_BASE, apiFetch, type VehicleItem } from "@/lib/api";
import { formatDate, formatINR, formatLakhs } from "@/lib/format";

interface HistoryItem {
  id: number;
  created_at: string;
  dataset_scope: string;
  brand: string;
  model: string;
  year: number;
  km_driven: number;
  fuel_type: string;
  transmission_type: string;
  selected_model_label: string;
  predicted_price: number;
  lower_estimate: number;
  upper_estimate: number;
}

interface SavedItem {
  slug: string;
  brand: string;
  model: string;
  created_at: string;
  vehicle?: VehicleItem;
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [saved, setSaved] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiFetch<{ items: HistoryItem[] }>("/api/history?limit=100"),
      apiFetch<{ items: SavedItem[] }>("/api/saved"),
    ])
      .then(([h, s]) => {
        if (!cancelled) {
          setHistory(h.items);
          setSaved(s.items);
          setLoading(false);
        }
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load persisted records.");
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function deleteHistory(id: number) {
    try {
      await apiFetch(`/api/history/${id}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch {
      // ignore
    }
  }

  async function removeSaved(slug: string) {
    try {
      await apiFetch(`/api/saved/${slug}`, { method: "DELETE" });
      setSaved((prev) => prev.filter((item) => item.slug !== slug));
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Saved Workspace</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
            Prediction History & Saved Vehicles
          </h1>
          <p className="text-sm text-[#9ca3af] mt-2">
            Persisted locally in SQLite across page refreshes. Download any valuation as a structured PDF report.
          </p>
        </div>
        <Link href="/predict" className="btn-primary">
          <Calculator className="w-4 h-4" /> New Valuation
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-[#f87171]/40 bg-[#2a1518] p-4 text-sm text-[#fecaca]">{error}</div>
      )}

      {/* Prediction History */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[#f3f4f6]">Recent Valuations ({history.length})</h2>
        {loading ? (
          <div className="h-32 rounded-lg bg-[#181c24] animate-pulse" />
        ) : history.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm text-[#9ca3af]">No predictions saved yet.</p>
            <Link href="/predict" className="btn-secondary text-xs">Run your first prediction</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-xs">
              <thead>
                <tr className="border-b border-[#232934] text-[#707988] text-left">
                  <th className="py-2 pr-3">Vehicle</th>
                  <th className="py-2 px-2">Details</th>
                  <th className="py-2 px-2">Algorithm</th>
                  <th className="py-2 px-2 text-right">Estimate</th>
                  <th className="py-2 px-2">Date</th>
                  <th className="py-2 pl-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className="border-b border-[#181d26] text-[#d1d5db]">
                    <td className="py-3 pr-3 font-medium text-[#f3f4f6]">
                      {h.brand} {h.model} ({h.year})
                      <span className="ml-2 text-[10px] uppercase font-mono text-[#707988]">{h.dataset_scope}</span>
                    </td>
                    <td className="py-3 px-2 text-[#9ca3af]">
                      {h.km_driven.toLocaleString("en-IN")} km · {h.fuel_type} · {h.transmission_type}
                    </td>
                    <td className="py-3 px-2">{h.selected_model_label.replace(" Regression", "")}</td>
                    <td className="py-3 px-2 text-right font-mono text-[#d4a853] font-semibold tabular-nums">
                      {formatINR(h.predicted_price)}
                    </td>
                    <td className="py-3 px-2 text-[#8a93a2]">{formatDate(h.created_at)}</td>
                    <td className="py-3 pl-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`${API_BASE}/api/reports/prediction/${h.id}.pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-[#2a313e] hover:border-[#d4a853] text-[#d1d5db] hover:text-[#d4a853]"
                          title="Download PDF report"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => deleteHistory(h.id)}
                          className="p-1.5 rounded-lg border border-[#2a313e] hover:border-[#f87171] text-[#9ca3af] hover:text-[#f87171]"
                          title="Delete prediction"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Saved Vehicles */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-base font-bold text-[#f3f4f6] flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-[#d4a853]" /> Bookmarked Vehicles ({saved.length})
        </h2>
        {saved.length === 0 ? (
          <div className="py-6 text-center space-y-2">
            <p className="text-sm text-[#9ca3af]">No vehicles bookmarked yet. Click the bookmark icon on any car in the catalog.</p>
            <Link href="/vehicles" className="btn-secondary text-xs">Explore Catalog</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {saved.map((s) => (
              <div key={s.slug} className="rounded-xl border border-[#222834] bg-[#101319] p-4 flex items-center justify-between gap-3">
                <Link href={`/vehicles/${s.slug}`} className="min-w-0">
                  <p className="text-xs text-[#8a93a2]">{s.brand}</p>
                  <p className="font-bold text-[#f3f4f6] truncate hover:text-[#d4a853]">{s.model}</p>
                  {s.vehicle && (
                    <p className="font-mono text-xs text-[#d4a853] mt-0.5">{formatLakhs(s.vehicle.median_price)} median</p>
                  )}
                </Link>
                <button
                  type="button"
                  onClick={() => removeSaved(s.slug)}
                  className="p-2 rounded-lg border border-[#2a313e] hover:border-[#f87171] text-[#9ca3af] hover:text-[#f87171]"
                  aria-label={`Remove ${s.brand} ${s.model}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
