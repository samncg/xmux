import { useEffect } from 'react';
import { motion, type Variants } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../lib/store';
import { hideSplash } from '../lib/native';

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.2 } },
  exit: { transition: { staggerChildren: 0.05, staggerDirection: -1 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const } },
  exit: { opacity: 0, y: -16, transition: { duration: 0.45, ease: [0.55, 0, 0.75, 0.2] as const } },
};

export function RoofMark({ color = '#fff', bars = color }: { color?: string; bars?: string }) {
  // swallow-tail roof silhouette, a nod to Jiageng architecture
  return (
    <svg className="roof-mark" viewBox="0 0 72 40" aria-hidden>
      <motion.path
        d="M2 22 Q20 18 36 4 Q52 18 70 22 L66 25 Q50 22 36 11 Q22 22 6 25 Z"
        fill={color}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
      />
      <motion.rect x="14" y="27" width="44" height="3" rx="1.5" fill={bars} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.6, duration: 0.6 }} style={{ originX: 0.5 }} />
      <motion.rect x="20" y="33" width="32" height="3" rx="1.5" fill={bars} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.8, duration: 0.6 }} style={{ originX: 0.5 }} />
    </svg>
  );
}

export function Intro() {
  const phase = useStore((s) => s.introPhase);
  const onboarded = useStore((s) => s.onboarded);

  const enter = () => {
    if (useStore.getState().introPhase !== 'intro') return;
    useStore.setState({ onboarded: true });
    useStore.getState().setIntroPhase('flying');
  };

  useEffect(() => {
    if (!onboarded) return;
    const t = setTimeout(enter, 2200);
    return () => clearTimeout(t);
  }, [onboarded]);

  useEffect(() => {
    const t = setTimeout(hideSplash, 120);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') enter(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <motion.div className="intro-veil" initial={{ opacity: 0 }} animate={{ opacity: phase === 'intro' ? 1 : 0 }} transition={{ duration: phase === 'intro' ? 1 : 1.6 }} />
      <motion.div
        className="intro"
        variants={container}
        initial="hidden"
        animate={phase === 'intro' ? 'show' : 'exit'}
        onClick={onboarded ? enter : undefined}
      >
        <div>
          <motion.div variants={item}><RoofMark color="var(--accent)" bars="var(--ink)" /></motion.div>
          <motion.h1 variants={item}>XMUX</motion.h1>
          <motion.div variants={item} className="zh" lang="zh">厦大马来西亚分校 · 校园助手</motion.div>
          <motion.p variants={item} className="tagline">
            {onboarded ? 'Back to campus' : 'The Xiamen University Malaysia campus in 3D, with your classes, food and the walk between them'}
          </motion.p>
        </div>
        <div>
          {!onboarded && (
            <motion.p variants={item} className="features">
              Map · Directions · Class reminders · Canteens · Construction notices · Lecturer ratings · Clubs
            </motion.p>
          )}
          <motion.div variants={item} style={{ marginTop: 24, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <button className="cta" onClick={enter}>
              {onboarded ? 'Skip' : 'Enter campus'} <ArrowRight size={18} />
            </button>
            <span style={{ fontSize: 12, color: 'var(--ink-3)', maxWidth: 280 }}>
              Unofficial student app, not affiliated with XMUM. Map data © OpenStreetMap contributors
            </span>
          </motion.div>
        </div>
      </motion.div>
    </>
  );
}
