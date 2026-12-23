/*
  One place for the studio's contact details, so a number only ever has to be
  changed once. `display` is what people read; the other field is what the
  link uses.
*/
export const WHATSAPP_NUMBER = '917996665588';
export const WHATSAPP_DISPLAY = '+91 79966 65588';

export const PHONE_NUMBER = '+917996665588';
export const PHONE_DISPLAY = '+91 79966 65588';

/* The studio's own profiles; every "Follow" list reads from here */
export const SOCIALS = [
  { label: 'Instagram', link: 'https://www.instagram.com/better.homess/' },
  { label: 'Facebook', link: 'https://www.facebook.com/share/1ERMMFRgFZ/' }
];

export const EMAIL = 'Info@betterhomesindia.com';

export const STUDIO_ADDRESS =
  '170 2nd Block, Banashankari 6th Stage 1st Block, Channasandra, Bengaluru, Karnataka 560098';
export const STUDIO_HOURS = 'Mon–Sat, 10AM–7PM';

/* Opens WhatsApp with the message already drafted. */
export const whatsappLink = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

export const ESTIMATE_MESSAGE = [
  'Hello Better Homes!',
  '',
  "I'd like a *free estimate* for my home.",
  '',
  'My name:',
  'Where the home is:',
  'What I need (full home / kitchen / bedroom / living):',
  'Rough size (e.g. 2BHK, 1200 sq ft):',
  'When I would like to start:',
  '',
  'Please get back to me with the scope and estimate. Thank you!'
].join('\n');

export const ESTIMATE_LINK = whatsappLink(ESTIMATE_MESSAGE);
