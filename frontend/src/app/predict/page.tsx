"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart2,
  Calculator,
  CheckCircle2,
  Download,
  Info,
  Loader2,
  Star,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API_BASE, apiFetch, type PredictionResult } from "@/lib/api";
import { formatLakhs } from "@/lib/format";
import { VehiclePhoto } from "@/components/VehiclePhoto";

interface ModelOptionMeta {
  model: string;
  slug: string;
  listings: number;
  default_mileage?: number;
  default_engine: number;
  default_max_power: number;
  default_torque?: number;
  default_seats: number;
  default_fuel_tank?: number;
  fuels: string[];
  transmissions: string[];
  year_min: number;
  year_max: number;
}

interface OptionsPayload {
  core: {
    brands: string[];
    models_by_brand: Record<string, ModelOptionMeta[]>;
    fuel_types: string[];
    transmission_types: string[];
    seller_types: string[];
    total_records: number;
  };
  v4: {
    brands: string[];
    models_by_brand: Record<string, ModelOptionMeta[]>;
    fuel_types: string[];
    transmission_types: string[];
    seller_types: string[];
    owners: string[];
    locations: string[];
    drivetrains: string[];
    total_records: number;
  };
}

export default function PredictPage() {
  const [options, setOptions] = useState<OptionsPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [scope, setScope] = useState<"core" | "v4">("core");
  const [modelName, setModelName] = useState("best");
  const [brand, setBrand] = useState("Maruti Suzuki");
  const [carModel, setCarModel] = useState("Swift");
  const [customMode, setCustomMode] = useState(false);
  const [year, setYear] = useState(2018);
  const [kmDriven, setKmDriven] = useState(42000);
  const [fuelType, setFuelType] = useState("Petrol");
  const [transmissionType, setTransmissionType] = useState("Manual");
  const [sellerType, setSellerType] = useState("Individual");
  const [mileage, setMileage] = useState("21.2");
  const [engine, setEngine] = useState("1197");
  const [maxPower, setMaxPower] = useState("82");
  const [seats, setSeats] = useState("5");
  // v4 fields
  const [owner, setOwner] = useState("First Owner");
  const [location, setLocation] = useState("Mumbai");
  const [drivetrain, setDrivetrain] = useState("FWD");
  const [torqueNm, setTorqueNm] = useState("113");
  const [fuelTank, setFuelTank] = useState("37");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);

  // Feedback state
  const [rating, setRating] = useState(0);
  const [fbComment, setFbComment] = useState("");
  const [fbDone, setFbDone] = useState(false);

  useEffect(() => {
    apiFetch<OptionsPayload>("/api/vehicles/options")
      .then((data) => {
        setOptions(data);
        // Apply query params if linked from /vehicles/[slug]
        if (typeof window !== "undefined") {
          const sp = new URLSearchParams(window.location.search);
          const qBrand = sp.get("brand");
          const qModel = sp.get("model");
          if (qBrand && data.core.brands.includes(qBrand)) {
            setBrand(qBrand);
            const list = data.core.models_by_brand[qBrand] || [];
            const found = list.find((m) => m.model.toLowerCase() === (qModel || "").toLowerCase()) || list[0];
            if (found) {
              setCarModel(found.model);
              setMileage(String(found.default_mileage ?? 19));
              setEngine(String(found.default_engine));
              setMaxPower(String(found.default_max_power));
              setSeats(String(found.default_seats));
              setFuelType(found.fuels[0] || "Petrol");
              setTransmissionType(found.transmissions[0] || "Manual");
            }
          }
        }
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : "Failed to load vehicle options."));
  }, []);

  const activeData = options ? options[scope] : null;
  const availableModels = useMemo(() => {
    if (!activeData || !brand) return [];
    return activeData.models_by_brand[brand] || [];
  }, [activeData, brand]);

  function handleScopeChange(nextScope: "core" | "v4") {
    setScope(nextScope);
    setResult(null);
    if (!options) return;
    const nextBrands = options[nextScope].brands;
    const b = nextBrands.includes(brand) ? brand : nextBrands[0];
    setBrand(b);
    const ms = options[nextScope].models_by_brand[b] || [];
    if (ms.length > 0) {
      applyModelDefaults(ms[0], nextScope);
    }
    setSellerType(options[nextScope].seller_types[0] || "Individual");
  }

  function handleBrandChange(nextBrand: string) {
    setBrand(nextBrand);
    setCustomMode(false);
    const ms = activeData?.models_by_brand[nextBrand] || [];
    if (ms.length > 0) {
      applyModelDefaults(ms[0], scope);
    }
  }

  function applyModelDefaults(meta: ModelOptionMeta, currentScope: "core" | "v4") {
    setCarModel(meta.model);
    if (currentScope === "core" && meta.default_mileage) {
      setMileage(String(meta.default_mileage));
    }
    setEngine(String(meta.default_engine));
    setMaxPower(String(meta.default_max_power));
    setSeats(String(meta.default_seats));
    if (meta.default_torque) setTorqueNm(String(meta.default_torque));
    if (meta.default_fuel_tank) setFuelTank(String(meta.default_fuel_tank));
    if (meta.fuels.length > 0) setFuelType(meta.fuels[0]);
    if (meta.transmissions.length > 0) setTransmissionType(meta.transmissions[0]);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFbDone(false);
    setRating(0);
    setFbComment("");

    if (!brand.trim() || !carModel.trim()) {
      setFormError("Please enter both a manufacturer brand and model name.");
      return;
    }
    if (year < 1995 || year > 2026) {
      setFormError("Manufacturing year must be between 1995 and 2026.");
      return;
    }
    if (kmDriven < 100 || kmDriven > 900000) {
      setFormError("Kilometers driven must be between 100 and 900,000 km.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        dataset_scope: scope,
        model_name: modelName,
        brand: brand.trim(),
        model: carModel.trim(),
        year: Number(year),
        km_driven: Number(kmDriven),
        fuel_type: fuelType,
        transmission_type: transmissionType,
        seller_type: sellerType,
        mileage: scope === "core" && mileage ? Number(mileage) : null,
        engine: engine ? Number(engine) : null,
        max_power: maxPower ? Number(maxPower) : null,
        seats: Number(seats) || 5,
        owner: scope === "v4" ? owner : "First Owner",
        location: scope === "v4" ? location : "Mumbai",
        drivetrain: scope === "v4" ? drivetrain : "FWD",
        torque_nm: scope === "v4" && torqueNm ? Number(torqueNm) : null,
        fuel_tank_capacity: scope === "v4" && fuelTank ? Number(fuelTank) : null,
        save_to_history: true,
      };
      const res = await apiFetch<PredictionResult>("/api/predict", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setResult(res);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Prediction failed. Please review your inputs.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFeedback() {
    if (!rating || !result?.prediction_id) return;
    try {
      await apiFetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify({ prediction_id: result.prediction_id, rating, comment: fbComment }),
      });
      setFbDone(true);
    } catch {
      // keep silent error out of core valuation
    }
  }

  const chartData = result
    ? result.all_models.map((m) => ({
        name: m.name.replace(" Regression", ""),
        key: m.key,
        lakhs: Number((m.predicted_price / 100000).toFixed(2)),
        selected: m.key === result.selected_model,
      }))
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Valuation Engine</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6] mt-1">
            Used Car Price Predictor
          </h1>
          <p className="text-sm text-[#9ca3af] mt-2 max-w-2xl">
            Powered by live scikit-learn pipelines trained on genuine CarDekho India listings. Compare
            mandatory Linear Regression & Decision Tree outputs alongside ensemble benchmarks.
          </p>
        </div>

        {/* Dataset Scope Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-[#13161c] border border-[#232934] shrink-0" role="tablist">
          <button
            type="button"
            id="scope-core-btn"
            role="tab"
            aria-selected={scope === "core"}
            onClick={() => handleScopeChange("core")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              scope === "core"
                ? "bg-[#d4a853] text-[#101216]"
                : "text-[#a2aab8] hover:text-[#f3f4f6]"
            }`}
          >
            Core 15K Dataset
          </button>
          <button
            type="button"
            id="scope-v4-btn"
            role="tab"
            aria-selected={scope === "v4"}
            onClick={() => handleScopeChange("v4")}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              scope === "v4"
                ? "bg-[#d4a853] text-[#101216]"
                : "text-[#a2aab8] hover:text-[#f3f4f6]"
            }`}
          >
            v4 (Owner & City)
          </button>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl border border-[#f87171]/40 bg-[#281518] p-4 text-sm text-[#fecaca]">
          Failed to initialize vehicle dropdowns: {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-5 surface-card p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#f3f4f6]">Vehicle Details</h2>
            <button
              type="button"
              onClick={() => setCustomMode((v) => !v)}
              className="text-xs text-[#d4a853] hover:underline"
              id="toggle-custom-vehicle"
            >
              {customMode ? "Use dataset catalog" : "Enter custom / unseen car"}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pred-brand" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Manufacturer
              </label>
              {customMode || !activeData ? (
                <input
                  id="pred-brand"
                  className="input-field"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. Maruti Suzuki"
                  required
                />
              ) : (
                <select
                  id="pred-brand"
                  className="input-field"
                  value={brand}
                  onChange={(e) => handleBrandChange(e.target.value)}
                >
                  {activeData.brands.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="pred-model" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Model
              </label>
              {customMode || availableModels.length === 0 ? (
                <input
                  id="pred-model"
                  className="input-field"
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="e.g. Swift"
                  required
                />
              ) : (
                <select
                  id="pred-model"
                  className="input-field"
                  value={carModel}
                  onChange={(e) => {
                    const found = availableModels.find((m) => m.model === e.target.value);
                    if (found) applyModelDefaults(found, scope);
                    else setCarModel(e.target.value);
                  }}
                >
                  {availableModels.map((m) => (
                    <option key={m.model} value={m.model}>
                      {m.model} ({m.listings})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label htmlFor="pred-year" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Model Year
              </label>
              <input
                id="pred-year"
                type="number"
                min={1995}
                max={2026}
                className="input-field font-mono"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
                required
              />
            </div>

            <div>
              <label htmlFor="pred-km" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Kilometers Driven
              </label>
              <input
                id="pred-km"
                type="number"
                min={100}
                max={900000}
                step={1}
                className="input-field font-mono"
                value={kmDriven}
                onChange={(e) => setKmDriven(Number(e.target.value))}
                required
              />
            </div>

            <div>
              <label htmlFor="pred-fuel" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Fuel Type
              </label>
              <select
                id="pred-fuel"
                className="input-field"
                value={fuelType}
                onChange={(e) => setFuelType(e.target.value)}
              >
                {(activeData?.fuel_types || ["Petrol", "Diesel", "CNG", "LPG", "Electric"]).map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pred-transmission" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Transmission
              </label>
              <select
                id="pred-transmission"
                className="input-field"
                value={transmissionType}
                onChange={(e) => setTransmissionType(e.target.value)}
              >
                {(activeData?.transmission_types || ["Manual", "Automatic"]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pred-seller" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Seller Type
              </label>
              <select
                id="pred-seller"
                className="input-field"
                value={sellerType}
                onChange={(e) => setSellerType(e.target.value)}
              >
                {(activeData?.seller_types || ["Individual", "Dealer", "Trustmark Dealer"]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pred-algorithm" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                Primary Algorithm
              </label>
              <select
                id="pred-algorithm"
                className="input-field"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
              >
                <option value="best">Best Model (Gradient Boosting)</option>
                <option value="linear_regression">Linear Regression (Mandatory)</option>
                <option value="decision_tree">Decision Tree (Mandatory)</option>
                <option value="random_forest">Random Forest Regression</option>
                <option value="gradient_boosting">Gradient Boosting Regression</option>
              </select>
            </div>
          </div>

          {/* v4 Ownership & City fields */}
          {scope === "v4" && options && (
            <div className="pt-3 border-t border-[#1f2530] grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pred-owner" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                  Ownership History
                </label>
                <select id="pred-owner" className="input-field" value={owner} onChange={(e) => setOwner(e.target.value)}>
                  {options.v4.owners.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pred-location" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                  City / Market
                </label>
                <select id="pred-location" className="input-field" value={location} onChange={(e) => setLocation(e.target.value)}>
                  {options.v4.locations.map((loc) => <option key={loc} value={loc}>{loc}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pred-drivetrain" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                  Drivetrain
                </label>
                <select id="pred-drivetrain" className="input-field" value={drivetrain} onChange={(e) => setDrivetrain(e.target.value)}>
                  {options.v4.drivetrains.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="pred-torque" className="block text-xs font-medium text-[#a2aab8] mb-1.5">
                  Torque (Nm)
                </label>
                <input id="pred-torque" type="number" min={30} max={1200} className="input-field font-mono" value={torqueNm} onChange={(e) => setTorqueNm(e.target.value)} />
              </div>
            </div>
          )}

          {/* Technical specifications */}
          <div className="pt-3 border-t border-[#1f2530] space-y-3">
            <p className="text-xs font-medium text-[#8a93a2]">
              Technical Specs (auto-filled from dataset medians, editable)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {scope === "core" ? (
                <div>
                  <label htmlFor="pred-mileage" className="block text-[11px] text-[#707988] mb-1">Mileage kmpl</label>
                  <input id="pred-mileage" type="number" step="any" min={4} max={45} className="input-field font-mono text-sm py-2" value={mileage} onChange={(e) => setMileage(e.target.value)} />
                </div>
              ) : (
                <div>
                  <label htmlFor="pred-tank" className="block text-[11px] text-[#707988] mb-1">Fuel Tank L</label>
                  <input id="pred-tank" type="number" step="any" min={15} max={120} className="input-field font-mono text-sm py-2" value={fuelTank} onChange={(e) => setFuelTank(e.target.value)} />
                </div>
              )}
              <div>
                <label htmlFor="pred-engine" className="block text-[11px] text-[#707988] mb-1">Engine cc</label>
                <input id="pred-engine" type="number" step="any" min={600} max={7000} className="input-field font-mono text-sm py-2" value={engine} onChange={(e) => setEngine(e.target.value)} />
              </div>
              <div>
                <label htmlFor="pred-power" className="block text-[11px] text-[#707988] mb-1">Power bhp</label>
                <input id="pred-power" type="number" step="any" min={25} max={1000} className="input-field font-mono text-sm py-2" value={maxPower} onChange={(e) => setMaxPower(e.target.value)} />
              </div>
              <div>
                <label htmlFor="pred-seats" className="block text-[11px] text-[#707988] mb-1">Seats</label>
                <input id="pred-seats" type="number" step="1" min={2} max={10} className="input-field font-mono text-sm py-2" value={seats} onChange={(e) => setSeats(e.target.value)} />
              </div>
            </div>
          </div>

          {formError && (
            <div className="rounded-lg border border-[#f87171]/40 bg-[#2a1518] px-3.5 py-2.5 text-xs text-[#fecaca]" role="alert">
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !options}
            className="btn-primary w-full py-3 text-[15px]"
            id="predict-submit-btn"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
            {submitting ? "Computing valuation..." : "Predict Selling Price"}
          </button>
        </form>

        {/* Results Column */}
        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <div className="surface-card p-6 sm:p-8 space-y-5">
              <div className="max-w-lg mx-auto">
                <VehiclePhoto brand={brand || "Maruti Suzuki"} model={carModel || "Swift"} year={year} aspectClass="aspect-[16/10]" />
              </div>
              <div className="text-center space-y-1.5">
                <h2 className="text-lg font-bold text-[#f3f4f6]">
                  {brand} {carModel} ({year})
                </h2>
                <p className="text-sm text-[#8a93a2] max-w-md mx-auto">
                  Adjust the vehicle details on the left and select <strong className="text-[#e5e7eb]">Predict Selling Price</strong> to run live inference across all four trained ML models.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5" id="prediction-results">
              {/* Primary Estimate Card */}
              <div className="surface-card p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  <div className="sm:col-span-5">
                    <VehiclePhoto
                      brand={result.vehicle_summary.brand}
                      model={result.vehicle_summary.model}
                      year={result.vehicle_summary.year}
                      aspectClass="aspect-[16/10]"
                    />
                  </div>
                  <div className="sm:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#d4a853] uppercase tracking-wider">
                        {result.selected_model_label}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#1b212c] text-[#a2aab8] border border-[#2a3342]">
                        {result.dataset_scope.toUpperCase()} Model
                      </span>
                    </div>
                    <div>
                      <p className="text-4xl sm:text-5xl font-extrabold font-mono text-[#f8fafc] tabular-nums tracking-tight" id="predicted-price-value">
                        {result.formatted_lakhs}
                      </p>
                      <p className="font-mono text-sm text-[#d4a853] mt-1 tabular-nums">
                        Exact estimate: {result.formatted_inr}
                      </p>
                    </div>
                    <p className="text-xs text-[#9ca3af]">
                      Historical MAE error band:{" "}
                      <span className="font-mono text-[#e5e7eb]">{result.formatted_range}</span>
                      {" · "}Test R² ={" "}
                      <span className="font-mono text-[#34d399]">
                        {result.selected_model_metrics.r2.toFixed(4)}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {result.prediction_id && (
                        <a
                          href={`${API_BASE}/api/reports/prediction/${result.prediction_id}.pdf`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary text-xs py-2 px-3"
                          id="download-pdf-btn"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download PDF Report
                        </a>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#34d399] px-2.5 py-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Saved to history
                      </span>
                    </div>
                  </div>
                </div>

                {/* Warnings */}
                {result.warnings.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#1e242f]">
                    {result.warnings.map((w, i) => (
                      <div key={i} className="flex items-start gap-2.5 rounded-lg bg-[#231d12] border border-[#f59e0b]/35 px-3.5 py-2.5 text-xs text-[#fde68a]">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#f59e0b]" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* All 4 Models Comparison Chart */}
              <div className="surface-card p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-[#d4a853]" />
                    <h3 className="text-sm font-bold text-[#f3f4f6]">All-Model Valuation Comparison</h3>
                  </div>
                  <span className="text-[11px] text-[#707988]">₹ Lakhs</span>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 8 }}>
                      <CartesianGrid stroke="#1e242e" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "#9ca3af", fontSize: 11 }} axisLine={{ stroke: "#262c37" }} />
                      <YAxis tick={{ fill: "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}L`} />
                      <Tooltip
                        contentStyle={{ background: "#11141a", border: "1px solid #2b3342", borderRadius: "10px", fontSize: "12px" }}
                        formatter={(val) => [`₹${Number(val).toFixed(2)} L`, "Estimate"]}
                      />
                      <Bar dataKey="lakhs" radius={[6, 6, 0, 0]} maxBarSize={58}>
                        {chartData.map((entry) => (
                          <Cell key={entry.key} fill={entry.selected ? "#d4a853" : "#38bdf8"} fillOpacity={entry.selected ? 1 : 0.65} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-[#202631] text-[#707988] text-left">
                        <th className="py-2 pr-3 font-medium">Algorithm</th>
                        <th className="py-2 px-2 font-medium text-right">Estimate</th>
                        <th className="py-2 px-2 font-medium text-right">Test R²</th>
                        <th className="py-2 pl-2 font-medium text-right">Test MAE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.all_models.map((m) => (
                        <tr
                          key={m.key}
                          className={`border-b border-[#181d26] ${m.key === result.selected_model ? "text-[#f8fafc] bg-[#1a1f27]/70" : "text-[#cbd5e1]"}`}
                        >
                          <td className="py-2 pr-3 font-medium">
                            {m.name}
                            {m.mandatory && (
                              <span className="ml-1.5 text-[10px] text-[#d4a853]">(Req)</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums">{m.formatted_inr}</td>
                          <td className="py-2 px-2 text-right font-mono tabular-nums text-[#34d399]">{m.r2.toFixed(4)}</td>
                          <td className="py-2 pl-2 text-right font-mono tabular-nums">{formatLakhs(m.mae)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Grounded Explanations & Limitations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="surface-card p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34d399] flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" /> Grounded Analysis
                  </h3>
                  <ul className="space-y-2 text-xs text-[#cbd5e1] leading-relaxed">
                    {result.explanations.map((b, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#d4a853]">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="surface-card p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9ca3af] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#f59e0b]" /> Known Limitations
                  </h3>
                  <ul className="space-y-2 text-xs text-[#9ca3af] leading-relaxed">
                    {result.limitations.map((l, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#707988]">•</span>
                        <span>{l}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Feedback Widget */}
              {result.prediction_id && (
                <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#e5e7eb]">Rate this valuation</p>
                    <p className="text-[11px] text-[#707988]">Stored locally in SQLite for quality tracking.</p>
                  </div>
                  {fbDone ? (
                    <span className="text-xs text-[#34d399] font-medium">Thank you — feedback saved!</span>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => setRating(n)}
                            aria-label={`Rate ${n} stars`}
                            className="p-1"
                          >
                            <Star className={`w-4 h-4 ${n <= rating ? "fill-[#d4a853] text-[#d4a853]" : "text-[#4b5563]"}`} />
                          </button>
                        ))}
                      </div>
                      <input
                        className="input-field text-xs py-1.5 px-2.5 w-36 sm:w-44"
                        placeholder="Optional note..."
                        value={fbComment}
                        onChange={(e) => setFbComment(e.target.value)}
                      />
                      <button type="button" onClick={handleFeedback} disabled={!rating} className="btn-secondary text-xs py-1.5 px-3 shrink-0">
                        Send
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
