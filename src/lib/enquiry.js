// Any "Get a free estimate" button opens the enquiry popup through this
// event, so buttons anywhere on the site don't need props threaded to it.
export const ENQUIRY_EVENT = 'bh:open-enquiry';

export const openEnquiry = (e, scope) => {
  e?.preventDefault?.();
  window.dispatchEvent(new CustomEvent(ENQUIRY_EVENT, { detail: { scope } }));
};
