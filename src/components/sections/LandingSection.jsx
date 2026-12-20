import { motion } from 'framer-motion';
import { ESTIMATE_LINK } from '../../data/contact';
import { openEnquiry } from '../../lib/enquiry';
import { CountUp, EASE, MaskReveal, RotatingWord } from '../motion';
import './LandingSection.css';

/*
  The landing plate.

  A still of the house fills the screen with the studio's name set behind
  its roof (the layered hero backdrop, in HouseJourney). This section only
  carries what floats over it, after the client's second reference (Altura):
  three glass fact pills under the header; low on the left the line whose
  ending keeps changing and the main action, set straight on the picture
  with no panel behind them; and the lede set quietly on the right.

  Everything is held until the splash has lifted (`revealed`), so the
  entrance is actually seen.
*/
const ENDINGS = ['lived in', 'come home to', 'remembered', 'handed down', 'grown into'];

const facts = [
  { value: '500+', label: 'Homes delivered' },
  { value: '45', unit: 'days', label: 'Average handover' },
  { value: '50+', label: 'Designers & makers' }
];

const fade = (delay, revealed, y = 20) => ({
  initial: { opacity: 0, y },
  animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y },
  transition: { duration: 1.1, delay: revealed ? delay : 0, ease: EASE }
});

const LandingSection = ({ onNavigate, revealed = true }) => (
  <section className="landing-section">
    {/* Opacity only: a transform here would capture the fact pills, which
        are positioned against the section on wide screens */}
    <motion.div
      className="landing-foot"
      initial={{ opacity: 0 }}
      animate={{ opacity: revealed ? 1 : 0 }}
      transition={{ duration: 0.9, delay: revealed ? 0.45 : 0, ease: EASE }}
    >
      <motion.div className="landing-card" {...fade(0.55, revealed, 28)}>
        <p className="landing-eyebrow">
          <span className="landing-eyebrow-dot" aria-hidden="true" />
          Turnkey interiors &amp; construction, Bengaluru
        </p>

        <h1 className="landing-title">
          <MaskReveal as="span" className="landing-title-line" show={revealed} delay={0.75} stagger={0.07}>
            Homes made to be
          </MaskReveal>
          <motion.span className="landing-title-line landing-title-turn" {...fade(1.1, revealed)}>
            <RotatingWord
              words={ENDINGS}
              interval={3000}
              paused={!revealed}
              className="accent"
              suffix={<span className="dot">.</span>}
            />
          </motion.span>
        </h1>

        <div className="landing-cta">
          <a className="btn-primary" href={ESTIMATE_LINK} target="_blank" rel="noreferrer" onClick={openEnquiry} aria-haspopup="dialog">
            Get a free estimate
            <span className="arrow" aria-hidden="true">→</span>
          </a>
        </div>
      </motion.div>

      <motion.div className="landing-aside" {...fade(0.8, revealed, 28)}>
        <p className="landing-lede">
          Interiors designed end to end and built by one team. Walk through a
          home we designed before you commit to a single panel.
        </p>
        <button className="btn-quiet" onClick={() => onNavigate?.('living')}>
          Walk the home
          <span aria-hidden="true">↓</span>
        </button>
      </motion.div>

      {/* Pinned under the header on wide screens; the last row of the card
          on phones */}
      <motion.dl className="landing-facts" {...fade(1.25, revealed, -12)}>
        {facts.map((f, i) => (
          <div className="landing-fact" key={f.label}>
            <span className="landing-fact-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <dt>
              <CountUp value={f.value} play={revealed} delay={1.5} />
              {f.unit && <span className="landing-fact-unit">{f.unit}</span>}
            </dt>
            <dd>{f.label}</dd>
          </div>
        ))}
      </motion.dl>
    </motion.div>
  </section>
);

export default LandingSection;
