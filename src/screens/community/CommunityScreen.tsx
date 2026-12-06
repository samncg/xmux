import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Heart, MessageCircle, MapPin, PenSquare, Send, Trash2, Pin, Users, CalendarPlus, Check, ChevronRight, ShieldAlert } from 'lucide-react';
import { useStore, uid } from '../../lib/store';
import { BOARDS, CLUBS, type BoardId, type Post, type Club } from '../../data/community';
import { getPlace, PLACES } from '../../data/places';
import { relTime, fmtClock, fmtDate } from '../../lib/time';
import { CLUB_ICON } from '../../components/icons';
import { Avatar, PageHeader, Segmented, Empty, Switch, SampleBanner } from '../../components/ui';

const boardOf = (id: BoardId) => BOARDS.find((b) => b.id === id)!;
const hhmm = (ts: number) => { const d = new Date(ts); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

function PostCard({ p, full }: { p: Post; full?: boolean }) {
  const liked = useStore((s) => !!s.liked[p.id]);
  const toggleLike = useStore((s) => s.toggleLike);
  const push = useStore((s) => s.push);
  const openPlace = useStore((s) => s.openPlace);
  const b = boardOf(p.board);
  const place = getPlace(p.placeId);
  const Wrapper = full ? 'div' : 'button';
  return (
    <motion.div layout className="card" style={{ padding: 16 }}>
      <Wrapper style={{ textAlign: 'left', width: '100%', display: 'block' }} {...(full ? {} : { onClick: () => push('community', { name: 'post', params: { id: p.id } }) })}>
        <div className="row" style={{ gap: 10 }}>
          <Avatar name={p.anon ? '?' : p.author} hue={p.hue} size={34} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="small ellipsis"><b>{p.anon ? 'Anonymous' : p.author}</b>{p.mine && <span className="faint"> · you</span>}</div>
            <div className="tiny muted"><span style={{ color: 'var(--ink-2)' }}>{b.name}</span> · {relTime(p.at)}</div>
          </div>
          {p.pinned && <Pin size={15} color="var(--ink-3)" aria-label="Pinned" />}
        </div>
        <div style={{ fontWeight: 500, fontSize: 16, marginTop: 12, lineHeight: 1.3 }}>{p.title}</div>
        <p className="muted" style={{ marginTop: 4, whiteSpace: 'pre-wrap', ...(full ? {} : { display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }) }}>{p.text}</p>
      </Wrapper>
      <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
        {p.price !== undefined && <span className="tag num">RM {p.price}</span>}
        {place && <button className="tag" onClick={() => openPlace(place.id)}><MapPin size={11} /> {place.code ?? place.name}</button>}
        <span className="grow" />
        <button className="row small" style={{ gap: 4, color: liked ? 'var(--accent-ink)' : 'var(--ink-2)' }} onClick={() => toggleLike(p.id)} aria-pressed={liked} aria-label="Like">
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {p.likes + (liked ? 1 : 0)}
        </button>
        <button className="row small" style={{ gap: 4, color: 'var(--ink-2)', marginLeft: 12 }} onClick={() => push('community', { name: 'post', params: { id: p.id } })} aria-label="Comments">
          <MessageCircle size={16} /> {p.comments.length}
        </button>
      </div>
    </motion.div>
  );
}

function Feed({ board }: { board?: BoardId }) {
  const posts = useStore((s) => s.posts);
  const list = useMemo(() => posts.filter((p) => !board || p.board === board).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || b.at - a.at), [posts, board]);
  return (
    <div className="list">
      {list.map((p) => <PostCard key={p.id} p={p} />)}
      {!list.length && <Empty icon={<MessageCircle size={24} />} title="No posts yet">Be the first to post here.</Empty>}
    </div>
  );
}

function ClubCard({ c }: { c: Club }) {
  const joined = useStore((s) => s.joinedClubs.includes(c.id));
  const toggle = useStore((s) => s.toggleClub);
  const push = useStore((s) => s.push);
  const Icon = CLUB_ICON[c.icon] ?? Users;
  return (
    <div className="card list-item" style={{ alignItems: 'flex-start' }}>
      <span className="icon-tile"><Icon size={20} /></span>
      <button className="grow" style={{ textAlign: 'left', minWidth: 0 }} onClick={() => push('community', { name: 'club', params: { id: c.id } })}>
        <b>{c.name}</b>
        <div className="tiny muted">{c.category} · {c.members + (joined ? 1 : 0)} members</div>
        <div className="small muted" style={{ marginTop: 4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.blurb}</div>
      </button>
      <button className={`btn small${joined ? '' : ' primary'}`} onClick={() => toggle(c.id)} aria-pressed={joined}>{joined ? <><Check size={14} /> Joined</> : 'Join'}</button>
    </div>
  );
}

function ClubList() {
  const [cat, setCat] = useState<string>('All');
  const cats = ['All', ...Array.from(new Set(CLUBS.map((c) => c.category)))];
  const joined = useStore((s) => s.joinedClubs);
  const list = CLUBS.filter((c) => cat === 'All' || c.category === cat).sort((a, b) => Number(joined.includes(b.id)) - Number(joined.includes(a.id)));
  return (
    <>
      <div className="chips">{cats.map((c) => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div style={{ padding: '0 16px' }}><SampleBanner>Sample clubs and events — connect your student union’s club list to replace them.</SampleBanner></div>
      <div className="list">{list.map((c) => <ClubCard key={c.id} c={c} />)}</div>
    </>
  );
}

export function CommunityScreen() {
  const [seg, setSeg] = useState<'feed' | 'boards' | 'clubs'>('feed');
  const push = useStore((s) => s.push);
  const posts = useStore((s) => s.posts);
  return (
    <div>
      <div className="page-title row between" style={{ alignItems: 'flex-end' }}>
        <div><h1>Community</h1><p>Posts, boards and clubs around XMUM.</p></div>
        <button className="btn primary small" onClick={() => push('community', { name: 'compose' })}><PenSquare size={15} /> Post</button>
      </div>
      <div style={{ padding: '8px 16px 4px' }}>
        <Segmented value={seg} onChange={setSeg} options={[{ value: 'feed', label: 'Feed' }, { value: 'boards', label: 'Boards' }, { value: 'clubs', label: 'Clubs' }]} />
      </div>
      {seg === 'feed' && <Feed />}
      {seg === 'boards' && (
        <div className="list">
          {BOARDS.map((b) => {
            const n = posts.filter((p) => p.board === b.id).length;
            return (
              <button key={b.id} className="card tap list-item" onClick={() => push('community', { name: 'board', params: { id: b.id } })}>
                <span className="icon-tile"><MessageCircle size={20} /></span>
                <span className="grow"><b>{b.name}</b><div className="tiny muted">{b.blurb}</div></span>
                <span className="tiny muted">{n}</span>
                <ChevronRight size={17} color="var(--ink-3)" />
              </button>
            );
          })}
        </div>
      )}
      {seg === 'clubs' && <ClubList />}
    </div>
  );
}

export function BoardPage({ id }: { id: string }) {
  const b = boardOf(id as BoardId);
  const push = useStore((s) => s.push);
  return (
    <>
      <PageHeader tab="community" title={b.name} right={<button className="btn primary small" onClick={() => push('community', { name: 'compose', params: { board: b.id } })}><PenSquare size={14} /> Post</button>} />
      <p className="small muted" style={{ padding: '0 20px' }}>{b.blurb}</p>
      <Feed board={b.id} />
    </>
  );
}

export function PostPage({ id }: { id: string }) {
  const post = useStore((s) => s.posts.find((p) => p.id === id));
  const addComment = useStore((s) => s.addComment);
  const deletePost = useStore((s) => s.deletePost);
  const pop = useStore((s) => s.pop);
  const name = useStore((s) => s.settings.name);
  const [text, setText] = useState('');
  if (!post) return <><PageHeader tab="community" /><Empty icon={<MessageCircle />} title="Post removed" /></>;
  const send = () => {
    if (!text.trim()) return;
    addComment(post.id, { id: uid(), author: name || 'You', hue: 200, text: text.trim(), at: Date.now(), mine: true });
    setText('');
  };
  return (
    <>
      <PageHeader tab="community" title={boardOf(post.board).name} right={post.mine && (
        <button className="icon-btn" aria-label="Delete post" onClick={() => { deletePost(post.id); pop('community'); }}><Trash2 size={18} color="var(--danger)" /></button>
      )} />
      <div style={{ padding: '0 16px' }}><PostCard p={post} full /></div>
      <div className="section-h"><h2>{post.comments.length} {post.comments.length === 1 ? 'reply' : 'replies'}</h2></div>
      <div className="col" style={{ padding: '0 16px', gap: 12 }}>
        {post.comments.map((c) => (
          <div key={c.id} className="row" style={{ alignItems: 'flex-start', gap: 10 }}>
            <Avatar name={c.author} hue={c.hue} size={30} />
            <div className="grow card" style={{ padding: '8px 12px', borderRadius: 14 }}>
              <div className="tiny"><b>{c.author}</b><span className="faint"> · {relTime(c.at)}</span></div>
              <div className="small" style={{ whiteSpace: 'pre-wrap' }}>{c.text}</div>
            </div>
          </div>
        ))}
        <div className="row" style={{ gap: 8, marginTop: 4 }}>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Write a reply…" aria-label="Reply" />
          <button className="btn primary" onClick={send} disabled={!text.trim()} aria-label="Send reply"><Send size={16} /></button>
        </div>
      </div>
    </>
  );
}

const SENSITIVE = /(\b\d{6}-?\d{2}-?\d{4}\b)|(\b(\+?6?01)\d[-\s]?\d{3,4}[-\s]?\d{4}\b)/;

export function ComposePage({ board }: { board?: string }) {
  const addPost = useStore((s) => s.addPost);
  const name = useStore((s) => s.settings.name);
  const pop = useStore((s) => s.pop);
  const push = useStore((s) => s.push);
  const toast = useStore((s) => s.toast);
  const [b, setB] = useState<BoardId>((board as BoardId) ?? 'general');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [price, setPrice] = useState('');
  const [placeId, setPlaceId] = useState('');
  const [anon, setAnon] = useState(false);
  const sensitive = SENSITIVE.test(`${title} ${text}`);
  const ok = title.trim().length >= 4 && text.trim().length >= 4;
  const submit = () => {
    const id = uid();
    addPost({
      id, board: b, author: name || 'You', hue: 200, anon, title: title.trim(), text: text.trim(), at: Date.now(), likes: 0, comments: [], mine: true,
      price: b === 'marketplace' && price ? Number(price) : undefined, placeId: placeId || undefined,
    });
    toast({ text: 'Posted. Saved on this device; a backend would share it with everyone' });
    pop('community');
    push('community', { name: 'post', params: { id } });
  };
  return (
    <>
      <PageHeader tab="community" title="New post" />
      <div className="col" style={{ padding: '4px 16px', gap: 14 }}>
        <div className="field"><label>Board</label>
          <div className="row wrap" style={{ gap: 6 }}>{BOARDS.map((x) => <button key={x.id} className="chip" aria-pressed={b === x.id} onClick={() => setB(x.id)}>{x.name}</button>)}</div>
        </div>
        <div className="field"><label htmlFor="p-title">Title</label><input id="p-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} /></div>
        <div className="field"><label htmlFor="p-text">Post</label><textarea id="p-text" className="textarea" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} /></div>
        {b === 'marketplace' && <div className="field"><label htmlFor="p-price">Price (RM)</label><input id="p-price" className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ''))} /></div>}
        <div className="field"><label htmlFor="p-place">Tag a place (optional)</label>
          <select id="p-place" className="select" value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
            <option value="">None</option>
            {PLACES.filter((p) => p.listed).sort((a, c) => a.name.localeCompare(c.name)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <label className="row between card pad"><span><b>Post anonymously</b><div className="tiny muted">Your name is hidden from other students</div></span><Switch on={anon} onChange={setAnon} label="Post anonymously" /></label>
        {sensitive && (
          <div className="banner warn"><ShieldAlert size={16} style={{ flex: 'none' }} /><span>This looks like a phone or IC number. Share contact details in private messages, not on public boards.</span></div>
        )}
        <button className="btn primary block" disabled={!ok} onClick={submit}><Send size={16} /> Post</button>
        <p className="tiny faint">Be kind. No personal info about others. Posts that break the rules can be reported to moderators.</p>
      </div>
    </>
  );
}

function downloadEvent(title: string, at: number, end: number, where: string) {
  const f = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//XMUX//Events//EN', 'BEGIN:VEVENT', `UID:${at}-${title.length}@xmux`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(at)}`, `DTEND:${f(end)}`, `SUMMARY:${title}`, `LOCATION:${where}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT30M', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a'); a.href = url; a.download = 'event.ics'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function ClubPage({ id }: { id: string }) {
  const c = CLUBS.find((x) => x.id === id);
  const joined = useStore((s) => s.joinedClubs.includes(id));
  const rsvps = useStore((s) => s.rsvps);
  const toggle = useStore((s) => s.toggleClub);
  const toggleRsvp = useStore((s) => s.toggleRsvp);
  const openPlace = useStore((s) => s.openPlace);
  if (!c) return <><PageHeader tab="community" /><Empty icon={<Users />} title="Club not found" /></>;
  const Icon = CLUB_ICON[c.icon] ?? Users;
  const place = getPlace(c.placeId);
  return (
    <>
      <PageHeader tab="community" title="" />
      <div className="row" style={{ padding: '0 20px', gap: 16, alignItems: 'center' }}>
        <span className="icon-tile lg"><Icon size={24} /></span>
        <div style={{ minWidth: 0 }}>
          <h1 className="display" style={{ fontSize: 28, lineHeight: 1.15 }}>{c.name}</h1>
          <div className="small muted num">{c.category} · {c.members + (joined ? 1 : 0)} members</div>
        </div>
      </div>
      <div className="row" style={{ padding: '12px 16px', gap: 8 }}>
        <button className={`btn grow${joined ? '' : ' primary'}`} onClick={() => toggle(c.id)}>{joined ? <><Check size={16} /> Joined</> : 'Join club'}</button>
        {place && <button className="btn" onClick={() => openPlace(place.id)}><MapPin size={16} /> {place.code ?? 'Map'}</button>}
      </div>
      <p style={{ padding: '0 20px' }} className="muted">{c.blurb}</p>
      <div className="section-h"><h2>Meets</h2></div>
      <p style={{ padding: '0 20px' }}>{c.meets}</p>
      <div className="section-h"><h2>Upcoming</h2></div>
      <div className="list">
        {c.events.map((e) => {
          const going = rsvps.includes(e.id);
          const ep = getPlace(e.placeId);
          return (
            <div key={e.id} className="card pad">
              <div className="small muted num">{fmtDate(e.at, { weekday: 'long', day: 'numeric', month: 'short' })} · {fmtClock(hhmm(e.at))} – {fmtClock(hhmm(e.end))}</div>
              <b style={{ fontSize: 16, display: 'block', marginTop: 4 }}>{e.title}</b>
              <div className="small muted" style={{ marginTop: 4 }}>{e.blurb}</div>
              <div className="row wrap" style={{ gap: 8, marginTop: 10 }}>
                <button className={`btn small${going ? '' : ' primary'}`} onClick={() => toggleRsvp(e.id)}>{going ? <><Check size={14} /> Going</> : 'RSVP'}</button>
                <button className="btn small" onClick={() => downloadEvent(e.title, e.at, e.end, ep?.name ?? '')}><CalendarPlus size={14} /> Calendar</button>
                {ep && <button className="btn small ghost" onClick={() => openPlace(ep.id)}><MapPin size={14} /> {ep.name}</button>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function ClubsPage() {
  return (
    <>
      <PageHeader tab="community" title="Clubs" />
      <ClubList />
    </>
  );
}
