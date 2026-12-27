import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import heroMeta from '../data/hero.json';
import { rooms, walkRooms } from '../data/rooms';
import { JOURNEY_IDS, EXTERIOR_SECTIONS } from '../data/journey';
import './HouseJourney.css';

export { JOURNEY_IDS };

/* The live 3D house is a separate chunk, loaded on the first interaction */
const loadScene = () => import('./HouseScene');
const HouseScene = lazy(loadScene);

/*
  The landing opens on a still of the house, not on the live scene: at that
  framing the realtime exterior reads as a model. The still is layered (the
  picture, the wordmark, then the house again with its sky cut away) so the
  name sits behind the roof. tools/hero/build_hero.py makes the pictures,
  the masks and hero.json from one exterior image. Portrait screens get
  their own framing.
*/
export const heroFor = (win) => {
  if (win.matchMedia('(max-aspect-ratio: 4/5)').matches) {
    return { src: '/hero/hero-mobile.webp', mask: '/hero/hero-mobile-mask.webp', stacked: true, ...heroMeta.mobile };
  }
  const large = win.innerWidth * (win.devicePixelRatio || 1) > 2100;
  return {
    src: large ? '/hero/hero-desktop.webp' : '/hero/hero-desktop-1920.webp',
    mask: '/hero/hero-desktop-mask.webp',
    stacked: false,
    ...heroMeta.desktop
  };
};
const N = JOURNEY_IDS.length;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/*
  Overlay layers, weighted per section and blended continuously with scroll,
  so a wash never lingers after its section has gone (the old per-section
  switch left Services' white over the living room until its title reached
  the top of the screen).
*/
// Reading sections are now opaque sheets of their own (App.css); the paper
// wash only remains for the gallery page.
const PAPER_SECTIONS = new Set();
const WALK_IDS = new Set(walkRooms.map((r) => r.id));
const LAYERS = ['paper', 'room', 'landing', 'about'];
const WEIGHTS = JOURNEY_IDS.map((id) => ({
  paper: PAPER_SECTIONS.has(id) ? 1 : 0,
  room: WALK_IDS.has(id) ? 1 : 0,
  landing: id === 'landing' ? 1 : 0,
  about: id === 'hero' ? 1 : 0
}));


/* ---------------------------------------------------------------- public */
export default function HouseJourney({ activeSection }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const progressRef = useRef(0);
  // The camera's damped progress, shared with the doors
  const camProgressRef = useRef(0);
  // Is any of the house visible? Under the landing render or a full-screen
  // paper sheet it is not, and the canvas stops drawing altogether.
  const visibleRef = useRef(false);
  const invalidateRef = useRef(null);
  const heroRef = useRef(null);
  const rootRef = useRef(null);
  const hero = useMemo(() => heroFor(window), []);

  /*
    Fetch the 3D house only once someone starts to use the page: a scroll,
    a touch, a key, the mouse. Until they scroll past About the hero still
    covers it, so there is time to load; arriving deep in (a #living link,
    or back from the gallery) loads it at once.
  */
  const [wantScene, setWantScene] = useState(() => (window.scrollY || 0) > 0);
  useEffect(() => {
    if (wantScene) return undefined;
    const events = ['scroll', 'wheel', 'touchstart', 'pointerdown', 'pointermove', 'keydown'];
    const go = () => {
      loadScene().catch(() => setError(true));
      setWantScene(true);
    };
    events.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    return () => events.forEach((e) => window.removeEventListener(e, go));
  }, [wantScene]);

  const mobile = useMemo(() => window.innerWidth < 900, []);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const inRoom = !EXTERIOR_SECTIONS.has(activeSection);
  const room = rooms.find((r) => r.id === activeSection) || rooms[0];
  // Services lifts off the living room doors, so their picture waits there
  const poster = inRoom ? room.id : activeSection === 'services' || activeSection === 'entry' ? 'entry' : 'exterior';

  /* Scroll position drives the camera directly. */
  useEffect(() => {
    let raf = 0;
    let tops = [];
    let height = -1;
    let lastCheck = 0;

    // Opaque paper sheets (App.css): Services on its own, and the run from
    // Portfolio to the footer
    let sheets = [];
    // Off the home page (the gallery) the sections are not in the document;
    // measuring then would read every top as 0 and park the journey at its
    // end, hiding the landing render for the way back
    let offHome = false;
    const measure = () => {
      offHome = !document.getElementById(JOURNEY_IDS[0]);
      if (offHome) return;
      tops = JOURNEY_IDS.map((id) => document.getElementById(id)?.offsetTop ?? 0);
      height = document.documentElement.scrollHeight;
      const s = document.getElementById('services');
      const tail = document.getElementById('portfolio');
      sheets = [
        s && [s.offsetTop, s.offsetTop + s.offsetHeight],
        tail && [tail.offsetTop, height]
      ].filter(Boolean);
    };

    const update = () => {
      raf = 0;
      if (offHome || !document.getElementById(JOURNEY_IDS[0])) {
        offHome = true;
        return;
      }
      const now = performance.now();
      if (tops.length !== N || tops[N - 1] === 0) measure();
      else if (now - lastCheck > 400) {
        lastCheck = now;
        if (document.documentElement.scrollHeight !== height) measure();
      }
      const y = window.scrollY || 0;
      let i = 0;
      while (i < N - 2 && y >= tops[i + 1]) i++;
      const span = Math.max(1, tops[i + 1] - tops[i]);
      progressRef.current = i + clamp((y - tops[i]) / span, 0, 1);

      const p = progressRef.current;
      const raw = p - i;

      // Draw the house only when some of it can be seen: not under the
      // opaque landing render, not behind a sheet that fills the screen.
      // Rounded sheet corners (28px) count as a gap.
      const vh = window.innerHeight;
      const covered = sheets.some(([top, bottom]) => y >= top + 28 && y + vh <= bottom - 28);
      const wasVisible = visibleRef.current;
      // Nothing of the house shows until the Services sheet lifts off the
      // doors: the landing render holds until the sheet covers the screen
      visibleRef.current = !covered && p >= 2;
      if (visibleRef.current || wasVisible) invalidateRef.current?.();

      // Hero still: a slow push-in while you read the landing and About.
      // It stays until the Services sheet covers the screen, then gives way
      // to the house, which Services lifts off at the living room doors.
      const hero = heroRef.current;
      if (hero) {
        hero.style.opacity = p < 2 ? '1' : '0';
        // The layers read this: the house pushes in, the wordmark sinks
        // behind the roof (HouseJourney.css)
        hero.style.setProperty('--hero-p', Math.min(p, 2).toFixed(4));
        hero.style.visibility = p < 2 ? 'visible' : 'hidden';
      }

      // Overlay washes, blended across the middle of each hand-over
      const root = rootRef.current;
      if (root) {
        const e = smoothstep(0.28, 0.72, raw);
        const a = WEIGHTS[i];
        const b = WEIGHTS[Math.min(N - 1, i + 1)];
        for (const k of LAYERS) root.style.setProperty(`--w-${k}`, (a[k] * (1 - e) + b[k] * e).toFixed(3));
      }

    };

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    const onResize = () => { measure(); onScroll(); };

    measure();
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    // Coming back from the gallery the page is rebuilt at the top without a
    // scroll event: measure again once it has laid out
    let backTimers = [];
    const onRoute = () => {
      backTimers.forEach(clearTimeout);
      backTimers = [30, 250, 900].map((ms) => setTimeout(onResize, ms));
    };
    window.addEventListener('hashchange', onRoute);
    const settles = [300, 1200, 3000].map((ms) => setTimeout(onResize, ms));
    document.fonts?.ready?.then(onResize).catch(() => {});

    return () => {
      if (raf) cancelAnimationFrame(raf);
      settles.forEach(clearTimeout);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', onRoute);
      backTimers.forEach(clearTimeout);
    };
  }, []);

  /* A little depth under the pointer: the house and the wordmark drift
     apart by a few pixels. Mouse only, and only while the still is up. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el || reducedMotion || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0;
    const step = () => {
      x += (tx - x) * 0.06;
      y += (ty - y) * 0.06;
      el.style.setProperty('--hero-mx', x.toFixed(4));
      el.style.setProperty('--hero-my', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const onMove = (e) => {
      if (el.style.visibility === 'hidden') return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(step);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={rootRef}
      className="journey-canvas"
      data-section={activeSection}
      data-room={inRoom}
      data-ready={ready && !error}
    >
      <img
        className="journey-poster"
        src={`/models/${poster}-view.webp?v=2`}
        alt=""
      />
      <div
        className="hero-backdrop"
        ref={heroRef}
        aria-hidden="true"
        data-stacked={hero.stacked}
        style={{ '--hero-ar': hero.width / hero.height, '--hero-roof': hero.roof }}
      >
        <div className="hero-stage">
          <div className="hero-layers">
            <img className="hero-plate" src={hero.src} alt="A modern home at dusk, designed and built by Better Homes" decoding="async" fetchpriority="high" />
            <div className="hero-wordmark">
              <span className="hero-wordmark-text">
                <span>better</span> <span>homes<i>.</i></span>
              </span>
            </div>
            <img
              className="hero-plate hero-front"
              src={hero.src}
              alt=""
              decoding="async"
              style={{ WebkitMaskImage: `url(${hero.mask})`, maskImage: `url(${hero.mask})` }}
            />
          </div>
        </div>
      </div>
      <div className="scrim scrim-paper" aria-hidden="true" />
      <div className="scrim scrim-room" aria-hidden="true" />
      <div className="scrim scrim-landing" aria-hidden="true" />
      <div className="scrim scrim-about" aria-hidden="true" />
      {!error && wantScene && (
        <Suspense fallback={null}>
          <HouseScene
            mobile={mobile}
            onReady={setReady}
            onError={() => setError(true)}
            progressRef={progressRef}
            camProgressRef={camProgressRef}
            visibleRef={visibleRef}
            invalidateRef={invalidateRef}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      )}

    </div>
  );
}
