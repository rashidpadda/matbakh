import type { SiteSettings } from "@/lib/types";

/**
 * First-run values only. The admin desk ("Site & SEO" tab) overrides every field,
 * and the saved copy in Supabase or data/store-admin.json always wins over this file.
 */
export function defaultSiteSettings(): SiteSettings {
  return {
    legal_name: { en: "Al Taj Al Ramady Kitchen & Restaurant", ar: "مطبخ ومطعم التاج الرمادي" },
    city: { en: "Sharjah", ar: "الشارقة" },
    postal_code: "61335",
    country_code: "AE",
    latitude: 25.285332,
    longitude: 55.444421,
    map_url: "https://2gis.ae/sharjah/firm/70000001095566276",
    opens: "11:00",
    closes: "23:30",
    price_range: "",
    cuisines: ["Biryani", "Pulao", "Harees", "Zarda", "Pakistani", "Indian"],
    service_areas: ["Sharjah", "Al Majaz", "Al Nahda", "Muwaileh", "Al Khan", "Al Taawun", "Al Qasimia", "University City"],
    keywords: {
      en: "biryani Sharjah, mutton biryani Sharjah, chicken biryani Sharjah, pulao Sharjah, harees, zarda, Ramadan iftar box Sharjah, family biryani tray",
      ar: "برياني الشارقة, برياني لحم, برياني دجاج, بلاو, هريس, زرطة, إفطار رمضان الشارقة, صواني برياني",
    },
    social_links: [],
    og_image_url: "",
    logo_url: "/brand/logo.png",
    favicon_url: "",
    theme_color: "#F97316",
    google_verification: "",
    bing_verification: "",
    ramadan_banner_enabled: true,
    ramadan_banner: {
      eyebrow: { en: "Ramadan offers", ar: "عروض رمضان" },
      heading: { en: "Iftar boxes and family trays in Sharjah.", ar: "صناديق إفطار وصواني عائلية في الشارقة." },
      cta: { en: "See the Ramadan offers", ar: "تفاصيل عروض رمضان" },
    },
    footer_blurb: {
      en: "Al Taj Al Ramady Kitchen & Restaurant. Biryani, pulao, harees, zarda, and Ramadan iftar meals.",
      ar: "مطبخ ومطعم التاج الرمادي. برياني وبلاو وهريس وزرطة ووجبات إفطار رمضانية.",
    },
    dish_title_template: { en: "{name} in {city} | {brand}", ar: "{name} في {city} | {brand}" },
    pages: {
      home: {
        seo_title: { en: "Best Mutton & Chicken Biryani in Sharjah | Al Taj Al Ramady", ar: "أفضل برياني لحم ودجاج في الشارقة | التاج الرمادي" },
        seo_description: {
          en: "Order chicken and mutton biryani, pulao, harees, and zarda from Al Taj Al Ramady in Sharjah. Board trays, family deals, and Ramadan iftar boxes. Delivery in Al Majaz, Al Nahda, Muwaileh, and Al Khan.",
          ar: "اطلب برياني دجاج ولحم وبلاو وهريس وزرطة من مطبخ ومطعم التاج الرمادي في الشارقة. صواني اللوحة وعروض العائلة وصناديق إفطار رمضان. توصيل إلى المجاز والنهضة والمويلح والخان.",
        },
        eyebrow: { en: "Al Taj Al Ramady · Kitchen & Restaurant", ar: "التاج الرمادي · مطبخ ومطعم" },
        heading: { en: "Chicken and mutton biryani in Sharjah.", ar: "برياني دجاج ولحم في الشارقة." },
        intro: {
          en: "The board prices are on the card: biryani and pulao trays, harees, zarda, and the Ramadan iftar meal with laban, dates, and water.",
          ar: "أسعار اللوحة على البطاقة: صواني البرياني والبلاو والهريس والزرطة ووجبة الإفطار الرمضانية مع لبن وتمر وماء.",
        },
      },
      ramadan: {
        seo_title: { en: "Ramadan Iftar Offers in Sharjah | Al Taj Al Ramady", ar: "عروض إفطار رمضان في الشارقة | التاج الرمادي" },
        seo_description: {
          en: "Ramadan iftar boxes with laban, dates, and water, plus family biryani and pulao trays in Sharjah. Delivery in Al Majaz, Al Nahda, Muwaileh, and Al Khan.",
          ar: "صناديق إفطار رمضان مع لبن وتمر وماء، وصواني برياني وبلاو للعائلة في الشارقة. توصيل إلى المجاز والنهضة والمويلح والخان.",
        },
        eyebrow: { en: "Ramadan in Sharjah", ar: "رمضان في الشارقة" },
        heading: { en: "Iftar and suhoor from Al Taj Al Ramady.", ar: "عروض إفطار وسحور من التاج الرمادي." },
        intro: {
          en: "Prices are the board prices. Order in the cart, or confirm a larger count on WhatsApp.",
          ar: "الأسعار هي أسعار اللوحة. اطلب من السلة أو أكّد الكمية على واتساب.",
        },
      },
      catering: {
        seo_title: { en: "Family Biryani & Pulao Trays in Sharjah | Al Taj Al Ramady", ar: "صواني برياني وبلاو للعائلة في الشارقة | التاج الرمادي" },
        seo_description: {
          en: "Order chicken and mutton biryani, pulao, harees, and zarda trays for a family table in Sharjah at the board prices. Confirm the quantity on WhatsApp.",
          ar: "اطلب صواني برياني دجاج ولحم وبلاو وهريس وزرطة للعائلة في الشارقة بأسعار اللوحة. أكّد الكمية على واتساب.",
        },
        eyebrow: { en: "Ramadan & trays", ar: "رمضان والصواني" },
        heading: { en: "Order a tray from the board.", ar: "اطلب صينية من اللوحة." },
        intro: {
          en: "Tell us the dish and the size. WhatsApp opens with the details filled in.",
          ar: "أخبرنا بالطبق والمقاس. يفتح واتساب والتفاصيل جاهزة.",
        },
      },
    },
    faq_heading: {
      eyebrow: { en: "Sharjah questions", ar: "أسئلة الشارقة" },
      heading: { en: "Biryani, pulao, and Ramadan iftar in Sharjah.", ar: "برياني وبلاو وإفطار رمضان في الشارقة." },
    },
    faqs: [
      {
        id: "tray-size",
        question: { en: "How many people does a tray of biryani serve in Sharjah?", ar: "كم شخص تكفيه صينية البرياني في الشارقة؟" },
        answer: {
          en: "The board prints 700g, 900g, and 1200g trays, and the cart shows the current price for each. For a family table, order more than one tray, or message WhatsApp and the kitchen will say how many trays to send.",
          ar: "اللوحة تطبع صواني ٧٠٠ غ و٩٠٠ غ و١٢٠٠ غ، والسلة تعرض السعر الحالي لكل مقاس. لسفرة العائلة اطلب أكثر من صينية، أو راسل واتساب ليحدد المطبخ العدد.",
        },
      },
      {
        id: "delivery",
        question: { en: "Do you deliver mutton biryani and pulao across Sharjah?", ar: "هل توصلون برياني اللحم والبلاو داخل الشارقة؟" },
        answer: {
          en: "Yes. Chicken and mutton biryani and pulao deliver across Sharjah, including Al Majaz, Al Khan, Al Nahda, Muwaileh, Al Taawun, and University City.",
          ar: "نعم. برياني وبلاو الدجاج واللحم يوصل داخل الشارقة، ومنها المجاز والخان والنهضة والمويلح والتعاون والمدينة الجامعية.",
        },
      },
      {
        id: "iftar-bulk",
        question: { en: "How do I order Ramadan iftar boxes in bulk for a gathering in Sharjah?", ar: "كيف أطلب صناديق إفطار رمضان بالجملة لتجمع في الشارقة؟" },
        answer: {
          en: "Each iftar box includes the chosen biryani or pulao, one laban, two dates, and one water. Add boxes in the cart, or send the quantity, dish, area, and time on WhatsApp. The kitchen confirms larger orders before they are packed.",
          ar: "صندوق الإفطار يشمل البرياني أو البلاو الذي تختاره مع لبن وتمرين وماء. أضف الصناديق إلى السلة، أو أرسل الكمية والطبق والمنطقة والوقت على واتساب. المطبخ يؤكد الطلبات الكبيرة قبل التجهيز.",
        },
      },
      {
        id: "payment",
        question: { en: "Can I pay cash on delivery or by card?", ar: "هل يمكن الدفع عند الاستلام أو بالبطاقة؟" },
        answer: {
          en: "Yes. Checkout offers cash on delivery. Card and Apple Pay appear when online payment is switched on for the kitchen. The price on the card is the price you pay.",
          ar: "نعم. الدفع عند الاستلام متاح في السلة. البطاقة وApple Pay تظهر عندما يكون الدفع الإلكتروني مفعّلاً للمطبخ. السعر على البطاقة هو ما تدفعه.",
        },
      },
    ],
  };
}
