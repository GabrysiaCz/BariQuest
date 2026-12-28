import { useId } from 'react';
import { Castle, Church, Drama, Flower2, Medal, Scale } from 'lucide-react';

const ICONS = { Castle, Church, Drama, Flower2, Scale };

const FALLBACK_COLORS = {
  Church: '#a8611f',
  Castle: '#1d4e6b',
  Flower2: '#8a3b55',
  Drama: '#9b3426',
  Scale: '#2f6b5a',
};

const SIZES = { sm: 44, md: 72, lg: 148 };

function tiltFor(id = '') {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 13) - 6) * 1.1;
}

export default function BadgeIcon({ badge, earned = true, size = 'md', animate = false, className = '' }) {
  const id = useId().replace(/:/g, '');
  const px = SIZES[size] ?? SIZES.md;
  const Icon = ICONS[badge?.icon] ?? Medal;
  const color = earned ? badge?.color ?? FALLBACK_COLORS[badge?.icon] ?? '#15324a' : '#a39a88';
  const tilt = earned ? tiltFor(badge?.id) : 0;
  const showText = size !== 'sm';
  const iconPx = size === 'sm' ? px * 0.42 : px * 0.3;
  const label = (badge?.name ?? '').toUpperCase();

  return (
    <div
      className={`relative shrink-0 ${animate ? 'animate-stamp' : ''} ${className}`}
      style={{ width: px, height: px, transform: animate ? undefined : `rotate(${tilt}deg)`, '--stamp-tilt': `${tilt}deg` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" width={px} height={px} className={earned ? 'mix-blend-multiply' : ''}>
        <defs>
          <path id={`arc-${id}`} d="M 50,85 a 35,35 0 1,1 0,-70 a 35,35 0 1,1 0,70" />
          {earned && (
            <filter id={`rough-${id}`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
              <feDisplacementMap in="SourceGraphic" scale="1.6" />
            </filter>
          )}
        </defs>
        <g filter={earned ? `url(#rough-${id})` : undefined} fill="none" stroke={color}>
          <circle cx="50" cy="50" r="47" strokeWidth={earned ? 3 : 1.6} strokeDasharray={earned ? undefined : '4 4'} />
          {showText && <circle cx="50" cy="50" r="26" strokeWidth="1.4" />}
          {showText && <circle cx="50" cy="50" r="43" strokeWidth="1" />}
          {showText && (
            <text
              fill={color}
              stroke="none"
              fontSize={label.length > 20 ? 7.2 : 8.4}
              fontWeight="700"
              letterSpacing="1.4"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <textPath href={`#arc-${id}`} startOffset="50%" textAnchor="middle">
                {earned ? `★ ${label} ★` : 'BARI · VECCHIA'}
              </textPath>
            </text>
          )}
        </g>
      </svg>
      <span className="absolute inset-0 grid place-items-center" style={{ color }}>
        <Icon style={{ width: iconPx, height: iconPx }} strokeWidth={size === 'lg' ? 1.5 : 1.8} />
      </span>
    </div>
  );
}
