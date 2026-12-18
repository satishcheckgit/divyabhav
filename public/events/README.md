# Deity hero tasveerein (public/events/)

Tyohar/vrat hero mein dahine taraf bhagwan ji ki tasveer yahin se
aati hai. File na ho toh app motif sajawat dikhata hai — tooti
image kabhi nahi dikhti, isliye tasveerein ek-ek karke bhi daal
sakte ho.

## Chahiye wali files (exact naam)

| File | Bhagwan / avsar | Kab dikhegi |
|---|---|---|
| `vishnu.webp` | भगवान विष्णु | Har Ekadashi (Vaikunth/Mokshada samet) |
| `shiv.webp` | भगवान शिव | Pradosh, Masik Shivaratri, Mahashivratri, Dev Deepawali |
| `ganesh.webp` | श्री गणेश | Vinayaka/Sankashti Chaturthi, Ganesh Chaturthi |
| `durga.webp` | माँ दुर्गा | Navratri, Masik Durgashtami |
| `lakshmi.webp` | माँ लक्ष्मी | Diwali, Dhanteras, Akshaya Tritiya |
| `krishna.webp` | श्री कृष्ण | Janmashtami, Holi, Raksha Bandhan, Govardhan |
| `ram.webp` | श्री राम | Ram Navami, Dussehra |
| `hanuman.webp` | श्री हनुमान | Hanuman Jayanti |
| `surya.webp` | सूर्य देव | Sankranti, Chhath, Makar Sankranti |
| `saraswati.webp` | माँ सरस्वती | Basant Panchami, Nag Panchami |
| `chandra.webp` | चंद्र देव | Purnima, Amavasya, Karwa Chauth, Chandra Darshan |
| `kartikeya.webp` | भगवान कार्तिकेय | Skanda Sashti |
| `generic-vrat.webp` | Aam vrat sajawat | Koi aur vrat jiska deity map na ho |
| `christmas.webp` | Christmas sajawat | 24–26 December |
| `naya-saal.webp` | Naya Saal sajawat | 31 December – 2 January |

## Tasveer ka spec

- Format: **WebP** (`.webp`), naam bilkul upar jaisa, chhote akshar
- Size: **800 × 1000 px** (4:5, portrait) — hero mein dahina hissa
  bharta hai, upar ka hissa (mukut/chehra) hamesha dikhta hai
- Bhagwan ji dahine-kinare ki taraf, baayein kinara theme rang mein
  ghulne ke liye khaali/naram rakho (code gradient mask lagata hai)
- Background theme rang se milta-julta gehra rang rakho — Vishnu
  gehra neela, Shiv bhasm-neela, Durga gehra laal, Lakshmi gehri
  neeli raat, Krishna morpankh teal, Ganesh kesariya-gulabi
- File size: har file **150 KB se kam** rakho, app tez rahega
- Apni banayi/generated tasveer hi rakho, copyright wali nahi

## Kaise daalein

Files is folder (`public/events/`) mein rakh ke git commit/push
kar do — code pehle se taiyaar hai, kuch aur badalna nahi padega.
Preview: `http://localhost:3000/?theme=navratri` par Durga wali,
`/?theme=diwali` par Lakshmi wali dikhegi.
