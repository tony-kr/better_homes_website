import './RoomDial.css';

/*
  The dial: a half ring of clear slices, held against the edge of the screen.
  Choosing a slice lifts it out of the ring and turns the 3D camera to the
  part of the room it is about (RoomPage). `edge` is the side it grows from:
  the right on wide screens, the bottom on phones.
*/
export const R_OUT = 300;
const R_IN = 128;
const R_TEXT = 216;
const GAP = 1.1;
const rad = (deg) => (deg * Math.PI) / 180;
// Rounded so the server and the browser write the same markup
const pt = (r, deg) => [(r * Math.cos(rad(deg))).toFixed(2), (r * Math.sin(rad(deg))).toFixed(2)];

export const sliceAngle = (edge, i, n) =>
  edge === 'right' ? -90 - ((i + 0.5) * 180) / n : -180 + ((i + 0.5) * 180) / n;

const sector = (a, half, r0, r1) => {
  const [x0, y0] = pt(r1, a - half);
  const [x1, y1] = pt(r1, a + half);
  const [x2, y2] = pt(r0, a + half);
  const [x3, y3] = pt(r0, a - half);
  return `M${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z`;
};
const arc = (r, a, half) => {
  const [x0, y0] = pt(r, a - half);
  const [x1, y1] = pt(r, a + half);
  return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}`;
};

export default function RoomDial({ edge, slices, active, onPick, onLeave, onOpen, label, hub: hubText = 'the room' }) {
  const n = slices.length;
  const half = 90 / n - GAP;
  const mid = edge === 'right' ? 180 : -90;
  const current = active === null ? null : slices[active];
  const box = edge === 'right' ? '-336 -336 336 672' : '-336 -336 672 336';
  const hub = edge === 'right' ? [-50, 0] : [0, -42];

  return (
    <nav className={`room-dial room-dial-${edge}`} aria-label={label} onPointerLeave={(e) => e.pointerType === 'mouse' && onLeave()}>
      <svg viewBox={box} data-active={active !== null}>
        <defs>
          <radialGradient id={`dial-glass-${edge}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R_OUT}>
            <stop offset="0.42" stopColor="#0c0c0d" stopOpacity="0.5" />
            <stop offset="0.86" stopColor="#0c0c0d" stopOpacity="0.3" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0.2" />
          </radialGradient>
          <radialGradient id={`dial-lit-${edge}`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={R_OUT}>
            <stop offset="0.42" stopColor="#d7141e" stopOpacity="0.62" />
            <stop offset="1" stopColor="#d7141e" stopOpacity="0.88" />
          </radialGradient>
        </defs>

        {/* Graduations round the rim, and the pointer that runs along them */}
        <path className="dial-ticks" d={arc(R_OUT + 16, mid, 89)} pathLength="180" />
        <path className="dial-ring" d={arc(R_IN - 9, mid, 89)} />
        <g className="dial-pointer" style={{ transform: `rotate(${active === null ? mid : sliceAngle(edge, active, n)}deg)` }}>
          <path d={arc(R_OUT + 16, 0, half * 0.8)} />
        </g>

        {slices.map((s, i) => {
          const a = sliceAngle(edge, i, n);
          const [ux, uy] = pt(1, a);
          const [tx, ty] = pt(R_TEXT, a);
          return (
            <a
              key={s.to}
              href={`#${s.to}`}
              className="dial-slice"
              data-on={active === i}
              style={{ '--ux': ux, '--uy': uy, '--i': i }}
              aria-label={`${s.label}: ${s.note}`}
              onPointerEnter={(e) => e.pointerType === 'mouse' && onPick(i)}
              onFocus={(e) => e.currentTarget.matches(':focus-visible') && onPick(i)}
              onBlur={onLeave}
              onClick={(e) => onOpen(e, i)}
            >
              <path className="dial-face" d={sector(a, half, R_IN, R_OUT)} fill={`url(#dial-glass-${edge})`} />
              <path className="dial-face dial-face-lit" d={sector(a, half, R_IN, R_OUT)} fill={`url(#dial-lit-${edge})`} />
              <g transform={`translate(${tx} ${ty})`}>
                <text className="dial-label" textAnchor="middle" dominantBaseline="central">{s.label}</text>
              </g>
            </a>
          );
        })}

        <text className="dial-hub" textAnchor="middle" x={hub[0]} y={hub[1]} aria-hidden="true">
          <tspan x={hub[0]} dy="-0.2em">{current ? 'Open' : 'Explore'}</tspan>
          <tspan x={hub[0]} dy="1.25em">{current ? current.label.toLowerCase() : hubText}</tspan>
        </text>
      </svg>
    </nav>
  );
}
