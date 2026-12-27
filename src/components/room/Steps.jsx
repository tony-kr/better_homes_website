import { useEffect, useRef, useState } from 'react';
import { useNear } from '../../lib/useNear';

/*
  Stages of the work. The picture stays put while the words scroll past, and
  each new stage rises over the last from the ground up, the way it is built.
*/
export default function Steps({ s }) {
  const [at, setAt] = useState(0);
  const listRef = useRef(null);
  const [frameRef, near] = useNear();

  useEffect(() => {
    const items = [...listRef.current.children];
    const seen = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.isIntersecting && setAt(items.indexOf(e.target)));
    }, { rootMargin: '-52% 0px -47% 0px' });
    items.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, []);

  return (
    <div className="room-steps">
      <div className="room-steps-frame" ref={frameRef}>
        {s.steps.map((st, i) => (
          <img key={st.id} src={`/services/${st.shot}.webp`} alt={st.name} data-on={i <= at} style={{ zIndex: i }} loading={near ? 'eager' : 'lazy'} decoding="async" />
        ))}
      </div>
      <ol ref={listRef}>
        {s.steps.map((st, i) => (
          <li key={st.id} id={st.id} data-on={i === at}>
            <h3>{st.name}</h3>
            <p>{st.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
