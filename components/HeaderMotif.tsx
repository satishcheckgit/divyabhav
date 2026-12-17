import type { MotifId } from "@/lib/home-events";

/**
 * Tyohar header ki halki SVG sajawat — koi bahari GIF/tasveer nahi,
 * layout shift nahi. Sirf kinare par naram aakritiyan; animation
 * CSS se (float/flicker), prefers-reduced-motion par band.
 */
export default function HeaderMotif({ motif, accent }: { motif: MotifId; accent: string }) {
  return (
    <svg className={`header-motif motif-${motif}`} viewBox="0 0 480 190" preserveAspectRatio="xMaxYMin slice" aria-hidden focusable="false">
      {motif === "diya" || motif === "moon-diya" ? (
        <g fill={accent}>
          {motif === "moon-diya" && <path d="M438 18a26 26 0 1 0 18 44 32 32 0 1 1-18-44Z" opacity="0.9" />}
          <g className="motif-flicker">
            <ellipse cx="408" cy="118" rx="7" ry="13" opacity="0.95" />
            <path d="M382 132h52c-4 14-14 22-26 22s-22-8-26-22Z" opacity="0.85" />
          </g>
          <circle cx="352" cy="42" r="3" opacity="0.7" /><circle cx="386" cy="24" r="2.4" opacity="0.6" />
          <circle cx="330" cy="84" r="2.4" opacity="0.55" /><circle cx="452" cy="96" r="2.6" opacity="0.6" />
        </g>
      ) : motif === "marigold" || motif === "lotus" || motif === "modak" ? (
        <g fill={accent}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <g key={i} className="motif-float" style={{ animationDelay: `${i * 0.35}s` }}>
              <circle cx={330 + i * 28} cy={i % 2 ? 34 : 18} r="9" opacity="0.75" />
              <circle cx={330 + i * 28} cy={i % 2 ? 34 : 18} r="4" fill="#fff7ed" opacity="0.9" />
            </g>
          ))}
          <path d="M318 8q80 34 162 6" stroke={accent} strokeWidth="3" fill="none" opacity="0.55" />
        </g>
      ) : motif === "peacock" ? (
        <g fill="none" stroke={accent} strokeWidth="4" opacity="0.85">
          <path d="M420 150C400 90 420 40 452 14" />
          <ellipse cx="452" cy="22" rx="14" ry="20" fill={accent} stroke="none" opacity="0.8" />
          <ellipse cx="452" cy="24" rx="7" ry="11" fill="#0f766e" stroke="none" />
          <path d="M420 150C388 104 388 58 406 24" opacity="0.6" />
          <path d="M420 150C452 110 462 70 458 34" opacity="0.6" />
        </g>
      ) : motif === "trishul" ? (
        <g stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.9">
          <path d="M428 28v118" />
          <path d="M398 34v34c0 18 12 28 30 28s30-10 30-28V34" />
          <path d="M428 12l9 20h-18Z" fill={accent} stroke="none" />
          <circle cx="372" cy="52" r="4" fill={accent} stroke="none" opacity="0.7" />
          <circle cx="468" cy="120" r="3" fill={accent} stroke="none" opacity="0.6" />
        </g>
      ) : motif === "colours" ? (
        <g>
          {["#ec4899", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"].map((c, i) => (
            <circle key={c} cx={338 + i * 30} cy={26 + (i % 3) * 26} r={9 - (i % 3) * 2} fill={c} opacity="0.55" className="motif-float" style={{ animationDelay: `${i * 0.3}s` }} />
          ))}
        </g>
      ) : motif === "bow" ? (
        <g fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" opacity="0.9">
          <path d="M404 18c42 38 42 104 0 142" />
          <path d="M404 18v142" strokeWidth="3" opacity="0.7" />
          <path d="M368 89h78M446 89l-16-9M446 89l-16 9" strokeWidth="5" />
        </g>
      ) : motif === "sun-kite" || motif === "sun-river" ? (
        <g fill={accent}>
          <circle cx="428" cy="48" r="24" opacity="0.9" className="motif-flicker" />
          {motif === "sun-kite" ? (
            <path d="M356 22l18 24-18 24-18-24Z" opacity="0.75" />
          ) : (
            <path d="M330 142q24-14 48 0t48 0 48 0" stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.7" />
          )}
        </g>
      ) : (
        /* rakhi / mace — kendriya gol aakriti + kirnein */
        <g fill={accent}>
          <circle cx="428" cy="62" r="20" opacity="0.9" className="motif-float" />
          <circle cx="428" cy="62" r="9" fill="#fff7ed" opacity="0.9" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <circle key={deg} cx={428 + 34 * Math.cos((deg * Math.PI) / 180)} cy={62 + 34 * Math.sin((deg * Math.PI) / 180)} r="5" opacity="0.65" />
          ))}
        </g>
      )}
    </svg>
  );
}
