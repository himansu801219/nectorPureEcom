import type { Metadata, Viewport } from "next";
import { Outfit, DM_Sans, Kaushan_Script } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/ui/CartDrawer";
import { FlyToCart } from "@/components/motion/FlyToCart";
import { Cursor } from "@/components/motion/Cursor";
import { Analytics } from "@/components/Analytics";
import { ShopOnly, SiteChrome } from "@/components/layout/SiteChrome";
import { OrganizationJsonLd } from "@/components/JsonLd";
import { SITE_URL } from "@/lib/site";
import { product } from "@/content/site-copy";

const outfit = Outfit({ subsets: ["latin"], weight: ["700", "800"], display: "swap", variable: "--font-outfit" });
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], display: "swap", variable: "--font-dm-sans" });
const kaushan = Kaushan_Script({ subsets: ["latin"], weight: "400", display: "swap", variable: "--font-kaushan" });
// The Hindi tagline font (Mukta) is a tiny self-hosted subset declared in globals.css.

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Nectar Pure All-in-1 Masala — One masala for every dish",
    template: "%s · Nectar Pure",
  },
  description: product.seoDescription,
  applicationName: "Nectar Pure",
  keywords: ["all in one masala", "all purpose masala", "masala for all dishes", "Nectar Pure", "Indian spice blend", "buy masala online"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Nectar Pure",
    locale: "en_IN",
    url: "/",
    title: "Nectar Pure All-in-1 Masala — One masala. Every dish.",
    description: product.seoDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: "Nectar Pure All-in-1 Masala — One masala. Every dish.",
    description: product.seoDescription,
  },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#1E5631",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before paint: skip the preloader on repeat visits in this session.
const preloaderScript = `try{if(sessionStorage.getItem('np-seen'))document.documentElement.setAttribute('data-seen','')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${outfit.variable} ${dmSans.variable} ${kaushan.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preloaderScript }} />
      </head>
      <body suppressHydrationWarning>
        <Providers>
          <SiteChrome
            header={<Header />}
            footer={<Footer />}
            extras={
              <>
                <CartDrawer />
                <FlyToCart />
                <Cursor />
              </>
            }
          >
            {children}
          </SiteChrome>
        </Providers>
        <OrganizationJsonLd />
        <ShopOnly>
          <Analytics />
        </ShopOnly>
      </body>
    </html>
  );
}
