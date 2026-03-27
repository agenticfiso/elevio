import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TripTogether - Gruppenurlaub planen",
  description:
    "Plane den perfekten Gruppenurlaub mit KI-Unterstützung. Finde Termine, Ziele und Unterkünfte für 5-20 Personen.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
      <body className="antialiased min-h-screen bg-slate-50">{children}</body>
    </html>
  );
}
