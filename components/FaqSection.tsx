import { pick } from "@/lib/site-settings-schema";
import type { SiteSettings } from "@/lib/types";

export function FaqSection({ locale, site }: { locale: string; site: SiteSettings }) {
  if (site.faqs.length === 0) return null;
  return (
    <section id="faq" className="mx-auto max-w-6xl px-4 py-8 md:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{pick(site.faq_heading.eyebrow, locale)}</p>
      <h2 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{pick(site.faq_heading.heading, locale)}</h2>
      <div className="mt-6 grid gap-3">
        {site.faqs.map((item, index) => (
          <details key={item.id} className="faq-item reveal group rounded-2xl border border-line bg-white p-5 transition-colors open:border-saffron/40" open={index === 0}>
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <h3>{pick(item.question, locale)}</h3>
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-saffron-tint text-saffron transition-transform duration-300 group-open:rotate-180" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </summary>
            <p className="mt-2 text-sm leading-6 text-mute">{pick(item.answer, locale)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
