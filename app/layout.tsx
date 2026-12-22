import type { Metadata } from "next";
import "./globals.css";
import "./project-viewer.css";
import "./portfolio-pages.css";
import "./project-media.css";
import "./home-motion.css";
import "./client-profile.css";
import "./home-editorial.css";
import "./accessibility.css";
import "./admin-access.css";
import {MotionPreferences} from "./motion-preferences";
import {readPublicSettings} from "../lib/public-portfolio";
import {readSearchConfig} from "../lib/search-config";
import {homeMetadata,identityGraph} from "../lib/seo";
import StructuredData from "./structured-data";

export async function generateMetadata():Promise<Metadata>{
  const settings=await readPublicSettings(),config=readSearchConfig();
  const metadata=homeMetadata(settings,config);
  // Canonicals belong to route metadata; admin and 404 pages must not inherit the homepage canonical.
  delete metadata.alternates;
  return {
  ...metadata,
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings=await readPublicSettings();
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/cormorant.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
        <link rel="preload" href="/fonts/cormorant-italic.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
        <link rel="preload" href="/fonts/manrope.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/>
      </head>
      <body className="antialiased"><StructuredData data={identityGraph(settings,readSearchConfig())}/><MotionPreferences>{children}</MotionPreferences></body>
    </html>
  );
}
