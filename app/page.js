import HomeClient from './HomeClient';
import { SITE } from '../lib/site';

const description = `Shorten long links for free with ${SITE.name}. Paste your link, complete a quick check and get a short, clean URL in seconds. No signup needed.`;

export const metadata = {
  description,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: `${SITE.name} - Free URL Shortener`,
    description,
    url: '/',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name} - Free URL Shortener`,
    description,
  },
};

// হোমপেজের FAQ লেখা বদলালে এখানেও একই লেখা দিন।
const faqs = [
  [
    'Is Cutly free to use?',
    'Yes. You can create short links for free without making an account.',
  ],
  [
    'Do the short links expire?',
    'Links stay active until they are removed. We may disable a link if it breaks our Terms of Service.',
  ],
  [
    'Is it safe?',
    'We do not allow malware, phishing or illegal content. You can report a harmful link on our Report Abuse page.',
  ],
  [
    'Which links are not allowed?',
    'Links to adult content, scams, malware, spam or anything illegal are not allowed. Known adult websites are blocked automatically, and other harmful links are removed when they are reported. See our Terms of Service for the full list.',
  ],
];

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <HomeClient />
    </>
  );
}
