import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE } from './motion';
import { PhoneIcon, WhatsAppIcon } from './icons';
import { PHONE_NUMBER, PHONE_DISPLAY, whatsappLink } from '../data/contact';
import { getLenis } from '../lib/scroll';
import { ENQUIRY_EVENT } from '../lib/enquiry';
import { track } from '../lib/track';
import './EnquiryPopup.css';

/*
  Enquiry popup — opens a few seconds after the landing is revealed, once
  per browser session (the client's request), and again whenever a "Get a
  free estimate" button is pressed (openEnquiry in lib/enquiry.js).

  It enters like a title card: the page sinks into black, a single red
  hairline is drawn across the middle of the screen, and the panel opens
  out of that line. On the left the house at dusk, slowly pushing in, with
  the studio's name set huge across its foot; on the right the enquiry,
  set at display size so it reads as a statement rather than a form.

  There is no server behind the site, so sending drafts the enquiry into
  WhatsApp, the same channel as every other "free estimate" action.
*/

const SEEN_KEY = 'bh-enquiry-seen';
const SCOPES = ['Full home', 'Construction', 'Renovation', 'Extension', 'Commercial', 'Interiors', 'Kitchen', 'Wardrobes', 'Living', 'Bedroom'];
const PROOF = [
  { value: '500+', label: 'Homes delivered' },
  { value: '45 days', label: 'Average handover' },
  { value: '50+', label: 'Designers & makers' }
];

const seen = () => {
  try { return sessionStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
};
const markSeen = () => {
  try { sessionStorage.setItem(SEEN_KEY, '1'); } catch { /* private mode */ }
};

const heroStill = () =>
  window.matchMedia('(max-width: 820px)').matches ? '/hero/hero-mobile.webp' : '/hero/hero-desktop-1920.webp';

const enquiryMessage = ({ name, phone, area, scopes }) => {
  const details = [`Name: ${name}`, `Phone: ${phone}`];
  if (area) details.push(`Location: ${area}`);
  if (scopes.length) details.push(`Looking for: ${scopes.join(', ')}`);
  return [
    'Hello Better Homes!',
    '',
    "I'd like a *free consultation* for my home.",
    '',
    ...details,
    '',
    'Please get back to me. Thank you!'
  ].join('\n');
};

export default function EnquiryPopup({ armed, delay = 3000, proof = true }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', area: '', scopes: [] });
  const [error, setError] = useState('');
  const reduce = useReducedMotion();
  const panelRef = useRef(null);
  const firstFieldRef = useRef(null);
  const returnFocus = useRef(null);
  const [still] = useState(heroStill);

  // Arm the timer once the landing is on screen
  useEffect(() => {
    if (!armed || seen()) return undefined;
    const id = setTimeout(() => {
      if (seen()) return; // opened from a button in the meantime
      markSeen();
      returnFocus.current = document.activeElement;
      setOpen(true);
    }, delay);
    return () => clearTimeout(id);
  }, [armed, delay]);

  // "Get a free estimate" buttons open it on demand, any time
  useEffect(() => {
    const onOpen = (e) => {
      // A room page asks with its own room already ticked
      const scope = e.detail?.scope;
      if (SCOPES.includes(scope)) setForm((f) => (f.scopes.includes(scope) ? f : { ...f, scopes: [...f.scopes, scope] }));
      markSeen(); // asked for it: the timed opening is no longer needed
      returnFocus.current = document.activeElement;
      setSent(false);
      setError('');
      setOpen(true);
    };
    window.addEventListener(ENQUIRY_EVENT, onOpen);
    return () => window.removeEventListener(ENQUIRY_EVENT, onOpen);
  }, []);

  // Hold the page still behind it; Escape closes; Tab stays inside
  useEffect(() => {
    if (!open) return undefined;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.classList.add('enq-open');
    const focusId = setTimeout(() => firstFieldRef.current?.focus({ preventScroll: true }), reduce ? 0 : 1300);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), textarea, select'
      );
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(focusId);
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('enq-open');
      lenis?.start();
      returnFocus.current?.focus?.({ preventScroll: true });
    };
  }, [open, reduce]);

  const close = () => setOpen(false);

  const set = (key) => (e) => {
    setError('');
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };
  const toggleScope = (s) =>
    setForm((f) => ({ ...f, scopes: f.scopes.includes(s) ? f.scopes.filter((x) => x !== s) : [...f.scopes, s] }));

  const submit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const digits = form.phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    if (!name) return setError('Please tell us your name.');
    if (!/^[6-9]\d{9}$/.test(digits)) return setError('Please enter a 10-digit mobile number.');
    const message = enquiryMessage({
      name,
      phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
      area: form.area.trim(),
      scopes: form.scopes
    });
    window.open(whatsappLink(message), '_blank', 'noopener');
    track('enquiry_sent', { looking_for: form.scopes.join(', ') });
    setSent(true);
  };

  // Motion: cinematic on entry, brisk on exit
  const t = (delay, duration = 1.1) => ({ duration: reduce ? 0 : duration, delay: reduce ? 0 : delay, ease: EASE });
  const rise = (delay) => ({
    initial: { opacity: 0, y: reduce ? 0 : 26 },
    animate: { opacity: 1, y: 0, transition: t(delay) },
    exit: { opacity: 0, transition: { duration: 0.2 } }
  });
  // Each word rises out of its own mask; the spaces sit between the masks
  const words = (text, from, step = 0.06) =>
    text.split(' ').flatMap((w, i) => [
      i > 0 ? ' ' : null,
      <span className="enq-word" key={`${w}-${i}`}>
        <motion.span
          className="enq-word-inner"
          initial={{ y: reduce ? 0 : '110%' }}
          animate={{ y: 0, transition: t(from + i * step, 1.2) }}
        >
          {w}
        </motion.span>
      </span>
    ]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="enq"
          role="dialog"
          aria-modal="true"
          aria-labelledby="enq-title"
          aria-describedby="enq-lede"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: reduce ? 0 : 0.55, ease: EASE } }}
        >
          {/* The page sinks into black */}
          <motion.div
            className="enq-veil"
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: t(0, 0.9) }}
          />

          {/* One red hairline across the screen; the panel opens out of it */}
          <motion.span
            className="enq-seam"
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 1 }}
            animate={{ scaleX: 1, opacity: [1, 1, 0], transition: { ...t(0.25, 1.05), opacity: { times: [0, 0.75, 1], duration: reduce ? 0 : 1.05, delay: reduce ? 0 : 0.25 } } }}
          />

          <motion.div
            ref={panelRef}
            className="enq-panel"
            data-lenis-prevent
            initial={{ clipPath: reduce ? 'inset(0% 0% 0% 0% round 0px)' : 'inset(49.8% 0% 49.8% 0% round 0px)' }}
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 0px)', transition: t(0.85, 1.15) }}
          >
            {/* ---------------------------------------------- the picture */}
            <div className="enq-visual" aria-hidden="true">
              <motion.img
                src={still}
                alt=""
                className="enq-visual-img"
                initial={{ scale: reduce ? 1.04 : 1.28 }}
                animate={{ scale: 1.04, transition: t(0.85, 3.2) }}
              />
              <div className="enq-visual-shade" />
              <motion.p className="enq-visual-eyebrow" {...rise(1.5)}>
                <span className="enq-pulse" /> Private consultation · Bengaluru
              </motion.p>
              <p className="enq-mark">
                {words('better homes', 1.35, 0.12)}
                <motion.span
                  className="enq-mark-dot"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1, transition: t(1.85, 0.7) }}
                >
                  .
                </motion.span>
              </p>
              {proof && <motion.ul className="enq-proof" {...rise(1.7)}>
                {PROOF.map((p) => (
                  <li key={p.label}>
                    <strong>{p.value}</strong>
                    <span>{p.label}</span>
                  </li>
                ))}
              </motion.ul>}
            </div>

            {/* ----------------------------------------------- the enquiry */}
            <div className="enq-body">
              <motion.div className="enq-top" {...rise(1.15)}>
                <span className="enq-eyebrow">
                  Enquiry <span className="enq-tick">/</span> Free first consultation
                </span>
                <button type="button" className="enq-close" onClick={close} aria-label="Close enquiry">
                  <span>Close</span>
                  <span className="enq-close-x" aria-hidden="true" />
                </button>
              </motion.div>

              <AnimatePresence mode="wait" initial={false}>
                {!sent ? (
                  <motion.div key="form" className="enq-content" exit={{ opacity: 0, y: -16, transition: { duration: 0.35 } }}>
                    <h2 id="enq-title" className="enq-title">
                      {words("Let's build the home", 1.2)}{' '}
                      <span className="enq-accent">{words('you keep imagining', 1.44)}</span>
                      <motion.span
                        className="enq-title-dot"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, transition: t(1.7, 0.5) }}
                      >
                        .
                      </motion.span>
                    </h2>
                    <motion.p id="enq-lede" className="enq-lede" {...rise(1.6)}>
                      Tell us a little about your home. A designer from the studio will call you back with ideas and a
                      free estimate.
                    </motion.p>

                    <form className="enq-form" onSubmit={submit} noValidate>
                      <motion.label className="enq-field" {...rise(1.72)}>
                        <span className="enq-label"><i>01</i> Your name</span>
                        <input
                          ref={firstFieldRef}
                          type="text"
                          name="name"
                          autoComplete="name"
                          placeholder="Full name"
                          value={form.name}
                          onChange={set('name')}
                        />
                      </motion.label>
                      <motion.label className="enq-field" {...rise(1.8)}>
                        <span className="enq-label"><i>02</i> Mobile</span>
                        <span className="enq-phone">
                          <span className="enq-phone-cc" aria-hidden="true">+91</span>
                          <input
                            type="tel"
                            name="phone"
                            inputMode="tel"
                            autoComplete="tel-national"
                            placeholder="10-digit mobile number"
                            value={form.phone}
                            onChange={set('phone')}
                            aria-label="Mobile number"
                          />
                        </span>
                      </motion.label>
                      <motion.label className="enq-field enq-field-wide" {...rise(1.88)}>
                        <span className="enq-label"><i>03</i> Where is the home?</span>
                        <input
                          type="text"
                          name="area"
                          autoComplete="address-level2"
                          placeholder="Area in Bengaluru, e.g. Whitefield"
                          value={form.area}
                          onChange={set('area')}
                        />
                      </motion.label>

                      <motion.fieldset className="enq-scopes" {...rise(1.96)}>
                        <legend className="enq-label"><i>04</i> What are we building?</legend>
                        <div className="enq-chips">
                          {SCOPES.map((s) => {
                            const on = form.scopes.includes(s);
                            return (
                              <button
                                type="button"
                                key={s}
                                className={`enq-chip ${on ? 'is-on' : ''}`}
                                aria-pressed={on}
                                onClick={() => toggleScope(s)}
                              >
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      </motion.fieldset>

                      <motion.div className="enq-actions" {...rise(2.06)}>
                        <button type="submit" className="enq-submit">
                          <span>Request my free consultation</span>
                          <span className="enq-submit-arrow" aria-hidden="true">→</span>
                        </button>
                        <p className="enq-error" role="alert">{error}</p>
                      </motion.div>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="sent"
                    className="enq-content enq-sent"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0, transition: t(0.1, 0.9) }}
                  >
                    <span className="enq-sent-mark" aria-hidden="true">✓</span>
                    <h2 id="enq-title" className="enq-title">
                      Thank you, {form.name.trim().split(' ')[0]}<span className="enq-title-dot">.</span>
                    </h2>
                    <p id="enq-lede" className="enq-lede">
                      Your enquiry is waiting in WhatsApp, just press send. If it didn't open,
                      call us and we'll take it from there.
                    </p>
                    <button type="button" className="enq-submit enq-submit-quiet" onClick={close}>
                      <span>Back to the house</span>
                      <span className="enq-submit-arrow" aria-hidden="true">→</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div className="enq-foot" {...rise(2.15)}>
                <span className="enq-foot-label">Rather talk now?</span>
                <a className="enq-foot-link" href={`tel:${PHONE_NUMBER}`}>
                  <PhoneIcon size={15} /> {PHONE_DISPLAY}
                </a>
                <a
                  className="enq-foot-link"
                  href={whatsappLink('Hello Better Homes! I have a question about my home.')}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon size={16} /> WhatsApp
                </a>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
