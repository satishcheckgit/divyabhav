"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { TRACKS, fmtTime } from "@/lib/data";
import { useSheetDrag } from "@/lib/use-sheet-drag";
import { useStore } from "@/lib/store";
import { CloseGlyph, NextGlyph, PauseGlyph, PlayGlyph, PrevGlyph } from "./Icons";

export default function Player() {
  const { trackIndex, playing, playerOpen, muted, setPlaying, setPlayerOpen, next, prev, toggleMute, jaap, incJaap, ringBell } = useStore();
  const closePlayer = useCallback(() => setPlayerOpen(false), [setPlayerOpen]);
  const { sheetRef, scrimRef, sheetDragProps } = useSheetDrag(closePlayer);
  const track = TRACKS[trackIndex];
  const audioRef = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(track.durationSec);
  const startedRef = useRef(false);
  const midJoinRef = useRef(false);

  // track change → load + play (live track joins mid-way, loops)
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.src = track.audio;
    a.loop = !!track.live;
    midJoinRef.current = !!track.live;
    setTime(0);
    setDuration(track.durationSec);
    if (playing) {
      const start = () => {
        if (track.live && a.duration) a.currentTime = a.duration * 0.45;
        a.play().catch(() => setPlaying(false));
      };
      if (a.readyState >= 1) start();
      else a.addEventListener("loadedmetadata", start, { once: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIndex]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) a.play().catch(() => setPlaying(false));
    else a.pause();
  }, [playing, setPlaying]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  const frac = duration ? time / duration : 0;
  const activeLine = track.lyrics.findIndex((l) => frac >= l.start && frac < l.end);

  return (
    <>
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || track.durationSec);
          if (midJoinRef.current && e.currentTarget.duration) {
            e.currentTarget.currentTime = e.currentTarget.duration * 0.45;
            midJoinRef.current = false;
          }
        }}
        onEnded={() => { if (!track.live) next(); }}
        onPlay={() => { startedRef.current = true; }}
      />
      {!playerOpen && (playing || startedRef.current) && (
        <div className="mini" role="region" aria-label="मिनी प्लेयर">
          <button onClick={() => setPlayerOpen(true)} aria-label="प्लेयर खोलें" style={{ width: "auto", flex: 1, justifyContent: "flex-start", gap: 12, display: "flex", alignItems: "center", minWidth: 0 }}>
            <span className="thumb" style={{ background: track.tint }}>{track.emoji}</span>
            <span style={{ minWidth: 0, textAlign: "left" }}>
              <span className="t" style={{ display: "block" }}>{track.live ? "LIVE · " : ""}{track.title}</span>
              <span className="small" style={{ opacity: 0.75 }}>{track.subtitle}</span>
            </span>
          </button>
          <button onClick={() => setPlaying(!playing)} aria-label={playing ? "रोकें" : "चलाएँ"}>{playing ? <PauseGlyph size={18} /> : <PlayGlyph size={18} />}</button>
          <button onClick={() => { setPlaying(false); startedRef.current = false; setTime(0); }} aria-label="बंद करें"><CloseGlyph size={16} /></button>
          <div className="mini-progress"><i style={{ transform: `scaleX(${frac})` }} /></div>
        </div>
      )}

      {playerOpen && (
        <>
          <div ref={scrimRef} className="scrim" onClick={closePlayer} />
          <section ref={sheetRef} {...sheetDragProps} className="sheet" role="dialog" aria-label={`${track.title} प्लेयर`}>
            <div className="grabber" />
            <button className="sheet-close" onClick={closePlayer} aria-label="प्लेयर बंद करें"><CloseGlyph size={18} /></button>
            <div className="player-art" style={{ background: track.tint }}>
              {track.live && <span className="live-badge">LIVE · लाइव</span>}
              <span aria-hidden>{track.emoji}</span>
              {playing && <span className="eq" aria-hidden><i /><i /><i /><i /></span>}
            </div>
            <h2 className="player-title">{track.live ? "मध्याह्न आरती · " : ""}{track.title}</h2>
            <p className="muted">{track.temple}{track.live ? " · अभी चल रही है" : ` · ${track.subtitle}`}</p>

            <div className="seek-row">
              <span>{fmtTime(time)}</span>
              <div className="seek-track">
                <div className="seek-rail" aria-hidden="true">
                  <div className="seek-fill" style={{ transform: `scaleX(${frac})` }} />
                </div>
                <div className="seek-knob" aria-hidden="true" style={{ left: `${frac * 100}%` }} />
                <input
                  type="range" min={0} max={duration || 0} step={0.1} value={time}
                  aria-label="गाना आगे-पीछे करें"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (audioRef.current) audioRef.current.currentTime = v;
                    setTime(v);
                  }}
                />
              </div>
              <span>{fmtTime(duration)}</span>
            </div>

            <div className="controls">
              <button className="ctrl-btn" onClick={prev} aria-label="पिछला भजन"><PrevGlyph size={20} /></button>
              <button className="ctrl-btn ctrl-main" onClick={() => setPlaying(!playing)} aria-label={playing ? "रोकें" : "चलाएँ"}>
                {playing ? <PauseGlyph size={26} /> : <PlayGlyph size={26} />}
              </button>
              <button className="ctrl-btn" onClick={next} aria-label="अगला भजन"><NextGlyph size={20} /></button>
            </div>

            <div className="player-actions">
              <button onClick={ringBell}>🔔 घंटी</button>
              <button onClick={incJaap}>📿 जाप {jaap}/108</button>
              <button onClick={toggleMute}>{muted ? "🔇 ध्वनि बंद" : "🔊 ध्वनि चालू"}</button>
            </div>

            <div className="lyrics" aria-label="बोल">
              {track.lyrics.map((l, i) => {
                const p = i === activeLine ? Math.min(1, Math.max(0, (frac - l.start) / (l.end - l.start))) : i < activeLine ? 1 : 0;
                return (
                  <p key={i} className={`lyric-line${i === activeLine ? " active" : ""}`}>
                    <span className="fill" style={{ transform: `scaleX(${p})` }} />
                    <span>{l.text}</span>
                  </p>
                );
              })}
            </div>
            <p className="sample-note">नमूना {track.live ? "लाइव आरती" : "भजन"} — बोल उत्पन्न आवाज़ में गाए गए हैं, साथ हल्का तानपुरा है।</p>
          </section>
        </>
      )}
    </>
  );
}
