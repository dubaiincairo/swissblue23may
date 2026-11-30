import { getTourismLicence, tourismLicences } from "@/lib/tourism-licences";

type Locale = "ar" | "en";

const labels = {
  ar: {
    heading: "بيانات الترخيص السياحي",
    note: "مرخّص من وزارة السياحة في المملكة العربية السعودية",
    tradeName: "الاسم التجاري",
    licence: "رقم الترخيص",
    type: "نوع المرفق",
    classification: "فئة التصنيف",
    footerHeading: "التراخيص السياحية",
  },
  en: {
    heading: "Tourism licence details",
    note: "Licensed by the Ministry of Tourism, Kingdom of Saudi Arabia",
    tradeName: "Trade name",
    licence: "Licence number",
    type: "Facility type",
    classification: "Classification",
    footerHeading: "Tourism licences",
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
      className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8"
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

/** One line per licensed property, shown in the site footer on every page. */
export function TourismLicenceFooter({ locale }: { locale: Locale }) {
  const t = labels[locale];
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 text-xs leading-6 text-[var(--text-secondary)] sm:px-6 lg:px-8">
      <span className="font-semibold">{t.footerHeading}: </span>
      {tourismLicences.map((item, index) => (
        <span key={item.slug}>
          {index > 0 ? " · " : ""}
          {locale === "ar"
            ? `${item.tradeNameAr} (${item.cityAr}) — ترخيص رقم ${item.licenceNumber} — ${item.facilityTypeAr}، فئة ${item.classificationAr}`
            : `${item.tradeNameEn} (${item.cityEn}) — Licence No. ${item.licenceNumber} — ${item.facilityTypeEn}, ${item.classificationEn} class`}
        </span>
      ))}
    </div>
  );
}
