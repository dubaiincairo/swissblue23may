// Admin section registry + bilingual labels for the Swiss Blue content panel.
import type {
  AdminSection,
  AdminSectionTranslation,
  JsonObject,
  Language,
} from "./types";

export const languages: Record<
  Language,
  { label: string; short: string; previewHref: string }
> = {
  en: { label: "English", short: "EN", previewHref: "/en" },
  ar: { label: "العربية", short: "AR", previewHref: "/ar" },
};

export const ADMIN_GROUP_ORDER = [
  "Homepage",
  "Website",
  "Media",
  "Forms & Submissions",
  "SEO & Publishing",
  "AI Assistant",
  "Admin Settings",
] as const;

export function adminGroupLabel(group: string, language: Language) {
  if (language !== "ar") return group;

  return (
    {
      Homepage: "الصفحة الرئيسية",
      Website: "الموقع",
      Media: "الوسائط",
      "Forms & Submissions": "النماذج والطلبات",
      "SEO & Publishing": "تحسين النشر",
      "AI Assistant": "المساعد الذكي",
      "Admin Settings": "إعدادات الإدارة",
    }[group] ?? group
  );
}

export const adminSections: AdminSection[] = [
  {
    id: "seo",
    group: "SEO & Publishing",
    label: "Search & social preview",
    description:
      "Site title, meta description, keywords, favicon, theme color, and the Open Graph / Twitter image shown when the site is shared.",
    path: ["seo"],
  },
  {
    id: "seoPages",
    group: "SEO & Publishing",
    label: "Per-page SEO",
    description:
      "Title, meta description, and optional social image for each individual page. Overrides the site defaults; empty fields fall back automatically.",
    path: ["seo", "pages"],
  },
  {
    id: "analytics",
    group: "SEO & Publishing",
    label: "Analytics & Tag Manager",
    description:
      "Google Tag Manager, GA4 measurement and reporting IDs, plus consent-controlled tracking. Use IDs only; service-account credentials remain securely in Vercel.",
    path: ["seo", "analytics"],
  },
  {
    id: "cookieBanner",
    group: "SEO & Publishing",
    label: "Cookie consent banner",
    description:
      "The visitor consent message and the accept, decline, and policy-link labels shown before analytics is enabled.",
    path: ["ui", "cookie"],
  },
  {
    id: "promotionalPopups",
    group: "Website",
    label: "Promotional pop-ups",
    description:
      "Create and update timed website promotions, including copy, eligibility, dates, imagery, design style, and booking actions.",
    path: ["promotionalPopups"],
  },
  {
    id: "navGroups",
    group: "Website",
    label: "Navigation",
    description: "Main menu groups, dropdown labels, and page links.",
    path: ["navGroups"],
  },
  {
    id: "media",
    group: "Media",
    label: "Website photos",
    description: "Logo, the three hero slides, city photos, and shared images.",
    path: ["media"],
  },
  {
    id: "adminAuthBackdrop",
    group: "Media",
    label: "Admin sign-in backdrop",
    description:
      "Six sign-in background photos, crop focus, ordering, and the backdrop arrangement.",
    path: ["media", "adminAuthBackdrop"],
  },
  {
    id: "hospitalityGallery",
    group: "Media",
    label: "Hospitality gallery",
    description: "Homepage hospitality gallery photos and captions.",
    path: ["media", "gallery"],
  },
  {
    id: "diningGallery",
    group: "Media",
    label: "Dining gallery",
    description:
      "Food and dining photos shown in the Dining page gallery. Images are shared across Arabic and English.",
    path: ["media", "diningGallery"],
  },
  {
    id: "propertyGalleries",
    group: "Media",
    label: "Hotel galleries",
    description:
      "Dedicated detail-page galleries. These photos do not change Homepage Hotel Overview cards.",
    path: ["media", "propertyGalleries"],
  },
  {
    id: "footerSections",
    group: "Website",
    label: "Footer links",
    description: "Footer columns and supporting site links.",
    path: ["footerSections"],
  },
  {
    id: "footerContact",
    group: "Website",
    label: "Footer support",
    description: "Support bullets shown beside the footer booking action.",
    path: ["footerContact"],
  },
  {
    id: "footerMeta",
    group: "Website",
    label: "Footer text",
    description:
      "Footer description, city badges, support heading, contact button, and copyright lines.",
    path: ["footerMeta"],
  },
  {
    id: "social",
    group: "SEO & Publishing",
    label: "Social media links",
    description:
      "Profile URLs for the clickable social icons in the footer. Leave a field blank to hide that icon. Set a link in either language and it shows everywhere.",
    path: ["social"],
  },
  {
    id: "uiText",
    group: "Website",
    label: "Site-wide UI text",
    description:
      "Book button, booking bar labels, mobile menu, payment label, and cookie banner copy.",
    path: ["ui"],
  },
  {
    id: "chatAssistant",
    group: "AI Assistant",
    label: "Chat assistant",
    description:
      "Assistant visibility, profile, portrait, greeting, quick actions, and lead confirmation messages.",
    path: ["chatAssistant"],
  },
  {
    id: "chatKnowledge",
    group: "AI Assistant",
    label: "Chat knowledge base",
    description:
      "Approved PDF documents and website links the assistant can search before answering.",
    path: ["chatKnowledge"],
  },
  {
    id: "closingCtas",
    group: "Website",
    label: "Closing CTAs (page bottoms)",
    description:
      "The booking call-to-action band at the bottom of every page: shared eyebrow + body text, and each page's title and button.",
    path: ["closingCtas"],
  },
  {
    id: "hero",
    group: "Homepage",
    label: "Hero & booking",
    description: "Main banner headline, supporting copy, and primary actions.",
    path: ["homepage", "hero"],
  },
  {
    id: "highlights",
    group: "Homepage",
    label: "Key numbers",
    description: "The four statistics displayed under the hero section.",
    path: ["homepage", "highlights"],
  },
  {
    id: "properties",
    group: "Homepage",
    label: "Hotel Overview",
    description: "The six hotel overview entries shown on the homepage.",
    path: ["homepage", "properties"],
  },
  {
    id: "loyalty",
    group: "Homepage",
    label: "Loyalty program",
    description: "Program headline, intro text, and guest benefits.",
    path: ["homepage", "loyalty"],
  },
  {
    id: "destinations",
    group: "Homepage",
    label: "Destinations",
    description: "Jeddah and Riyadh cards, plus Jazan coming-soon guidance.",
    path: ["homepage", "destinations"],
  },
  {
    id: "offers",
    group: "Homepage",
    label: "Offers",
    description: "Business, family, and monthly-stay offer blocks.",
    path: ["homepage", "offers"],
  },
  {
    id: "services",
    group: "Homepage",
    label: "Services",
    description: "Service section text and amenity list.",
    path: ["homepage", "services"],
  },
  {
    id: "categories",
    group: "Homepage",
    label: "Stay categories",
    description: "Hotel, apart-hotel, and serviced-apartment comparison.",
    path: ["homepage", "categories"],
  },
  {
    id: "testimonials",
    group: "Homepage",
    label: "Guest testimonials",
    description:
      "Reviews shown on the homepage. Pull real testimonials from Google Maps, Booking.com, Agoda, Expedia, and other platforms.",
    path: ["homepage", "testimonials"],
  },
  {
    id: "cta",
    group: "Homepage",
    label: "Closing CTA",
    description: "Final booking call-to-action at the bottom of the page.",
    path: ["homepage", "cta"],
  },
  {
    id: "homepageFaq",
    group: "Homepage",
    label: "Homepage FAQ",
    description: "Questions shown near the bottom of the homepage.",
    path: ["faq", "homepage"],
  },
  {
    id: "hotelsSubpage",
    group: "Website",
    label: "Hotels page",
    description: "Hotels page hero and introduction text.",
    path: ["subpages", "hotelsPage"],
  },
  {
    id: "roomsSuitesPage",
    group: "Website",
    label: "Rooms & Suites page",
    description:
      "Rooms page hero, classification principles, table intro, and classifications table.",
    path: ["subpages", "roomsSuites"],
  },
  {
    id: "servicedApartmentsPage",
    group: "Website",
    label: "Serviced Apartments page",
    description: "Serviced Apartments page hero banner.",
    path: ["subpages", "servicedApartments"],
  },
  {
    id: "amenitiesServicesPage",
    group: "Website",
    label: "Amenities & Services page",
    description: "Amenities & Services page hero banner.",
    path: ["subpages", "amenitiesServices"],
  },
  {
    id: "propertyFaq",
    group: "Website",
    label: "Property FAQ",
    description: "Questions shown on every hotel detail page.",
    path: ["faq", "property"],
  },
  {
    id: "destinationsSubpage",
    group: "Website",
    label: "Destinations page",
    description: "Destinations page hero banner.",
    path: ["subpages", "destinationsPage"],
  },
  {
    id: "diningPage",
    group: "Website",
    label: "Dining page",
    description:
      "Dining page hero banner, introduction text, and food services list.",
    path: ["subpages", "dining"],
  },
  {
    id: "offersSubpage",
    group: "Website",
    label: "Offers page",
    description: "Offers page hero, main offers, and booking benefits lists.",
    path: ["subpages", "offersPage"],
  },
  {
    id: "loyaltySubpage",
    group: "Website",
    label: "Loyalty page",
    description: "Loyalty page hero banner.",
    path: ["subpages", "loyaltyPage"],
  },
  {
    id: "corporateDealsSubpage",
    group: "Website",
    label: "Corporate Deals page",
    description: "Corporate Deals page hero banner.",
    path: ["subpages", "corporateDealsPage"],
  },
  {
    id: "b2bForm",
    group: "Forms & Submissions",
    label: "B2B — request form",
    description:
      "Corporate (B2B) request form: intro, step headings, every field label, and dropdown options.",
    path: ["subpages", "corporateDealsPage", "requestForm"],
  },
  {
    id: "meetingsEventsPage",
    group: "Website",
    label: "Meetings & Events page",
    description:
      "Meetings page hero, intro, documents, and corporate deal features.",
    path: ["subpages", "meetingsEvents"],
  },
  {
    id: "groupBookingsPage",
    group: "Website",
    label: "Group Bookings page",
    description:
      "Group Bookings page hero, introduction text, and requirements list.",
    path: ["subpages", "groupBookings"],
  },
  {
    id: "careersSubpage",
    group: "Website",
    label: "Careers page",
    description: "Hero, why-join cards, departments, and apply panel.",
    path: ["subpages", "careersPage"],
  },
  {
    id: "careersForm",
    group: "Forms & Submissions",
    label: "Careers — jobs & application form",
    description:
      "Workplace culture cards, the job openings list, and the application form labels and messages.",
    path: ["subpages", "careersPage", "recruitment"],
  },
  {
    id: "csrSubpage",
    group: "Website",
    label: "Social Responsibility page",
    description: "Hero, pillars, initiatives, and reporting.",
    path: ["subpages", "csrPage"],
  },
  {
    id: "reservationOfficeSubpage",
    group: "Website",
    label: "Central Reservation page",
    description:
      "Hero, channels (phone / WhatsApp / email), services, and benefits.",
    path: ["subpages", "reservationOfficePage"],
  },
  {
    id: "feedbackSubpage",
    group: "Website",
    label: "Complaints & Suggestions page",
    description:
      "Hero, channels, process steps, categories, and escalation path.",
    path: ["subpages", "feedbackPage"],
  },
  {
    id: "contactPage",
    group: "Website",
    label: "Contact page",
    description: "Contact page hero, channels lists, and direct booking intro.",
    path: ["subpages", "contact"],
  },
  {
    id: "aboutPage",
    group: "Website",
    label: "About page",
    description:
      "About page hero banner, philosophy paragraph, and brand pillars.",
    path: ["subpages", "about"],
  },
  {
    id: "faqSubpage",
    group: "Website",
    label: "FAQ page",
    description: "FAQ page hero banner.",
    path: ["subpages", "faqPage"],
  },
  {
    id: "hotelPolicyPage",
    group: "Website",
    label: "Hotel Policy page",
    description: "Hotel Policy page cover photo, headline, and policy content.",
    path: ["subpages", "hotelPolicy"],
  },
  {
    id: "faqCategories",
    group: "Website",
    label: "Full FAQ page",
    description: "FAQ categories and questions shown on the full FAQ page.",
    path: ["faq", "categories"],
  },
];

export const arabicSectionLabels: Record<string, AdminSectionTranslation> = {
  seo: {
    group: "تحسين محركات البحث",
    label: "البحث ومعاينة المشاركة",
    description:
      "عنوان الموقع، وصف ميتا، الكلمات المفتاحية، أيقونة الموقع، لون السمة، وصورة المشاركة على وسائل التواصل.",
  },
  seoPages: {
    group: "تحسين محركات البحث",
    label: "تحسين كل صفحة",
    description:
      "عنوان ووصف وصورة مشاركة اختيارية لكل صفحة على حدة. تتجاوز الإعدادات العامة، والحقول الفارغة تعود تلقائيا للقيم الافتراضية.",
  },
  analytics: {
    group: "تحسين النشر",
    label: "التحليلات ومدير العلامات",
    description:
      "معرّف Google Tag Manager ومعرّفات GA4 وإعدادات الموافقة على التتبع. استخدم المعرّفات فقط؛ تبقى بيانات حساب الخدمة آمنة في Vercel.",
  },
  cookieBanner: {
    group: "تحسين النشر",
    label: "لافتة الموافقة على الكوكيز",
    description:
      "رسالة موافقة الزائر وتسميات القبول والرفض ورابط السياسة، وتظهر قبل تفعيل التحليلات.",
  },
  promotionalPopups: {
    group: "الموقع",
    label: "النوافذ الترويجية",
    description:
      "إنشاء وتحديث عروض الموقع المؤقتة، بما يشمل النص والشروط والتواريخ والصورة ونمط التصميم وزر الحجز.",
  },
  social: {
    group: "إعدادات الموقع",
    label: "روابط التواصل الاجتماعي",
    description:
      "روابط حسابات التواصل للأيقونات القابلة للنقر في الفوتر. اترك الحقل فارغا لإخفاء الأيقونة. ضع الرابط في أي لغة ليظهر في كل مكان.",
  },
  navGroups: {
    group: "إعدادات الموقع",
    label: "القائمة الرئيسية",
    description: "مجموعات القائمة، عناوين القوائم المنسدلة، وروابط الصفحات.",
  },
  media: {
    group: "إعدادات الموقع",
    label: "صور الموقع",
    description: "الشعار، شرائح البانر الثلاث، صور المدن، والصور المشتركة.",
  },
  adminAuthBackdrop: {
    group: "إعدادات الموقع",
    label: "خلفية تسجيل دخول الإدارة",
    description:
      "ست صور لخلفية تسجيل الدخول، ونقطة الاقتصاص، والترتيب، ونمط العرض.",
  },
  hospitalityGallery: {
    group: "إعدادات الموقع",
    label: "معرض الضيافة",
    description: "صور معرض الضيافة في الصفحة الرئيسية وعناوينها.",
  },
  diningGallery: {
    group: "الوسائط",
    label: "معرض الطعام",
    description:
      "صور الطعام والمطاعم المعروضة في صفحة المطاعم. تتم مشاركة الصور بين النسختين العربية والإنجليزية.",
  },
  footerSections: {
    group: "إعدادات الموقع",
    label: "روابط الفوتر",
    description: "أعمدة الفوتر وروابط الموقع المساندة.",
  },
  footerContact: {
    group: "إعدادات الموقع",
    label: "دعم الفوتر",
    description: "نقاط الدعم المعروضة بجانب زر الحجز في الفوتر.",
  },
  footerMeta: {
    group: "إعدادات الموقع",
    label: "نصوص الفوتر",
    description:
      "وصف الفوتر، شارات المدن، عنوان الدعم، زر التواصل، وسطور حقوق النشر.",
  },
  uiText: {
    group: "إعدادات الموقع",
    label: "نصوص واجهة الموقع",
    description:
      "زر الحجز، تسميات شريط الحجز، قائمة الجوال، نص الدفع، ونص لافتة الكوكيز.",
  },
  chatAssistant: {
    group: "إعدادات الموقع",
    label: "مساعد المحادثة",
    description:
      "إظهار المساعد، ملفه التعريفي وصورته، رسالة الترحيب، الإجراءات السريعة، ورسائل تأكيد الطلبات.",
  },
  chatKnowledge: {
    group: "إعدادات الموقع",
    label: "قاعدة معرفة المحادثة",
    description:
      "ملفات PDF والروابط المعتمدة التي يبحث فيها المساعد قبل إعداد الإجابة.",
  },
  closingCtas: {
    group: "إعدادات الموقع",
    label: "نداءات الإجراء الختامية",
    description:
      "شريط الحجز أسفل كل صفحة: العنوان الفرعي والنص المشترك، وعنوان وزر كل صفحة.",
  },
  hero: {
    group: "الصفحة الرئيسية",
    label: "البانر والحجز",
    description: "عنوان البانر الرئيسي، النص المساند، وأزرار الإجراء.",
  },
  highlights: {
    group: "الصفحة الرئيسية",
    label: "الأرقام الرئيسية",
    description: "الأرقام الأربعة المعروضة أسفل البانر.",
  },
  properties: {
    group: "الصفحة الرئيسية",
    label: "نظرة عامة على الفنادق",
    description: "مدخلات نظرة عامة على الفنادق المعروضة في الصفحة الرئيسية.",
  },
  propertyGalleries: {
    group: "الوسائط",
    label: "معارض الفنادق",
    description: "معارض مستقلة لصفحات الفنادق فقط، ولا تغيّر بطاقات نظرة عامة على الفنادق في الصفحة الرئيسية.",
  },
  loyalty: {
    group: "الصفحة الرئيسية",
    label: "برنامج الولاء",
    description: "عنوان البرنامج، النص التعريفي، ومزايا الضيوف.",
  },
  destinations: {
    group: "الصفحة الرئيسية",
    label: "الوجهات",
    description: "بطاقات جدة والرياض ومحتوى افتتاح جازان قريباً.",
  },
  offers: {
    group: "الصفحة الرئيسية",
    label: "العروض",
    description: "محتوى عروض الأعمال والعائلات والإقامات الشهرية.",
  },
  services: {
    group: "الصفحة الرئيسية",
    label: "الخدمات",
    description: "نص قسم الخدمات وقائمة المرافق.",
  },
  categories: {
    group: "الصفحة الرئيسية",
    label: "فئات الإقامة",
    description: "مقارنة الفندق والشقق المخدومة.",
  },
  testimonials: {
    group: "الصفحة الرئيسية",
    label: "آراء الضيوف",
    description:
      "آراء حقيقية من ضيوفنا عبر جوجل، Booking.com، Agoda، Expedia وغيرها.",
  },
  cta: {
    group: "الصفحة الرئيسية",
    label: "دعوة الإجراء الختامية",
    description: "دعوة الحجز في نهاية الصفحة.",
  },
  homepageFaq: {
    group: "الصفحة الرئيسية",
    label: "أسئلة الصفحة الرئيسية",
    description: "الأسئلة المعروضة قرب نهاية الصفحة الرئيسية.",
  },
  hotelsSubpage: {
    group: "الإقامة",
    label: "صفحة الفنادق والوجهات",
    description: "بانر صفحة الفنادق والنص التعريفي المساعد.",
  },
  roomsSuitesPage: {
    group: "الإقامة",
    label: "صفحة الغرف والأجنحة",
    description:
      "بانر صفحة الغرف، مبادئ التصنيف، مقدمة الجدول، وجدول التصنيفات المعتمد.",
  },
  servicedApartmentsPage: {
    group: "الإقامة",
    label: "صفحة الشقق المخدومة",
    description: "بانر صفحة الشقق المخدومة والخيارات المتاحة.",
  },
  amenitiesServicesPage: {
    group: "الإقامة",
    label: "صفحة الخدمات والمرافق",
    description: "بانر صفحة الخدمات والمرافق الأساسية للضيوف.",
  },
  propertyFaq: {
    group: "الإقامة",
    label: "أسئلة صفحات الفنادق",
    description: "الأسئلة المعروضة في كل صفحة فندق.",
  },
  destinationsSubpage: {
    group: "التجربة",
    label: "صفحة المدن والوجهات",
    description: "بانر صفحة وجهات سويس بلو والمدن الرئيسية.",
  },
  diningPage: {
    group: "التجربة",
    label: "صفحة الطعام",
    description: "بانر صفحة الطعام، النص التعريفي، وقائمة خدمات الطعام.",
  },
  offersSubpage: {
    group: "العروض",
    label: "صفحة العروض",
    description: "بانر صفحة العروض، العروض الرئيسية، ومزايا الحجز المباشر.",
  },
  loyaltySubpage: {
    group: "العروض",
    label: "صفحة برنامج الولاء",
    description: "بانر صفحة برنامج الولاء والمزايا المباشرة للضيوف.",
  },
  corporateDealsSubpage: {
    group: "الأعمال",
    label: "صفحة تعاقدات الشركات",
    description: "بانر صفحة تعاقدات الشركات والتعريف بالحلول.",
  },
  b2bForm: {
    group: "الأعمال",
    label: "نموذج طلب الشركات",
    description:
      "نموذج طلب الشركات: التمهيد، عناوين الخطوات، تسميات الحقول، وخيارات القوائم المنسدلة.",
  },
  meetingsEventsPage: {
    group: "الأعمال",
    label: "صفحة الاجتماعات والمناسبات",
    description:
      "بانر صفحة الاجتماعات، النص التعريفي، المستندات، ومزايا صفقات الشركات.",
  },
  groupBookingsPage: {
    group: "الأعمال",
    label: "صفحة حجوزات المجموعات",
    description: "بانر صفحة حجوزات المجموعات، النص التعريفي، وقائمة المتطلبات.",
  },
  careersSubpage: {
    group: "المجتمع",
    label: "صفحة الوظائف",
    description: "البانر، بطاقات لماذا الانضمام، الأقسام، ولوحة التقديم.",
  },
  careersForm: {
    group: "المجتمع",
    label: "الوظائف ونموذج التقديم",
    description:
      "بطاقات ثقافة العمل، قائمة الوظائف المتاحة، وتسميات ورسائل نموذج التقديم.",
  },
  csrSubpage: {
    group: "المجتمع",
    label: "صفحة المسؤولية الاجتماعية",
    description: "البانر، الركائز، المبادرات، والشفافية.",
  },
  reservationOfficeSubpage: {
    group: "تواصل معنا",
    label: "صفحة مكتب الحجوزات المركزي",
    description:
      "البانر، قنوات التواصل (هاتف / واتساب / بريد)، الخدمات، والميزات.",
  },
  feedbackSubpage: {
    group: "تواصل معنا",
    label: "صفحة الشكاوى والاقتراحات",
    description:
      "البانر، قنوات الاستلام، خطوات المعالجة، الفئات، ومسار التصعيد.",
  },
  contactPage: {
    group: "تواصل معنا",
    label: "صفحة اتصل بنا",
    description: "بانر صفحة اتصل بنا، قنوات الاتصال، ومقدمة الحجز المباشر.",
  },
  aboutPage: {
    group: "عن الشركة",
    label: "صفحة من نحن",
    description: "بانر صفحة من نحن، فقرة الفلسفة، وركائز العلامة التجارية.",
  },
  faqSubpage: {
    group: "عن الشركة",
    label: "صفحة الأسئلة الشائعة",
    description: "بانر صفحة الأسئلة الشائعة والمعلومات المساعدة.",
  },
  hotelPolicyPage: {
    group: "الموقع",
    label: "صفحة سياسة الفنادق",
    description: "صورة الغلاف والعنوان ومحتوى سياسات الفنادق.",
  },
  faqCategories: {
    group: "عن الشركة",
    label: "صفحة الأسئلة الشائعة الكاملة",
    description:
      "تصنيفات الأسئلة والأسئلة المعروضة في صفحة الأسئلة الشائعة الكاملة.",
  },
};

export const fieldLabels: Record<string, string> = {
  siteTitle: "Main page title",
  metaDescription: "Meta description",
  keywords: "Keywords (comma-separated)",
  ogTitle: "Social share title (optional)",
  ogDescription: "Social share description (optional)",
  ogImage: "Social preview image (OG / 1200×630)",
  favicon: "Favicon (browser-tab icon)",
  twitterCard: "Twitter card type",
  twitterHandle: "Twitter @handle",
  themeColor: "Theme color (hex)",
  siteUrl: "Site URL (canonical base)",
  analytics: "Analytics & Tag Manager",
  googleTagManagerId: "Google Tag Manager container ID (GTM-...)",
  ga4MeasurementId: "GA4 measurement ID (G-...)",
  ga4PropertyId: "GA4 property ID (numbers only)",
  requireCookieConsent: "Require cookie consent before tracking",
  promotionalPopups: "Promotional pop-ups",
  displayDelayMs: "Display delay (milliseconds)",
  id: "Promotion ID (change to show again)",
  designStyle: "Design style",
  meal: "Included dinner",
  alternative: "Meal alternative",
  eligibility: "Eligibility",
  bookingWindow: "Booking period shown to guests",
  stayWindow: "Stay period shown to guests",
  activeFrom: "Pop-up starts showing",
  activeUntil: "Pop-up stops showing",
  ctaLabel: "Booking button label",
  ctaHref: "Booking button URL",
  dismissLabel: "Close button accessibility label",
  "rooms-suites": "Rooms & Suites",
  "serviced-apartments": "Serviced Apartments",
  "amenities-services": "Amenities & Services",
  "meetings-events": "Meetings & Events",
  "corporate-deals": "Corporate Deals",
  "group-bookings": "Group Bookings",
  "social-responsibility": "Social Responsibility",
  "central-reservation": "Central Reservation",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X (Twitter)",
  tiktok: "TikTok",
  snapchat: "Snapchat",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  defaultText: "Default body text",
  pages: "Per-page CTAs",
  hotelDetail: "Hotel detail page",
  titleTemplate: "Title template ({hotel} = hotel name)",
  bookNow: "Book button",
  bookingBar: "Booking bar labels",
  mobileNav: "Mobile menu labels",
  payments: "Payment label",
  cookie: "Cookie banner",
  chatAssistant: "Chat assistant",
  enabled: "Show assistant on the website",
  avatar: "Assistant portrait",
  assistantRole: "Assistant role",
  onlineLabel: "Availability label",
  welcome: "Welcome message",
  placeholder: "Message field placeholder",
  leadActions: "Quick actions",
  leadComplete: "Lead confirmation messages",
  booking: "Booking request",
  corporate: "Corporate request",
  career: "Career enquiry",
  support: "Guest support",
  accept: "Accept button",
  decline: "Decline button",
  policy: "Policy link text",
  aria: "Accessibility label",
  checkin: "Check-in label",
  checkout: "Check-out label",
  guests: "Guests label",
  culture: "Workplace culture",
  openingsIntro: "Job openings intro",
  jobs: "Job openings",
  applyLabels: "Apply section labels",
  applyForm: "Application form fields",
  responsibilities: "Responsibilities",
  qualifications: "Qualifications",
  experience: "Experience",
  skills: "Skills",
  fields: "Field labels",
  placeholders: "Field placeholders",
  steps: "Steps list",
  note: "Note",
  success: "Success message",
  sectorOptions: "Sector options",
  cityOptions: "City options",
  propertyTypeOptions: "Property type options",
  requestTypeOptions: "Request type options",
  documentsOptions: "Documents options",
  contactOptions: "Contact method options",
  cityBadges: "City badges",
  supportHeading: "Support heading",
  contactCta: "Contact button",
  tagline: "Footer tagline",
  amenities: "Amenities",
  applyIntro: "Apply panel",
  benefits: "Benefits",
  careersPage: "Careers page",
  categories: "Categories",
  categoriesIntro: "Categories intro",
  csrPage: "Social Responsibility page",
  departments: "Departments",
  departmentsIntro: "Departments intro",
  email: "Email address",
  escalationIntro: "Escalation intro",
  feedbackPage: "Complaints & Suggestions page",
  initiatives: "Initiatives",
  initiativesIntro: "Initiatives intro",
  process: "Process steps",
  reportingIntro: "Reporting intro",
  reservationOfficePage: "Central Reservation page",
  services: "Services",
  servicesIntro: "Services intro",
  whyJoin: "Why join us",
  button: "Button label",
  city: "City",
  count: "Count",
  cta: "Button label",
  description: "Description",
  destination: "Destination label",
  eyebrow: "Small heading",
  faqCategories: "FAQ categories",
  gallery: "Gallery images",
  diningGallery: "Dining gallery photos",
  hero: "Main banner",
  href: "Link URL",
  bookingUrl: "Booking URL",
  howToEnjoy: "How to enjoy",
  image: "Photo",
  arabicLogo: "Arabic logo",
  jazan: "Jazan photo",
  jeddah: "Jeddah photo",
  items: "Cards",
  label: "Label",
  landmarks: "Nearby landmarks",
  focus: "Mobile crop focus",
  links: "Links",
  logo: "Logo",
  locationHighlight: "Location highlight",
  mainHero: "Hero fallback photo",
  mainHeroSlides: "Hero photos/videos",
  adminAuthBackdrop: "Admin sign-in backdrop",
  layout: "Backdrop arrangement",
  photos: "Background photos",
  mapQuery: "Google Maps search",
  media: "Website photos",
  primaryCta: "Primary button",
  positioning: "Positioning paragraph",
  question: "Question",
  secondaryCta: "Secondary button",
  secondaryHref: "Secondary button URL",
  slug: "Page slug",
  source: "Source URL",
  platform: "Booking platform",
  quote: "Review quote",
  rating: "Rating (1–5)",
  role: "Stay type",
  name: "Guest name",
  kind: "Media type",
  summary: "Short summary",
  text: "Body text",
  title: "Title",
  type: "Type",
  unitTypes: "Unit types",
  units: "Unit count",
  value: "Value",
  philosophy: "Brand philosophy",
  pillars: "Brand pillars",
  intro: "Introduction",
  options: "Food services list",
  principles: "Principles",
  detailsIntro: "Details introduction",
  classifications: "Classifications list",
  property: "Property",
  rows: "Table rows",
  bedrooms: "Bedrooms",
  bedConfig: "Bed configuration",
  view: "View",
  bathrooms: "Bathrooms",
  livingRooms: "Living rooms",
  totalUnits: "Total units count",
  rooms: "Room numbers",
  deals: "Corporate deals feature",
  documentsIntro: "Documents intro",
  documents: "Required documents",
  channels: "Contact channels",
  bookingIntro: "Booking panel intro",
  offers: "Offers list",
  benefitsIntro: "Direct booking intro",
};

export const arabicFieldLabels: Record<string, string> = {
  siteTitle: "عنوان الصفحة الرئيسي",
  metaDescription: "وصف ميتا",
  keywords: "الكلمات المفتاحية (مفصولة بفواصل)",
  ogTitle: "عنوان المشاركة (اختياري)",
  ogDescription: "وصف المشاركة (اختياري)",
  ogImage: "صورة معاينة المشاركة (OG / 1200×630)",
  favicon: "أيقونة الموقع (Favicon)",
  twitterCard: "نوع بطاقة تويتر",
  twitterHandle: "حساب تويتر @",
  themeColor: "لون السمة (Hex)",
  siteUrl: "رابط الموقع (الأساسي)",
  analytics: "التحليلات ومدير العلامات",
  googleTagManagerId: "معرّف حاوية Google Tag Manager ‏(GTM-...)",
  ga4MeasurementId: "معرّف قياس GA4 ‏(G-...)",
  ga4PropertyId: "معرّف خاصية GA4 (أرقام فقط)",
  requireCookieConsent: "اطلب موافقة الكوكيز قبل التتبع",
  promotionalPopups: "النوافذ الترويجية",
  displayDelayMs: "تأخير الظهور (بالمللي ثانية)",
  id: "معرّف العرض (غيّره لإظهار العرض مجدداً)",
  designStyle: "نمط التصميم",
  meal: "العشاء المشمول",
  alternative: "بديل الوجبة",
  eligibility: "شروط الاستحقاق",
  bookingWindow: "فترة الحجز المعروضة للضيف",
  stayWindow: "فترة الإقامة المعروضة للضيف",
  activeFrom: "تاريخ بدء ظهور النافذة",
  activeUntil: "تاريخ توقف ظهور النافذة",
  ctaLabel: "نص زر الحجز",
  ctaHref: "رابط زر الحجز",
  dismissLabel: "وصف زر الإغلاق لقارئ الشاشة",
  "rooms-suites": "الغرف والأجنحة",
  "serviced-apartments": "الشقق المخدومة",
  "amenities-services": "المرافق والخدمات",
  "meetings-events": "الاجتماعات والفعاليات",
  "corporate-deals": "عروض الشركات",
  "group-bookings": "حجوزات المجموعات",
  "social-responsibility": "المسؤولية الاجتماعية",
  "central-reservation": "الحجز المركزي",
  instagram: "إنستغرام",
  facebook: "فيسبوك",
  x: "إكس (تويتر)",
  tiktok: "تيك توك",
  snapchat: "سناب شات",
  youtube: "يوتيوب",
  linkedin: "لينكدإن",
  defaultText: "النص الافتراضي",
  pages: "نداءات كل صفحة",
  hotelDetail: "صفحة تفاصيل الفندق",
  titleTemplate: "قالب العنوان ({hotel} = اسم الفندق)",
  bookNow: "زر الحجز",
  bookingBar: "تسميات شريط الحجز",
  mobileNav: "تسميات قائمة الجوال",
  payments: "نص الدفع",
  cookie: "لافتة الكوكيز",
  chatAssistant: "مساعد المحادثة",
  enabled: "إظهار المساعد على الموقع",
  avatar: "الصورة الرمزية للمساعد",
  assistantRole: "دور المساعد",
  onlineLabel: "حالة التوفر",
  welcome: "رسالة الترحيب",
  placeholder: "النص الإرشادي لحقل الرسالة",
  leadActions: "الإجراءات السريعة",
  leadComplete: "رسائل تأكيد الطلبات",
  booking: "طلب حجز",
  corporate: "طلب شركات",
  career: "استفسار وظيفي",
  support: "دعم الضيوف",
  complaint: "تقديم شكوى",
  accept: "زر القبول",
  decline: "زر الرفض",
  policy: "نص رابط السياسة",
  aria: "تسمية الوصول",
  checkin: "تسمية الوصول",
  checkout: "تسمية المغادرة",
  guests: "تسمية الضيوف",
  culture: "ثقافة العمل",
  openingsIntro: "تمهيد الوظائف",
  jobs: "الوظائف المتاحة",
  applyLabels: "تسميات قسم التقديم",
  applyForm: "حقول نموذج التقديم",
  responsibilities: "المسؤوليات",
  qualifications: "المؤهلات",
  experience: "الخبرة",
  skills: "المهارات",
  fields: "تسميات الحقول",
  placeholders: "النصوص التوضيحية",
  steps: "قائمة الخطوات",
  note: "ملاحظة",
  success: "رسالة النجاح",
  sectorOptions: "خيارات القطاع",
  cityOptions: "خيارات المدينة",
  propertyTypeOptions: "خيارات نوع المنشأة",
  requestTypeOptions: "خيارات نوع الطلب",
  documentsOptions: "خيارات المستندات",
  contactOptions: "خيارات وسيلة التواصل",
  cityBadges: "شارات المدن",
  supportHeading: "عنوان الدعم",
  contactCta: "زر التواصل",
  tagline: "سطر الفوتر",
  amenities: "المرافق",
  answer: "الإجابة",
  applyIntro: "لوحة التقديم",
  benefits: "المزايا",
  button: "نص الزر",
  careersPage: "صفحة الوظائف",
  categories: "الفئات",
  categoriesIntro: "تقديم الفئات",
  csrPage: "صفحة المسؤولية الاجتماعية",
  departments: "الأقسام",
  departmentsIntro: "تقديم الأقسام",
  email: "البريد الإلكتروني",
  escalationIntro: "تقديم مسار التصعيد",
  feedbackPage: "صفحة الشكاوى والاقتراحات",
  initiatives: "المبادرات",
  initiativesIntro: "تقديم المبادرات",
  process: "خطوات المعالجة",
  reportingIntro: "تقديم الشفافية",
  reservationOfficePage: "صفحة مكتب الحجوزات المركزي",
  services: "الخدمات",
  servicesIntro: "تقديم الخدمات",
  whyJoin: "لماذا الانضمام",
  city: "المدينة",
  count: "العدد",
  cta: "نص الزر",
  description: "الوصف",
  destination: "نص الوجهة",
  eyebrow: "العنوان الصغير",
  faqCategories: "تصنيفات الأسئلة الشائعة",
  gallery: "صور المعرض",
  diningGallery: "صور معرض الطعام",
  hero: "البانر الرئيسي",
  href: "رابط الصفحة",
  bookingUrl: "رابط الحجز",
  howToEnjoy: "طريقة الاستفادة",
  image: "الصورة",
  arabicLogo: "الشعار العربي",
  jazan: "صورة جازان",
  jeddah: "صورة جدة",
  items: "البطاقات",
  label: "التسمية",
  landmarks: "المعالم القريبة",
  links: "الروابط",
  logo: "الشعار",
  locationHighlight: "ميزة الموقع",
  mainHero: "صورة احتياطية للبانر",
  mainHeroSlides: "صور وفيديوهات البانر",
  adminAuthBackdrop: "خلفية تسجيل دخول الإدارة",
  layout: "نمط الخلفية",
  photos: "صور الخلفية",
  mapQuery: "بحث خرائط Google",
  media: "صور الموقع",
  primaryCta: "الزر الرئيسي",
  positioning: "نص التمركز",
  question: "السؤال",
  secondaryCta: "الزر الثانوي",
  secondaryHref: "رابط الزر الثانوي",
  slug: "رابط الصفحة المختصر",
  source: "رابط الملف",
  platform: "منصة الحجز",
  quote: "نص الرأي",
  rating: "التقييم (1–5)",
  role: "نوع الإقامة",
  name: "اسم الضيف",
  kind: "نوع الملف",
  focus: "نقطة تركيز الاقتصاص",
  summary: "الملخص",
  text: "النص",
  title: "العنوان",
  type: "النوع",
  unitTypes: "أنواع الوحدات",
  units: "عدد الوحدات",
  value: "القيمة",
  philosophy: "فلسفة العلامة",
  pillars: "ركائز العلامة",
  intro: "القسم التعريفي",
  options: "خيارات خدمات الطعام",
  principles: "مبادئ التصنيف",
  detailsIntro: "مقدمة تفاصيل الوحدات",
  classifications: "تصنيفات الوحدات",
  property: "المنشأة",
  rows: "صفوف الجدول",
  bedrooms: "غرف النوم",
  bedConfig: "تكوين الأسرّة",
  view: "الإطلالة",
  bathrooms: "دورات المياه",
  livingRooms: "غرف المعيشة",
  totalUnits: "إجمالي الوحدات",
  rooms: "أرقام الغرف",
  deals: "صفقات ومزايا الشركات",
  documentsIntro: "مقدمة المستندات المطلوبة",
  documents: "المستندات المطلوبة",
  channels: "قنوات الاتصال",
  bookingIntro: "مقدمة لوحة الحجز المباشر",
  offers: "قائمة العروض",
  benefitsIntro: "مقدمة مزايا الحجز المباشر",
};

export const fieldOrder = [
  "enabled",
  "id",
  "designStyle",
  "eyebrow",
  "title",
  "showHeadline",
  "question",
  "answer",
  "text",
  "description",
  "meal",
  "alternative",
  "eligibility",
  "bookingWindow",
  "stayWindow",
  "activeFrom",
  "activeUntil",
  "summary",
  "positioning",
  "primaryCta",
  "secondaryCta",
  "secondaryHref",
  "cta",
  "href",
  "bookingUrl",
  "button",
  "logo",
  "arabicLogo",
  "mainHero",
  "mainHeroSlides",
  "layout",
  "photos",
  "destination",
  "jeddah",
  "jazan",
  "city",
  "type",
  "units",
  "value",
  "label",
  "slug",
  "image",
  "ctaLabel",
  "ctaHref",
  "dismissLabel",
  "count",
  "unitTypes",
  "amenities",
  "benefits",
  "locationHighlight",
  "landmarks",
  "mapQuery",
  "gallery",
  "howToEnjoy",
  "links",
  "items",
  "source",
  "kind",
];

export function sectionCopy(section: AdminSection, language: Language) {
  const translation =
    language === "ar" ? arabicSectionLabels[section.id] : undefined;

  return {
    ...section,
    ...translation,
    group: adminGroupLabel(section.group, language),
  };
}

export function labelFor(key: string, language: Language = "en") {
  if (language === "ar") {
    return (
      arabicFieldLabels[key] ??
      fieldLabels[key] ??
      key.replace(/([A-Z])/g, " $1")
    );
  }

  return (
    fieldLabels[key] ??
    key
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (letter) => letter.toUpperCase())
  );
}

export function orderedEntries(object: JsonObject) {
  return Object.entries(object)
    .map(([key, value], index) => ({ key, value, index }))
    .sort((left, right) => {
      const leftOrder = fieldOrder.indexOf(left.key);
      const rightOrder = fieldOrder.indexOf(right.key);
      const leftRank = leftOrder === -1 ? 1000 + left.index : leftOrder;
      const rightRank = rightOrder === -1 ? 1000 + right.index : rightOrder;

      return leftRank - rightRank;
    });
}

export function shouldShowField(path: Array<string | number>, key: string) {
  const contentPath =
    path[0] === "ar" || path[0] === "en"
      ? path.slice(1).map(String)
      : path.map(String);
  const hasDedicatedChildSection = adminSections.some(
    (section) =>
      section.path.length === contentPath.length + 1 &&
      contentPath.every((segment, index) => section.path[index] === segment) &&
      section.path.at(-1) === key,
  );

  // A nested object with its own sidebar destination must not also appear in
  // its parent editor. Keeping this registry-driven prevents duplicate CMS
  // destinations as new dedicated sections are added.
  if (hasDedicatedChildSection) {
    return false;
  }

  const isRootMediaField =
    path.length === 2 &&
    (path[0] === "ar" || path[0] === "en") &&
    path[1] === "media";

  if (isRootMediaField && key === "mainHero") {
    return false;
  }

  // Room-number classifications table removed from admin panel — data is no
  // longer surfaced on the property pages so there is nothing to edit here.
  if (key === "classifications" && path.some((p) => p === "roomsSuites")) {
    return false;
  }

  return true;
}

// Structural sections that must always render — hiding them would break the site layout.
export const NON_HIDEABLE_SECTIONS = new Set([
  "seo",
  "seoPages",
  "social",
  "navGroups",
  "media",
  "adminAuthBackdrop",
  "footerSections",
  "footerContact",
  "footerMeta",
  "careersForm",
  "b2bForm",
  "uiText",
  "chatAssistant",
  "chatKnowledge",
  "promotionalPopups",
  "closingCtas",
]);
