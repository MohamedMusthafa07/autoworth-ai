"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bookmark, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { apiFetch, type VehicleItem } from "@/lib/api";
import { formatLakhs } from "@/lib/format";
import { VehiclePhoto } from "@/components/VehiclePhoto";

interface CatalogResponse {
  items: VehicleItem[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export default function VehiclesPage() {
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [fuel, setFuel] = useState("");
  const [transmission, setTransmission] = useState("");
  const [sort, setSort] = useState("popular");
  const [page, setPage] = useState(1);

  const [brands, setBrands] = useState<string[]>([]);
  const [data, setData] = useState<CatalogResponse | null>(null);
  const [savedSlugs, setSavedSlugs] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ core: { brands: string[] } }>("/api/vehicles/options")
      .then((res) => setBrands(res.core.brands))
      .catch(() => {});
    apiFetch<{ items: { slug: string }[] }>("/api/saved")
      .then((res) => setSavedSlugs(new Set(res.items.map((i) => i.slug))))
      .catch(() => {});
  }, []);

  const loadCatalog = useCallback(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ sort, page: String(page), limit: "9" });
    if (search.trim()) params.set("search", search.trim());
    if (brand) params.set("brand", brand);
    if (fuel) params.set("fuel", fuel);
    if (transmission) params.set("transmission", transmission);

    apiFetch<CatalogResponse>(`/api/vehicles?${params.toString()}`)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load catalog.");
        setLoading(false);
      });
  }, [search, brand, fuel, transmission, sort, page]);

  useEffect(() => {
    const timer = setTimeout(loadCatalog, 180);
    return () => clearTimeout(timer);
  }, [loadCatalog]);

  async function toggleSave(slug: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const isSaved = savedSlugs.has(slug);
    try {
      if (isSaved) {
        await apiFetch(`/api/saved/${slug}`, { method: "DELETE" });
        setSavedSlugs((prev) => {
          const next = new Set(prev);
          next.delete(slug);
          return next;
        });
      } else {
        await apiFetch("/api/saved", { method: "POST", body: JSON.stringify({ slug, notes: "" }) });
        setSavedSlugs((prev) => new Set(prev).add(slug));
      }
    } catch {
      // ignore transient error
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-7">
      <div>
        <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Vehicle Intelligence</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
          Indian Used Car Catalog
        </h1>
        <p className="text-sm text-[#9ca3af] mt-2">
          Explore manufacturers, models, median market prices, technical averages, and verified Wikimedia Commons photography.
        </p>
      </div>

      {/* Filters */}
      <div className="surface-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-[#707988] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="catalog-search"
            className="input-field pl-9"
            placeholder="Search brand or model (e.g. Creta, Swift)..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          id="catalog-brand"
          className="input-field"
          value={brand}
          onChange={(e) => {
            setBrand(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Brands</option>
          {brands.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select
          id="catalog-fuel"
          className="input-field"
          value={fuel}
          onChange={(e) => {
            setFuel(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Fuels</option>
          {["Petrol", "Diesel", "CNG", "LPG", "Electric"].map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>
        <select
          id="catalog-transmission"
          className="input-field"
          value={transmission}
          onChange={(e) => {
            setTransmission(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Transmissions</option>
          <option value="Manual">Manual</option>
          <option value="Automatic">Automatic</option>
        </select>
        <select
          id="catalog-sort"
          className="input-field"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="popular">Popular</option>
          <option value="price_asc">Price ↑</option>
          <option value="price_desc">Price ↓</option>
          <option value="newest">Newest</option>
          <option value="name">A–Z</option>
        </select>
      </div>

      {error && (
        <div className="rounded-xl border border-[#f87171]/40 bg-[#2a1518] p-4 text-sm text-[#fecaca]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="surface-card p-4 h-72 animate-pulse" />
          ))}
        </div>
      ) : data && data.items.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-2">
          <p className="text-base font-semibold text-[#e5e7eb]">No vehicles match your filters</p>
          <p className="text-sm text-[#8a93a2]">Try clearing your search term or selecting a broader brand/fuel filter.</p>
          <button
            type="button"
            className="btn-secondary mt-2"
            onClick={() => {
              setSearch("");
              setBrand("");
              setFuel("");
              setTransmission("");
              setPage(1);
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-[#8a93a2]">
            <span>Showing {data?.items.length ?? 0} of {data?.total ?? 0} models</span>
            <span>Page {data?.page ?? 1} of {data?.pages ?? 1}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {data?.items.map((car) => {
              const saved = savedSlugs.has(car.slug);
              return (
                <Link
                  key={car.slug}
                  href={`/vehicles/${car.slug}`}
                  className="surface-card surface-card-interactive p-4 flex flex-col gap-3.5 relative group"
                >
                  <VehiclePhoto brand={car.brand} model={car.model} aspectClass="aspect-[16/10]" />
                  <button
                    type="button"
                    onClick={(e) => toggleSave(car.slug, e)}
                    aria-label={saved ? `Remove ${car.car_name} from saved` : `Save ${car.car_name}`}
                    className="absolute top-6 right-6 p-2 rounded-lg bg-[#0c0e11]/85 border border-[#2a313e] text-[#d1d5db] hover:border-[#d4a853] hover:text-[#d4a853]"
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? "fill-[#d4a853] text-[#d4a853]" : ""}`} />
                  </button>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#8a93a2]">{car.brand}</p>
                      <h2 className="text-base font-bold text-[#f3f4f6] truncate">{car.model}</h2>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] text-[#707988]">Median</p>
                      <p className="font-mono text-sm font-bold text-[#d4a853] tabular-nums">
                        {formatLakhs(car.median_price)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {car.fuel_types.slice(0, 3).map((f) => (
                      <span key={f} className="text-[10px] px-2 py-0.5 rounded bg-[#1a1f27] border border-[#262d39] text-[#cbd5e1]">
                        {f}
                      </span>
                    ))}
                    {car.transmissions.map((t) => (
                      <span key={t} className="text-[10px] px-2 py-0.5 rounded bg-[#151920] border border-[#232934] text-[#9ca3af]">
                        {t}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1d222b] text-xs">
                    <div>
                      <p className="text-[#707988]">Listings</p>
                      <p className="font-mono text-[#d1d5db] tabular-nums">{car.listings_count}</p>
                    </div>
                    <div>
                      <p className="text-[#707988]">Power</p>
                      <p className="font-mono text-[#d1d5db] tabular-nums">{car.avg_max_power} bhp</p>
                    </div>
                    <div>
                      <p className="text-[#707988]">Engine</p>
                      <p className="font-mono text-[#d1d5db] tabular-nums">{car.avg_engine} cc</p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {data && data.pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                className="btn-secondary py-2 px-3"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-xs font-mono text-[#9ca3af]">
                {page} / {data.pages}
              </span>
              <button
                type="button"
                className="btn-secondary py-2 px-3"
                disabled={page >= data.pages}
                onClick={() => setPage((p) => Math.min(data.pages, p + 1))}
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
