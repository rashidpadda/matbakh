"use client";

import { Spinner } from "@/components/ui/Spinner";
import { UnsavedBadge } from "@/components/ui/UnsavedBadge";
import { useUnsavedGuard } from "@/components/ui/useUnsavedGuard";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { saveSiteSettings, uploadDishImage } from "@/app/actions/admin";
import { btnGhost, btnPrimary, fieldClass } from "@/lib/styles";
import type { FaqEntry, Localized, PageKey, SiteSettings } from "@/lib/types";

const pageKeys: PageKey[] = ["home", "ramadan", "catering"];
const titleLimit = 60;
const descriptionLimit = 160;

export function AdminSiteSettings({
  initialSite,
  siteUrl,
  ar,
  onNotice,
}: {
  initialSite: SiteSettings;
  siteUrl: string;
  ar: boolean;
  onNotice: (message: string) => void;
}) {
  const tx = (en: string, arabic: string) => (ar ? arabic : en);
  const router = useRouter();
  const [site, setSite] = useState(initialSite);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialSite));
  const dirty = JSON.stringify(site) !== savedSnapshot;
  useUnsavedGuard(dirty);
  const [saving, setSaving] = useState(false);
  const [lang, setLang] = useState<"en" | "ar">(ar ? "ar" : "en");

  function set<K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) {
    setSite((current) => ({ ...current, [key]: value }));
  }

  function setPage(key: PageKey, field: keyof SiteSettings["pages"][PageKey], value: Localized) {
    setSite((current) => ({ ...current, pages: { ...current.pages, [key]: { ...current.pages[key], [field]: value } } }));
  }

  function setFaq(index: number, next: FaqEntry) {
    setSite((current) => ({ ...current, faqs: current.faqs.map((entry, entryIndex) => (entryIndex === index ? next : entry)) }));
  }

  function moveFaq(index: number, step: -1 | 1) {
    setSite((current) => {
      const target = index + step;
      if (target < 0 || target >= current.faqs.length) return current;
      const faqs = [...current.faqs];
      [faqs[index], faqs[target]] = [faqs[target], faqs[index]];
      return { ...current, faqs };
    });
  }

  async function upload(file: File | undefined, key: "og_image_url" | "logo_url" | "favicon_url") {
    if (!file) return;
    const body = new FormData();
    body.set("file", file);
    const result = await uploadDishImage(body);
    if (result.ok) set(key, result.url);
    else onNotice(tx("The image was not uploaded. Use a JPG, PNG, or WebP under 4 MB.", "لم تُرفع الصورة. استخدم JPG أو PNG أو WebP أقل من ٤ ميغابايت."));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    const result = await saveSiteSettings(site);
    setSaving(false);
    if (result.ok) {
      setSite(result.settings);
      setSavedSnapshot(JSON.stringify(result.settings));
      onNotice(tx("Site and SEO saved. The live website uses them now.", "تم حفظ الموقع وتحسين البحث. الموقع يستخدمها الآن."));
      router.refresh();
    } else {
      onNotice(tx("Site settings could not be saved. Try again.", "تعذر حفظ إعدادات الموقع. حاول مرة أخرى."));
    }
  }

  const loc = (value: Localized) => value[lang];
  const patch = (value: Localized, text: string): Localized => ({ ...value, [lang]: text });
  const langName = lang === "ar" ? tx("Arabic", "العربية") : tx("English", "الإنجليزية");

  return (
    <form className="mt-5 space-y-4" onSubmit={(event) => void submit(event)}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">{tx("Site & SEO", "الموقع وتحسين البحث")}</h2>
          <p className="text-sm text-mute">
            {tx("Every text, search snippet, and business fact on the public site. Edit one language at a time.", "كل النصوص ونتائج البحث وبيانات المطعم في الموقع. عدّل لغة واحدة في كل مرة.")}
          </p>
        </div>
        <div className="inline-flex rounded-full bg-mist p-1" role="group" aria-label={tx("Language", "اللغة")}>
          {(["en", "ar"] as const).map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
              className={`min-h-9 rounded-full px-4 text-sm font-semibold ${lang === code ? "bg-ink text-white" : "text-ink"}`}
            >
              {code === "en" ? "English" : "العربية"}
            </button>
          ))}
        </div>
      </div>

      <Card title={tx("Search results and sharing", "نتائج البحث والمشاركة")}>
        {pageKeys.map((key) => {
          const copy = site.pages[key];
          return (
            <fieldset key={key} className="space-y-3 rounded-2xl border border-line p-3">
              <legend className="px-1 text-sm font-semibold text-ink">{pageName(key, ar)}</legend>
              <SnippetPreview
                url={`${siteUrl}/${lang}${key === "home" ? "" : key === "ramadan" ? "/ramadan-offers" : "/catering"}`}
                title={loc(copy.seo_title)}
                description={loc(copy.seo_description)}
              />
              <Text label={`${tx("Search title", "عنوان البحث")} · ${langName}`} value={loc(copy.seo_title)} limit={titleLimit} onChange={(text) => setPage(key, "seo_title", patch(copy.seo_title, text))} dir={lang} />
              <Text label={`${tx("Search description", "وصف البحث")} · ${langName}`} value={loc(copy.seo_description)} limit={descriptionLimit} multiline onChange={(text) => setPage(key, "seo_description", patch(copy.seo_description, text))} dir={lang} />
              <Text label={`${tx("Small label above the heading", "العنوان الصغير")} · ${langName}`} value={loc(copy.eyebrow)} onChange={(text) => setPage(key, "eyebrow", patch(copy.eyebrow, text))} dir={lang} />
              <Text label={`${tx("Page heading (H1)", "عنوان الصفحة")} · ${langName}`} value={loc(copy.heading)} onChange={(text) => setPage(key, "heading", patch(copy.heading, text))} dir={lang} />
              <Text label={`${tx("Intro text", "نص المقدمة")} · ${langName}`} value={loc(copy.intro)} multiline onChange={(text) => setPage(key, "intro", patch(copy.intro, text))} dir={lang} />
            </fieldset>
          );
        })}
        <Text
          label={`${tx("Dish page title", "عنوان صفحة الطبق")} · ${langName}`}
          hint={tx("{name}, {city}, and {brand} are filled in for each dish.", "يُستبدل {name} و{city} و{brand} لكل طبق.")}
          value={loc(site.dish_title_template)}
          onChange={(text) => set("dish_title_template", patch(site.dish_title_template, text))}
          dir={lang}
        />
        <Text
          label={`${tx("Search keywords", "كلمات البحث")} · ${langName}`}
          hint={tx("Separate with commas.", "افصل بينها بفواصل.")}
          value={loc(site.keywords)}
          multiline
          onChange={(text) => set("keywords", patch(site.keywords, text))}
          dir={lang}
        />
        <ImageField
          label={tx("Share image (WhatsApp, Facebook, X)", "صورة المشاركة")}
          hint={tx("1200 × 630 works best. The logo is used when this is empty.", "المقاس الأفضل ١٢٠٠ × ٦٣٠. يُستخدم الشعار إذا تُركت فارغة.")}
          value={site.og_image_url}
          onChange={(value) => set("og_image_url", value)}
          onUpload={(file) => void upload(file, "og_image_url")}
          uploadLabel={tx("Upload", "رفع")}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label={tx("Google Search Console code", "رمز Google Search Console")} hint={tx("Only the content value of the meta tag.", "قيمة content فقط.")} value={site.google_verification} onChange={(text) => set("google_verification", text)} />
          <Text label={tx("Bing Webmaster code", "رمز Bing Webmaster")} value={site.bing_verification} onChange={(text) => set("bing_verification", text)} />
        </div>
      </Card>

      <Card title={tx("Business details for Google", "بيانات المطعم لمحرك البحث")}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label={`${tx("Full business name", "الاسم الكامل للمطعم")} · ${langName}`} value={loc(site.legal_name)} onChange={(text) => set("legal_name", patch(site.legal_name, text))} dir={lang} />
          <Text label={`${tx("City", "المدينة")} · ${langName}`} hint={tx("The English city is also part of dish page links.", "المدينة بالإنجليزية جزء من روابط صفحات الأطباق.")} value={loc(site.city)} onChange={(text) => set("city", patch(site.city, text))} dir={lang} />
          <Text label={tx("Opens (24h)", "يفتح (٢٤ ساعة)")} value={site.opens} type="time" onChange={(text) => set("opens", text)} />
          <Text label={tx("Closes (24h)", "يغلق (٢٤ ساعة)")} hint={tx("Earlier than opening means after midnight.", "إذا كان قبل الافتتاح فهو بعد منتصف الليل.")} value={site.closes} type="time" onChange={(text) => set("closes", text)} />
          <Text label={tx("Latitude", "خط العرض")} value={String(site.latitude)} onChange={(text) => set("latitude", text as unknown as number)} />
          <Text label={tx("Longitude", "خط الطول")} value={String(site.longitude)} onChange={(text) => set("longitude", text as unknown as number)} />
          <Text label={tx("Map link (2GIS or Google Maps)", "رابط الخريطة")} value={site.map_url} onChange={(text) => set("map_url", text)} />
          <Text label={tx("Postal code", "الرمز البريدي")} value={site.postal_code} onChange={(text) => set("postal_code", text)} />
          <Text label={tx("Country code", "رمز الدولة")} value={site.country_code} onChange={(text) => set("country_code", text)} />
          <Text label={tx("Price range", "نطاق الأسعار")} hint={tx("Leave empty to use the lowest and highest menu prices.", "اتركه فارغاً لاستخدام أقل وأعلى سعر في القائمة.")} value={site.price_range} onChange={(text) => set("price_range", text)} />
        </div>
        <ListField label={tx("Cuisines", "المطابخ")} hint={tx("One per line.", "واحد في كل سطر.")} value={site.cuisines} onChange={(value) => set("cuisines", value)} />
        <ListField label={tx("Areas served", "مناطق الخدمة")} hint={tx("One area per line. Google reads these as the delivery area.", "منطقة في كل سطر. يقرأها محرك البحث كمنطقة التوصيل.")} value={site.service_areas} onChange={(value) => set("service_areas", value)} />
        <ListField label={tx("Social and listing links", "روابط التواصل والأدلة")} hint={tx("Instagram, Facebook, TikTok, Google Business, Talabat. One link per line.", "إنستغرام وفيسبوك وتيك توك وغيرها. رابط في كل سطر.")} value={site.social_links} onChange={(value) => set("social_links", value)} />
      </Card>

      <Card title={tx("Brand", "العلامة")}>
        <ImageField label={tx("Logo", "الشعار")} value={site.logo_url} onChange={(value) => set("logo_url", value)} onUpload={(file) => void upload(file, "logo_url")} uploadLabel={tx("Upload", "رفع")} />
        <ImageField
          label={tx("Browser tab icon (favicon)", "أيقونة المتصفح")}
          hint={tx("A square PNG, 512 × 512 or larger. Leave empty to use the built-in fork-and-spoon mark.", "صورة PNG مربعة ٥١٢ × ٥١٢ أو أكبر. اتركها فارغة لاستخدام الشعار المدمج.")}
          value={site.favicon_url}
          onChange={(value) => set("favicon_url", value)}
          onUpload={(file) => void upload(file, "favicon_url")}
          uploadLabel={tx("Upload", "رفع")}
        />
        <label className="flex items-center gap-3 text-sm font-medium">
          {tx("Browser theme colour", "لون المتصفح")}
          <input type="color" value={site.theme_color} onChange={(event) => set("theme_color", event.target.value)} className="h-10 w-14 rounded-lg border border-line" />
          <span className="font-mono text-xs text-mute">{site.theme_color}</span>
        </label>
        <Text label={`${tx("Footer text", "نص التذييل")} · ${langName}`} value={loc(site.footer_blurb)} multiline onChange={(text) => set("footer_blurb", patch(site.footer_blurb, text))} dir={lang} />
      </Card>

      <Card title={tx("Ramadan banner on the home page", "شريط رمضان في الصفحة الرئيسية")}>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={site.ramadan_banner_enabled} onChange={(event) => set("ramadan_banner_enabled", event.target.checked)} />
          {tx("Show the banner (the offers page stays online either way)", "إظهار الشريط (صفحة العروض تبقى متاحة دائماً)")}
        </label>
        <Text label={`${tx("Label", "العنوان الصغير")} · ${langName}`} value={loc(site.ramadan_banner.eyebrow)} onChange={(text) => set("ramadan_banner", { ...site.ramadan_banner, eyebrow: patch(site.ramadan_banner.eyebrow, text) })} dir={lang} />
        <Text label={`${tx("Heading", "العنوان")} · ${langName}`} value={loc(site.ramadan_banner.heading)} onChange={(text) => set("ramadan_banner", { ...site.ramadan_banner, heading: patch(site.ramadan_banner.heading, text) })} dir={lang} />
        <Text label={`${tx("Button", "الزر")} · ${langName}`} value={loc(site.ramadan_banner.cta)} onChange={(text) => set("ramadan_banner", { ...site.ramadan_banner, cta: patch(site.ramadan_banner.cta, text) })} dir={lang} />
      </Card>

      <Card title={tx("Questions and answers", "الأسئلة والأجوبة")}>
        <p className="text-sm text-mute">{tx("Shown on the home and Ramadan pages, and sent to Google as FAQ results.", "تظهر في الصفحة الرئيسية وصفحة رمضان، وتُرسل لمحرك البحث كأسئلة شائعة.")}</p>
        <Text label={`${tx("Label", "العنوان الصغير")} · ${langName}`} value={loc(site.faq_heading.eyebrow)} onChange={(text) => set("faq_heading", { ...site.faq_heading, eyebrow: patch(site.faq_heading.eyebrow, text) })} dir={lang} />
        <Text label={`${tx("Heading", "العنوان")} · ${langName}`} value={loc(site.faq_heading.heading)} onChange={(text) => set("faq_heading", { ...site.faq_heading, heading: patch(site.faq_heading.heading, text) })} dir={lang} />
        {site.faqs.map((faq, index) => (
          <fieldset key={faq.id} className="space-y-3 rounded-2xl border border-line p-3">
            <legend className="px-1 text-sm font-semibold text-ink">{tx(`Question ${index + 1}`, `السؤال ${index + 1}`)}</legend>
            <Text label={`${tx("Question", "السؤال")} · ${langName}`} value={loc(faq.question)} onChange={(text) => setFaq(index, { ...faq, question: patch(faq.question, text) })} dir={lang} />
            <Text label={`${tx("Answer", "الجواب")} · ${langName}`} value={loc(faq.answer)} multiline onChange={(text) => setFaq(index, { ...faq, answer: patch(faq.answer, text) })} dir={lang} />
            <div className="flex flex-wrap gap-2">
              <button type="button" className={`${btnGhost} min-h-9 px-3 text-xs`} disabled={index === 0} onClick={() => moveFaq(index, -1)}>{tx("Move up", "للأعلى")}</button>
              <button type="button" className={`${btnGhost} min-h-9 px-3 text-xs`} disabled={index === site.faqs.length - 1} onClick={() => moveFaq(index, 1)}>{tx("Move down", "للأسفل")}</button>
              <button type="button" className={`${btnGhost} min-h-9 px-3 text-xs text-[#e31c23]`} onClick={() => set("faqs", site.faqs.filter((_, entryIndex) => entryIndex !== index))}>{tx("Remove", "حذف")}</button>
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className={btnGhost}
          onClick={() => set("faqs", [...site.faqs, { id: `faq-${Date.now()}`, question: { en: "", ar: "" }, answer: { en: "", ar: "" } }])}
        >
          {tx("Add a question", "إضافة سؤال")}
        </button>
        <p className="text-xs text-mute">{tx("A question needs at least an English or Arabic question and answer, or it is left out when saving.", "السؤال يحتاج سؤالاً وجواباً بلغة واحدة على الأقل، وإلا يُحذف عند الحفظ.")}</p>
      </Card>

      <div className="sticky bottom-0 z-10 -mx-3 space-y-2 border-t border-line bg-mist/95 px-3 py-3 backdrop-blur md:mx-0 md:rounded-2xl md:border">
        <UnsavedBadge show={dirty} label={tx("Unsaved changes", "تغييرات غير محفوظة")} />
        <button className={`${btnPrimary} w-full`} disabled={saving || !dirty} type="submit">
          {saving ? <Spinner /> : null}
          {saving ? tx("Saving", "جارٍ الحفظ") : tx("Save site & SEO", "حفظ الموقع وتحسين البحث")}
        </button>
      </div>
    </form>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function Text({
  label,
  value,
  onChange,
  hint,
  limit,
  multiline = false,
  type = "text",
  dir,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  limit?: number;
  multiline?: boolean;
  type?: string;
  dir?: "en" | "ar";
}) {
  const over = limit != null && value.length > limit;
  const direction = dir === "ar" ? "rtl" : dir === "en" ? "ltr" : undefined;
  return (
    <label className="block text-sm font-medium">
      <span className="flex items-baseline justify-between gap-2">
        {label}
        {limit != null ? <span className={`text-xs tabular-nums ${over ? "font-semibold text-[#e31c23]" : "text-mute"}`}>{value.length}/{limit}</span> : null}
      </span>
      {multiline ? (
        <textarea className={`${fieldClass} mt-1 min-h-20`} dir={direction} value={value} onChange={(event) => onChange(event.target.value)} />
      ) : (
        <input className={`${fieldClass} mt-1`} dir={direction} type={type} value={value} onChange={(event) => onChange(event.target.value)} />
      )}
      {hint ? <span className="mt-1 block text-xs font-normal text-mute">{hint}</span> : null}
    </label>
  );
}

function ListField({ label, hint, value, onChange }: { label: string; hint?: string; value: string[]; onChange: (value: string[]) => void }) {
  const [draft, setDraft] = useState(value.join("\n"));
  return (
    <label className="block text-sm font-medium">
      {label}
      <textarea
        className={`${fieldClass} mt-1 min-h-24`}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          onChange(event.target.value.split("\n").map((entry) => entry.trim()).filter(Boolean));
        }}
      />
      {hint ? <span className="mt-1 block text-xs font-normal text-mute">{hint}</span> : null}
    </label>
  );
}

function ImageField({
  label,
  hint,
  value,
  onChange,
  onUpload,
  uploadLabel,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  onUpload: (file: File | undefined) => void;
  uploadLabel: string;
}) {
  return (
    <div className="space-y-2">
      <Text label={label} hint={hint} value={value} onChange={onChange} />
      <div className="flex items-center gap-3">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of any uploaded or pasted URL
          <img src={value} alt="" className="h-14 w-24 rounded-lg border border-line object-cover" />
        ) : null}
        <label className={`${btnGhost} min-h-9 cursor-pointer px-3 text-xs`}>
          {uploadLabel}
          <input className="sr-only" type="file" accept="image/*" onChange={(event) => onUpload(event.target.files?.[0])} />
        </label>
      </div>
    </div>
  );
}

function SnippetPreview({ url, title, description }: { url: string; title: string; description: string }) {
  const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
  return (
    <div className="rounded-xl bg-mist p-3" aria-hidden="true">
      <p className="truncate text-xs text-[#4d5156]">{url}</p>
      <p className="mt-0.5 truncate text-lg leading-snug text-[#1a0dab]">{cut(title, titleLimit) || "—"}</p>
      <p className="mt-0.5 line-clamp-2 text-sm text-[#4d5156]">{cut(description, descriptionLimit) || "—"}</p>
    </div>
  );
}

function pageName(key: PageKey, ar: boolean) {
  const names: Record<PageKey, [string, string]> = {
    home: ["Home page", "الصفحة الرئيسية"],
    ramadan: ["Ramadan offers page", "صفحة عروض رمضان"],
    catering: ["Tray order page", "صفحة طلب الصواني"],
  };
  return ar ? names[key][1] : names[key][0];
}
