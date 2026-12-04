import type { Metadata, Viewport } from "next";
import PwaManager from "@/components/PwaManager";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShareDrobe",
  description:
    "Digitize your wardrobe, share closets with trusted circles, and plan outfits together.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ShareDrobe",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF7F2",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

const THEME_BOOT_SCRIPT = `(function(){try{var k="sharedrobe:theme";var c={botanical:"#FAF7F2",espresso:"#FBF6F0",amalfi:"#F8FAFB",matcha:"#F7F9F4",riviera:"#FCFBF7"};var t=localStorage.getItem(k);var id=t&&c[t]?t:"botanical";document.documentElement.dataset.theme=id;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",c[id]);}catch(e){document.documentElement.dataset.theme="botanical";}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="botanical" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      </head>
      <body className="min-h-dvh bg-sd-canvas font-sans text-sd-ink antialiased">
        <PwaManager />
        {children}
      </body>
    </html>
  );
}
