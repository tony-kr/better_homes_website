import { useState } from 'react';
import { motion } from 'framer-motion';
import { MaskReveal, ScrollHighlight, rise } from '../motion';
import './ServicesSection.css';
import { sheetNumber } from '../../data/journey';
import { openEnquiry } from '../../lib/enquiry';
import { services } from '../../data/servicePages';
import { useNear } from '../../lib/useNear';
import { pageBySlug, stillsOf } from '../../data/pages';

const sheet = sheetNumber('services');
const picture = (s) => stillsOf(pageBySlug(s.slug)).small;

// The client's eight categories (December 2026), each with its own page
const ServicesSection = () => {
  const [at, setAt] = useState(0);
  const [previewRef, near] = useNear();

  return (
    <section className="services-section">
      <div className="services-content">
        <div className="services-header">
          <motion.p className="annotation services-eyebrow" {...rise(0)}>
            {sheet.n} <span className="tick">/</span> {sheet.total} — Services
          </motion.p>
          <MaskReveal className="services-title">
            Everything a home needs, <span className="accent">under one roof</span><span className="dot">.</span>
          </MaskReveal>
          <ScrollHighlight className="services-lede">
            Construction and interiors, managed by one team so nothing falls
            between contractors.
          </ScrollHighlight>
          <div className="services-preview" ref={previewRef} aria-hidden="true">
            {services.map((s, i) => (
              <img key={s.slug} src={picture(s)} alt="" loading={near ? 'eager' : 'lazy'} decoding="async" data-on={i === at} />
            ))}
          </div>
          <motion.div {...rise(0.3)}>
            <button className="btn-primary" onClick={openEnquiry} aria-haspopup="dialog">
              Get a free estimate <span className="arrow" aria-hidden="true">→</span>
            </button>
          </motion.div>
        </div>

        <ol className="services-list">
          {services.map((s, i) => (
            <motion.li className="service-row" key={s.slug} {...rise(0.05 + i * 0.05, 16)}>
              <a href={`/${s.slug}`} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
                <img src={picture(s)} alt="" loading="lazy" decoding="async" />
                <span className="annotation service-index">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="service-name">{s.title}</h3>
                <p className="service-description">{s.line}</p>
                <svg className="service-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
              </a>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ServicesSection;
