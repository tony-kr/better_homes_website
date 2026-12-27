import { useEffect, useRef, useState } from 'react';
import spots from '../../data/serviceShots.json';

const isTall = () => window.innerWidth / window.innerHeight <= 0.8;
const src = (shot, tall) => `/services/${shot}${tall ? '-tall' : ''}.webp`;

/*
  A service page's stand-in for the live 3D room: one picture per stage of the
  work, all from the same camera, stacked over the still. Choosing a slice
  brings its picture up. The same contract as RoomScene, so the hero does not
  care which one it is holding.
*/
export default function StageScene({ cover, shot, onProject, onReady, shots }) {
  const [tall, setTall] = useState(isTall);
  const [loaded, setLoaded] = useState(() => new Set());
  const ref = useRef(null);
  const shown = shot && loaded.has(shot) ? shot : cover;

  useEffect(() => {
    const onResize = () => setTall(isTall());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Fetch and decode the pictures one after another, then say so
  useEffect(() => {
    let live = true;
    (async () => {
      for (const s of shots) {
        const img = new Image();
        img.src = src(s, tall);
        try { await img.decode(); } catch { continue; }
        if (!live) return;
        setLoaded((l) => new Set(l).add(s));
      }
      if (live) onReady(true);
    })();
    return () => { live = false; };
  }, [shots, tall, onReady]);

  // Where the marked thing sits on screen, once the picture is cropped to fit
  useEffect(() => {
    const place = () => {
      const at = spots[`${shot || cover}${tall ? '-tall' : ''}`];
      const el = ref.current;
      if (!at || !el) return;
      const { clientWidth: w, clientHeight: h } = el;
      const ratio = tall ? 9 / 16 : 16 / 9;
      const iw = Math.max(w, h * ratio);
      const ih = iw / ratio;
      let x = (w - iw) / 2 + at[0] * iw;
      let y = (h - ih) / 2 + at[1] * ih;
      if (tall) {
        // Phones hold the picture lower, clear of the words (RoomPage.css)
        x = w / 2 + (x - w / 2) * 1.08;
        y = h / 2 + (y - h / 2) * 1.08 + h * 0.04;
      }
      onProject(x, y);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  });

  return (
    <div className="stage-scene" ref={ref}>
      {shots.filter((s) => loaded.has(s)).map((s) => (
        <img key={s} src={src(s, tall)} alt="" data-on={s === shown} draggable={false} />
      ))}
    </div>
  );
}
