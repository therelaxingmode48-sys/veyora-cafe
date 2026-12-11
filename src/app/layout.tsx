import "./globals.css"; import type { Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
const display = Fraunces({ subsets: ["latin"], variable: "--font-display" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });
export const metadata = { title: { default: "Veyora Cafe", template: "%s · Veyora Cafe" }, description: "Meet. Connect. Create. Achieve. A warm, moderated digital cafe with private rooms, AI helpers and a 3D world.", openGraph: { title: "Veyora Cafe", description: "Meet. Connect. Create. Achieve.", type: "website" } };
export const viewport: Viewport = { themeColor: "#FBF5EA", width: "device-width", initialScale: 1 };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${sans.variable}`}><body>{children}</body></html>;
}
