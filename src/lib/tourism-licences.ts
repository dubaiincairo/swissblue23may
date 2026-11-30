// Ministry of Tourism licence data shown on the public pages.
// The ministry requires the licensed trade name, the licence number and the
// classification grade/category on every official page of a tourism
// accommodation facility (warning 261125181330, 23 Nov 2026).
// Source: the licence and classification certificates issued by the Ministry
// of Tourism (copies in the owner's Drive, "مخالفات وزارة السياحة 2026").

export type TourismLicence = {
  slug: string;
  tradeNameAr: string;
  tradeNameEn: string;
  licenceNumber: string;
  facilityTypeAr: string;
  facilityTypeEn: string;
  classificationAr: string;
  classificationEn: string;
  cityAr: string;
  cityEn: string;
};

export const tourismLicences: TourismLicence[] = [
  {
    slug: "vinas-riyadh-serviced-apartments",
    tradeNameAr: "شركة فيناس باي سويس بلو",
    tradeNameEn: "Vinas by Swiss Blue Company",
    licenceNumber: "10009155",
    facilityTypeAr: "شقق مخدومة",
    facilityTypeEn: "Serviced Apartments",
    classificationAr: "اقتصادي",
    classificationEn: "Economy",
    cityAr: "الرياض",
    cityEn: "Riyadh",
  },
  {
    slug: "tulip-alrawdah-serviced-apartments",
    tradeNameAr: "شقق توليب باي سويس بلو",
    tradeNameEn: "Tulip by swiss blue Apartments",
    licenceNumber: "10008612",
    facilityTypeAr: "شقق مخدومة",
    facilityTypeEn: "Serviced Apartments",
    classificationAr: "اقتصادي",
    classificationEn: "Economy",
    cityAr: "الرياض",
    cityEn: "Riyadh",
  },
  {
    slug: "al-zahraa-serviced-apartments",
    tradeNameAr: "شركة سويس بلو للشقق المخدومة",
    tradeNameEn: "Swiss Blue Serviced Apartments",
    licenceNumber: "10010583",
    facilityTypeAr: "شقق مخدومة",
    facilityTypeEn: "Serviced Apartments",
    classificationAr: "اقتصادي",
    classificationEn: "Economy",
    cityAr: "جدة",
    cityEn: "Jeddah",
  },
];

export function getTourismLicence(slug: string): TourismLicence | undefined {
  return tourismLicences.find((item) => item.slug === slug);
}
