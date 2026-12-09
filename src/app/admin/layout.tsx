import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Gestionale", template: "%s — Gestionale NR" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
