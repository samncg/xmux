import { type ReactNode, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Star, FlaskConical, X } from 'lucide-react';
import { useStore, type Tab } from '../lib/store';
import { pushBack } from '../lib/native';

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="stars" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - i + 1));
        return (
          <span key={i} style={{ position: 'relative', display: 'inline-flex', width: size, height: size }}>
            <Star size={size} style={{ position: 'absolute', opacity: 0.3 }} />
            <span style={{ position: 'absolute', inset: 0, width: `${fill * 100}%`, overflow: 'hidden', display: 'inline-flex' }}>
              <Star size={size} fill="currentColor" style={{ flex: 'none' }} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

export function StarInput({ value, onChange, size = 26, label }: { value: number; onChange: (v: number) => void; size?: number; label?: string }) {
  return (
    <span className="star-input" role="radiogroup" aria-label={label ?? 'Rating'}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" data-on={i <= value} onClick={() => onChange(i)} role="radio" aria-checked={i === value} aria-label={`${i} star${i > 1 ? 's' : ''}`}>
          <Star size={size} fill={i <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </span>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" className="switch" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="segmented" role="group">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

export function PageHeader({ tab, title, right }: { tab: Tab; title?: ReactNode; right?: ReactNode }) {
  const pop = useStore((s) => s.pop);
  return (
    <div className="page-head">
      <button className="icon-btn" onClick={() => pop(tab)} aria-label="Back"><ChevronLeft size={22} /></button>
      <h1 className="ellipsis">{title}</h1>
      {right}
    </div>
  );
}

export function SampleBanner({ children }: { children: ReactNode }) {
  return (
    <div className="banner sample" role="note">
      <FlaskConical size={16} />
      <span>{children}</span>
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="icon-tile">{icon}</div>
      <b style={{ color: 'var(--ink)', fontSize: 16, fontWeight: 500 }}>{title}</b>
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const offBack = pushBack(onClose);
    return () => { window.removeEventListener('keydown', onKey); offBack(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row between" style={{ marginBottom: 8 }}>
              <h2>{title}</h2>
              <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={20} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Avatar({ name, size = 36 }: { name: string; hue?: number; size?: number }) {
  const initials = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s*/, '').split(/[\s_.]+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?';
  return (
    <span className="avatar" style={{ width: size, height: size, borderRadius: size >= 44 ? 10 : 8, fontSize: Math.round(size * 0.36) }}>
      {initials}
    </span>
  );
}

/** A building, room or course code set as a small plaque — XMUX's signature detail. */
export function Code({ children, solid, lg }: { children: ReactNode; solid?: boolean; lg?: boolean }) {
  return <span className={`code${solid ? ' solid' : ''}${lg ? ' lg' : ''}`}>{children}</span>;
}

export function Meter({ value, color }: { value: number; color?: string }) {
  return (
    <div className="meter" role="meter" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${Math.max(3, value * 100)}%`, background: color }} />
    </div>
  );
}

export function SectionHead({ title, action }: { title: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="section-h">
      <h2>{title}</h2>
      {action && <button onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}

/** Animated page container for stack navigation. */
export function Page({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className="page"
      initial={{ x: 24, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 24, opacity: 0 }}
      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="panel-scroll">{children}</div>
    </motion.div>
  );
}
