"use client";

import { Spinner } from "@/components/ui/Spinner";
import { UnsavedBadge } from "@/components/ui/UnsavedBadge";
import { useUnsavedGuard } from "@/components/ui/useUnsavedGuard";
import { useMemo, useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { saveTextOverrides } from "@/app/actions/admin";
import { btnGhost, btnPrimary, fieldClass } from "@/lib/styles";
import type { TextOverrides } from "@/lib/text-overrides";

const sectionNames: Record<string, [string, string]> = {
  meta: ["Browser tab titles", "عناوين المتصفح"],
  nav: ["Top menu", "القائمة العلوية"],
  hero: ["Home page top", "أعلى الصفحة الرئيسية"],
  trust: ["Home page promises", "وعود الصفحة الرئيسية"],
  menu: ["Menu section", "قسم القائمة"],
  spices: ["Spice levels", "مستويات الحرارة"],
  catering: ["Tray order", "طلب الصواني"],
  cart: ["Cart and checkout", "السلة والدفع"],
  zones: ["Delivery areas", "مناطق التوصيل"],
  footer: ["Footer", "التذييل"],
  pages: ["Dish and offer pages", "صفحات الأطباق والعروض"],
  account: ["Customer account", "حساب العميل"],
  status: ["Order status", "حالة الطلب"],
  payment: ["Payment", "الدفع"],
  errors: ["Error messages", "رسائل الخطأ"],
  kitchen: ["Kitchen screen", "شاشة المطبخ"],
  admin: ["Staff desk", "مكتب الموظفين"],
  login: ["Staff login", "دخول الموظفين"],
};

export function AdminTextEditor({
  baseEn,
  baseAr,
  initialOverrides,
  ar,
  onNotice,
}: {
  baseEn: Record<string, string>;
  baseAr: Record<string, string>;
  initialOverrides: TextOverrides;
  ar: boolean;
  onNotice: (message: string) => void;
}) {
  const tx = (en: string, arabic: string) => (ar ? arabic : en);
  const router = useRouter();
  const [overrides, setOverrides] = useState<TextOverrides>(initialOverrides);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialOverrides));
  const dirty = JSON.stringify(overrides) !== savedSnapshot;
  useUnsavedGuard(dirty);
  const [query, setQuery] = useState("");
  const [section, setSection] = useState("hero");
  const [onlyEdited, setOnlyEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refused, setRefused] = useState<string[]>([]);

  const sections = useMemo(() => [...new Set(Object.keys(baseEn).map((key) => key.split(".")[0]))], [baseEn]);
  const edited = (key: string) => Boolean(overrides[key]?.en || overrides[key]?.ar);

  const keys = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return Object.keys(baseEn).filter((key) => {
      if (onlyEdited && !edited(key)) return false;
      if (needle) {
        const haystack = [key, baseEn[key], baseAr[key], overrides[key]?.en, overrides[key]?.ar].join(" ").toLowerCase();
        return haystack.includes(needle);
      }
      return onlyEdited || key.split(".")[0] === section;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- edited() reads overrides, listed below
  }, [baseEn, baseAr, overrides, query, section, onlyEdited]);

  function update(key: string, locale: "en" | "ar", value: string) {
    setOverrides((current) => {
      const base = locale === "en" ? baseEn[key] : baseAr[key];
      const entry = { ...current[key], [locale]: value === base ? undefined : value };
      const next = { ...current };
      if (entry.en || entry.ar) next[key] = entry;
      else delete next[key];
      return next;
    });
  }

  function reset(key: string) {
    setOverrides((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function save() {
    setSaving(true);
    const result = await saveTextOverrides(overrides);
    setSaving(false);
    if (result.ok) {
      setRefused([]);
      setOverrides(result.overrides);
      setSavedSnapshot(JSON.stringify(result.overrides));
      onNotice(tx("Website text saved. The live website uses it now.", "تم حفظ نصوص الموقع. الموقع يستخدمها الآن."));
      router.refresh();
    } else if (result.error === "placeholders" && "refused" in result) {
      setRefused(result.refused);
      onNotice(tx("Some texts use a {placeholder} that does not exist. Fix the ones marked in red.", "بعض النصوص تستخدم {متغيراً} غير موجود. صحّح المعلّم بالأحمر."));
    } else {
      onNotice(tx("Website text could not be saved. Try again.", "تعذر حفظ نصوص الموقع. حاول مرة أخرى."));
    }
  }

  const editedCount = Object.keys(overrides).length;

  return (
    <section className="mt-5 space-y-4">
      <div className="space-y-3 rounded-2xl border border-line bg-white p-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">{tx("Website text", "نصوص الموقع")}</h2>
          <p className="text-sm text-mute">
            {tx(
              "Every button, label, and message customers see. Leave a box as it is to keep the original. Words in {curly brackets} are filled in by the site and must stay.",
              "كل زر وعنوان ورسالة يراها العميل. اترك الخانة كما هي للإبقاء على الأصل. الكلمات بين {أقواس} يملؤها الموقع ويجب أن تبقى.",
            )}
          </p>
        </div>
        <input className={fieldClass} type="search" placeholder={tx("Search all text", "ابحث في كل النصوص")} value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="chip-row flex gap-2 overflow-x-auto">
          {sections.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={!query && !onlyEdited && section === key}
              onClick={() => {
                setSection(key);
                setQuery("");
                setOnlyEdited(false);
              }}
              className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold ${!query && !onlyEdited && section === key ? "bg-ink text-white" : "bg-mist text-ink"}`}
            >
              {sectionNames[key] ? sectionNames[key][ar ? 1 : 0] : key}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={onlyEdited}
            onClick={() => setOnlyEdited(!onlyEdited)}
            className={`min-h-9 shrink-0 rounded-full px-3 text-xs font-semibold ${onlyEdited ? "bg-saffron text-white" : "bg-saffron-tint text-ink"}`}
          >
            {tx(`Edited (${editedCount})`, `المعدّل (${editedCount})`)}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {keys.length === 0 ? <p className="rounded-2xl bg-white p-4 text-sm text-mute">{tx("Nothing matches.", "لا توجد نتائج.")}</p> : null}
        {keys.map((key) => {
          const bad = refused.filter((entry) => entry.startsWith(`${key} (`));
          return (
            <article key={key} className={`space-y-2 rounded-2xl border bg-white p-4 ${bad.length ? "border-[#e31c23]" : "border-line"}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-xs text-mute">{key}</p>
                {edited(key) ? (
                  <button type="button" className={`${btnGhost} min-h-8 px-3 text-xs`} onClick={() => reset(key)}>
                    {tx("Reset to original", "استعادة الأصل")}
                  </button>
                ) : null}
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                {(["en", "ar"] as const).map((locale) => {
                  const base = locale === "en" ? baseEn[key] : baseAr[key];
                  const value = overrides[key]?.[locale] ?? base ?? "";
                  const long = (base ?? "").length > 70;
                  return (
                    <label key={locale} className="block text-xs font-semibold text-mute">
                      {locale === "en" ? "English" : "العربية"}
                      {long ? (
                        <textarea className={`${fieldClass} mt-1 min-h-20 text-sm font-normal text-ink`} dir={locale === "ar" ? "rtl" : "ltr"} value={value} onChange={(event) => update(key, locale, event.target.value)} />
                      ) : (
                        <input className={`${fieldClass} mt-1 text-sm font-normal text-ink`} dir={locale === "ar" ? "rtl" : "ltr"} value={value} onChange={(event) => update(key, locale, event.target.value)} />
                      )}
                    </label>
                  );
                })}
              </div>
              {/\{\w+\}/.test(baseEn[key]) ? (
                <p className="text-xs text-mute">
                  {tx("Keep: ", "أبقِ: ")}
                  <span className="font-mono">{[...new Set(baseEn[key].match(/\{\w+\}/g))].join(" ")}</span>
                </p>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="sticky bottom-0 z-10 -mx-3 space-y-2 border-t border-line bg-mist/95 px-3 py-3 backdrop-blur md:mx-0 md:rounded-2xl md:border">
        <UnsavedBadge show={dirty} label={tx("Unsaved changes", "تغييرات غير محفوظة")} />
        <button className={`${btnPrimary} w-full`} disabled={saving || !dirty} type="button" onClick={() => void save()}>
          {saving ? <Spinner /> : null}
          {saving ? tx("Saving", "جارٍ الحفظ") : tx("Save website text", "حفظ نصوص الموقع")}
        </button>
      </div>
    </section>
  );
}
