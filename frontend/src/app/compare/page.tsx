"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GitCompare, Loader2 } from "lucide-react";
import { apiFetch, type VehicleImagesInfo, type VehicleItem } from "@/lib/api";
import { formatLakhs } from "@/lib/format";
import { VehiclePhoto } from "@/components/VehiclePhoto";

interface ComparedVehicle extends VehicleItem {
  images_info?: VehicleImagesInfo;
}

export default function ComparePage() {
  const [catalog, setCatalog] = useState<VehicleItem[]>([]);
  const [selected, setSelected] = useState<string[]>(["hyundai-creta", "maruti-suzuki-swift", "honda-city"]);
  const [compared, setCompared] = useState<ComparedVehicle[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ items: VehicleItem[] }>("/api/vehicles?limit=48&sort=popular")
      .then((res) => {
        if (cancelled) return;
        setCatalog(res.items);
        if (res.items.length >= 2) {
          const defaults = res.items.slice(0, Math.min(3, res.items.length)).map((i) => i.slug);
          const preferred = ["maruti-suzuki-swift", "hyundai-i20", "honda-city"];
          const chosen = preferred.every((s) => res.items.some((i) => i.slug === s)) ? preferred : defaults;
          setSelected(chosen);
          apiFetch<{ vehicles: ComparedVehicle[] }>("/api/vehicles/compare", {
            method: "POST",
            body: JSON.stringify({ slugs: chosen }),
          })
            .then((cmp) => {
              if (!cancelled) setCompared(cmp.vehicles);
            })
            .catch(() => {});
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Could not load vehicles.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function runCompare(slugs: string[]) {
    const valid = slugs.filter(Boolean);
    if (valid.length < 2) {
      setError("Select at least two distinct vehicles to compare.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ vehicles: ComparedVehicle[] }>("/api/vehicles/compare", {
        method: "POST",
        body: JSON.stringify({ slugs: valid }),
      });
      setCompared(res.vehicles);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  }

  const rows: { label: string; render: (v: ComparedVehicle) => string }[] = [
    { label: "Median Price", render: (v) => formatLakhs(v.median_price) },
    { label: "Price Range", render: (v) => `${formatLakhs(v.min_price)} – ${formatLakhs(v.max_price)}` },
    { label: "Listings in Dataset", render: (v) => String(v.listings_count) },
    { label: "Year Span", render: (v) => `${v.year_min} – ${v.year_max}` },
    { label: "Avg Mileage", render: (v) => `${v.avg_mileage} kmpl` },
    { label: "Avg Engine", render: (v) => `${v.avg_engine} cc` },
    { label: "Avg Max Power", render: (v) => `${v.avg_max_power} bhp` },
    { label: "Avg Odometer", render: (v) => `${v.avg_km.toLocaleString("en-IN")} km` },
    { label: "Fuel Types", render: (v) => v.fuel_types.join(", ") },
    { label: "Transmissions", render: (v) => v.transmissions.join(", ") },
    { label: "Seating", render: (v) => v.seats.join(", ") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Head-to-Head</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
          Side-by-Side Vehicle Comparison
        </h1>
        <p className="text-sm text-[#9ca3af] mt-2">
          Compare up to three Indian vehicles across resale pricing, fuel economy, specs, and verified photographs.
        </p>
      </div>

      <div className="surface-card p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
        {[0, 1, 2].map((idx) => (
          <div key={idx}>
            <label className="block text-xs text-[#8a93a2] mb-1.5">Vehicle {idx + 1}</label>
            <select
              className="input-field"
              value={selected[idx] || ""}
              onChange={(e) => {
                const next = [...selected];
                next[idx] = e.target.value;
                setSelected(next);
              }}
            >
              {idx === 2 && <option value="">— Optional —</option>}
              {catalog.map((c) => (
                <option key={c.slug} value={c.slug}>{c.car_name}</option>
              ))}
            </select>
          </div>
        ))}
        <button type="button" className="btn-primary h-[42px]" onClick={() => runCompare(selected)} disabled={loading}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GitCompare className="w-4 h-4" />}
          Compare Now
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-[#f87171]/40 bg-[#2a1518] p-4 text-sm text-[#fecaca]">{error}</div>
      )}

      {compared.length >= 2 && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-[#232934] align-top">
                <th className="p-4 text-left text-xs uppercase tracking-wider text-[#707988] w-44">Metric</th>
                {compared.map((v) => (
                  <th key={v.slug} className="p-4 text-left font-normal">
                    <div className="space-y-2.5">
                      <VehiclePhoto brand={v.brand} model={v.model} initialInfo={v.images_info || null} aspectClass="aspect-[16/10]" />
                      <div>
                        <p className="text-xs text-[#8a93a2]">{v.brand}</p>
                        <Link href={`/vehicles/${v.slug}`} className="text-base font-bold text-[#f3f4f6] hover:text-[#d4a853]">
                          {v.model}
                        </Link>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label} className="border-b border-[#181d26]">
                  <td className="p-3.5 text-xs font-medium text-[#8a93a2]">{r.label}</td>
                  {compared.map((v) => (
                    <td key={`${v.slug}-${r.label}`} className="p-3.5 font-mono text-xs text-[#e5e7eb] tabular-nums">
                      {r.render(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
