import { branch, seedMenu } from "@/lib/seed-data";

/** Flip this off after Ramadan to hide the homepage promo. The offers page stays online. */
export const ENABLE_RAMADAN_BANNER = true;

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const seoCopy = {
  en: {
    title: "Best Mutton & Chicken Biryani in Sharjah | Al Taj Al Ramady",
    description:
      "Order chicken and mutton biryani, pulao, harees, and zarda from Al Taj Al Ramady in Sharjah. Board trays from AED 10. Ramadan iftar boxes are AED 5.5 with one laban and two dates. Delivery in Al Majaz, Al Nahda, Muwaileh, and Al Khan.",
  },
  ar: {
    title: "أفضل برياني لحم ودجاج في الشارقة | التاج الرمادي",
    description:
      "اطلب برياني دجاج ولحم وبلاو وهريس وزرطة من مطبخ ومطعم التاج الرمادي في الشارقة. صواني اللوحة من ١٠ دراهم، وصندوق الإفطار الرمضاني بـ ٥٫٥ درهم مع لبن وتمرين. توصيل إلى المجاز والنهضة والمويلح والخان.",
  },
} as const;

export const neighborhoods = [
  "Sharjah",
  "Al Majaz",
  "Al Nahda",
  "Muwaileh",
  "Al Khan",
  "Al Taawun",
  "Al Qasimia",
  "University City",
] as const;

export const publicPaths = ["", "/catering", "/zones", "/ramadan-offers"] as const;

const seoSlugByItem: Record<string, string> = {
  "chicken-biryani": "chicken-biryani-sharjah",
  "mutton-biryani": "mutton-biryani-sharjah",
  "chicken-pulao": "chicken-pulao-sharjah",
  "mutton-pulao": "mutton-pulao-sharjah",
  harees: "harees-sharjah",
  zarda: "zarda-sharjah",
  "iftar-chicken-biryani": "ramadan-iftar-chicken-biryani-sharjah",
  "iftar-mutton-biryani": "ramadan-iftar-mutton-biryani-sharjah",
  "iftar-chicken-pulao": "ramadan-iftar-chicken-pulao-sharjah",
  "iftar-mutton-pulao": "ramadan-iftar-mutton-pulao-sharjah",
};

export const seoMenu = seedMenu.map((item) => ({
  item,
  seoSlug: seoSlugByItem[item.slug] ?? `${item.slug}-sharjah`,
}));

export function findSeoItem(slug: string) {
  return seoMenu.find((entry) => entry.seoSlug === slug || entry.item.slug === slug) ?? null;
}

export function dishAlt(locale: string, nameEn: string, nameAr: string) {
  return locale === "ar" ? `${nameAr} من ${branch.name_ar} في الشارقة` : `${nameEn} from ${branch.name_en} in Sharjah`;
}

export const faqs = [
  {
    q_en: "How many people does a tray of biryani serve in Sharjah?",
    a_en: "The board prints 700g, 900g, and 1200g. The cart uses those three sizes at AED 10, 15, and 20. A 1200g tray is the largest size on the card. For a family table, order more than one tray, or message WhatsApp and the kitchen will say how many trays to send. There is no separate half-deg or full-deg price on the website.",
    q_ar: "كم شخص تكفيه صينية البرياني في الشارقة؟",
    a_ar: "اللوحة تطبع ٧٠٠ غ و٩٠٠ غ و١٢٠٠ غ. السلة تستخدم هذه المقاسات بـ ١٠ و١٥ و٢٠ درهماً. صينية ١٢٠٠ غ هي الأكبر على البطاقة. لسفرة العائلة اطلب أكثر من صينية، أو راسل واتساب ليحدد المطبخ العدد. لا يوجد سعر قدر نصفي أو كامل على الموقع.",
  },
  {
    q_en: "Do you deliver mutton biryani and pulao across Sharjah?",
    a_en: "Yes. Chicken and mutton biryani and pulao deliver across the Sharjah zones on the site, including Al Majaz, Al Khan, Al Nahda, Muwaileh, Al Taawun, and University City. The delivery fee is shown before you pay.",
    q_ar: "هل توصلون برياني اللحم والبلاو داخل الشارقة؟",
    a_ar: "نعم. برياني وبلاو الدجاج واللحم يوصل إلى مناطق الشارقة المعروضة في الموقع، ومنها المجاز والخان والنهضة والمويلح والتعاون والمدينة الجامعية. تظهر رسوم التوصيل قبل الدفع.",
  },
  {
    q_en: "How do I order Ramadan iftar boxes in bulk for a gathering in Sharjah?",
    a_en: "Each iftar box on the board is AED 5.5 and includes the chosen biryani or pulao, one laban, and two dates. Add boxes in the cart, or send the quantity, dish, area, and time on WhatsApp. The kitchen confirms larger orders before they are packed.",
    q_ar: "كيف أطلب صناديق إفطار رمضان بالجملة لتجمع في الشارقة؟",
    a_ar: "صندوق الإفطار على اللوحة بـ ٥٫٥ درهم ويشمل البرياني أو البلاو الذي تختاره مع لبن وتمرين. أضف الصناديق إلى السلة، أو أرسل الكمية والطبق والمنطقة والوقت على واتساب. المطبخ يؤكد الطلبات الكبيرة قبل التجهيز.",
  },
  {
    q_en: "Can I pay cash on delivery or by card?",
    a_en: "Yes. Checkout offers cash on delivery. Card and Apple Pay appear when online payment is switched on for the kitchen. The price on the card is the price you pay, plus the Sharjah delivery fee for your area.",
    q_ar: "هل يمكن الدفع عند الاستلام أو بالبطاقة؟",
    a_ar: "نعم. الدفع عند الاستلام متاح في السلة. البطاقة وApple Pay تظهر عندما يكون الدفع الإلكتروني مفعّلاً للمطبخ. السعر على البطاقة هو ما تدفعه، مضافاً إليه رسوم التوصيل في الشارقة حسب منطقتك.",
  },
] as const;

export const ramadanOffers = [
  {
    id: "iftar-box",
    title_en: "Iftar box",
    title_ar: "صندوق الإفطار",
    body_en:
      "Chicken or mutton biryani, or chicken or mutton pulao, with one laban and two dates. AED 5.5 a box on the Ramadan board. Book a few boxes in the cart, or send a bulk count on WhatsApp for a gathering.",
    body_ar:
      "برياني دجاج أو لحم، أو بلاو دجاج أو لحم، مع لبن وتمرين. ٥٫٥ درهم للصندوق على لوحة رمضان. أضف الصناديق إلى السلة، أو أرسل الكمية على واتساب للتجمع.",
    price_en: "AED 5.5",
    price_ar: "٥٫٥ د.إ",
    wa_en: "Hello Al Taj Al Ramady, I want Ramadan iftar boxes in Sharjah.\nDish:\nQuantity:\nArea:\nTime:",
    wa_ar: "السلام عليكم التاج الرمادي، أبغى صناديق إفطار رمضان في الشارقة.\nالطبق:\nالكمية:\nالمنطقة:\nالوقت:",
  },
  {
    id: "family-trays",
    title_en: "Family tray feast",
    title_ar: "سفرة صواني العائلة",
    body_en:
      "Build a family table from the printed trays: 1200g biryani or pulao is AED 20, and you can add harees or zarda. Message the number of people and the Sharjah area. The kitchen confirms how many trays to send.",
    body_ar:
      "رتّب سفرة العائلة من صواني اللوحة: ١٢٠٠ غ برياني أو بلاو بـ ٢٠ درهماً، ويمكن إضافة هريس أو زرطة. أرسل عدد الأشخاص ومنطقة الشارقة. المطبخ يؤكد عدد الصواني.",
    price_en: "From AED 20",
    price_ar: "من ٢٠ د.إ",
    wa_en: "Hello Al Taj Al Ramady, I want a family tray order in Sharjah.\nPeople:\nDishes:\nArea:\nTime:",
    wa_ar: "السلام عليكم التاج الرمادي، أبغى طلب صواني للعائلة في الشارقة.\nالأشخاص:\nالأطباق:\nالمنطقة:\nالوقت:",
  },
  {
    id: "suhoor-pulao",
    title_en: "Suhoor pulao",
    title_ar: "بلاو السحور",
    body_en:
      "Chicken or mutton pulao from the same board, at AED 10, 15, or 20 for 700g, 900g, and 1200g. Order it in the cart for suhoor, or send the size on WhatsApp.",
    body_ar:
      "بلاو دجاج أو لحم من نفس اللوحة، بـ ١٠ أو ١٥ أو ٢٠ درهماً لمقاس ٧٠٠ و٩٠٠ و١٢٠٠ غ. اطلبه من السلة للسحور، أو أرسل المقاس على واتساب.",
    price_en: "AED 10 – 20",
    price_ar: "١٠ – ٢٠ د.إ",
    wa_en: "Hello Al Taj Al Ramady, I want pulao for suhoor in Sharjah.\nChicken or mutton:\nSize:\nArea:\nTime:",
    wa_ar: "السلام عليكم التاج الرمادي، أبغى بلاو للسحور في الشارقة.\nدجاج أو لحم:\nالمقاس:\nالمنطقة:\nالوقت:",
  },
] as const;
