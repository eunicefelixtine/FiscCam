import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FiscCam — Gestion fiscale pour les commerçants camerounais",
    template: "%s · FiscCam",
  },
  description:
    "FiscCam aide les commerçants camerounais à estimer leurs impôts, suivre leurs obligations et conserver leurs justificatifs.",
  applicationName: "FiscCam",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0b7a4b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
