import type { Article } from '../../data/news';

/**
 * Generated cover art so the feed needs no external images: a quiet stone field
 * with one line motif taken from the campus (roof curves, lake ripples, windows).
 */
export function NewsArt({ art }: { art: Article['art'] }) {
  return (
    <svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} aria-hidden>
      <rect width="200" height="120" style={{ fill: 'var(--surface-2)' }} />
      <g fill="none" strokeWidth="1.5" strokeLinecap="round" style={{ stroke: 'var(--ink-3)', opacity: 0.45 }}>
        {art.motif === 'roof' && [0, 1, 2].map((i) => <path key={i} d={`M${20 + i * 40} ${90 - i * 12} Q${70 + i * 40} ${60 - i * 12} ${120 + i * 40} ${90 - i * 12}`} />)}
        {art.motif === 'waves' && [0, 1, 2, 3].map((i) => <path key={i} d={`M0 ${50 + i * 16} Q25 ${40 + i * 16} 50 ${50 + i * 16} T100 ${50 + i * 16} T150 ${50 + i * 16} T200 ${50 + i * 16}`} />)}
        {art.motif === 'grid' && [0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={110 + (i % 3) * 26} y={20 + Math.floor(i / 3) * 26} width="20" height="20" rx="3" />)}
        {art.motif === 'sun' && [0, 1, 2].map((i) => <circle key={i} cx="150" cy="40" r={18 + i * 16} />)}
        {art.motif === 'leaf' && [0, 1, 2].map((i) => <path key={i} d={`M${130 + i * 18} 100 Q${110 + i * 18} 50 ${160 + i * 18} 20 Q${170 + i * 18} 70 ${130 + i * 18} 100 Z`} />)}
      </g>
    </svg>
  );
}
