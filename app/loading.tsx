// Home (/) loading skeleton — matches Home rhythm without AppBar, zero layout shift.
export default function Loading() {
  return (
    <div className="skel-wrap" role="status" aria-busy="true" aria-label="होम खुल रहा है">
      <div className="skel skel-hero" />
      <div className="skel skel-row" />
      <div className="skel skel-card" />
      <div className="skel skel-card" />
    </div>
  );
}
