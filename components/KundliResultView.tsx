"use client";
// Kundli result dikhawa — ek hi jagah: form ke neeche bhi,
// saved/mukhya kundli kholne par bhi (bina dobara ganana/API).
import type { KundliResult } from "@/lib/kundli-map";
import NorthKundliChart from "./NorthKundliChart";

export default function KundliResultView({
  result,
  name,
  placeLabel,
}: {
  result: KundliResult;
  name: string;
  placeLabel: string;
}) {
  return (
    <>
      <NorthKundliChart result={result} name={name} placeLabel={placeLabel} />
      {result.source === "astroserv" ? (
        <div className="card list-card" style={{ marginTop: 12 }}>
          <div className="list-row"><b>लग्न</b><span className="end">{result.lagna}</span></div>
          {result.moonSign && <div className="list-row"><b>चंद्र राशि</b><span className="end">{result.moonSign}</span></div>}
          {result.sunSign && <div className="list-row"><b>सूर्य राशि</b><span className="end">{result.sunSign}</span></div>}
          {result.nakshatra && <div className="list-row"><b>जन्म नक्षत्र</b><span className="end">{result.nakshatra}</span></div>}
          {result.currentDasha && (
            <div className="list-row"><b>वर्तमान महादशा</b>
              <span className="end">{result.currentDasha.lord} · {result.currentDasha.endDate} तक</span></div>
          )}
          {result.mangalDosha && <div className="list-row"><b>मंगल दोष</b><span className="end">{result.mangalDosha}</span></div>}
        </div>
      ) : (
        <p className="sample-note">{result.notice || "यह नमूना कुंडली है।"}</p>
      )}
    </>
  );
}
