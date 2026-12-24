"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

/**
 * Bhaari overlay (player, booking, city picker, login/push prompt)
 * pehle paint aur pehle tap ke raaste mein nahi aane chahiye —
 * Home se pehla bottom-tab click inhi ki hydration se atakta tha.
 * Ye idle samay mein load hote hain; lekin user pehle hi kuch
 * khol de (ghanti ke baad aarti, sheher, booking) toh turant
 * mount ho jaate hain, kyunki khulne ki haalat store mein rehti
 * hai — koi tap gum nahi hota. Dikhne mein kuch nahi badalta:
 * ye sab band haalat mein kuch render hi nahi karte the.
 */
const Player = dynamic(() => import("./Player"), { ssr: false });
const Booking = dynamic(() => import("./Booking"), { ssr: false });
const CityPicker = dynamic(() => import("./CityPicker"), { ssr: false });
const LoginPrompt = dynamic(() => import("./LoginPrompt"), { ssr: false });
const PushPrompt = dynamic(() => import("./PushPrompt"), { ssr: false });

export default function LazyOverlays() {
  const [idle, setIdle] = useState(false);
  // User ne kuch khola ho toh idle ka intezaar bilkul nahi.
  const neededNow = useStore(
    (s) => s.playerOpen || s.playing || !!s.bookingPuja || s.cityPickerOpen,
  );

  useEffect(() => {
    if (idle) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ric = window.requestIdleCallback?.bind(window);
    const id = ric
      ? ric(() => setIdle(true), { timeout: 2500 })
      : undefined;
    if (!ric) timer = setTimeout(() => setIdle(true), 1200);
    return () => {
      if (id !== undefined) window.cancelIdleCallback?.(id);
      if (timer) clearTimeout(timer);
    };
  }, [idle]);

  if (!idle && !neededNow) return null;
  return (
    <>
      <Player />
      <Booking />
      <CityPicker />
      {idle && <LoginPrompt />}
      {idle && <PushPrompt />}
    </>
  );
}
