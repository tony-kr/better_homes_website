import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { setLenis, getLenis } from '../../lib/scroll';
import { openEnquiry } from '../../lib/enquiry';
import { projectPhotos } from '../../data/projectPhotos';
import { roomPages } from '../../data/roomPages';
import { SOCIALS, whatsappLink } from '../../data/contact';
import { WhatsAppIcon } from '../icons';
import StaggeredMenu from '../sections/StaggeredMenu';
import Footer from '../sections/Footer';
import LaserPointer from '../LaserPointer';
import WhatsAppChat from '../WhatsAppChat';
import EnquiryPopup from '../EnquiryPopup';
import RoomDial, { R_OUT, sliceAngle } from './RoomDial';
import PlanDrawing from './PlanDrawing';
import './RoomPage.css';

/*
  One room's landing page (/livingroom, /modularkitchen, /bedroom).

  The build writes this page out as finished HTML (prerender.mjs), so the
  words and the still picture are there before any script runs. The 3D room
  then loads behind the still and takes over once it can draw smoothly.
*/
const RoomScene = lazy(() => import('../HouseScene').then((m) => ({ default: m.RoomScene })));

const photo = (n) => projectPhotos.find((p) => p.n === n)?.src;

const menu = [
  { label: 'Home', ariaLabel: 'Go to the home page', link: '/' },
  ...roomPages.map((p) => ({ label: p.name, ariaLabel: `${p.name} interiors`, link: `/${p.slug}` })),
  { label: 'Walk the house', ariaLabel: 'Walk through the whole house', link: '/#living' },
  { label: 'Gallery', ariaLabel: 'Real homes gallery', link: '/#/gallery' },
  { label: 'Contact', ariaLabel: 'Get in touch', link: '#footer' }
];

/* ---------------------------------------------------------------- sections */
function Plans({ s }) {
  return (
    <ul className="room-plans" style={{ '--n': s.items.length }}>
      {s.items.map((it) => (
        <li key={it.name}>
          <PlanDrawing plan={it.plan} />
          <h3>{it.name}</h3>
          <p>{it.body}</p>
          <p className="room-plans-watch">{it.watch}</p>
        </li>
      ))}
    </ul>
  );
}

function Table({ s }) {
  return (
    <table className="room-table">
      <thead>
        <tr>{s.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
      </thead>
      <tbody>
        {s.rows.map(([name, ...rest]) => (
          <tr key={name}>
            <th scope="row">{name}</th>
            {rest.map((cell, i) => <td key={i} data-label={s.head[i + 1]}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Notes({ s }) {
  return (
    <dl className="room-notes">
      {s.items.map((it) => (
        <div key={it.name}>
          <dt>{it.name}</dt>
          <dd>{it.body}</dd>
        </div>
      ))}
    </dl>
  );
}

function Story({ s }) {
  return (
    <div className="room-story">
      <img src={photo(s.photo)} alt={s.photoAlt} loading="lazy" decoding="async" />
      <div>
        <h2>{s.title}</h2>
        {s.body.map((p) => <p key={p}>{p}</p>)}
        <ul>{s.points.map((p) => <li key={p}>{p}</li>)}</ul>
      </div>
    </div>
  );
}

const KINDS = { plans: Plans, table: Table, notes: Notes };

function Section({ s }) {
  if (s.kind === 'story') {
    return <section id={s.id} className="room-block"><Story s={s} /></section>;
  }
  const Body = KINDS[s.kind];
  return (
    <section id={s.id} className={`room-block room-block-${s.kind}`}>
      <header className="room-block-head">
        <h2>{s.title}</h2>
        <p>{s.intro}</p>
      </header>
      <Body s={s} />
    </section>
  );
}

/* -------------------------------------------------------------------- hero */
function RoomHero({ page, enhanced, visibleRef, invalidateRef }) {
  const [active, setActive] = useState(null);
  const [load3d, setLoad3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const heroRef = useRef(null);
  const lineRef = useRef(null);
  const captionRef = useRef(null);
  const focusRef = useRef(null);
  const leaveTimer = useRef(0);
  const activeRef = useRef(null);

  const env = useMemo(() => (enhanced ? {
    mobile: window.innerWidth < 900,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } : null), [enhanced]);

  // The still paints first; the 3D room is fetched once the page is quiet.
  // Someone saving data keeps the still.
  useEffect(() => {
    if (!enhanced || navigator.connection?.saveData) return undefined;
    const start = () => setLoad3d(true);
    if (window.requestIdleCallback) {
      const id = requestIdleCallback(start, { timeout: 1500 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 400);
    return () => clearTimeout(id);
  }, [enhanced]);

  const pick = useCallback((i) => {
    clearTimeout(leaveTimer.current);
    activeRef.current = i;
    focusRef.current = i === null ? null : page.slices[i].at;
    setActive(i);
    invalidateRef.current?.();
  }, [page, invalidateRef]);
  // A short grace, so crossing the gap between two slices does not reset the view
  const leave = useCallback(() => {
    clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => pick(null), 260);
  }, [pick]);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);

  // A mouse has already previewed the slice by hovering, so a click opens it.
  // A finger has not: the first tap previews, the second opens.
  const open = useCallback((e, i) => {
    const touch = e.nativeEvent.pointerType === 'touch' || e.nativeEvent.pointerType === 'pen';
    if (touch && activeRef.current !== i) {
      e.preventDefault();
      pick(i);
      return;
    }
    if (e.detail !== 0) pick(null);
  }, [pick]);

  // Each drawn frame says where the chosen thing is on screen: the caption
  // sits there, and a hairline ties it back to its slice
  const onProject = useCallback((x, y) => {
    const hero = heroRef.current;
    const line = lineRef.current;
    const i = activeRef.current;
    if (!hero || !line || i === null) return;
    const dial = [...hero.querySelectorAll('.room-dial')].find((d) => d.offsetParent !== null);
    if (!dial) return;
    const h = hero.getBoundingClientRect();
    const b = dial.getBoundingClientRect();
    const right = dial.classList.contains('room-dial-right');
    const scale = (right ? b.height : b.width) / 672;
    const a = (sliceAngle(right ? 'right' : 'bottom', i, page.slices.length) * Math.PI) / 180;
    const r = (R_OUT + 34) * scale;
    const cx = (right ? b.right : b.left + b.width / 2) - h.left;
    const cy = (right ? b.top + b.height / 2 : b.bottom) - h.top;
    line.setAttribute('x1', cx + Math.cos(a) * r);
    line.setAttribute('y1', cy + Math.sin(a) * r);
    line.setAttribute('x2', x);
    line.setAttribute('y2', y);
    captionRef.current.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  }, [page]);

  const slice = active === null ? null : page.slices[active];
  const dialProps = { slices: page.slices, active, onPick: pick, onLeave: leave, onOpen: open, label: `${page.name} topics` };

  return (
    <section
      className="room-hero"
      ref={heroRef}
      data-ready={ready && !failed}
      data-picked={slice !== null}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse' && !e.target.closest('a, button')) pick(null); }}
    >
      <picture>
        <source media="(max-aspect-ratio: 4/5)" srcSet={`/rooms/${page.slug}-tall.webp`} />
        <img className="room-hero-still" src={`/rooms/${page.slug}.webp`} alt={page.stillAlt} fetchpriority="high" />
      </picture>
      {load3d && !failed && (
        <div className="room-hero-scene" aria-hidden="true">
          <Suspense fallback={null}>
            <RoomScene
              view={page.view}
              focusRef={focusRef}
              onProject={onProject}
              mobile={env.mobile}
              reducedMotion={env.reducedMotion}
              visibleRef={visibleRef}
              invalidateRef={invalidateRef}
              onReady={setReady}
              onError={() => setFailed(true)}
            />
          </Suspense>
        </div>
      )}
      <div className="room-hero-shade" aria-hidden="true" />

      <div className="room-hero-copy">
        <h1>{page.h1}</h1>
        <p>{page.lede}</p>
        <div className="room-hero-actions">
          <button type="button" className="btn-primary" onClick={(e) => openEnquiry(e, page.scope)}>Get a free estimate</button>
          <a className="btn-ghost" href="#projects">See our work</a>
        </div>
      </div>

      <svg className="room-hero-line" aria-hidden="true"><line ref={lineRef} /></svg>
      <div className="room-hero-caption" ref={captionRef} aria-hidden="true">
        <span className="room-hero-mark" />
        <p>{slice?.note}</p>
      </div>
      <p className="room-hero-note" aria-live="polite">
        {slice ? <>{slice.note} <a href={`#${slice.to}`} onClick={() => pick(null)}>Read more</a></> : 'Tap a slice to look around the room'}
      </p>

      <RoomDial edge="right" {...dialProps} />
      <RoomDial edge="bottom" {...dialProps} />
    </section>
  );
}

/* -------------------------------------------------------------------- page */
export default function RoomPage({ page }) {
  // False while the server writes the page and for the first browser render,
  // so both agree; everything that needs a window comes after
  const [enhanced, setEnhanced] = useState(false);
  const [inHero, setInHero] = useState(true);
  const visibleRef = useRef(true);
  const invalidateRef = useRef(null);

  useEffect(() => {
    setEnhanced(true);
    document.documentElement.dataset.splash = 'off';
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, touchMultiplier: 1.6 });
    setLenis(lenis);
    let raf = requestAnimationFrame(function loop(t) {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    });
    const onScroll = () => {
      const y = window.scrollY;
      const h = window.innerHeight;
      const seen = y < h;
      if (seen && !visibleRef.current) invalidateRef.current?.();
      visibleRef.current = seen;
      setInHero(y < h * 0.6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      const target = document.getElementById(a.getAttribute('href').slice(1));
      if (!target) return;
      e.preventDefault();
      window.history.replaceState(null, '', a.getAttribute('href'));
      getLenis()?.scrollTo(target);
      if (e.detail === 0) {
        // Opened from the keyboard: carry the focus along
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
    };
    document.addEventListener('click', onClick);

    // Arriving at /modularkitchen#projects. The browser does this itself on
    // the finished page; in development the page is built after it looked.
    const at = window.location.hash.length > 1 && document.getElementById(window.location.hash.slice(1));
    if (at) requestAnimationFrame(() => lenis.scrollTo(at, { immediate: true }));

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      setLenis(null);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('click', onClick);
    };
  }, []);

  const others = roomPages.filter((p) => p.slug !== page.slug);
  const message = `Hello Better Homes!\n\nI'd like a *free estimate* for my ${page.name.toLowerCase()}.\n\nMy name:\nWhere the home is:\nWhat I have in mind:`;

  return (
    <div className="room-page">
      {enhanced && (
        <>
          <LaserPointer />
          <StaggeredMenu
            isFixed
            position="right"
            items={menu}
            socialItems={SOCIALS}
            displaySocials
            displayItemNumbering={false}
            menuButtonColor={inHero ? '#ffffff' : '#14171b'}
            openMenuButtonColor="#14171b"
            changeMenuColorOnOpen
            colors={['#f6f5f3', '#d7141e']}
            accentColor="#d7141e"
            logoUrl="/bh-logo.webp"
            homeHref="/"
          />
          <WhatsAppChat hidden={inHero} />
          <EnquiryPopup armed={false} proof={false} />
        </>
      )}

      <main>
        <RoomHero page={page} enhanced={enhanced} visibleRef={visibleRef} invalidateRef={invalidateRef} />

        <div className="room-sheet">
          {page.sections.map((s) => <Section key={s.id} s={s} />)}

          <section id="projects" className="room-block room-work">
            <header className="room-block-head">
              <h2>{page.work.title}</h2>
              <p>{page.work.intro}</p>
            </header>
            <ul>
              {page.work.photos.map(([n, alt]) => (
                <li key={n}>
                  <figure>
                    <img src={photo(n)} alt={alt} loading="lazy" decoding="async" />
                    <figcaption>{alt}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            <a className="btn-ghost" href={`/#/gallery?room=${page.room}`}>See the full gallery</a>
          </section>

          <section id="questions" className="room-block room-faq">
            <header className="room-block-head"><h2>Questions people ask us</h2></header>
            <div>
              {page.faqs.map(([q, a]) => (
                <details key={q}>
                  <summary><h3>{q}</h3></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section id="estimate" className="room-estimate">
            <h2>{page.estimate.title}</h2>
            <p>{page.estimate.body}</p>
            <div>
              <button type="button" onClick={(e) => openEnquiry(e, page.scope)}>Get a free estimate</button>
              <a href={whatsappLink(message)} target="_blank" rel="noreferrer"><WhatsAppIcon size={20} /> Message us on WhatsApp</a>
            </div>
          </section>

          <nav className="room-next" aria-label="Other rooms">
            {others.map((p) => (
              <a key={p.slug} href={`/${p.slug}`}>
                <img src={`/rooms/${p.slug}.webp`} alt="" loading="lazy" decoding="async" />
                <span>{p.name}</span>
              </a>
            ))}
            <a href="/#living">
              <img src="/og-image.jpg" alt="" loading="lazy" decoding="async" />
              <span>Walk the whole house</span>
            </a>
          </nav>

          <div id="footer"><Footer home="/" /></div>
        </div>
      </main>
    </div>
  );
}
