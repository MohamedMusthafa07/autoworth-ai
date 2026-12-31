export function formatINR(amount: number): string {
  const n = Math.round(amount);
  const abs = Math.abs(n);
  const s = String(abs);
  let formatted = s;
  if (s.length > 3) {
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    formatted = `${rest},${last3}`;
  }
  return `${n < 0 ? "-" : ""}₹${formatted}`;
}

export function formatLakhs(amount: number): string {
  const lakhs = amount / 100000;
  if (Math.abs(lakhs) >= 100) {
    return `₹${(lakhs / 100).toFixed(2)} Cr`;
  }
  return `₹${lakhs.toFixed(2)} L`;
}

export function formatMatchLevel(level: string): string {
  switch (level) {
    case "exact_model_year":
      return "Exact Year & Model";
    case "brand_model":
      return "Verified Model Photo";
    case "model_match":
      return "Model Match";
    default:
      return "No Verified Photo";
  }
}

export function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso.slice(0, 10);
  }
}
