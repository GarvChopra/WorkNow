import type { Metadata, Viewport } from "next";
import { LanguageProvider } from "@/hooks/useLanguage";
import { PresentationProvider } from "@/components/worknow-ui/presentation";
import { PwaManager } from "@/components/shared/PwaManager";
import { getAppMode } from "@/lib/supabase/client";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "WorkNow",
  title: "WorkNow — Work Anywhere. Earn Anywhere.",
  description:
    "Location-independent blue-collar employment platform connecting skilled workers with nearby paid work.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "WorkNow",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#16803C",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-[#17211B] antialiased">
        <LanguageProvider>
          <PresentationProvider mode={getAppMode()}>
            <PwaManager />
            {children}
          </PresentationProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
