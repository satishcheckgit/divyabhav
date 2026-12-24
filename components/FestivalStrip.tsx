import type { MotifId } from "@/lib/home-events";

/**
 * Tyohar animation patti — category tabs ke neeche, sirf active/preview
 * theme par. NOTE: Satya ke kehne par 2026-12-24 se UI mein band hai
 * (Home.tsx ka SHOW_FESTIVAL_STRIP = false); future mein kisi aur
 * cheez ke liye use hogi, isliye implementation surakshit rakhi hai —
 * delete mat karna. Blinkit ki Santa-sleigh patti jaisi, par halki: inline SVG
 * aakritiyan transform se dheere sarakti hain, koi GIF nahi, jank nahi.
 * Sajawat hai, isliye aria-hidden; reduced-motion par sthir (global rule).
 */
function Glyph({ motif, accent, x }: { motif: MotifId; accent: string; x: number }) {
  switch (motif) {
    case "diya":
    case "moon-diya":
      return (
        <g transform={`translate(${x} 6)`}>
          <ellipse cx="14" cy="10" rx="4" ry="8" fill={accent} className="motif-flicker" />
          <path d="M0 20h28c-2 8-8 12-14 12S2 28 0 20Z" fill={accent} opacity="0.85" />
        </g>
      );
    case "marigold":
    case "lotus":
    case "modak":
      /* Animation wala class andar wale g par: CSS transform SVG ke
         transform attribute ko override kar deta hai, isliye dono ek
         hi g par hon toh saare phool ek jagah chipak jate hain. */
      return (
        <g transform={`translate(${x} 4)`}>
          <g className="motif-float">
            <circle cx="14" cy="16" r="11" fill={accent} opacity="0.85" />
            <circle cx="14" cy="16" r="5" fill="#fff7ed" opacity="0.95" />
          </g>
        </g>
      );
    case "peacock":
      return (
        <g transform={`translate(${x} 2)`}>
          <path d="M14 36C10 22 12 10 20 2" stroke={accent} strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse cx="21" cy="7" rx="7" ry="9" fill={accent} opacity="0.85" />
          <ellipse cx="21" cy="8" rx="3.5" ry="5" fill="#0f766e" />
        </g>
      );
    case "colours":
      return (
        <g transform={`translate(${x} 4)`}>
          {["#ec4899", "#f59e0b", "#22c55e"].map((c, i) => (
            <circle key={c} cx={6 + i * 11} cy={10 + (i % 2) * 12} r={6 - i} fill={c} opacity="0.65" className="motif-float" style={{ animationDelay: `${i * 0.3}s` }} />
          ))}
        </g>
      );
    case "christmas-tree":
      return (
        <g transform={`translate(${x} 2)`}>
          <path d="M14 0l2.5 6 6.5 1-4.7 4.5 1 6.5-5.3-3-5.3 3 1-6.5L5 7l6.5-1Z" fill={accent} className="motif-flicker" />
          <path d="M14 14l11 16H3Z" fill="#22c55e" opacity="0.9" />
          <circle cx="14" cy="24" r="3" fill="#ef4444" />
        </g>
      );
    case "fireworks":
      return (
        <g transform={`translate(${x} 4)`} stroke={accent} strokeWidth="3" strokeLinecap="round">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <line key={deg}
              x1={14 + 6 * Math.cos((deg * Math.PI) / 180)} y1={16 + 6 * Math.sin((deg * Math.PI) / 180)}
              x2={14 + 14 * Math.cos((deg * Math.PI) / 180)} y2={16 + 14 * Math.sin((deg * Math.PI) / 180)}
              className="motif-flicker" />
          ))}
          <circle cx="14" cy="16" r="3.5" fill={accent} stroke="none" />
        </g>
      );
    case "trishul":
      return (
        <g transform={`translate(${x} 2)`} stroke={accent} strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M14 10v26" />
          <path d="M4 8v12c0 7 4 10 10 10s10-3 10-10V8" />
          <path d="M14 0l4 9h-8Z" fill={accent} stroke="none" />
        </g>
      );
    case "sun-kite":
    case "sun-river":
      return (
        <g transform={`translate(${x} 4)`}>
          <circle cx="14" cy="14" r="10" fill={accent} className="motif-flicker" />
          {motif === "sun-kite"
            ? <path d="M30 2l7 9-7 9-7-9Z" fill={accent} opacity="0.7" />
            : <path d="M0 32q7-5 14 0t14 0" stroke={accent} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8" />}
        </g>
      );
    case "bow":
      return (
        <g transform={`translate(${x} 2)`} fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round">
          <path d="M10 2c12 10 12 26 0 36" />
          <path d="M10 2v36" strokeWidth="2" opacity="0.7" />
          <path d="M0 20h24M24 20l-6-4M24 20l-6 4" />
        </g>
      );
    default:
      /* rakhi / mace — gol aakriti + kirnein */
      return (
        <g transform={`translate(${x} 4)`}>
          <circle cx="14" cy="16" r="10" fill={accent} opacity="0.9" className="motif-float" />
          <circle cx="14" cy="16" r="4.5" fill="#fff7ed" opacity="0.95" />
          {[0, 90, 180, 270].map((deg) => (
            <circle key={deg} cx={14 + 15 * Math.cos((deg * Math.PI) / 180)} cy={16 + 15 * Math.sin((deg * Math.PI) / 180)} r="2.6" fill={accent} opacity="0.65" />
          ))}
        </g>
      );
  }
}

export default function FestivalStrip({ motif, accent }: { motif: MotifId; accent: string }) {
  /* Ek pattern 480px chauda (10 aakriti, har 48px par), do copy side
     by side. Track asal pixel mein 960px hai aur CSS use thik 480px
     sarakata hai — loop bina jhatke ke, phone chaudaai par patti
     hamesha bhari dikhti hai, khaali/kati nahi. */
  const slots = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  return (
    <div className="fest-strip" aria-hidden data-fest-strip={motif}>
      <svg className="fest-strip-track" viewBox="0 0 960 46" preserveAspectRatio="xMinYMid meet" focusable="false">
        {[0, 480].map((offset) => (
          <g key={offset} transform={`translate(${offset} 3)`}>
            {slots.map((i) => <Glyph key={i} motif={motif} accent={accent} x={10 + i * 48} />)}
          </g>
        ))}
      </svg>
    </div>
  );
}
