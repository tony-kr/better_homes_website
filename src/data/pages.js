/* Every landing page: the rooms (live 3D) and the services (pictures). */
import { roomPages, SITE } from './roomPages.js';
import { servicePages } from './servicePages.js';

export { SITE };
export const landingPages = [...servicePages, ...roomPages];

export const pageBySlug = (slug) => landingPages.find((p) => p.slug === slug);
export const pageFor = (path) => pageBySlug(path.replace(/^\/|\/$/g, '').toLowerCase());

/* The still a page opens with: wide, tall for phones, small for lists, and
   the picture shown when the link is shared */
export const stillsOf = (p) =>
  p.cover
    ? { wide: `/services/${p.cover}.webp`, tall: `/services/${p.cover}-tall.webp`, small: `/services/${p.cover}-sm.webp`, share: `/services/${p.cover}-share.jpg` }
    : { wide: `/rooms/${p.slug}.webp?v=2`, tall: `/rooms/${p.slug}-tall.webp?v=2`, small: `/rooms/${p.slug}.webp?v=2`, share: `/rooms/${p.slug}-share.jpg` };
