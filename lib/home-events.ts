// Home header ke neeche tyohar/event banner ka config.
// Navratri, Dussehra jaise avsaron par yahan ek entry jodo — tareekh
// range ke andar banner apne aap dikhega, bahar apne aap gayab.
// Tasveer public/ mein rakho, e.g. public/events/navratri.jpg

export type HomeEvent = {
  id: string;
  title: string;
  subtitle?: string;
  /** public/ ke andar ka path, e.g. "/events/navratri.jpg" */
  image: string;
  imageAlt: string;
  /** YYYY-MM-DD, dono din shaamil */
  startDate: string;
  endDate: string;
  /** Tap karne par kahan jaye (optional) */
  href?: string;
};

export const HOME_EVENTS: HomeEvent[] = [
  // Udaaharan — tyohar aane par comment hata ke tareekh/tasveer bhar do:
  // {
  //   id: "navratri-2027",
  //   title: "शारदीय नवरात्रि",
  //   subtitle: "माँ दुर्गा की नौ रातें · घटस्थापना मुहूर्त देखें",
  //   image: "/events/navratri.jpg",
  //   imageAlt: "माँ दुर्गा की आरती",
  //   startDate: "2027-10-01",
  //   endDate: "2027-10-09",
  //   href: "/panchang",
  // },
];

/** Aaj (IST YYYY-MM-DD) chal raha pehla event, warna null — koi gap nahi. */
export function activeEvent(
  events: HomeEvent[] = HOME_EVENTS,
  todayIso: string,
): HomeEvent | null {
  return events.find((e) => e.startDate <= todayIso && todayIso <= e.endDate) ?? null;
}
