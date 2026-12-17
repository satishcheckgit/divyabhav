// Home category tabs — Blinkit/Zepto jaisa in-place switching, bina reload.
// Naya tab jodna ho toh bas yahan ek entry badhao: id, Hindi label, emoji,
// aur kaun se sections dikhenge. Home.tsx apne aap use utha lega.
export type HomeSectionId = "banner" | "panchang" | "panchang-full" | "kundli" | "aarti" | "rashifal" | "jaap" | "puja";

export type HomeCategory = {
  id: string;
  label: string;
  emoji: string;
  sections: HomeSectionId[];
};

export const HOME_CATEGORIES: HomeCategory[] = [
  { id: "sabhi", label: "सभी", emoji: "🙏", sections: ["banner", "panchang", "aarti", "rashifal", "jaap", "puja"] },
  { id: "puja", label: "पूजा", emoji: "🪔", sections: ["banner", "puja"] },
  { id: "kundli", label: "कुंडली", emoji: "🔮", sections: ["kundli", "rashifal"] },
  { id: "panchang", label: "पंचांग", emoji: "🌙", sections: ["panchang-full"] },
  { id: "jaap", label: "जाप", emoji: "📿", sections: ["jaap", "aarti"] },
  { id: "aarti", label: "आरती", emoji: "🎵", sections: ["banner", "aarti"] },
];

export const DEFAULT_HOME_CATEGORY = HOME_CATEGORIES[0];

export function homeCategoryById(id: string | null | undefined): HomeCategory {
  return HOME_CATEGORIES.find((c) => c.id === id) ?? DEFAULT_HOME_CATEGORY;
}
