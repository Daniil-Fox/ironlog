import type { Metadata, Viewport } from "next";
import "@/shared/styles/globals.css";

export const metadata: Metadata = {
  title: "IRON LOG — Workout tracker",
  description: "Твой тренировочный журнал.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "IRON LOG" }
};
export const viewport: Viewport = { themeColor: "#0e0f0d", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
