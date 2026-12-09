import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NR Event Solutions — Tecnica, noleggio e allestimenti per eventi",
    template: "%s — NR Event Solutions",
  },
  description:
    "Audio, luci, video, strutture e personale tecnico per eventi in Ticino e in tutta la Svizzera.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
