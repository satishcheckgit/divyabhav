"use client";
// North Indian (diamond) janm kundli chart — inline SVG.
// Design system se milta hua: naram peela lagna ghar, baingani kendra
// ghar, safed/cream baaki, gol kone, Noto Sans Devanagari Hindi. Koi sajawat nahi.
import { useId } from "react";
import type { KundliResult } from "@/lib/kundli-map";
import { grahaLines, layoutNorthChart } from "@/lib/north-chart";

export default function NorthKundliChart({
  result,
  name,
  placeLabel,
}: {
  result: KundliResult;
  name: string;
  placeLabel: string;
}) {
  const clipId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const cells = layoutNorthChart(result);
  if (cells.length !== 12) return null;

  const summary = cells
    .filter((c) => c.grahas.length > 0)
    .map((c) => `${c.houseNumber}वें भाव (${c.signName}) में ${c.grahas.join(", ")}`)
    .join("; ");
  const ariaLabel = `उत्तर भारतीय शैली जन्म कुंडली चार्ट। लग्न ${result.lagna}। ${summary}`;

  return (
    <figure className="north-chart-wrap">
      <figcaption className="north-chart-caption">
        🪔 {name} <span className="small muted">· {placeLabel}</span>
      </figcaption>
      <svg
        className="north-chart"
        viewBox="0 0 400 400"
        role="img"
        aria-label={ariaLabel}
      >
        <title>{ariaLabel}</title>
        <defs>
          <clipPath id={clipId}>
            <rect x="1" y="1" width="398" height="398" rx="18" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          {cells.map((cell) => {
            const kendra = [1, 4, 7, 10].includes(cell.houseNumber);
            const { lines, fontSize } = grahaLines(cell.grahas);
            const lineHeight = fontSize * 1.25;
            const startY = cell.labelAnchor.y - ((lines.length - 1) * lineHeight) / 2;
            return (
              <g key={cell.houseNumber}>
                <polygon
                  points={cell.points}
                  className={
                    cell.isLagna
                      ? "nc-house nc-lagna"
                      : kendra
                        ? "nc-house nc-kendra"
                        : "nc-house"
                  }
                />
                <text
                  x={cell.numberAnchor.x}
                  y={cell.numberAnchor.y}
                  className="nc-rashi-number"
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {cell.rashiNumber}
                </text>
                {lines.map((line, i) => (
                  <text
                    key={i}
                    x={cell.labelAnchor.x}
                    y={startY + i * lineHeight}
                    className={line.includes("लग्न") ? "nc-graha nc-graha-lagna" : "nc-graha"}
                    style={{ fontSize }}
                    textAnchor="middle"
                    dominantBaseline="central"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </g>
        <rect x="1" y="1" width="398" height="398" rx="18" className="nc-frame" />
      </svg>
    </figure>
  );
}
