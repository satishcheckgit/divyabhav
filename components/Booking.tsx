"use client";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { inr } from "@/lib/data";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import { useStore } from "@/lib/store";
import { CloseGlyph } from "./Icons";

const SLOTS = ["सुबह 7:00", "सुबह 10:00", "दोपहर 12:00", "शाम 5:00", "शाम 7:00"];

export default function Booking() {
  const { bookingPuja: puja, closeBooking, addBooking, showToast } = useStore();
  const router = useRouter();
  const [name, setName] = useState("");
  const [gotra, setGotra] = useState("");
  const [date, setDate] = useState(() => new Date(Date.now() + 864e5).toISOString().slice(0, 10));
  const [slot, setSlot] = useState(SLOTS[1]);
  const [done, setDone] = useState(false);
  const close = useCallback(() => { setDone(false); closeBooking(); }, [closeBooking]);
  const { sheetRef, scrimRef, sheetDragProps } = useSheetDrag(close);
  if (!puja) return null;

  const confirm = () => {
    addBooking({
      id: `DB${Date.now().toString(36).toUpperCase()}`,
      pujaSlug: puja.slug, pujaName: puja.name, emoji: puja.emoji,
      date, time: slot, name: name.trim() || "भक्त", gotra: gotra.trim(),
      price: puja.price, createdAt: Date.now(),
    });
    setDone(true);
  };

  return (
    <>
      <div ref={scrimRef} className="scrim" onClick={close} />
      <section ref={sheetRef} {...sheetDragProps} className="sheet" role="dialog" aria-label={`${puja.name} बुकिंग`}>
        <div className="grabber" />
        <button className="sheet-close" onClick={close} aria-label="बंद करें"><CloseGlyph size={18} /></button>
        {done ? (
          <div style={{ textAlign: "center", padding: "8px 0 4px" }}>
            <div className="success-ico">🙏</div>
            <h2 style={{ fontSize: 21 }}>पूजा बुक हो गई!</h2>
            <p className="muted" style={{ marginTop: 8 }}>
              {puja.name} · {date} · {slot}<br />
              पंडित जी पूजा से पहले आपको लाइव वीडियो लिंक भेजेंगे।<br />
              <span className="small">(नमूना बुकिंग — असली भुगतान बाद में जुड़ेगा)</span>
            </p>
            <button className="btn btn-purple" style={{ marginTop: 20 }} onClick={() => { close(); router.push("/profile"); }}>
              मेरी बुकिंग देखें
            </button>
            <button className="btn" style={{ width: "100%", marginTop: 8 }} onClick={close}>ठीक है</button>
          </div>
        ) : (
          <>
            <div className="booking-head">
              <span className="thumb" style={{ background: puja.tint, width: 60, height: 60, fontSize: 32 }}>{puja.emoji}</span>
              <div>
                <h2 style={{ fontSize: 19 }}>{puja.name}</h2>
                <p className="muted small">★ {puja.rating} ({puja.bookings}) · {puja.duration} · लाइव वीडियो पर</p>
              </div>
            </div>
            <div className="field">
              <label htmlFor="bk-name">आपका नाम (संकल्प के लिए)</label>
              <input id="bk-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="जैसे — सत्य शर्मा" autoComplete="name" />
            </div>
            <div className="field">
              <label htmlFor="bk-gotra">गोत्र (वैकल्पिक)</label>
              <input id="bk-gotra" value={gotra} onChange={(e) => setGotra(e.target.value)} placeholder="जैसे — कश्यप" />
            </div>
            <div className="field">
              <label htmlFor="bk-date">पूजा की तारीख़</label>
              <input id="bk-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="field">
              <label>समय चुनें</label>
              <div className="slot-row">
                {SLOTS.map((s) => (
                  <button key={s} className={`slot${slot === s ? " active" : ""}`} onClick={() => setSlot(s)} aria-pressed={slot === s}>{s}</button>
                ))}
              </div>
            </div>
            <div className="bill">
              <div><span>पूजा शुल्क</span><span className="mrp">{inr(puja.mrp)}</span></div>
              <div><span>छूट</span><span className="good">− {inr(puja.mrp - puja.price)}</span></div>
              <div><span>प्रसाद डिलीवरी</span><span className="good">मुफ़्त</span></div>
              <div style={{ borderTop: "1px solid var(--line)", marginTop: 6, paddingTop: 8, fontWeight: 700, fontSize: 16 }}>
                <span>कुल</span><span>{inr(puja.price)}</span>
              </div>
            </div>
            <button className="btn btn-purple" style={{ marginTop: 18, minHeight: 56, fontSize: 17 }} onClick={confirm}>
              बुकिंग पक्की करें · {inr(puja.price)}
            </button>
            <p className="sample-note">यह नमूना बुकिंग है — अभी कोई भुगतान नहीं लिया जाएगा।</p>
          </>
        )}
      </section>
    </>
  );
}
