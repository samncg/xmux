import { useEffect, useState } from 'react';
import { Pin, Share2 } from 'lucide-react';
import { useStore } from '../../lib/store';
import { NEWS, type NewsCategory } from '../../data/news';
import { relTime, fmtDate } from '../../lib/time';
import { PageHeader, SampleBanner, Empty } from '../../components/ui';
import { NewsArt } from './NewsArt';

const CATS: ('All' | NewsCategory)[] = ['All', 'Announcements', 'Academic', 'Campus life', 'Research', 'Sports', 'Careers'];

export function NewsPage() {
  const [cat, setCat] = useState<(typeof CATS)[number]>('All');
  const push = useStore((s) => s.push);
  const read = useStore((s) => s.readNews);
  const list = NEWS.filter((n) => cat === 'All' || n.category === cat).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.date - a.date);
  const [hero, ...rest] = list;
  return (
    <>
      <PageHeader tab="more" title="Uni news" />
      <div className="chips">{CATS.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div style={{ padding: '0 16px 8px' }}><SampleBanner>Sample stories. Point <code>src/data/news.ts</code> at the university’s news feed to show real articles.</SampleBanner></div>
      {!hero ? <Empty icon={<Pin />} title="No stories here yet" /> : (
        <div className="list">
          <button className="news-cover card tap" onClick={() => push('more', { name: 'article', params: { id: hero.id } })}>
            <div className="cover-art"><NewsArt art={hero.art} /></div>
            <div className="cover-text">
              <div className="row tiny muted" style={{ gap: 4 }}>{hero.pinned && <Pin size={11} />} {hero.category} · {relTime(hero.date)} · {hero.readMin} min read</div>
              <h3 style={{ marginTop: 8 }}>{hero.title}</h3>
            </div>
          </button>
          {rest.map((n) => (
            <button key={n.id} className="card tap row" style={{ padding: 8, gap: 12, opacity: read[n.id] ? 0.7 : 1 }} onClick={() => push('more', { name: 'article', params: { id: n.id } })}>
              <div style={{ width: 76, height: 76, borderRadius: 8, overflow: 'hidden', flex: 'none', position: 'relative' }}><NewsArt art={n.art} /></div>
              <span className="grow" style={{ minWidth: 0 }}>
                <div className="tiny faint">{n.category} · {relTime(n.date)}</div>
                <div style={{ fontWeight: 500, lineHeight: 1.3, marginTop: 2 }}>{n.title}</div>
                <div className="tiny muted ellipsis">{n.summary}</div>
              </span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}

export function ArticlePage({ id }: { id: string }) {
  const n = NEWS.find((x) => x.id === id);
  const markRead = useStore((s) => s.markRead);
  const toast = useStore((s) => s.toast);
  useEffect(() => { if (n) markRead(n.id); }, [n, markRead]);
  if (!n) return <><PageHeader tab="more" /><Empty icon={<Pin />} title="Story not found" /></>;
  return (
    <>
      <PageHeader tab="more" title="" right={
        <button className="icon-btn" aria-label="Share" onClick={async () => {
          const text = `${n.title}. ${n.summary}`;
          try { if (navigator.share) await navigator.share({ title: n.title, text }); else { await navigator.clipboard.writeText(text); toast({ text: 'Copied to clipboard' }); } } catch { /* cancelled */ }
        }}><Share2 size={19} /></button>
      } />
      <div style={{ margin: '0 16px', height: 180, borderRadius: 'var(--r-card)', overflow: 'hidden', position: 'relative' }}><NewsArt art={n.art} /></div>
      <article className="article">
        <div className="small muted" style={{ marginTop: 16 }}>{n.category}</div>
        <h1>{n.title}</h1>
        <div className="small muted" style={{ marginBottom: 20 }}>{n.author} · {fmtDate(n.date, { weekday: 'short', day: 'numeric', month: 'long' })} · {n.readMin} min read</div>
        <p style={{ fontSize: 18, color: 'var(--ink-2)' }}>{n.summary}</p>
        {n.body.map((para, i) => <p key={i}>{para}</p>)}
      </article>
    </>
  );
}
