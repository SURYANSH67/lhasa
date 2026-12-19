import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import 'lenis/dist/lenis.css';
import { SiteChrome } from '@/components/layout/SiteChrome';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://lhasainteriors.com'),
  title: {
    default: 'Lhasa Interiors — Interiors in Harmony with You',
    template: '%s | Lhasa Interiors',
  },
  description:
    'Nature-inspired luxury residential and commercial interior design studio in Delhi NCR. Over 12 years and 2,000+ spaces crafted across Noida, Greater Noida, Delhi, Gurugram & Faridabad.',
  keywords: [
    'Lhasa Interiors',
    'Interior Design Delhi NCR',
    'Luxury Interior Designers Noida',
    'Greater Noida West Interior Studio',
    'Modular Kitchen Architecture',
    'Vastu Based Interior Design',
  ],
  openGraph: {
    title: 'Lhasa Interiors — Interiors in Harmony with You',
    description:
      'Timeless designs inspired by nature, crafted for modern living. Residential & commercial interior architecture across Delhi NCR.',
    url: 'https://lhasainteriors.com',
    siteName: 'Lhasa Interiors',
    type: 'website',
  },
  icons: {
    icon: '/lhasa-interiors-logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,500;0,600;1,500&family=Manrope:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-soft-cream text-dark-walnut antialiased min-h-screen flex flex-col selection:bg-coffee-brown selection:text-soft-cream font-sans">
        {gaId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${gaId}');`}
            </Script>
          </>
        )}
        {gtmId && (
          <Script id="gtm-init" strategy="afterInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
          </Script>
        )}

        <SiteChrome>
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
