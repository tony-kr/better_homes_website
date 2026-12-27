/*
  The <head> of a landing page: title, description, link previews and the
  structured data search engines read. Used by the dev server
  (vite.config.js) and by the build (prerender.mjs).
*/
import { SITE, stillsOf } from './src/data/pages.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

export function roomHead(page) {
  const url = `${SITE}/${page.slug}`;
  const still = stillsOf(page);
  const image = `${SITE}${still.share}`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', '@id': url, url, name: page.title, description: page.description, inLanguage: 'en-IN', primaryImageOfPage: image },
      {
        '@type': 'Service',
        name: page.h1,
        serviceType: page.serviceType || `${page.name} interior design`,
        description: page.description,
        url,
        image,
        areaServed: { '@type': 'City', name: 'Bengaluru' },
        provider: { '@type': 'HomeAndConstructionBusiness', '@id': `${SITE}/#business`, name: 'Better Homes', url: `${SITE}/`, telephone: '+91-79966-65588' }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: page.name, item: url }
        ]
      },
      { '@type': 'FAQPage', mainEntity: page.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
    ]
  };
  const meta = [
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'Better Homes'],
    ['property', 'og:locale', 'en_IN'],
    ['property', 'og:url', url],
    ['property', 'og:title', page.title],
    ['property', 'og:description', page.description],
    ['property', 'og:image', image],
    ['property', 'og:image:width', '1200'],
    ['property', 'og:image:height', '630'],
    ['property', 'og:image:alt', page.stillAlt],
    ['name', 'twitter:card', 'summary_large_image'],
    ['name', 'twitter:title', page.title],
    ['name', 'twitter:description', page.description],
    ['name', 'twitter:image', image]
  ];
  return [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...meta.map(([k, n, v]) => `<meta ${k}="${n}" content="${esc(v)}" />`),
    `<link rel="preload" as="image" href="${still.tall}" type="image/webp" media="(max-aspect-ratio: 4/5)" />`,
    `<link rel="preload" as="image" href="${still.wide}" type="image/webp" media="(min-aspect-ratio: 4.001/5)" />`,
    `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
  ].join('\n    ');
}
