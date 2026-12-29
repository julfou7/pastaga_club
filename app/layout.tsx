import type { Metadata } from "next";
import "@fontsource-variable/nunito/index.css";
import "@fontsource/lilita-one/latin.css";
import "./globals.css";
import { keepPrompt } from "../lib/install.mjs";
import { rescueScript } from "../lib/rescue.mjs";

export const metadata: Metadata = {
  title: "Pastaga Club · Pétanque entre amis",
  description:
    "Une partie de pétanque en 3D sur le Vieux-Port. Doublette ou triplette, en ligne ou sur le même écran, en 13 points.",
  icons: { icon: "/favicon.svg", apple: "/apple-touch-icon.png" },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Pastaga",
    statusBarStyle: "black-translucent",
  },
};
export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#042843",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <head>
        <script dangerouslySetInnerHTML={{ __html: rescueScript(__GAME_VERSION__) }} />
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: keepPrompt }} />
        {children}
      </body>
    </html>
  );
}
