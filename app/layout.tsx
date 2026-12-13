import type { Metadata } from "next";
import "./globals.css";
import "./project-viewer.css";
import "./portfolio-pages.css";
import "./project-media.css";
import "./home-motion.css";
import "./client-profile.css";
import "./accessibility.css";
import "./admin-access.css";
import {MotionPreferences} from "./motion-preferences";
import {readPublicSettings} from "../lib/public-portfolio";

export async function generateMetadata():Promise<Metadata>{
  const settings=await readPublicSettings();
  return {
  title: `${settings.name} — Photography & Film`,
  description: `${settings.businessName||settings.name}. Photography and cinematography for corporate events, conferences, documentaries and human-interest stories.`,
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased"><MotionPreferences>{children}</MotionPreferences></body>
    </html>
  );
}
