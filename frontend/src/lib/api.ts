export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err?.detail === "string") detail = err.detail;
      else if (Array.isArray(err?.detail) && err.detail[0]?.msg) {
        detail = `${err.detail[0].loc?.slice(-1)[0] || "Field"}: ${err.detail[0].msg}`;
      }
    } catch {
      // keep default detail
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export interface VehicleImageItem {
  title: string;
  url: string;
  source_url: string;
  provider: string;
  author: string;
  license: string;
  license_url: string;
  attribution: string;
  description: string;
  width: number;
  height: number;
  match_level: string;
}

export interface VehicleImagesInfo {
  brand: string;
  model: string;
  year?: number | null;
  match_level: string;
  status: string;
  images: VehicleImageItem[];
  cached: boolean;
  fallback_label?: string | null;
}

export interface VehicleItem {
  slug: string;
  brand: string;
  model: string;
  car_name: string;
  listings_count: number;
  median_price: number;
  min_price: number;
  max_price: number;
  year_min: number;
  year_max: number;
  avg_age: number;
  avg_km: number;
  avg_mileage: number;
  avg_engine: number;
  avg_max_power: number;
  seats: number[];
  fuel_types: string[];
  transmissions: string[];
  seller_types: string[];
}

export interface ModelMetricBlock {
  key: string;
  name: string;
  mandatory: boolean;
  train_metrics: { mae: number; rmse: number; r2: number; mape_pct: number; median_ae: number };
  test_metrics: { mae: number; rmse: number; r2: number; mape_pct: number; median_ae: number };
  cv_r2_mean: number;
  cv_r2_std: number;
  train_time_sec: number;
  negative_test_predictions: number;
  actual_vs_predicted: { actual: number; predicted: number; residual: number }[];
  residual_histogram: { range_label: string; midpoint_inr: number; count: number }[];
  feature_importance: { feature: string; importance: number }[];
}

export interface ScopeModelsReport {
  scope: string;
  train_rows: number;
  test_rows: number;
  total_rows: number;
  best_model: string;
  selection_criterion: string;
  models: Record<string, ModelMetricBlock>;
}

export interface PredictionModelEntry {
  key: string;
  name: string;
  mandatory: boolean;
  raw_prediction: number;
  predicted_price: number;
  formatted_inr: string;
  formatted_lakhs: string;
  was_floored: boolean;
  r2: number;
  mae: number;
  rmse: number;
}

export interface PredictionResult {
  prediction_id: number | null;
  created_at: string;
  dataset_scope: string;
  selected_model: string;
  selected_model_label: string;
  best_model: string;
  predicted_price: number;
  formatted_inr: string;
  formatted_lakhs: string;
  lower_estimate: number;
  upper_estimate: number;
  formatted_range: string;
  selected_model_metrics: { mae: number; rmse: number; r2: number; mape_pct: number; median_ae: number };
  all_models: PredictionModelEntry[];
  vehicle_summary: {
    brand: string;
    model: string;
    year: number;
    vehicle_age: number;
    km_driven: number;
    fuel_type: string;
    transmission_type: string;
    seller_type: string;
    owner?: string | null;
    location?: string | null;
    drivetrain?: string | null;
    mileage?: number | null;
    engine: number;
    max_power: number;
    seats: number;
  };
  market_context: {
    sample_count: number;
    median_price: number;
    min_price: number;
    max_price: number;
    avg_km: number;
    avg_age: number;
  } | null;
  explanations: string[];
  warnings: string[];
  limitations: string[];
}
