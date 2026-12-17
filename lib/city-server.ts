// Server par user ka default city cookie se padho (na ho toh Delhi).
import { cookies } from "next/headers";
import { CITY_COOKIE, parseCityCookie, type City } from "./city";

export async function getDefaultCity(): Promise<City> {
  const jar = await cookies();
  return parseCityCookie(jar.get(CITY_COOKIE)?.value);
}
