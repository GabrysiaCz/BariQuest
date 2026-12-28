import { useId } from 'react';

const INK = '#1e3447';
const STONE = '#eedfbd';
const STONE_SHADE = '#d6c196';
const GROUND = 196;

function gableY(x) {
  const dx = x <= 200 ? x - 125 : 275 - x;
  return 98 - dx * (46 / 75);
}

function Figure({ x, y, s = 1, lean = 0, coat = INK }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}
      stroke={INK}
      strokeLinecap="round"
      fill="none"
    >
      <circle cx="0" cy="-15.2" r="1.9" fill={INK} stroke="none" />
      <path d="M0 -12.8 L0 -6.2" stroke={coat} strokeWidth="2.8" />
      <path d="M0 -6.4 L-1.5 0 M0 -6.4 L1.4 0" strokeWidth="1.1" />
      <path d="M-0.6 -12 L-2 -7.4 M0.6 -12 L2 -7.6" strokeWidth="0.9" />
    </g>
  );
}

export default function BariSkyline({ className = '' }) {
  const uid = useId().replace(/:/g, '');
  const id = (name) => `${name}-${uid}`;

  const arches = [];
  for (let x = 131; x <= 269; x += 8) {
    if (Math.abs(x - 200) < 5) continue;
    const top = gableY(x) + 4;
    arches.push(`M${x - 3.2} ${top + 4} A3.2 3.2 0 0 1 ${x + 3.2} ${top + 4}`);
  }

  const vp = { x: 200, y: 150 };
  const paving = [-260, -90, 60, 200, 340, 490, 660].map((xb) => {
    const t = (GROUND - vp.y) / (232 - vp.y);
    return `M${vp.x + (xb - vp.x) * t} ${GROUND} L${xb} 232`;
  });

  const courses = (x1, x2, yTop) => {
    const lines = [];
    for (let y = yTop + 12; y < GROUND - 4; y += 9) lines.push(`M${x1} ${y} H${x2}`);
    return lines.join(' ');
  };

  return (
    <svg
      viewBox="0 0 400 232"
      className={className}
      role="img"
      aria-label="Ink and watercolour sketch of the Basilica di San Nicola in Bari, with its two towers, seen from the piazza"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <filter id={id('wobble')} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale="2.2" />
        </filter>
        <filter id={id('wash')} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="11" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="9" />
          <feGaussianBlur stdDeviation="0.6" />
        </filter>
        <filter id={id('grain')}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2" />
          <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.37  0 0 0 0 0.22  0 0 0 0.09 0" />
        </filter>
        <pattern id={id('hatch')} width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="3.2" stroke={INK} strokeWidth="0.7" />
        </pattern>
        <pattern id={id('xhatch')} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <line x1="0" y1="0" x2="0" y2="3" stroke={INK} strokeWidth="0.75" />
          <line x1="0" y1="1.5" x2="3" y2="1.5" stroke={INK} strokeWidth="0.5" />
        </pattern>
      </defs>

      <rect width="400" height="232" fill="#f8f6f0" />

      <g filter={`url(#${id('wash')})`}>
        <path d="M-10 -10 H410 V120 C340 135 300 90 230 100 C160 110 120 70 60 92 C30 103 10 98 -10 104 Z" fill="#a9c3cf" opacity="0.55" />
        <path d="M20 40 C80 20 140 30 170 18 C210 4 280 30 330 14 C360 5 390 20 410 12 V-10 H-10 V50 Z" fill="#8fb0c0" opacity="0.35" />
        <path d="M-10 120 C80 112 160 126 240 116 C300 108 360 122 410 114 V196 H-10 Z" fill="#efd4a6" opacity="0.4" />
        <ellipse cx="320" cy="140" rx="90" ry="40" fill="#f0cf9a" opacity="0.45" />
        <rect x="333" y="172" width="80" height="24" fill="#7fa3b5" opacity="0.6" />
        <path d="M62 196 V30 H125 V98 L200 52 L275 98 V62 H330 V196 Z" fill={STONE} />
        <rect x="116" y="35" width="9" height="161" fill={STONE_SHADE} opacity="0.9" />
        <rect x="321" y="67" width="9" height="129" fill={STONE_SHADE} opacity="0.9" />
        <path d="M200 52 L275 98 V196 H242 V80 Z" fill={STONE_SHADE} opacity="0.35" />
        <rect x="-10" y="196" width="420" height="40" fill="#d9c7a0" opacity="0.6" />
        <ellipse cx="31" cy="92" rx="30" ry="14" fill="#7d8f5a" opacity="0.55" />
      </g>

      <g filter={`url(#${id('wobble')})`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
        <path d="M34 196 C33 170 30 140 33 104" strokeWidth="2.2" />
        <path d="M34 196 C33 170 30 140 33 104" strokeWidth="0.6" strokeDasharray="1.5 3" transform="translate(1.6 0)" />
        <g strokeWidth="1.1">
          <path d="M33 104 C20 94 8 96 2 106" />
          <path d="M33 104 C24 90 12 84 4 88" />
          <path d="M33 104 C34 88 42 80 52 82" />
          <path d="M33 104 C46 94 58 98 62 108" />
          <path d="M33 104 C30 92 26 82 18 78" />
          <path d="M33 104 C40 92 50 90 58 92" />
        </g>
        <g strokeWidth="0.5" opacity="0.8">
          <path d="M12 95 l-2 5 M17 92 l-1 5 M22 91 l-1 5 M44 88 l1 5 M49 90 l2 4 M54 96 l2 4 M9 88 l-1 4 M14 85 l0 4" />
        </g>

        <path d="M333 172 H400" strokeWidth="0.9" />
        <path d="M340 181 h10 M358 186 h14 M380 179 h12 M345 191 h8" strokeWidth="0.5" opacity="0.7" />
        <path d="M362 177 h16 l-3 3.5 h-10 z" strokeWidth="0.9" fill="#db9a26" />
        <path d="M370 177 V164 L377 175 Z" strokeWidth="0.8" fill="#f8f6f0" />

        <path d="M150 26 q3 -3 6 0 q3 -3 6 0 M170 36 q2 -2 4 0 q2 -2 4 0 M352 40 q3 -3 6 0 q3 -3 6 0" strokeWidth="0.9" />

        <path d="M62 196 V35 M125 196 V35" strokeWidth="1.4" />
        <path d="M58 30 H129 V35 H58 Z M60 35 H127" strokeWidth="1.2" />
        <path d={courses(62, 125, 35)} strokeWidth="0.35" opacity="0.45" />
        <rect x="116" y="35" width="9" height="161" fill={`url(#${id('hatch')})`} stroke="none" opacity="0.55" />
        <path d="M85 56 V44 A8 8 0 0 1 101 44 V56 Z M93 56 V40" strokeWidth="1" fill={`url(#${id('xhatch')})`} />
        <path d="M90 86 V77 A3 3 0 0 1 96 77 V86 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />
        <path d="M90 124 V115 A3 3 0 0 1 96 115 V124 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />
        <path d="M90 162 V153 A3 3 0 0 1 96 153 V162 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />

        <path d="M275 196 V67 M330 196 V67" strokeWidth="1.4" />
        <path d="M271 62 H334 V67 H271 Z" strokeWidth="1.2" />
        <path d={courses(275, 330, 67)} strokeWidth="0.35" opacity="0.45" />
        <rect x="321" y="67" width="9" height="129" fill={`url(#${id('hatch')})`} stroke="none" opacity="0.55" />
        <path d="M295 90 V80 A7 7 0 0 1 309 80 V90 Z M302 90 V73" strokeWidth="1" fill={`url(#${id('xhatch')})`} />
        <path d="M299 128 V120 A3 3 0 0 1 305 120 V128 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />
        <path d="M299 164 V156 A3 3 0 0 1 305 156 V164 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />

        <path d="M125 98 L200 52 L275 98" strokeWidth="1.5" />
        <path d="M128 101 L200 57 L272 101" strokeWidth="0.7" />
        <path d={arches.join(' ')} strokeWidth="0.7" />
        <path d={`M158 ${gableY(158) + 3} V196 M164 ${gableY(164) + 3} V196 M236 ${gableY(236) + 3} V196 M242 ${gableY(242) + 3} V196`} strokeWidth="0.9" />
        <path d="M125 141 H158 M164 141 H236 M242 141 H275" strokeWidth="0.8" />
        <path d="M125 143.5 H158 M164 143.5 H236 M242 143.5 H275" strokeWidth="0.4" opacity="0.7" />

        <circle cx="200" cy="80" r="8" strokeWidth="1.1" />
        <circle cx="200" cy="80" r="3.2" strokeWidth="0.8" />
        <path d="M200 72 V76.8 M200 83.2 V88 M192 80 H196.8 M203.2 80 H208 M194.3 74.3 L197.7 77.7 M202.3 82.3 L205.7 85.7 M205.7 74.3 L202.3 77.7 M197.7 82.3 L194.3 85.7" strokeWidth="0.6" />

        <path d="M188 130 V110 A12 12 0 0 1 212 110 V130 Z" strokeWidth="1" />
        <path d="M191 129 V113 A4.5 4.5 0 0 1 200 113 V129 Z M200 129 V113 A4.5 4.5 0 0 1 209 113 V129 Z" strokeWidth="0.8" fill={`url(#${id('xhatch')})`} />
        <path d="M139 128 V117 A4 4 0 0 1 147 117 V128 Z M253 128 V117 A4 4 0 0 1 261 117 V128 Z" strokeWidth="0.9" fill={`url(#${id('xhatch')})`} />

        <path d="M134 196 V178 A9 9 0 0 1 152 178 V196 M248 196 V178 A9 9 0 0 1 266 178 V196" strokeWidth="1.1" fill={`url(#${id('hatch')})`} />
        <path d="M131 196 V177 A12 12 0 0 1 155 177 V196 M245 196 V177 A12 12 0 0 1 269 177 V196" strokeWidth="0.6" />

        <path d="M186 196 V172 A14 14 0 0 1 214 172 V196" strokeWidth="1.2" fill={`url(#${id('xhatch')})`} />
        <path d="M182 196 V170 A18 18 0 0 1 218 170 V196" strokeWidth="0.6" />
        <path d="M168 158 L200 137 L232 158 Z" strokeWidth="1.2" fill={STONE} />
        <path d="M172 158 H228" strokeWidth="0.6" />
        <path d="M172 161 L228 161 L228 158 L172 158 Z" fill={`url(#${id('hatch')})`} strokeWidth="0.6" />
        <path d="M175 161 V190 M179 161 V190 M221 161 V190 M225 161 V190" strokeWidth="1" />
        <path d="M172 196 V190 H182 V196 M218 196 V190 H228 V196" strokeWidth="1" fill={STONE_SHADE} />
        <path d="M174 190 q3 -4 6 0 M220 190 q3 -4 6 0" strokeWidth="0.7" />

        <path d="M-5 196 H405" strokeWidth="1.3" />
        <path d={paving.join(' ')} strokeWidth="0.45" opacity="0.5" />
        <path d="M-5 205 H405 M-5 216 H405" strokeWidth="0.4" opacity="0.35" />

        <path d="M150 214 q2 -2 4 0 l2 -1 M262 222 q2 -2 4 0 l2 -1 M270 219 q2 -2 4 0 l2 -1" strokeWidth="0.8" />
      </g>

      <Figure x={98} y={214} s={1.25} coat="#1b7f8e" />
      <Figure x={106} y={214} s={1.15} lean={-2} />
      <Figure x={203} y={200} s={0.75} />
      <Figure x={312} y={222} s={1.45} lean={2} coat="#db9a26" />
      <Figure x={321} y={222} s={0.9} />

      <rect width="400" height="232" filter={`url(#${id('grain')})`} opacity="0.9" />
    </svg>
  );
}
