export function BrandLogo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="#171b22" stroke="#d4a853" strokeOpacity="0.45" strokeWidth="1.2" />
      <path d="M8 24.5L13.5 11.5H22.5L28 24.5" stroke="#d4a853" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11 19.5H25" stroke="#f3f4f6" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="18" cy="24.5" r="2.2" fill="#d4a853" />
    </svg>
  );
}
