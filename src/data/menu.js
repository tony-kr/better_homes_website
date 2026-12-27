import { services } from './servicePages.js';

/* The menu, shared by the home page and the landing pages. The services sit
   under Services, never beside it. */
const sub = services.map((s) => ({ label: s.title, link: `/${s.slug}` }));

const items = [
  { label: 'Home', ariaLabel: 'Go to the top of the home page', link: '#landing' },
  { label: 'About', ariaLabel: 'Learn about us', link: '#hero' },
  { label: 'Services', ariaLabel: 'All our services', link: '#services', sub },
  { label: 'Walk the house', ariaLabel: 'Start the walkthrough', link: '#living' },
  { label: 'Portfolio', ariaLabel: 'Featured projects', link: '#portfolio' },
  { label: 'Client Stories', ariaLabel: 'What our clients say', link: '#stories' },
  { label: 'Gallery', ariaLabel: 'Real homes gallery', link: '#/gallery' },
  { label: 'Free Estimate', ariaLabel: 'Get a free estimate', link: '#estimate' },
  { label: 'Contact', ariaLabel: 'Get in touch', link: '#footer' }
];

export const homeMenu = items;

/* The same menu from a landing page. Estimate and Contact are on that page too. */
const HERE = new Set(['#estimate', '#footer']);
export const pageMenu = items.map((it) => {
  if (it.link === '#landing') return { ...it, link: '/' };
  return HERE.has(it.link) ? it : { ...it, link: `/${it.link}` };
});
