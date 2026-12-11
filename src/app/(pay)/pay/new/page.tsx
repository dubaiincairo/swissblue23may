import type { Metadata } from "next";
import LinkForm from "./link-form";

export const metadata: Metadata = {
  title: "Payment link — Swiss Blue staff",
  robots: { index: false, follow: false, nocache: true },
};

// Static page; the staff key is checked by /api/pay/link on every request.
export default function NewPayLinkPage() {
  return <LinkForm />;
}
