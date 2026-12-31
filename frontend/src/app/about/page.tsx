import { CheckCircle2, ExternalLink, ShieldAlert } from "lucide-react";

const REQUIREMENTS = [
  "Collect a genuine Indian used-car dataset (15,411 core + 2,059 v4 CarDekho records)",
  "Clean missing, duplicate, and invalid values reproducibly (raw/processed separated)",
  "Encode categorical features strictly inside leak-free scikit-learn Pipelines",
  "Train Linear Regression (Ordinary Least Squares) — mandatory algorithm",
  "Train Decision Tree Regression — mandatory algorithm",
  "Compare model performance fairly on identical held-out test split (MAE, RMSE, R², CV)",
  "Predict selling prices for new user vehicle inputs in INR with honest limitations",
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-wider text-[#d4a853] font-semibold">Project Documentation</p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#f3f4f6]">
          About AutoWorth AI
        </h1>
        <p className="text-sm text-[#a2aab8] max-w-3xl leading-relaxed">
          AutoWorth AI is a spec-driven, full-stack used-car valuation platform for the Indian automotive market,
          built for <strong className="text-[#f3f4f6]">SAM AI Technologies — Internship Task 1 (Used Car Price Prediction)</strong>.
          It operates on a strict <strong className="text-[#d4a853]">₹0 API budget</strong> using genuine public datasets,
          real openly licensed photography, and reproducible scikit-learn ML pipelines.
        </p>
      </div>

      {/* Internship Checklist */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#f3f4f6]">Internship Requirement Verification</h2>
        <ul className="space-y-2.5 text-sm text-[#d1d5db]">
          {REQUIREMENTS.map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0 mt-0.5" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Dataset Provenance */}
      <div className="surface-card p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#f3f4f6]">Dataset Provenance & Licences</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#a2aab8]">
          <div className="rounded-xl bg-[#101319] border border-[#222834] p-4 space-y-2">
            <h3 className="text-sm font-bold text-[#f3f4f6]">Core Dataset (15,411 raw → 15,240 clean)</h3>
            <p>Mirrored from <span className="font-mono text-[#cbd5e1]">BALAJIHARIDASAN/Cardekho_pricing_project</span> (Apache-2.0 repo licence). Upstream origin: CarDekho.com India public listings.</p>
            <a href="https://github.com/BALAJIHARIDASAN/Cardekho_pricing_project" target="_blank" rel="noopener noreferrer" className="text-[#d4a853] hover:underline inline-flex items-center gap-1">
              Source Mirror <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="rounded-xl bg-[#101319] border border-[#222834] p-4 space-y-2">
            <h3 className="text-sm font-bold text-[#f3f4f6]">v4 Supplement (2,059 raw → 2,056 clean)</h3>
            <p>Mirrored from <span className="font-mono text-[#cbd5e1]">skills-cogrammar/C7-Lecture-Backpack</span> (MIT repo licence). Adds Ownership tier, City, Drivetrain, Torque & Fuel Tank.</p>
            <a href="https://github.com/skills-cogrammar/C7-Lecture-Backpack" target="_blank" rel="noopener noreferrer" className="text-[#d4a853] hover:underline inline-flex items-center gap-1">
              Source Mirror <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
        <div className="flex items-start gap-2.5 text-xs text-[#9ca3af] pt-1">
          <ShieldAlert className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
          <p>
            Upstream listing attributes originate from CarDekho.com curated for educational machine-learning research.
            Vehicle photographs are retrieved dynamically from Wikipedia / Wikimedia Commons with author and Creative Commons/Public Domain attribution.
          </p>
        </div>
      </div>

      {/* Stack */}
      <div className="surface-card p-6 space-y-3">
        <h2 className="text-lg font-bold text-[#f3f4f6]">Architecture & Technology Stack</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="font-semibold text-[#d4a853] uppercase tracking-wider mb-1">Frontend</p>
            <p className="text-[#cbd5e1] leading-relaxed">Next.js App Router, React 19, TypeScript, Tailwind CSS, Recharts, Lucide Icons.</p>
          </div>
          <div>
            <p className="font-semibold text-[#d4a853] uppercase tracking-wider mb-1">Backend & Storage</p>
            <p className="text-[#cbd5e1] leading-relaxed">FastAPI, Pydantic v2, Uvicorn, SQLite (parameterized queries), ReportLab PDF.</p>
          </div>
          <div>
            <p className="font-semibold text-[#d4a853] uppercase tracking-wider mb-1">ML & QA</p>
            <p className="text-[#cbd5e1] leading-relaxed">Pandas, NumPy, scikit-learn Pipelines, Matplotlib, Joblib, Pytest, Playwright.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
