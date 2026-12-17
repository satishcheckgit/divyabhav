// ─────────────────────────────────────────────────────────────
// दिव्य भक्ति — sample content data.
// Panchang/rashifal values yahan SAMPLE hain; asli daily data ke liye
// isi shape mein API se data laakar in constants ko replace karna hai.
// ─────────────────────────────────────────────────────────────

export const SITE = {
  name: "दिव्य भक्ति",
  nameEn: "Divya Bhakti",
  tagline: "10 मिनट में पंडित जी — पूजा, पंचांग, कुंडली और लाइव आरती",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://divya-bhakti.vercel.app",
};

export type LyricLine = { text: string; start: number; end: number }; // fraction 0–1 of track
export type Track = {
  slug: string;
  kind: "aarti" | "bhajan";
  title: string;
  subtitle: string;
  temple: string;
  emoji: string;
  tint: string;
  audio: string;
  durationSec: number;
  live?: boolean;
  viewers?: string;
  startedAt?: string;
  meaning: string;
  lyrics: LyricLine[];
};

const lines = (texts: string[], weights?: number[]): LyricLine[] => {
  const w = weights ?? texts.map((t) => Math.max(6, t.length));
  const total = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  return texts.map((text, i) => {
    const start = acc / total;
    acc += w[i];
    return { text, start, end: acc / total };
  });
};

export const TRACKS: Track[] = [
  {
    slug: "om-jai-jagdish-hare",
    kind: "aarti",
    title: "ॐ जय जगदीश हरे",
    subtitle: "मध्याह्न आरती · काशी विश्वनाथ",
    temple: "काशी विश्वनाथ मंदिर, वाराणसी",
    emoji: "🛕",
    tint: "#fdeee9",
    audio: "/audio/om-jai-jagdish-hare.mp3",
    durationSec: 25,
    live: true,
    viewers: "12,438",
    startedAt: "11:15 AM",
    meaning:
      "ॐ जय जगदीश हरे भगवान विष्णु की प्रसिद्ध आरती है। इसमें भक्त प्रभु से संकट दूर करने, सुख-सम्पत्ति और मन की शांति की प्रार्थना करता है।",
    lyrics: lines([
      "ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे।",
      "भक्त जनों के संकट, क्षण में दूर करे॥ ॐ जय जगदीश हरे॥",
      "जो ध्यावे फल पावे, दुख बिनसे मन का।",
      "सुख सम्पत्ति घर आवे, कष्ट मिटे तन का॥",
      "ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे॥",
    ]),
  },
  {
    slug: "jai-ganesh",
    kind: "aarti",
    title: "जय गणेश, जय गणेश देवा",
    subtitle: "गणेश आरती · मंदिर दल",
    temple: "सिद्धिविनायक मंदिर",
    emoji: "🐘",
    tint: "#fdf3e3",
    audio: "/audio/jai-ganesh.mp3",
    durationSec: 22,
    meaning:
      "जय गणेश देवा विघ्नहर्ता श्री गणेश की आरती है, जो हर शुभ कार्य की शुरुआत में गाई जाती है।",
    lyrics: lines([
      "जय गणेश, जय गणेश, जय गणेश देवा।",
      "माता जाकी पार्वती, पिता महादेवा॥",
      "एकदंत दयावंत, चार भुजा धारी।",
      "माथे सिंदूर सोहे, मूसे की सवारी॥",
      "जय गणेश, जय गणेश, जय गणेश देवा॥",
    ]),
  },
  {
    slug: "shiv-tandav",
    kind: "bhajan",
    title: "शिव तांडव स्तोत्र",
    subtitle: "शिव स्तोत्र · काशी गायक दल",
    temple: "काशी विश्वनाथ मंदिर, वाराणसी",
    emoji: "🔱",
    tint: "#efeafd",
    audio: "/audio/shiv-tandav.mp3",
    durationSec: 20,
    meaning:
      "शिव तांडव स्तोत्र रावण द्वारा रचित भगवान शिव की स्तुति है, जिसमें शिव के तांडव नृत्य और जटाओं से बहती गंगा का वर्णन है।",
    lyrics: lines([
      "जटाटवीगलज्जलप्रवाहपावितस्थले।",
      "गलेऽवलम्ब्य लम्बितां भुजङ्गतुङ्गमालिकाम्॥",
      "डमड्डमड्डमड्डमन्निनादवड्डमर्वयं।",
      "चकार चण्डताण्डवं तनोतु नः शिवः शिवम्॥",
    ]),
  },
  {
    slug: "hanuman-chalisa",
    kind: "bhajan",
    title: "हनुमान चालीसा",
    subtitle: "पाठ · संकट मोचन मंदिर",
    temple: "संकट मोचन मंदिर, वाराणसी",
    emoji: "🚩",
    tint: "#fdf3e3",
    audio: "/audio/hanuman-chalisa.mp3",
    durationSec: 23,
    meaning:
      "हनुमान चालीसा गोस्वामी तुलसीदास रचित 40 चौपाइयों का पाठ है। संकट के समय इसका पाठ बल, बुद्धि और विद्या देता है।",
    lyrics: lines([
      "श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि।",
      "बरनउँ रघुबर बिमल जसु, जो दायकु फल चारि॥",
      "बुद्धिहीन तनु जानिके, सुमिरौं पवन-कुमार।",
      "बल बुद्धि विद्या देहु मोहिं, हरहु कलेस विकार॥",
    ]),
  },
  {
    slug: "achyutam-keshavam",
    kind: "bhajan",
    title: "अच्युतं केशवं कृष्ण दामोदरं",
    subtitle: "कृष्ण भजन · वृंदावन दल",
    temple: "बांके बिहारी मंदिर, वृंदावन",
    emoji: "🪈",
    tint: "#e8f3fd",
    audio: "/audio/achyutam-keshavam.mp3",
    durationSec: 19,
    meaning:
      "अच्युतं केशवं भगवान कृष्ण का मधुर भजन है — कौन कहता है भगवान आते नहीं, तुम मीरा के जैसे बुलाते नहीं।",
    lyrics: lines([
      "अच्युतं केशवं कृष्ण दामोदरं।",
      "राम नारायणं जानकी वल्लभम्॥",
      "कौन कहता है भगवान आते नहीं।",
      "तुम मीरा के जैसे बुलाते नहीं॥",
      "अच्युतं केशवं कृष्ण दामोदरं॥",
    ]),
  },
];

export type Puja = {
  slug: string;
  name: string;
  category: string;
  emoji: string;
  tint: string;
  desc: string;
  longDesc: string;
  rating: number;
  bookings: string;
  duration: string;
  price: number;
  mrp: number;
  benefits: string[];
};

export const PUJAS: Puja[] = [
  { slug: "satyanarayan-katha", name: "सत्यनारायण कथा", category: "समृद्धि", emoji: "📖", tint: "#fdeee9", desc: "घर में समृद्धि व कृतज्ञता के लिए। कथा, हवन व प्रसाद सहित।", longDesc: "सत्यनारायण कथा भगवान विष्णु के सत्य स्वरूप की पूजा है। आपके नाम और गोत्र से लाइव वीडियो पर पंडित जी कथा, हवन और आरती कराएँगे। पूजा के बाद प्रसाद घर भेजा जाएगा।", rating: 4.9, bookings: "12.4k", duration: "2 घंटे", price: 1100, mrp: 2200, benefits: ["घर में सुख-समृद्धि", "मनोकामना पूर्ति", "परिवार में शांति"] },
  { slug: "rudrabhishek-puja", name: "रुद्राभिषेक पूजा", category: "सुरक्षा", emoji: "🔱", tint: "#efeafd", desc: "सुरक्षा व शांति के लिए दूध, शहद व बेलपत्र से शिवलिंग अभिषेक।", longDesc: "रुद्राभिषेक में शिवलिंग का दूध, दही, शहद, घी और गंगाजल से अभिषेक किया जाता है। आपके नाम-गोत्र से संकल्प लेकर पंडित जी लाइव पूजा कराएँगे।", rating: 4.8, bookings: "9.1k", duration: "2.5 घंटे", price: 2100, mrp: 3500, benefits: ["नकारात्मक ऊर्जा से सुरक्षा", "स्वास्थ्य लाभ", "मानसिक शांति"] },
  { slug: "durga-saptashati-path", name: "दुर्गा सप्तशती पाठ", category: "सुरक्षा", emoji: "🌺", tint: "#fdf3e3", desc: "माँ दुर्गा की कृपा और शत्रु-बाधा निवारण के लिए संपूर्ण पाठ।", longDesc: "दुर्गा सप्तशती के 700 मंत्रों का पाठ माँ दुर्गा की कृपा पाने और बाधाओं से मुक्ति के लिए किया जाता है। अनुभवी पंडित जी आपके नाम से पाठ करेंगे।", rating: 4.9, bookings: "7.8k", duration: "3 घंटे", price: 3100, mrp: 5100, benefits: ["बाधा निवारण", "आत्मविश्वास", "माँ की कृपा"] },
  { slug: "maha-mrityunjaya-jaap", name: "महामृत्युंजय जाप", category: "स्वास्थ्य", emoji: "🌿", tint: "#e7f6ec", desc: "स्वास्थ्य और दीर्घायु के लिए 11,000 महामृत्युंजय मंत्र जाप।", longDesc: "महामृत्युंजय मंत्र भगवान शिव का महामंत्र है। बीमारी और भय से मुक्ति के लिए आपके नाम से 11,000 जाप और हवन किया जाएगा।", rating: 4.9, bookings: "15.2k", duration: "1 दिन", price: 5100, mrp: 8500, benefits: ["स्वास्थ्य सुधार", "भय मुक्ति", "दीर्घायु"] },
  { slug: "lakshmi-puja", name: "लक्ष्मी पूजा", category: "समृद्धि", emoji: "🪔", tint: "#fdf3e3", desc: "धन-समृद्धि और व्यापार वृद्धि के लिए माँ लक्ष्मी की विशेष पूजा।", longDesc: "माँ लक्ष्मी की पूजा धन, समृद्धि और व्यापार में वृद्धि के लिए की जाती है। श्री सूक्त पाठ और कमल पुष्प अर्पण सहित संपूर्ण पूजा।", rating: 4.8, bookings: "11.6k", duration: "1.5 घंटे", price: 1500, mrp: 2500, benefits: ["धन वृद्धि", "व्यापार सफलता", "घर में बरकत"] },
  { slug: "navgraha-shanti", name: "नवग्रह शांति पूजा", category: "शांति", emoji: "🪐", tint: "#e8f3fd", desc: "कुंडली के ग्रह दोष शांत करने के लिए नवग्रह पूजा व हवन।", longDesc: "नवग्रह शांति पूजा से कुंडली में स्थित ग्रहों के अशुभ प्रभाव शांत होते हैं। आपकी जन्म कुंडली देखकर पंडित जी विशेष पूजा करेंगे।", rating: 4.7, bookings: "6.3k", duration: "3 घंटे", price: 4100, mrp: 6800, benefits: ["ग्रह दोष शांति", "कार्य सिद्धि", "जीवन में संतुलन"] },
  { slug: "ganesh-puja", name: "गणेश पूजा", category: "शांति", emoji: "🐘", tint: "#fdeee9", desc: "नए कार्य की शुभ शुरुआत के लिए विघ्नहर्ता गणेश पूजा।", longDesc: "कोई भी नया कार्य शुरू करने से पहले गणेश पूजा से विघ्न दूर होते हैं। मोदक भोग और दूर्वा अर्पण सहित पूजा आपके नाम से होगी।", rating: 4.9, bookings: "18.9k", duration: "1 घंटा", price: 851, mrp: 1500, benefits: ["विघ्न निवारण", "कार्य सफलता", "बुद्धि व विवेक"] },
  { slug: "pitra-dosh-puja", name: "पितृ दोष पूजा", category: "शांति", emoji: "🕯️", tint: "#efeafd", desc: "पितरों की शांति और आशीर्वाद के लिए तर्पण व पिंडदान पूजा।", longDesc: "पितृ दोष शांति के लिए तर्पण, पिंडदान और ब्राह्मण भोजन की व्यवस्था के साथ पूजा की जाती है, जिससे पितरों का आशीर्वाद मिलता है।", rating: 4.8, bookings: "5.4k", duration: "2 घंटे", price: 2600, mrp: 4300, benefits: ["पितृ आशीर्वाद", "वंश वृद्धि", "मानसिक शांति"] },
];

export const PUJA_CATEGORIES = ["सभी", "समृद्धि", "सुरक्षा", "स्वास्थ्य", "शांति"];

export type Rashi = {
  slug: string; name: string; emoji: string; dates: string;
  prediction: string; career: number; prem: number; sehat: number;
  luckyNumber: number; luckyColor: string; upaay: string;
  // AstroServ se aane par ye extra fields bharte hain (lib/astro-map.ts)
  source?: "astroserv" | "sample";
  overallScore?: number;
  verdictLabel?: string;
  careerText?: string;
  financeText?: string;
  healthText?: string;
};

export const RASHIS: Rashi[] = [
  { slug: "mesh", name: "मेष", emoji: "♈", dates: "21 मार्च – 19 अप्रैल", prediction: "आज ऊर्जा से भरपूर रहेंगे। रुका हुआ कार्य आगे बढ़ेगा, पर जल्दबाज़ी में निर्णय न लें। परिवार में किसी शुभ समाचार की संभावना है।", career: 82, prem: 74, sehat: 78, luckyNumber: 9, luckyColor: "लाल", upaay: "हनुमान चालीसा का पाठ करें।" },
  { slug: "vrishabh", name: "वृषभ", emoji: "♉", dates: "20 अप्रैल – 20 मई", prediction: "धन के मामले में दिन अनुकूल है। पुराना निवेश लाभ दे सकता है। खान-पान में संयम रखें और जीवनसाथी की बात ध्यान से सुनें।", career: 76, prem: 85, sehat: 70, luckyNumber: 6, luckyColor: "सफ़ेद", upaay: "माँ लक्ष्मी को कमल का फूल अर्पित करें।" },
  { slug: "mithun", name: "मिथुन", emoji: "♊", dates: "21 मई – 20 जून", prediction: "संचार और संपर्क से लाभ होगा। नई योजना पर काम शुरू करने का अच्छा दिन है। यात्रा में सावधानी बरतें।", career: 88, prem: 71, sehat: 75, luckyNumber: 5, luckyColor: "हरा", upaay: "भगवान विष्णु को तुलसी दल अर्पित करें।" },
  { slug: "karka", name: "कर्क", emoji: "♋", dates: "21 जून – 22 जुलाई", prediction: "मन भावुक रह सकता है। माँ का आशीर्वाद लें, घर में शांति रहेगी। कार्यक्षेत्र में धैर्य से सफलता मिलेगी।", career: 72, prem: 89, sehat: 80, luckyNumber: 2, luckyColor: "मोती सफ़ेद", upaay: "शिवलिंग पर जल अर्पित करें।" },
  { slug: "simha", name: "सिंह", emoji: "♌", dates: "23 जुलाई – 22 अगस्त", prediction: "आत्मविश्वास ऊँचा रहेगा। नेतृत्व का अवसर मिलेगा। अहंकार से बचें, दूसरों की राय को भी महत्व दें।", career: 90, prem: 77, sehat: 83, luckyNumber: 1, luckyColor: "सुनहरा", upaay: "सूर्य को अर्घ्य दें।" },
  { slug: "kanya", name: "कन्या", emoji: "♍", dates: "23 अगस्त – 22 सितंबर", prediction: "व्यवस्थित योजना से कार्य सिद्ध होंगे। स्वास्थ्य पर ध्यान दें, पेट संबंधी परेशानी हो सकती है। धन संचय का दिन है।", career: 79, prem: 73, sehat: 68, luckyNumber: 5, luckyColor: "हल्का हरा", upaay: "गणेश जी को दूर्वा अर्पित करें।" },
  { slug: "tula", name: "तुला", emoji: "♎", dates: "23 सितंबर – 22 अक्टूबर", prediction: "साझेदारी में लाभ होगा। प्रेम संबंधों में मधुरता आएगी। खर्चों पर नियंत्रण रखें।", career: 81, prem: 92, sehat: 76, luckyNumber: 7, luckyColor: "गुलाबी", upaay: "माँ दुर्गा की आरती करें।" },
  { slug: "vrishchik", name: "वृश्चिक", emoji: "♏", dates: "23 अक्टूबर – 21 नवंबर", prediction: "गुप्त शत्रुओं से सावधान रहें। शोध और गहन कार्य में सफलता मिलेगी। क्रोध पर नियंत्रण रखें।", career: 84, prem: 69, sehat: 72, luckyNumber: 9, luckyColor: "मैरून", upaay: "महामृत्युंजय मंत्र का जाप करें।" },
  { slug: "dhanu", name: "धनु", emoji: "♐", dates: "22 नवंबर – 21 दिसंबर", prediction: "भाग्य साथ देगा। धार्मिक यात्रा का योग है। गुरुजनों का मार्गदर्शन लाभदायक रहेगा।", career: 87, prem: 80, sehat: 85, luckyNumber: 3, luckyColor: "पीला", upaay: "केले के पेड़ पर जल चढ़ाएँ।" },
  { slug: "makar", name: "मकर", emoji: "♑", dates: "22 दिसंबर – 19 जनवरी", prediction: "मेहनत रंग लाएगी। वरिष्ठों का सहयोग मिलेगा। घुटनों और जोड़ों का ध्यान रखें।", career: 89, prem: 72, sehat: 71, luckyNumber: 8, luckyColor: "नीला", upaay: "शनि देव को सरसों का तेल अर्पित करें।" },
  { slug: "kumbha", name: "कुंभ", emoji: "♒", dates: "20 जनवरी – 18 फरवरी", prediction: "मित्रों से लाभ और नए विचार आएँगे। तकनीक से जुड़ा कार्य सफल होगा। मन को शांत रखें।", career: 83, prem: 78, sehat: 79, luckyNumber: 4, luckyColor: "आसमानी", upaay: "पीपल के पेड़ के नीचे दीपक जलाएँ।" },
  { slug: "meena", name: "मीन", emoji: "♓", dates: "19 फरवरी – 20 मार्च", prediction: "आध्यात्मिक झुकाव बढ़ेगा। कला और रचनात्मक कार्य में सफलता। धन उधार देने से बचें।", career: 75, prem: 88, sehat: 82, luckyNumber: 3, luckyColor: "केसरिया", upaay: "भगवान विष्णु का ध्यान करें।" },
];

export type PanchangData = {
  source: "astroserv" | "sample";
  dateIso?: string; // chuni hui tareekh YYYY-MM-DD
  isToday?: boolean; // chuni tareekh aaj hai ya nahi (label ke liye)
  dateLabel: string;
  place: string;
  tithi: string;
  tithiEnd: string;
  nakshatra: string;
  nakshatraEnd: string;
  yoga: string;
  karana: string;
  sunrise: string;
  sunset: string;
  moonrise: string;
  abhijit: string;
  rahuKaal: string;
  gulikaKaal: string;
  pakshaName: string;
  moonSign?: string;
  sunSign?: string;
  maasName?: string;
  samvatLabel?: string;
  vrat: string; // khaali ho sakta hai jab AstroServ se asli data aaye
  strip: { label: string; value: string; danger?: boolean }[];
  choghadiya: { name: string; time: string; good: boolean }[];
  week: { day: string; date: number; iso?: string; today?: boolean; selected?: boolean }[];
};

// SAMPLE panchang — fallback jab AstroServ band ho ya API key na ho.
// Asli daily data lib/astroserv.ts se aata hai (README dekho).
export const PANCHANG: PanchangData = {
  source: "sample",
  dateIso: "2026-12-17",
  isToday: true,
  dateLabel: "गुरुवार, 17 दिसंबर 2026",
  place: "दिल्ली, भारत",
  tithi: "मार्गशीर्ष शुक्ल अष्टमी",
  tithiEnd: "रात 11:26 बजे तक",
  nakshatra: "पूर्वा भाद्रपद",
  nakshatraEnd: "दोपहर 3:30 बजे तक",
  yoga: "सिद्धि योग",
  karana: "बव करण",
  sunrise: "7:07 AM",
  sunset: "5:26 PM",
  moonrise: "11:42 AM",
  abhijit: "11:56 AM – 12:38 PM",
  rahuKaal: "1:34 – 2:52 PM",
  gulikaKaal: "9:36 – 10:54 AM",
  pakshaName: "शुक्ल पक्ष",
  vrat: "मासिक दुर्गाष्टमी",
  strip: [
    { label: "तिथि", value: "शुक्ल अष्टमी" },
    { label: "नक्षत्र", value: "पूर्वा भाद्रपद" },
    { label: "सूर्योदय", value: "7:07 AM" },
    { label: "राहु काल", value: "1:34–2:52 PM", danger: true },
  ],
  choghadiya: [
    { name: "शुभ", time: "7:07 – 8:45 AM", good: true },
    { name: "रोग", time: "8:45 – 10:23 AM", good: false },
    { name: "उद्वेग", time: "10:23 AM – 12:01 PM", good: false },
    { name: "चर", time: "12:01 – 1:39 PM", good: true },
    { name: "लाभ", time: "1:39 – 3:17 PM", good: true },
    { name: "अमृत", time: "3:17 – 4:55 PM", good: true },
  ],
  week: [
    { day: "सोम", date: 14, iso: "2026-12-14" }, { day: "मंगल", date: 15, iso: "2026-12-15" },
    { day: "बुध", date: 16, iso: "2026-12-16" },
    { day: "गुरु", date: 17, iso: "2026-12-17", today: true, selected: true },
    { day: "शुक्र", date: 18, iso: "2026-12-18" },
    { day: "शनि", date: 19, iso: "2026-12-19" }, { day: "रवि", date: 20, iso: "2026-12-20" },
  ],
};

export const WEEK = [
  { day: "सोम", date: 14 }, { day: "मंगल", date: 15 }, { day: "बुध", date: 16 },
  { day: "गुरु", date: 17, today: true }, { day: "शुक्र", date: 18 },
  { day: "शनि", date: 19 }, { day: "रवि", date: 20 },
];

export const CATEGORIES = [
  { label: "सभी", emoji: "🙏", tab: "/" },
  { label: "पूजा", emoji: "🪔", tab: "/puja" },
  { label: "कुंडली", emoji: "🔮", tab: "/kundli" },
  { label: "पंचांग", emoji: "🌙", tab: "/panchang" },
  { label: "जाप", emoji: "📿", tab: "/#jaap" },
  { label: "आरती", emoji: "🎵", tab: "/#live-aarti" },
];

export const TEMPLES = [
  { name: "काशी विश्वनाथ", place: "वाराणसी", aarti: "मंगला आरती · सुबह 3:00", emoji: "🛕", tint: "#fdeee9", track: "om-jai-jagdish-hare" },
  { name: "वैष्णो देवी", place: "कटरा", aarti: "अटका आरती · शाम 7:00", emoji: "⛰️", tint: "#e7f6ec", track: "jai-ganesh" },
  { name: "संकट मोचन", place: "वाराणसी", aarti: "हनुमान चालीसा · शाम 6:30", emoji: "🚩", tint: "#fdf3e3", track: "hanuman-chalisa" },
];

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
export const fmtTime = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
};
