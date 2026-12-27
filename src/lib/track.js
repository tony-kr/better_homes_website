/*
  Google Ads / Analytics. Paste the tag here (AW-… or G-…) and it loads on
  every page; while it is empty nothing is loaded and nothing is sent.

  Three actions are reported, ready to be marked as conversions:
    enquiry_sent    the enquiry form was completed and opened in WhatsApp
    whatsapp_click  a WhatsApp link was pressed
    call_click      a phone number was pressed
*/
export const GOOGLE_TAG = '';

export const track = (event, detail = {}) => {
  if (GOOGLE_TAG) window.gtag?.('event', event, { page: window.location.pathname, ...detail });
};

export function startTracking() {
  if (!GOOGLE_TAG) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
  window.gtag('js', new Date());
  window.gtag('config', GOOGLE_TAG);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG}`;
  document.head.appendChild(s);
  document.addEventListener('click', (e) => {
    const href = e.target.closest?.('a[href]')?.href || '';
    if (href.startsWith('tel:')) track('call_click');
    else if (href.includes('wa.me/')) track('whatsapp_click');
  }, true);
}
