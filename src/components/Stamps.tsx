import { useId } from 'react';
import type { CategoryId } from '../data/challenges';
import { asset } from '../lib/asset';

/**
 * Passport stamps, printed as one-colour rubber-stamp ink.
 * - Greek and Serbian: the national coats of arms (public-domain artwork from
 *   Wikimedia Commons, converted to ink masks in /public/brand/stamp-*.png).
 * - Christmas: an original Chicago Christmas design drawn here.
 * - Culture: the club's own logo.
 */

const INK: Record<CategoryId, string> = {
  greek: '#1f4e8c',
  serbian: '#a82d35',
  christmas: '#245b47',
  culture: '#7a5e24',
};

export const STAMP_ROTATION: Record<CategoryId, number> = {
  greek: -9,
  serbian: 7,
  christmas: -4,
  culture: 10,
};

const LABEL: Record<CategoryId, string> = {
  greek: 'Greek Consulate stamp',
  serbian: 'Serbian Consulate stamp',
  christmas: 'Chicago Christmas stamp',
  culture: 'Balkan Culture Club stamp',
};

function InkFilter({ id }: { id: string }) {
  // Uneven rubber-stamp ink: speckled coverage and slightly ragged edges.
  return (
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.65" result="speckle" />
      <feComposite in="SourceGraphic" in2="speckle" operator="in" result="inked" />
      <feTurbulence type="turbulence" baseFrequency="0.05" numOctaves="1" seed="3" result="warp" />
      <feDisplacementMap in="inked" in2="warp" scale="1.4" />
    </filter>
  );
}

/** Text along the top (or bottom) arc of the stamp, always reading upright. */
function ArcText({ id, text, r, bottom = false, size = 9 }: { id: string; text: string; r: number; bottom?: boolean; size?: number }) {
  const d = bottom ? `M ${60 - r} 60 A ${r} ${r} 0 0 0 ${60 + r} 60` : `M ${60 - r} 60 A ${r} ${r} 0 0 1 ${60 + r} 60`;
  return (
    <>
      <path id={id} d={d} fill="none" />
      <text
        fontFamily="Cinzel, serif"
        fontWeight={700}
        fontSize={size}
        letterSpacing={1.2}
        fill="currentColor"
        dominantBaseline={bottom ? 'hanging' : 'auto'}
      >
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
          {text}
        </textPath>
      </text>
    </>
  );
}

/** An ink-mask image (white + alpha PNG) printed in the stamp's ink colour. */
function InkImage({ id, src, x, y, size }: { id: string; src: string; x: number; y: number; size: number }) {
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x={x} y={y} width={size} height={size}>
        <image href={src} x={x} y={y} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
      </mask>
      <rect x={x} y={y} width={size} height={size} fill="currentColor" mask={`url(#${id})`} />
    </>
  );
}

function chicagoStar(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 12; i++) {
    const a = ((i * 30 - 90) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r : r * 0.48;
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`);
  }
  return pts.join(' ');
}

const SNOW: [number, number][] = [
  [36, 50],
  [40, 58],
  [33, 64],
  [84, 52],
  [88, 58],
  [80, 46],
  [52, 46],
  [69, 48],
  [44, 46],
];

function ChicagoChristmas({ clip }: { clip: string }) {
  return (
    <g>
      <clipPath id={clip}>
        <circle cx="60" cy="60" r="33.5" />
      </clipPath>
      <g clipPath={`url(#${clip})`} fill="currentColor">
        {/* stars from the Chicago flag */}
        <polygon points={chicagoStar(46, 39, 4.2)} />
        <polygon points={chicagoStar(60, 35, 5)} />
        <polygon points={chicagoStar(74, 39, 4.2)} />
        {/* skyline: twin-antenna supertall, tapered tower with masts, mid-rises */}
        <path d="M30 84 V74 h5 v-6 h5 v16 h3 V66 h6 v18 h2 V58 h3 v-6 h1 v-5 h1 v5 h2 v-5 h1 v5 h1 v6 h3 v32 h2 V70 h5 v14 h2 V62 l2 -4 h4 l2 4 V84 h1 v-26 h0.8 v-5 h0.8 v5 h1 v-2 h0.8 v2 V84 h2 V72 h6 v12 z" />
        {/* Christmas tree with a star */}
        <path transform="translate(-13 0)" stroke="#f7f2e8" strokeWidth={1.3} paintOrder="stroke" d="M89 84 v-3 h-6 l4.5 -5 h-3 l4 -5 h-2.4 l3.4 -5 l3.4 5 h-2.4 l4 5 h-3 l4.5 5 h-6 v3 z" />
        <polygon points={chicagoStar(77.4, 63.4, 2.4)} stroke="#f7f2e8" strokeWidth={0.8} paintOrder="stroke" />
        {/* snowfall */}
        {SNOW.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" />
        ))}
        {/* street and river lines */}
        <rect x="24" y="85.2" width="72" height="1.6" />
        <rect x="30" y="88.6" width="60" height="0.9" />
        <rect x="36" y="91.2" width="48" height="0.7" />
      </g>
    </g>
  );
}

export function Stamp({
  category,
  size = 132,
  animate = false,
  className = '',
}: {
  category: CategoryId;
  size?: number;
  animate?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fid = `ink-${category}-${uid}`;
  const rot = STAMP_ROTATION[category];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label={LABEL[category]}
      className={`${animate ? 'stamp-enter' : ''} ${className}`}
      style={{ color: INK[category], ['--rot' as string]: `${rot}deg`, transform: animate ? undefined : `rotate(${rot}deg)` }}
    >
      <defs>
        <InkFilter id={fid} />
      </defs>
      <g filter={`url(#${fid})`} opacity={0.92}>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth={3.2} />
        <circle cx="60" cy="60" r="51.5" fill="none" stroke="currentColor" strokeWidth={1} />

        {category === 'greek' && (
          <>
            <ArcText id={`${fid}-t`} text="GREEK CONSULATE" r={42} />
            <ArcText id={`${fid}-b`} text="CHICAGO · 09 DEC 2026" r={42} bottom size={7.6} />
            <InkImage id={`${fid}-m`} src={asset('brand/stamp-greece.png')} x={30} y={30} size={60} />
          </>
        )}

        {category === 'serbian' && (
          <>
            <ArcText id={`${fid}-t`} text="SERBIAN CONSULATE" r={42} size={8.6} />
            <ArcText id={`${fid}-b`} text="CHICAGO · 09 DEC 2026" r={42} bottom size={7.6} />
            <InkImage id={`${fid}-m`} src={asset('brand/stamp-serbia.png')} x={28} y={27} size={64} />
          </>
        )}

        {category === 'christmas' && (
          <>
            <ArcText id={`${fid}-t`} text="CHICAGO CHRISTMAS" r={42} size={8.6} />
            <ArcText id={`${fid}-b`} text="09 · XII · 2026" r={42} bottom size={8} />
            <circle cx="60" cy="60" r="35" fill="none" stroke="currentColor" strokeWidth={1} strokeDasharray="1.5 2.2" />
            <ChicagoChristmas clip={`${fid}-c`} />
          </>
        )}

        {category === 'culture' && <InkImage id={`${fid}-m`} src={asset('brand/stamp-club.png')} x={10} y={10} size={100} />}
      </g>
    </svg>
  );
}

/** Dashed outline where a stamp will land. */
export function StampSlot({ label, size = 132 }: { label: string; size?: number }) {
  return (
    <div
      className="grid place-items-center rounded-full border-2 border-dashed border-paper-line text-center"
      style={{ width: size, height: size }}
    >
      <span className="px-4 text-[13px] leading-tight font-medium text-ink-soft">{label}</span>
    </div>
  );
}
