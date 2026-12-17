import Link from "next/link";
import AppBar from "@/components/AppBar";
import { PlayTrackButton } from "@/components/PlayButton";
import { SITE, TRACKS, type Track } from "@/lib/data";
import { jsonLd } from "@/lib/seo";

export default function TrackPage({ track }: { track: Track }) {
  const kindHi = track.kind === "aarti" ? "आरती" : "भजन";
  const others = TRACKS.filter((t) => t.slug !== track.slug);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
        "@type": "MusicRecording", name: track.title, inLanguage: "hi-IN",
        duration: `PT${track.durationSec}S`, url: `${SITE.url}/${track.kind}/${track.slug}`,
        byArtist: { "@type": "MusicGroup", name: track.subtitle },
      })} />
      <AppBar title={track.title} fallbackHref="/" />
      <p className="crumb"><Link href="/">होम</Link> › {kindHi} › {track.title}</p>
      <article className="article">
        <div className="player-art" style={{ background: track.tint, height: 150, marginBottom: 16 }}>
          {track.live && <span className="live-badge">LIVE · लाइव</span>}
          <span aria-hidden>{track.emoji}</span>
        </div>
        <h1>{track.title} — {kindHi} के बोल</h1>
        <p className="muted">{track.temple} · {track.subtitle}</p>
        <p>{track.meaning}</p>
        <div style={{ marginTop: 18 }}>
          <PlayTrackButton slug={track.slug} label={`${kindHi} सुनें (बोल के साथ)`} />
        </div>
        <h2>{track.title} के बोल</h2>
        <div className="lyrics-full">
          {track.lyrics.map((l, i) => <p key={i} style={{ marginTop: i ? 6 : 0 }}>{l.text}</p>)}
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          यह नमूना रिकॉर्डिंग है — बोल उत्पन्न आवाज़ में गाए गए हैं, साथ हल्का तानपुरा है।
        </p>
        <h2>और आरती-भजन सुनें</h2>
        <div className="card bhajan-list" style={{ margin: 0 }}>
          {others.map((t) => (
            <Link key={t.slug} href={`/${t.kind}/${t.slug}`} className="bhajan-row">
              <span className="thumb" style={{ background: t.tint }} aria-hidden>{t.emoji}</span>
              <span>
                <span className="t" style={{ display: "block" }}>{t.title}</span>
                <span className="s">{t.subtitle}</span>
              </span>
              <span className="play-btn" aria-hidden>▶</span>
            </Link>
          ))}
        </div>
      </article>
    </>
  );
}
