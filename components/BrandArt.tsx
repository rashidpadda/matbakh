/** The logo file and its alt text come from the admin "Site & SEO" tab. */
export function BrandLogo({ className = "h-11 w-auto", src = "/brand/logo.png", alt = "" }: { className?: string; src?: string; alt?: string }) {
  return <img src={src} alt={alt} className={className} />;
}

export function LogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#0F172A" />
      <path d="M13 23.5h22c.2 7.2-4.2 13-11 13s-11.2-5.8-11-13z" fill="#F97316" />
      <path d="M14 22.5c1.2-3.2 4.6-5 10-5s8.8 1.8 10 5c-2.2 1.4-5.8 2.2-10 2.2s-7.8-.8-10-2.2z" fill="#FFEDD5" />
      <path d="M24 9.5c.2 2.2-.2 3.6-1.4 5.2" fill="none" stroke="#FFF7ED" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M27 11c.6 1.8.2 3 .6 4.4" fill="none" stroke="#FFF7ED" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

const palettes = {
  chicken: ["#FFF7ED", "#0F172A", "#FDBA74", "#F97316", "#EA580C"],
  mutton: ["#F8FAFC", "#1E293B", "#FDE68A", "#F97316", "#7F1D1D"],
  pulao: ["#FFFBEB", "#14532D", "#FCD34D", "#D97706", "#166534"],
  deg: ["#0F172A", "#F97316", "#FFEDD5", "#FDBA74", "#EA580C"],
  side: ["#F0FDF4", "#14532D", "#BBF7D0", "#16A34A", "#15803D"],
  drink: ["#EFF6FF", "#1E3A8A", "#BFDBFE", "#2563EB", "#1D4ED8"],
  sweet: ["#FDF2F8", "#831843", "#FBCFE8", "#BE185D", "#9D174D"],
} as const;

export function DishArt({
  kind,
  className = "h-40 w-full",
}: {
  kind: keyof typeof palettes;
  className?: string;
}) {
  const [bg, pot, rice, accent, spot] = palettes[kind];
  return (
    <svg viewBox="0 0 640 320" className={className} aria-hidden="true">
      <rect width="640" height="320" fill={bg} />
      <ellipse cx="320" cy="250" rx="180" ry="22" fill={pot} opacity="0.12" />
      <path d="M170 168h300c8 62-48 112-150 112S162 230 170 168z" fill={pot} />
      <path d="M188 164c18-28 58-46 132-46s114 18 132 46c-28 16-74 26-132 26s-104-10-132-26z" fill={rice} />
      <ellipse cx="300" cy="150" rx="34" ry="18" fill={accent} />
      <ellipse cx="348" cy="156" rx="22" ry="12" fill={spot} />
      <circle cx="274" cy="158" r="4" fill={spot} />
      <circle cx="392" cy="148" r="3.5" fill={accent} />
      <path d="M300 78c8 16 4 28-2 40" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" />
      <path d="M332 64c10 18 4 32 2 46" fill="none" stroke={accent} strokeWidth="5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
