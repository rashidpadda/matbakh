import { faqs } from "@/lib/site-config";

export function FaqSection({ locale }: { locale: string }) {
  const ar = locale === "ar";
  return (
    <section id="faq" className="mx-auto max-w-6xl px-4 py-8 md:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-saffron">{ar ? "أسئلة الشارقة" : "Sharjah questions"}</p>
      <h2 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        {ar ? "برياني وبلاو وإفطار رمضان في الشارقة." : "Biryani, pulao, and Ramadan iftar in Sharjah."}
      </h2>
      <div className="mt-6 grid gap-3">
        {faqs.map((item) => (
          <article key={item.q_en} className="rounded-2xl border border-line bg-white p-5">
            <h3 className="font-semibold text-ink">{ar ? item.q_ar : item.q_en}</h3>
            <p className="mt-2 text-sm leading-6 text-mute">{ar ? item.a_ar : item.a_en}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
