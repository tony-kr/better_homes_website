import { WhatsAppIcon, PhoneIcon } from '../icons';
import {
  ESTIMATE_LINK,
  PHONE_NUMBER,
  PHONE_DISPLAY,
  WHATSAPP_DISPLAY,
  EMAIL,
  STUDIO_HOURS,
  SOCIALS
} from '../../data/contact';
import { MaskReveal } from '../motion';
import './Footer.css';
import { sheetNumber } from '../../data/journey';

const sheet = sheetNumber('footer');

/* `home` is where the section links live: '' on the home page itself, '/' from a room page */
const Footer = ({ home = '' }) => {
  return (
    <footer className="footer-section">
      <div className="footer-content">

        <div className="footer-invite">
          {!home && <p className="annotation footer-eyebrow">
            {sheet.n} <span className="tick">/</span> {sheet.total} — Start a project
          </p>}
          <MaskReveal className="footer-headline">
            Every home here started as a sketch.<br />
            <span className="accent">Let's draw yours</span><span className="dot">.</span>
          </MaskReveal>
          <div className="footer-reach">
            <a href={`mailto:${EMAIL}`} className="footer-email">
              {EMAIL}
            </a>
            <a
              className="footer-wa"
              href={ESTIMATE_LINK}
              target="_blank"
              rel="noreferrer"
            >
              <WhatsAppIcon size={20} />
              <span>Message us on WhatsApp</span>
            </a>
          </div>
        </div>

        <div className="footer-grid">
          <div className="footer-column">
            <h3 className="annotation">Services</h3>
            <ul>
              <li><a href={`${home}#services`}>Turnkey Interiors</a></li>
              <li><a href="/modularkitchen">Modular Kitchens</a></li>
              <li><a href="/livingroom">Living Room Interiors</a></li>
              <li><a href="/bedroom">Bedroom Interiors</a></li>
              <li><a href={`${home}#services`}>Construction</a></li>
              <li><a href={`${home}#services`}>Renovation</a></li>
              <li><a href={`${home}#services`}>Metal Fabrication</a></li>
            </ul>
          </div>

          <div className="footer-column">
            <h3 className="annotation">Studio</h3>
            <ul>
              <li><a href={`${home}#hero`}>About</a></li>
              <li><a href={`${home}#portfolio`}>Portfolio</a></li>
              <li><a href={`${home}#stories`}>Client stories</a></li>
              <li><a href={`${home}#/gallery`}>Gallery</a></li>
              <li><a href={`${home}#living`}>Walk the house</a></li>
              <li><a href={`${home}#estimate`}>Free estimate</a></li>
            </ul>
          </div>

          <div className="footer-column">
            <h3 className="annotation">Locations</h3>
            <ul>
              <li>Whitefield</li>
              <li>Koramangala</li>
              <li>Indiranagar</li>
              <li>HSR Layout</li>
              <li>Electronic City</li>
            </ul>
          </div>

          <div className="footer-column">
            <h3 className="annotation">Visit</h3>
            <ul>
              <li>170 2nd Block, Banashankari 6th Stage 1st Block</li>
              <li>Channasandra, Bengaluru, Karnataka 560098</li>
              <li>
                <a className="footer-contact" href={`tel:${PHONE_NUMBER}`}>
                  <PhoneIcon size={14} />
                  {PHONE_DISPLAY}
                </a>
              </li>
              <li>
                <a
                  className="footer-contact is-whatsapp"
                  href={ESTIMATE_LINK}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon size={15} />
                  {WHATSAPP_DISPLAY}
                </a>
              </li>
              <li>{STUDIO_HOURS}</li>
            </ul>
          </div>

          <div className="footer-column">
            <h3 className="annotation">Follow</h3>
            <ul>
              {SOCIALS.map((s) => (
                <li key={s.label}><a href={s.link} target="_blank" rel="noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom annotation">
          <span>&copy; 2026 Better Homes — Crafting Better Living</span>
          <span>Designed &amp; built in Bengaluru</span>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
