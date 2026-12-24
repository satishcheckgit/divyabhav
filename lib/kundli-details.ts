// ─────────────────────────────────────────────────────────────
// Kundli vivaran: नामाक्षर / पाया aur गण · नाड़ी · वर्ण.
// Ye sab janm nakshatra + pada + chandra rashi se tay hote hain
// (avakahada chakra ki paramparik talika), isliye backend ko
// dobara bulana nahi padta — save kundli par bhi yahi se banta hai.
// Paya: nakshatra-vidhi (panchangon mein prachalit samuh) —
//   sona: Revati/Ashwini/Bharani, loha: Krittika/Rohini/Mrigashira,
//   chandi: Ardra..Anuradha, tamba: Jyeshtha..Uttara Bhadrapada.
// Shravana namakshar Hindi panchang parampara: खी खू खे खो.
// Unknown nakshatra par null — jhootha vivaran kabhi nahi dikhana.
// ─────────────────────────────────────────────────────────────

export interface KundliDetails {
  namakshar: string | null; // pada na mile toh null
  paya: string;
  gana: string;
  nadi: string;
  varna: string | null; // chandra rashi/pada dono na mile toh null
}

interface NakshatraRow {
  hi: string[]; // Hindi naam ke roop (bina space)
  en: string[]; // English naam ke roop (bina space, chhote akshar)
  akshar: [string, string, string, string];
  gana: "देव" | "मनुष्य" | "राक्षस";
  nadi: "आदि" | "मध्य" | "अंत्य";
  paya: "सोना" | "चाँदी" | "ताँबा" | "लोहा";
}

// Kram: Ashwini se Revati tak 27.
const NAKSHATRA: NakshatraRow[] = [
  { hi: ["अश्विनी"], en: ["ashwini", "aswini"], akshar: ["चु", "चे", "चो", "ला"], gana: "देव", nadi: "आदि", paya: "सोना" },
  { hi: ["भरणी"], en: ["bharani"], akshar: ["ली", "लू", "ले", "लो"], gana: "मनुष्य", nadi: "मध्य", paya: "सोना" },
  { hi: ["कृत्तिका", "कृतिका"], en: ["krittika", "kritika", "krithika"], akshar: ["अ", "ई", "उ", "ए"], gana: "राक्षस", nadi: "अंत्य", paya: "लोहा" },
  { hi: ["रोहिणी"], en: ["rohini"], akshar: ["ओ", "वा", "वी", "वू"], gana: "मनुष्य", nadi: "अंत्य", paya: "लोहा" },
  { hi: ["मृगशिरा", "मृगशीर्ष", "मृगशिर"], en: ["mrigashira", "mrigasira", "mrigashirsha", "mrigashir"], akshar: ["वे", "वो", "का", "की"], gana: "देव", nadi: "मध्य", paya: "लोहा" },
  { hi: ["आर्द्रा", "आर्दा"], en: ["ardra", "aardra", "arudra"], akshar: ["कू", "घ", "ङ", "छ"], gana: "मनुष्य", nadi: "आदि", paya: "चाँदी" },
  { hi: ["पुनर्वसु"], en: ["punarvasu"], akshar: ["के", "को", "हा", "ही"], gana: "देव", nadi: "आदि", paya: "चाँदी" },
  { hi: ["पुष्य"], en: ["pushya", "pushyami", "poosam"], akshar: ["हू", "हे", "हो", "डा"], gana: "देव", nadi: "मध्य", paya: "चाँदी" },
  { hi: ["आश्लेषा", "अश्लेषा"], en: ["ashlesha", "aslesha", "ayilyam"], akshar: ["डी", "डू", "डे", "डो"], gana: "राक्षस", nadi: "अंत्य", paya: "चाँदी" },
  { hi: ["मघा", "मघ"], en: ["magha", "makha"], akshar: ["मा", "मी", "मू", "मे"], gana: "राक्षस", nadi: "अंत्य", paya: "चाँदी" },
  { hi: ["पूर्वाफाल्गुनी", "पूर्वफाल्गुनी", "पूर्वाफाल्गुनी"], en: ["purvaphalguni", "poorvaphalguni", "purvafalguni", "pubba"], akshar: ["मो", "टा", "टी", "टू"], gana: "मनुष्य", nadi: "मध्य", paya: "चाँदी" },
  { hi: ["उत्तराफाल्गुनी", "उत्तरफाल्गुनी", "उत्तराफाल्गुनी"], en: ["uttaraphalguni", "utharaphalguni", "uttarafalguni"], akshar: ["टे", "टो", "पा", "पी"], gana: "मनुष्य", nadi: "आदि", paya: "चाँदी" },
  { hi: ["हस्त"], en: ["hasta", "hastham"], akshar: ["पू", "ष", "ण", "ठ"], gana: "देव", nadi: "आदि", paya: "चाँदी" },
  { hi: ["चित्रा"], en: ["chitra", "chithira"], akshar: ["पे", "पो", "रा", "री"], gana: "राक्षस", nadi: "मध्य", paya: "चाँदी" },
  { hi: ["स्वाती", "स्वाति"], en: ["swati", "svati", "swathi"], akshar: ["रू", "रे", "रो", "ता"], gana: "देव", nadi: "अंत्य", paya: "चाँदी" },
  { hi: ["विशाखा"], en: ["vishakha", "visakha", "vishakam"], akshar: ["ती", "तू", "ते", "तो"], gana: "राक्षस", nadi: "अंत्य", paya: "चाँदी" },
  { hi: ["अनुराधा"], en: ["anuradha", "anusham"], akshar: ["ना", "नी", "नू", "ने"], gana: "देव", nadi: "मध्य", paya: "चाँदी" },
  { hi: ["ज्येष्ठा"], en: ["jyeshtha", "jyeshta", "kettai"], akshar: ["नो", "या", "यी", "यू"], gana: "राक्षस", nadi: "आदि", paya: "ताँबा" },
  { hi: ["मूल", "मूला"], en: ["mula", "moola", "mulam"], akshar: ["ये", "यो", "भा", "भी"], gana: "राक्षस", nadi: "आदि", paya: "ताँबा" },
  { hi: ["पूर्वाषाढ़ा", "पूर्वाषाढा", "पूर्वाषाढ"], en: ["purvaashadha", "poorvaashadha", "purvashadha", "puradam"], akshar: ["भू", "धा", "फा", "ढा"], gana: "मनुष्य", nadi: "मध्य", paya: "ताँबा" },
  { hi: ["उत्तराषाढ़ा", "उत्तराषाढा", "उत्तराषाढ"], en: ["uttaraashadha", "utharaashadha", "uttarashadha"], akshar: ["भे", "भो", "जा", "जी"], gana: "मनुष्य", nadi: "अंत्य", paya: "ताँबा" },
  { hi: ["श्रवण"], en: ["shravana", "sravana", "shravan", "thiruvonam"], akshar: ["खी", "खू", "खे", "खो"], gana: "देव", nadi: "अंत्य", paya: "ताँबा" },
  { hi: ["धनिष्ठा", "धनिष्ष्ठा"], en: ["dhanishta", "dhanishtha", "dhanishtam", "avittam"], akshar: ["गा", "गी", "गू", "गे"], gana: "राक्षस", nadi: "मध्य", paya: "ताँबा" },
  { hi: ["शतभिषा", "शतभिषज", "शततारका"], en: ["shatabhisha", "satabhisha", "shatabhisham", "chathayam"], akshar: ["गो", "सा", "सी", "सू"], gana: "राक्षस", nadi: "आदि", paya: "ताँबा" },
  { hi: ["पूर्वाभाद्रपद", "पूर्वभाद्रपद", "पूर्वाभाद्रपदा"], en: ["purvabhadrapada", "poorvabhadrapada", "purvabhadra"], akshar: ["से", "सो", "दा", "दी"], gana: "मनुष्य", nadi: "आदि", paya: "ताँबा" },
  { hi: ["उत्तराभाद्रपद", "उत्तरभाद्रपद", "उत्तराभाद्रपदा"], en: ["uttarabhadrapada", "utharabhadrapada", "uttarabhadra"], akshar: ["दू", "थ", "झ", "ञ"], gana: "मनुष्य", nadi: "मध्य", paya: "ताँबा" },
  { hi: ["रेवती"], en: ["revati", "revathi"], akshar: ["दे", "दो", "चा", "ची"], gana: "देव", nadi: "अंत्य", paya: "सोना" },
];

// Chandra rashi → varna (tatva ke hisaab se paramparik).
const RASHI_VARNA: Array<{ hi: string[]; en: string[]; varna: string }> = [
  { hi: ["मेष"], en: ["aries", "mesha", "mesham"], varna: "क्षत्रिय" },
  { hi: ["वृषभ", "वृष"], en: ["taurus", "vrishabha", "vrishabham", "rishabha"], varna: "वैश्य" },
  { hi: ["मिथुन"], en: ["gemini", "mithuna", "mithunam"], varna: "शूद्र" },
  { hi: ["कर्क"], en: ["cancer", "karka", "karkataka", "kadakam"], varna: "ब्राह्मण" },
  { hi: ["सिंह"], en: ["leo", "simha", "simmam"], varna: "क्षत्रिय" },
  { hi: ["कन्या"], en: ["virgo", "kanya", "kanni"], varna: "वैश्य" },
  { hi: ["तुला"], en: ["libra", "tula", "thula", "thulam"], varna: "शूद्र" },
  { hi: ["वृश्चिक"], en: ["scorpio", "vrishchika", "vrischika"], varna: "ब्राह्मण" },
  { hi: ["धनु"], en: ["sagittarius", "dhanu", "dhanus"], varna: "क्षत्रिय" },
  { hi: ["मकर"], en: ["capricorn", "makara", "makaram"], varna: "वैश्य" },
  { hi: ["कुंभ", "कुम्भ"], en: ["aquarius", "kumbha", "kumbham"], varna: "शूद्र" },
  { hi: ["मीन"], en: ["pisces", "meena", "meenam"], varna: "ब्राह्मण" },
];

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

/** Naam ko milaane layak banao: space/nukta hatao, English chhota karo. */
function squash(s: string): string {
  return s
    .normalize("NFC")
    .replace(/़/g, "") // nukta: आषाढ़ा = आषाढा
    .replace(/[\s\-_·.,()]/g, "")
    .toLowerCase();
}

/** "मृगशिरा · पाद 1" / "Mrigashira Pada-2" / "रोहिणी चरण ३" se pada 1-4. */
export function parsePada(nakshatraText: string): number | null {
  const ascii = nakshatraText.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
  const m = ascii.match(/(?:पाद|चरण|pada|charan|quarter)\s*[-:]?\s*([1-4])/i);
  if (m) return Number(m[1]);
  const tail = ascii.trim().match(/[-·]\s*([1-4])\s*$/);
  return tail ? Number(tail[1]) : null;
}

function findNakshatra(nakshatraText: string): { row: NakshatraRow; index: number } | null {
  const namePart = squash(nakshatraText.split(/[·\-|]/)[0]);
  if (!namePart) return null;
  // Pada wala hissa naam se chipka ho toh hatao ("mrigashirapada1").
  const cleaned = namePart.replace(/(पाद|चरण|pada|charan)[1-4]?$/, "");
  for (let i = 0; i < NAKSHATRA.length; i++) {
    const row = NAKSHATRA[i];
    if (row.hi.some((h) => squash(h) === cleaned) || row.en.includes(cleaned)) {
      return { row, index: i };
    }
  }
  return null;
}

function varnaFromRashi(moonSign: string): string | null {
  const key = squash(moonSign.split(/[·\-|]/)[0]);
  if (!key) return null;
  const hit = RASHI_VARNA.find((r) => r.hi.some((h) => squash(h) === key) || r.en.includes(key));
  return hit ? hit.varna : null;
}

/**
 * Nakshatra text ("मृगशिरा · पाद 1") + chandra rashi ("वृषभ") →
 * naam-akshar/paya/gana/nadi/varna. Nakshatra na pehchane toh null.
 * Varna pehle chandra rashi se, na mile toh pada se rashi nikal kar.
 */
export function deriveKundliDetails(
  nakshatraText: string,
  moonSign: string
): KundliDetails | null {
  if (!nakshatraText?.trim()) return null;
  const found = findNakshatra(nakshatraText);
  if (!found) return null;
  const { row, index } = found;
  const pada = parsePada(nakshatraText);

  let varna = varnaFromRashi(moonSign ?? "");
  if (!varna && pada) {
    // Har rashi mein 9 pada: pada-kram se rashi pakki nikalti hai.
    const rashiIndex = Math.floor((index * 4 + (pada - 1)) / 9);
    varna = RASHI_VARNA[rashiIndex]?.varna ?? null;
  }

  return {
    namakshar: pada ? row.akshar[pada - 1] : null,
    paya: row.paya,
    gana: row.gana,
    nadi: row.nadi,
    varna,
  };
}
