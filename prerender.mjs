/*
  Last step of `npm run build`: writes each room page out as finished HTML,
  dist/<slug>/index.html, and lists the pages in the sitemap.
*/
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { roomHead } from './room-head.mjs';
import { roomPages, SITE } from './src/data/roomPages.js';
import { render } from './.ssr/room-ssr.js';

const shell = readFileSync('dist/room.html', 'utf8');
for (const page of roomPages) {
  const html = shell.replace('<!--room-head-->', () => roomHead(page)).replace('<!--room-body-->', () => render(page));
  mkdirSync(`dist/${page.slug}`, { recursive: true });
  writeFileSync(`dist/${page.slug}/index.html`, html);
  console.log(`/${page.slug}  ${(html.length / 1024).toFixed(0)} kB`);
}
rmSync('dist/room.html');
rmSync('.ssr', { recursive: true });

const today = new Date().toISOString().slice(0, 10);
const entries = roomPages.map((p) => `  <url>
    <loc>${SITE}/${p.slug}</loc>
    <lastmod>${today}</lastmod>
    <image:image>
      <image:loc>${SITE}/rooms/${p.slug}-share.jpg</image:loc>
    </image:image>
  </url>`);
const map = readFileSync('dist/sitemap.xml', 'utf8');
writeFileSync('dist/sitemap.xml', map.replace('</urlset>', `${entries.join('\n')}\n</urlset>`));
