import './globals.css';
import Link from 'next/link';
import { SITE } from '../lib/site';

const adsenseId = process.env.NEXT_PUBLIC_ADSENSE_ID;
const gscCode = process.env.NEXT_PUBLIC_GSC_CODE;

// আপনার লিংক দুটি নিচের ' ' এর ভেতরে বসান। ফাঁকা রাখলে সেই লিংক দেখাবে না।
const FACEBOOK_URL = 'https://www.facebook.com/cutly.bd';
const YOUTUBE_URL = 'https://youtube.com/@cutly-bd';

const socialLinks = [
  { name: 'Facebook', url: FACEBOOK_URL, icon: 'fa-brands fa-facebook' },
  { name: 'YouTube', url: YOUTUBE_URL, icon: 'fa-brands fa-youtube' },
].filter((item) => item.url);

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} - ${SITE.tagline}`,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: 'Prodip Kumar Barmon' }],
  creator: 'Prodip Kumar Barmon',
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: `${SITE.name} - ${SITE.tagline}`,
    description: SITE.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} - ${SITE.tagline}`,
    description: SITE.description,
  },
  verification: gscCode ? { google: gscCode } : undefined,
  other: adsenseId ? { 'google-adsense-account': adsenseId } : undefined,
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#2563eb',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: SITE.name,
      url: SITE.url,
      description: SITE.description,
    },
    {
      '@type': 'Organization',
      name: SITE.name,
      url: SITE.url,
      logo: new URL('/logo.png', SITE.url).toString(),
      email: SITE.email,
      founder: { '@type': 'Person', name: 'Prodip Kumar Barmon' },
      sameAs: socialLinks.map((item) => item.url),
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css"
        />
        {adsenseId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseId}`}
            crossOrigin="anonymous"
          />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <header className="site">
          <div className="wrap">
            <Link
              href="/"
              className="logo"
              style={{ display: 'inline-flex', alignItems: 'center' }}
            >
              <img
                src="/header-logo.png"
                alt={SITE.name}
                style={{ height: '32px', width: 'auto' }}
              />
            </Link>
            <nav>
              <Link href="/">Home</Link>
              <Link href="/blog">Blog</Link>
              <Link href="/about">About</Link>
              <Link href="/contact">Contact</Link>
            </nav>
          </div>
        </header>

        <main className="content wrap">{children}</main>

        <footer className="site">
          <div className="wrap">
            {socialLinks.length > 0 && (
              <p>
                {socialLinks.map((item) => (
                  <a
                    key={item.name}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.name}
                    title={item.name}
                    style={{ fontSize: '28px' }}
                  >
                    <i className={item.icon} aria-hidden="true" />
                  </a>
                ))}
              </p>
            )}
            <p>
              <Link href="/privacy-policy">Privacy Policy</Link>
              <Link href="/terms">Terms of Service</Link>
              <Link href="/disclaimer">Disclaimer</Link>
              <Link href="/report-abuse">Report Abuse</Link>
            </p>
            <p>&copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
