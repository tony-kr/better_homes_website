/*
  Where a visit to the home page begins.

  The site is several documents, so coming back from a service page (the back
  button, a trackpad swipe) loads the home page again. The browser keeps
  `history.state` with each entry, so the spot you left is written there and
  the page opens on it. The splash is for the front door only: the first page
  of a visit, never a return or a link to a section.
*/
const KEY = 'bh-splash-seen';

const read = () => {
  if (typeof window === 'undefined') return { at: null, splash: false };
  const { hash } = window.location;
  let seen = false;
  try {
    seen = sessionStorage.getItem(KEY) === '1';
    sessionStorage.setItem(KEY, '1');
  } catch { /* private mode */ }
  if (hash.startsWith('#/') && hash.length > 2) return { at: null, splash: false }; // the gallery
  const at = window.history.state?.place || (/^#[a-z]/.test(hash) ? { id: hash.slice(1), y: 0 } : null);
  return { at, splash: !at && !seen };
};

/* Read once, as the page loads: { at: { id, y } | null, splash } */
export const arrival = read();

/* y is measured from the top of the section, so it survives a change of height above */
export const remember = (id, y) => {
  try {
    window.history.replaceState({ ...window.history.state, place: { id, y: Math.round(y) } }, '');
  } catch { /* Safari limits how often this may be called */ }
};
