import Image from "next/image";
import Link from "next/link";
import { BOOKING_URL, heroImage, jazanImage, jeddahImage } from "@/lib/content-en";
import { LanguageToggle } from "@/components/site";
import { rich } from "@/components/rich-text";
import MobileNav from "@/components/mobile-nav";
import NavBookingMenu from "@/components/nav-booking-menu";
import PaymentMethods from "@/components/payment-methods";
import { SocialLinks, mergeSocial } from "@/components/social-links";
import { getEditableContent, isSectionHidden, usableLogo } from "@/lib/editable-content";

export function resolveMediaImage(
  image: string,
  media: Awaited<ReturnType<typeof getEditableContent>>["en"]["media"],
) {
  if (image === heroImage) {
    return media.mainHero;
  }

  if (image === jeddahImage) {
    return media.jeddah;
  }

  if (image === jazanImage) {
    return media.jazan;
  }

  return image;
}

export async function SiteHeaderEn() {
  const { ar, en, hiddenSections } = await getEditableContent();
  const logo = usableLogo(en.media.logo) || usableLogo(ar.media.arabicLogo);
  const hideRoomsSuites = isSectionHidden(hiddenSections, "roomsSuitesPage");

  const filterLinks = (links: { href: string; label: string }[]) =>
    links.filter((item) => !(hideRoomsSuites && item.href.includes("rooms-suites")));

  const navGroups = en.navGroups
    .map((group) => ({
      label: group.label,
      links: filterLinks(group.links),
    }))
    .filter((group) => group.links.length > 0);

  const mobileGroups = navGroups.map((group) => ({
    label: group.label,
    links: group.links.map((item) => ({ href: item.href, label: item.label })),
  }));

  return (
    <>
      <nav className="site-nav" aria-label="Main navigation">
        <div className="nav-shell">
          <Link className="nav-logo" href="/en" aria-label="Swiss Blue Hotels home">
            {logo ? (
              <Image
                className="nav-logo-image h-10 w-auto object-contain"
                src={logo}
                alt="Swiss Blue Hotels"
                width={210}
                height={88}
                loading="eager"
              />
            ) : null}
          </Link>
          <div className="nav-side">
            <div className="nav-group-row">
              {navGroups.map((group) => (
                <div className="nav-dropdown" key={group.label}>
                  <button className="nav-parent" type="button" aria-haspopup="true">
                    {rich(group.label)}
                  </button>
                  <div className="nav-menu">
                    {group.links.map((item) => (
                      <Link href={item.href} key={`${group.label}-${item.href}`}>
                        {rich(item.label)}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="nav-actions">
            <LanguageToggle current="en" />
            <NavBookingMenu
              properties={en.homepage.properties.items}
              label={en.ui.bookNow}
              locale="en"
              fallbackUrl={BOOKING_URL}
            />
            <MobileNav
              groups={mobileGroups}
              locale="en"
              bookingUrl={BOOKING_URL}
              labels={en.ui.mobileNav}
              bookLabel={en.ui.bookNow}
              logo={logo}
            />
          </div>
        </div>
      </nav>
    </>
  );
}

export function SiteFooterEn() {
  return <SiteFooterEnContent />;
}

async function SiteFooterEnContent() {
  const { ar, en, hiddenSections } = await getEditableContent();
  const logo = usableLogo(en.media.logo) || usableLogo(ar.media.arabicLogo);
  const social = mergeSocial(en.social, ar.social);
  const hideRoomsSuites = isSectionHidden(hiddenSections, "roomsSuitesPage");

  const filterLinks = (links: { href: string; label: string }[]) =>
    links.filter(
      (item) =>
        !(hideRoomsSuites && item.href.includes("rooms-suites")) &&
        !item.href.includes("/booking/yanoljacloudsolution"),
    );

  const footerSections = en.footerSections
    .map((section) => ({
      ...section,
      links: filterLinks(section.links),
    }))
    .filter((section) => section.links.length > 0);

  return (
    <footer className="site-footer border-t border-[var(--border)] bg-white" aria-label="Site footer">
      <h2 className="sr-only">Swiss Blue information and site links</h2>
      <div className="footer-main text-sm text-[var(--text-secondary)]">
        <div className="footer-brand">
          <Link href="/en" className="inline-block" aria-label="Swiss Blue Hotels home">
            {logo ? (
              <Image
                className="h-12 w-auto"
                src={logo}
                alt="Swiss Blue Hotels"
                width={190}
                height={80}
              />
            ) : null}
          </Link>
          <p className="footer-desc">{rich(en.footerMeta.description)}</p>
          <ul className="footer-badges" aria-label="Operating cities">
            {en.footerMeta.cityBadges.map((badge) => (
              <li className="footer-badge" key={badge}>
                {rich(badge)}
              </li>
            ))}
          </ul>
          <SocialLinks social={social} heading="Follow us" />
        </div>

        <nav className="footer-links" aria-label="Footer links">
          {footerSections
            .filter((section) => section.links.length > 0)
            .map((section) => (
              <div key={section.title}>
                <h3 className="footer-col-title">{rich(section.title)}</h3>
                <div className="footer-col-links">
                  {section.links.map((item) => (
                    <Link href={item.href} key={`${section.title}-${item.href}`}>
                      {rich(item.label)}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
        </nav>

        <div className="footer-contact">
          <h3 className="footer-contact-title">{rich(en.footerMeta.supportHeading)}</h3>
          <ul className="footer-contact-list">
            {en.footerContact.map((item) => (
              <li key={item}>{rich(item)}</li>
            ))}
          </ul>
          <Link className="btn btn-primary footer-contact-cta" href="/en/contact">
            {rich(en.footerMeta.contactCta)}
          </Link>
        </div>
      </div>
      <div className="border-t border-[var(--border)]">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <PaymentMethods locale="en" label={en.ui.payments.label} />
        </div>
      </div>
      <div className="border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 text-xs font-semibold text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>{rich(en.footerMeta.copyright)}</p>
          {/* Fixed legal links (required by the SNB / HyperPay e-commerce agreements; not editable content). */}
          <nav className="footer-legal" aria-label="Legal">
            <Link href="/en/policy">Hotel &amp; cancellation policy</Link>
            <Link href="/en/privacy-policy">Privacy policy</Link>
          </nav>
          <p>{rich(en.footerMeta.tagline)}</p>
        </div>
      </div>
    </footer>
  );
}

export async function PageHeroEn({
  eyebrow,
  title,
  text,
  image,
}: {
  eyebrow: string;
  title: string;
  text: string;
  image: string;
}) {
  const { en } = await getEditableContent();

  return (
    <section className="subpage-hero relative overflow-hidden" dir="ltr">
      <Image
        className="absolute inset-0 h-full w-full object-cover kenburns-active"
        src={resolveMediaImage(image, en.media)}
        alt=""
        fill
        preload
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,28,70,0.84),rgba(18,70,168,0.56)_52%,rgba(8,28,70,0.14))]" />
      <div className="relative mx-auto max-w-7xl px-4 py-24 text-white sm:px-6 lg:px-8 lg:py-32">
        <span className="hero-kicker reveal-slide-down"> {rich(eyebrow)}</span>
        <h1 className="t-h1 mt-5 max-w-4xl reveal-slide-up">
          {rich(title)}
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-8 text-white/82 sm:text-lg reveal-slide-up" style={{ "--delay": "150ms" } as React.CSSProperties}>
          {rich(text)}
        </p>
      </div>
    </section>
  );
}

export function CtaBandEn({
  eyebrow = "Book direct",
  title = "Find your next Swiss Blue stay.",
  text = "Compare rooms, suites, and serviced apartments with a clear booking journey built for modern hospitality guests.",
  href = BOOKING_URL,
  cta = "Book now",
}: {
  eyebrow?: string;
  title?: string;
  text?: string;
  cta?: string;
  href?: string;
}) {
  return (
    <section className="closing-cta mx-auto mb-12 max-w-7xl px-4 sm:px-6 lg:px-8" dir="ltr">
      <div className="relative overflow-hidden rounded-[28px] bg-[var(--bluehost-deep)] px-6 py-12 text-white sm:px-10 lg:px-14 reveal-scale-up">
        <div className="relative max-w-3xl">
          <span className="eyebrow text-white/72">{rich(eyebrow)}</span>
          <h2 className="t-h2 mt-4">{rich(title)}</h2>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/76">{rich(text)}</p>
          <a className="btn btn-hero mt-8 bg-white text-[var(--primary)]" href={href}>
            {rich(cta)}
          </a>
        </div>
      </div>
    </section>
  );
}

export function PageShellEn({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[var(--background)] text-[var(--text-primary)]" dir="ltr">
      <SiteHeaderEn />
      {children}
      {footer ?? <SiteFooterEn />}
    </main>
  );
}
