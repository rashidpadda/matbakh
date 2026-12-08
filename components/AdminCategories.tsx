"use client";

import { Spinner } from "@/components/ui/Spinner";
import { UnsavedBadge } from "@/components/ui/UnsavedBadge";
import { useUnsavedGuard } from "@/components/ui/useUnsavedGuard";
import { useState } from "react";
import { useRouter } from "@/i18n/navigation";
import { saveCategories } from "@/app/actions/admin";
import { btnGhost, btnPrimary, fieldClass } from "@/lib/styles";
import type { Category, MenuItem } from "@/lib/types";

type Draft = { id: string; name_en: string; name_ar: string };

export function AdminCategories({
  categories,
  items,
  ar,
  onSaved,
  onNotice,
}: {
  categories: Category[];
  items: MenuItem[];
  ar: boolean;
  onSaved: (next: Category[]) => void;
  onNotice: (message: string) => void;
}) {
  const tx = (en: string, arabic: string) => (ar ? arabic : en);
  const router = useRouter();
  const [rows, setRows] = useState<Draft[]>(categories.map(({ id, name_en, name_ar }) => ({ id, name_en, name_ar })));
  const [saving, setSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(categories.map(({ id, name_en, name_ar }) => ({ id, name_en, name_ar }))));
  const dirty = JSON.stringify(rows) !== savedSnapshot;
  useUnsavedGuard(dirty);
  const count = (id: string) => items.filter((item) => item.category_id === id).length;

  function move(index: number, step: -1 | 1) {
    const target = index + step;
    if (target < 0 || target >= rows.length) return;
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);
  }

  async function save() {
    setSaving(true);
    const result = await saveCategories(rows);
    setSaving(false);
    if (result.ok) {
      onSaved(result.categories);
      const next = result.categories.map(({ id, name_en, name_ar }) => ({ id, name_en, name_ar }));
      setRows(next);
      setSavedSnapshot(JSON.stringify(next));
      onNotice(tx("Categories saved. The menu filters use them now.", "تم حفظ التصنيفات. فلاتر القائمة تستخدمها الآن."));
      router.refresh();
    } else if (result.error === "in-use") {
      onNotice(tx("A category with dishes cannot be removed. Move its dishes first.", "لا يمكن حذف تصنيف فيه أطباق. انقل الأطباق أولاً."));
    } else if (result.error === "name") {
      onNotice(tx("Every category needs an English name of at least 2 letters.", "كل تصنيف يحتاج اسماً إنجليزياً من حرفين على الأقل."));
    } else {
      onNotice(tx("Categories could not be saved. Try again.", "تعذر حفظ التصنيفات. حاول مرة أخرى."));
    }
  }

  return (
    <details className="mt-4 rounded-2xl border border-line bg-white p-4">
      <summary className="cursor-pointer text-sm font-semibold text-ink">
        {tx(`Menu categories (${rows.length})`, `تصنيفات القائمة (${rows.length})`)}
      </summary>
      <p className="mt-2 text-sm text-mute">
        {tx("These are the filter buttons above the menu, in this order. Empty categories are hidden on the website.", "هذه أزرار التصفية فوق القائمة بهذا الترتيب. التصنيفات الفارغة لا تظهر في الموقع.")}
      </p>
      <div className="mt-3 space-y-2">
        {rows.map((row, index) => {
          const dishes = row.id ? count(row.id) : 0;
          return (
            <div key={row.id || `new-${index}`} className="grid gap-2 rounded-xl border border-line p-3 sm:grid-cols-[1fr_1fr_auto]">
              <input className={fieldClass} aria-label={tx("English name", "الاسم بالإنجليزية")} placeholder={tx("English name", "الاسم بالإنجليزية")} value={row.name_en} onChange={(event) => setRows(rows.map((entry, entryIndex) => (entryIndex === index ? { ...entry, name_en: event.target.value } : entry)))} />
              <input className={fieldClass} dir="rtl" aria-label={tx("Arabic name", "الاسم بالعربية")} placeholder={tx("Arabic name", "الاسم بالعربية")} value={row.name_ar} onChange={(event) => setRows(rows.map((entry, entryIndex) => (entryIndex === index ? { ...entry, name_ar: event.target.value } : entry)))} />
              <div className="flex flex-wrap items-center gap-1">
                <span className="me-1 text-xs text-mute">{tx(`${dishes} dishes`, `${dishes} أطباق`)}</span>
                <button type="button" className={`${btnGhost} min-h-9 px-3 text-xs`} disabled={index === 0} onClick={() => move(index, -1)} aria-label={tx("Move up", "للأعلى")}>↑</button>
                <button type="button" className={`${btnGhost} min-h-9 px-3 text-xs`} disabled={index === rows.length - 1} onClick={() => move(index, 1)} aria-label={tx("Move down", "للأسفل")}>↓</button>
                <button
                  type="button"
                  className={`${btnGhost} min-h-9 px-3 text-xs text-[#e31c23]`}
                  disabled={dishes > 0 || rows.length === 1}
                  title={dishes > 0 ? tx("Move its dishes first", "انقل الأطباق أولاً") : undefined}
                  onClick={() => setRows(rows.filter((_, entryIndex) => entryIndex !== index))}
                >
                  {tx("Remove", "حذف")}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className={btnGhost} onClick={() => setRows([...rows, { id: "", name_en: "", name_ar: "" }])}>
          {tx("Add category", "إضافة تصنيف")}
        </button>
        <button type="button" className={btnPrimary} disabled={saving || !dirty} onClick={() => void save()}>
          {saving ? <Spinner /> : null}
          {saving ? tx("Saving", "جارٍ الحفظ") : tx("Save categories", "حفظ التصنيفات")}
        </button>
        <UnsavedBadge show={dirty} label={tx("Unsaved changes", "تغييرات غير محفوظة")} />
      </div>
    </details>
  );
}
