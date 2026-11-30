import { getTourismLicence } from "@/lib/tourism-licences";

type Locale = "ar" | "en";

const labels = {
  ar: {
    heading: "بيانات الترخيص السياحي",
    note: "مرخّص من وزارة السياحة",
    tradeName: "الاسم التجاري",
    licence: "رقم الترخيص",
    type: "نوع المرفق",
    classification: "فئة التصنيف",
  },
  en: {
    heading: "Tourism licence details",
    note: "Licensed by the Ministry of Tourism",
    tradeName: "Trade name",
    licence: "Licence number",
    type: "Facility type",
    classification: "Classification",
  },
} as const;

/** Licence card shown near the top of each property page. */
export function TourismLicenceCard({ slug, locale }: { slug: string; locale: Locale }) {
  const licence = getTourismLicence(slug);
  if (!licence) return null;
  const t = labels[locale];
  const rows = [
    [t.tradeName, locale === "ar" ? licence.tradeNameAr : licence.tradeNameEn],
    [t.licence, licence.licenceNumber],
    [t.type, locale === "ar" ? licence.facilityTypeAr : licence.facilityTypeEn],
    [t.classification, locale === "ar" ? licence.classificationAr : licence.classificationEn],
  ];

  return (
    <section
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      aria-label={t.heading}
      data-testid="tourism-licence"
    >
      <div className="content-card">
        <span className="eyebrow">{t.heading}</span>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs font-semibold text-[var(--text-secondary)]">{label}</dt>
              <dd className="mt-1 text-base font-bold text-[var(--primary)]">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-[var(--text-secondary)]">{t.note}</p>
      </div>
    </section>
  );
}

