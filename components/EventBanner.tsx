"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { HomeEventTheme } from "@/lib/home-events";
import { heroAltFor, heroImageFor, heroVideoFor } from "@/lib/daily-theme";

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
  const [videoFailed, setVideoFailed] = useState(false);
  const [leftFailed, setLeftFailed] = useState(false);
  const src = event ? heroImageFor(event) : "";
  const videoSrc = event ? heroVideoFor(event) : null;
  useEffect(() => { setImgFailed(false); setVideoFailed(false); setLeftFailed(false); }, [src, videoSrc, event?.leftArt?.src]);
  if (!event) return null;
  const emoji = DEITY_EMOJI[event.deity ?? ""] ?? "🛕";

  const isBanner = event.heroLayout === "banner";
  const inner = isBanner ? (
    <>
      <span className="event-hero-text event-hero-banner-text">
        <b>{event.title}</b>
        {event.dateLabel && <span className="event-hero-date">{event.dateLabel}</span>}
        <span className="event-hero-line">{event.greetingLine}</span>
      </span>
      {!imgFailed && (
        <span key={src} className="event-hero-banner-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={heroAltFor(event)}
            className="event-hero-banner-img"
            decoding="async"
            onError={() => setImgFailed(true)}
          />
        </span>
      )}
    </>
  ) : (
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
      <span key={videoSrc || src} className="event-hero-media" aria-hidden={(imgFailed && (!videoSrc || videoFailed)) || undefined}>
        {videoSrc && !videoFailed ? (
          <video
            className="event-hero-img"
            src={videoSrc}
            poster={src}
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            aria-label={heroAltFor(event)}
            onError={() => setVideoFailed(true)}
          />
        ) : !imgFailed ? (
          /\.gif(\?|$)/i.test(src) || /^https?:\/\//i.test(src) ? (
            /* Animated GIF / external hero media — native <img> preserves
               full frame animation and avoids next/image domain blocks. */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={heroAltFor(event)}
              className="event-hero-img"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : (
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
          )
        ) : (
          <span className="event-hero-motif">{emoji}</span>
        )}
      </span>
    </>
  );

  const className = `event-banner event-hero${isBanner ? " event-hero--banner" : ""}${event.leftArt && !leftFailed ? " has-left-art" : ""}`;
  return event.href ? (
    <Link href={event.href} className={className} aria-label={`${event.title} — पंचांग देखें`} data-hero-deity={event.deity ?? event.id}>
      {inner}
    </Link>
  ) : (
    <div className={className} data-hero-deity={event.deity ?? event.id}>{inner}</div>
  );
}
