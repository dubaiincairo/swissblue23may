import type { Metadata, Viewport } from "next";
import { HTML_CLASS_NAMES } from "@/lib/fonts";
import "@/app/globals.css";
import "./pay.css";

// Payment pages: their own root layout, so the card page carries no marketing tags, chat widget or pop-ups
// (fewer third-party scripts on a payment page, PCI DSS 4.0 req. 6.4.3). Never indexed.
export const metadata: Metadata = {
  title: "Swiss Blue — Secure payment | الدفع الآمن",
  robots: { index: false, follow: false, nocache: true },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1246a8" };

export default function PayRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={HTML_CLASS_NAMES}>
      <body className="pay-body">{children}</body>
    </html>
  );
}
