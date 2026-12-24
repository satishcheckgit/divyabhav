"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { HomeEventTheme } from "@/lib/home-events";
import { heroAltFor, heroImageFor } from "@/lib/daily-theme";

/**
 * Tyohar hero — Shri Mandir style: baayein bada Hindi title,
 * tareekh aur greeting line; dahine bhagwan ji ki tasveer jo
 * theme rang mein ghuli hui hai. Tasveer file abhi na ho (404)
 * toh tooti image nahi dikhti — sajawati motif wala hissa aa
 * jata hai. Aam din kuch render nahi hota, gap bhi nahi banta.
 */
const DEITY_EMOJI: Record<string, string> = {
  vishnu: "🪷", shiv: "🔱", ganesh: "🐘", durga: "🌺", lakshmi: "🪔",
  krishna: "🪈", ram: "🏹", hanuman: "🚩", surya: "☀️",
  saraswati: "🪷", chandra: "🌙", kartikeya: "🦚",
  "generic-vrat": "🛕", christmas: "🎄", "naya-saal": "🎆",
};

export default function EventBanner({ event }: { event: HomeEventTheme | null }) {
  const [imgFailed, setImgFailed] = useState(false);
  const [leftFailed, setLeftFailed] = useState(false);
  const src = event ? heroImageFor(event) : "";
  useEffect(() => { setImgFailed(false); setLeftFailed(false); }, [src, event?.leftArt?.src]);
  if (!event) return null;
  const emoji = DEITY_EMOJI[event.deity ?? ""] ?? "🛕";

  const inner = (
    <>
      <span className="event-hero-text">
        <b>{event.title}</b>
        {event.dateLabel && <span className="event-hero-date">{event.dateLabel}</span>}
        <span className="event-hero-line">{event.greetingLine}</span>
      </span>
      {event.leftArt && !leftFailed && (
        /* Baayein saathi aakriti (Santa) — dead space bhare, text
           se takraye nahi; file na ho toh chup-chaap gayab */
        <Image
          src={event.leftArt.src}
          alt=""
          aria-hidden
          className="event-hero-left-art"
          width={605}
          height={800}
          sizes="96px"
          decoding="async"
          onError={() => setLeftFailed(true)}
        />
      )}
      <span key={src} className="event-hero-media" aria-hidden={imgFailed || undefined}>
        {!imgFailed ? (
          /* next/image: asal file 800x1000 hai par dikhti ~360px
             chaudi jagah mein hai — phone ke size ki halki copy
             aati hai, dikhne mein bilkul waisi hi (class wahi,
             CSS size wahi). priority = sirf hero preload, baaki
             tasveerein lazy. 404 par motif fallback waisa hi. */
          <Image
            src={src}
            alt={heroAltFor(event)}
            className="event-hero-img"
            width={800}
            height={1000}
            sizes="(max-width: 480px) 75vw, 360px"
            priority
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <span className="event-hero-motif">{emoji}</span>
        )}
      </span>
    </>
  );

  const className = `event-banner event-hero${event.leftArt && !leftFailed ? " has-left-art" : ""}`;
  return event.href ? (
    <Link href={event.href} className={className} aria-label={`${event.title} — पंचांग देखें`} data-hero-deity={event.deity ?? event.id}>
      {inner}
    </Link>
  ) : (
    <div className={className} data-hero-deity={event.deity ?? event.id}>{inner}</div>
  );
}
