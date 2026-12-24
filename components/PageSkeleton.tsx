import AppBar from "@/components/AppBar";

/**
 * Page khulne tak ka halka dhacha (skeleton) — tab dabate hi turant
 * dikhta hai, data peeche se bharta hai. Asli layout jaisi hi unchai/
 * chaudi taaki content aane par kuch hile nahi (no layout shift).
 * Sirf sajawat hai, screen-reader ke liye aria-busy sanket ke saath.
 */
export default function PageSkeleton({
  title,
  variant = "cards",
}: {
  title: string;
  variant?: "cards" | "profile" | "form" | "grid";
}) {
  return (
    <>
      <AppBar title={title} fallbackHref="/" />
      <div className="skel-wrap" role="status" aria-busy="true" aria-label={`${title} खुल रहा है`}>
        {variant === "profile" && (
          <>
            <div className="skel skel-hero" />
            <div className="skel skel-card" />
            <div className="skel skel-row" />
            <div className="skel skel-card" />
          </>
        )}
        {variant === "form" && (
          <>
            <div className="skel skel-title" />
            <div className="skel skel-form" />
            <div className="skel skel-chips" />
            <div className="skel skel-card" />
          </>
        )}
        {variant === "grid" && (
          <>
            <div className="skel skel-title" />
            <div className="skel-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="skel skel-tile" />
              ))}
            </div>
            <div className="skel skel-card" />
          </>
        )}
        {variant === "cards" && (
          <>
            <div className="skel skel-title" />
            <div className="skel skel-hero" />
            <div className="skel skel-card" />
            <div className="skel skel-card" />
            <div className="skel skel-row" />
          </>
        )}
      </div>
    </>
  );
}
