import { useEffect, useRef, useState } from 'react';

/* True once the element is within a screen of view. Pictures waiting behind a
   clip-path never count as visible, so loading="lazy" alone would leave them
   unfetched until the moment they are needed. */
export function useNear() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setNear(true);
      seen.disconnect();
    }, { rootMargin: '100% 0px' });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, []);
  return [ref, near];
}
