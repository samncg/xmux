import { useMemo, useState } from 'react';
import { Search, ThumbsUp, PenLine, MapPin, BookOpen } from 'lucide-react';
import { useStore, uid } from '../../lib/store';
import { LECTURERS, SEED_REVIEWS, REVIEW_TAGS, SCHOOLS, summarise, type Review, type Lecturer } from '../../data/lecturers';
import { getPlace } from '../../data/places';
import { relTime } from '../../lib/time';
import { Avatar, Stars, StarInput, PageHeader, SampleBanner, Modal, Meter, Segmented, Empty, Code } from '../../components/ui';

function useReviews(lecturerId?: string) {
  const mine = useStore((s) => s.reviews);
  return useMemo(() => [...mine, ...SEED_REVIEWS].filter((r) => !lecturerId || r.lecturerId === lecturerId), [mine, lecturerId]);
}


function LecturerRow({ l }: { l: Lecturer }) {
  const push = useStore((s) => s.push);
  const sum = summarise(useReviews(l.id));
  return (
    <button className="card tap list-item" onClick={() => push('more', { name: 'lecturer', params: { id: l.id } })}>
      <Avatar name={l.name} hue={l.hue} size={44} />
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="ellipsis" style={{ display: 'block' }}>{l.name}</b>
        <div className="tiny muted ellipsis">{l.title} · {l.school}</div>
        <div className="row wrap" style={{ gap: 4, marginTop: 6 }}>
          {l.courses.map((c) => <Code key={c.code}>{c.code}</Code>)}
        </div>
      </span>
      <span className="col" style={{ alignItems: 'flex-end', gap: 2, flex: 'none' }}>
        <span style={{ fontSize: 22 }} className="display num">{sum.n ? sum.rating.toFixed(1) : '–'}</span>
        <span className="tiny faint">{sum.n} {sum.n === 1 ? 'review' : 'reviews'}</span>
      </span>
    </button>
  );
}

export function LecturersPage() {
  const [q, setQ] = useState('');
  const [school, setSchool] = useState('All');
  const [sort, setSort] = useState<'top' | 'most' | 'name'>('top');
  const all = useReviews();
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const withSum = LECTURERS.map((l) => ({ l, sum: summarise(all.filter((r) => r.lecturerId === l.id)) }))
      .filter(({ l }) => (school === 'All' || l.school === school) && (!s || [l.name, l.school, ...l.courses.flatMap((c) => [c.code, c.name])].join(' ').toLowerCase().includes(s)));
    return withSum.sort((a, b) => (sort === 'top' ? b.sum.rating - a.sum.rating : sort === 'most' ? b.sum.n - a.sum.n : a.l.name.localeCompare(b.l.name))).map((x) => x.l);
  }, [q, school, sort, all]);
  return (
    <>
      <PageHeader tab="more" title="Lecturer ratings" />
      <div className="col" style={{ padding: '0 16px', gap: 10 }}>
        <SampleBanner>Fictional demo profiles and reviews — not real XMUM staff. Replace with your community’s data and add moderation before sharing.</SampleBanner>
        <div className="searchbar" style={{ boxShadow: 'none', background: 'var(--surface)' }}>
          <Search size={18} color="var(--ink-3)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, course code or subject" aria-label="Search lecturers" />
        </div>
        <Segmented value={sort} onChange={setSort} options={[{ value: 'top', label: 'Top rated' }, { value: 'most', label: 'Most reviewed' }, { value: 'name', label: 'A – Z' }]} />
      </div>
      <div className="chips" style={{ paddingTop: 10 }}>
        {['All', ...SCHOOLS].map((s) => <button key={s} className="chip" aria-pressed={school === s} onClick={() => setSchool(s)}>{s}</button>)}
      </div>
      <div className="list">
        {list.map((l) => <LecturerRow key={l.id} l={l} />)}
        {!list.length && <Empty icon={<Search size={24} />} title="No lecturers found" />}
      </div>
    </>
  );
}

function ReviewCard({ r }: { r: Review }) {
  const voted = useStore((s) => !!s.helpfulVotes[r.id]);
  const vote = useStore((s) => s.voteHelpful);
  return (
    <div className="card pad">
      <div className="row between">
        <span className="row" style={{ gap: 8 }}>
          <span className="tag">{r.course}</span>
          <Stars value={r.rating} size={13} />
        </span>
        <span className="tiny faint">{r.mine ? 'You · ' : ''}{relTime(r.date)}</span>
      </div>
      <p style={{ marginTop: 8, lineHeight: 1.5 }}>{r.text}</p>
      <div className="row wrap" style={{ gap: 5, marginTop: 8 }}>
        {r.tags.map((t) => <span key={t} className="tag">{t}</span>)}
      </div>
      <div className="row between tiny muted" style={{ marginTop: 10 }}>
        <span>Clarity {r.clarity}/5 · Workload {r.workload}/5 · {r.takeAgain ? 'Would take again' : 'Wouldn’t take again'}{r.grade ? ` · Grade ${r.grade}` : ''}</span>
        <button className="row" style={{ gap: 4, color: voted ? 'var(--accent-ink)' : 'inherit' }} onClick={() => vote(r.id)} aria-pressed={voted}>
          <ThumbsUp size={13} fill={voted ? 'currentColor' : 'none'} /> {r.helpful + (voted ? 1 : 0)}
        </button>
      </div>
    </div>
  );
}

const BAD = /\b(stupid|idiot|useless|hate|trash|bodoh)\b/i;

function ReviewForm({ l, onDone }: { l: Lecturer; onDone: () => void }) {
  const add = useStore((s) => s.addReview);
  const toast = useStore((s) => s.toast);
  const [course, setCourse] = useState(l.courses[0].code);
  const [rating, setRating] = useState(0);
  const [clarity, setClarity] = useState(0);
  const [helpfulness, setHelpfulness] = useState(0);
  const [workload, setWorkload] = useState(3);
  const [takeAgain, setTakeAgain] = useState<boolean | null>(null);
  const [grade, setGrade] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState('');
  const rude = BAD.test(text);
  const ok = rating && clarity && helpfulness && takeAgain !== null && text.trim().length >= 20 && !rude;
  return (
    <div className="col" style={{ gap: 14 }}>
      <div className="field"><label htmlFor="r-course">Course</label>
        <select id="r-course" className="select" value={course} onChange={(e) => setCourse(e.target.value)}>{l.courses.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}</select>
      </div>
      <div className="row between"><b className="small">Overall</b><StarInput value={rating} onChange={setRating} label="Overall rating" /></div>
      <div className="row between"><span className="small">Clarity</span><StarInput value={clarity} onChange={setClarity} size={22} label="Clarity" /></div>
      <div className="row between"><span className="small">Helpfulness</span><StarInput value={helpfulness} onChange={setHelpfulness} size={22} label="Helpfulness" /></div>
      <div className="field">
        <label htmlFor="r-work">Workload: {['', 'very light', 'light', 'moderate', 'heavy', 'very heavy'][workload]}</label>
        <input id="r-work" type="range" min={1} max={5} value={workload} onChange={(e) => setWorkload(+e.target.value)} />
      </div>
      <div className="row between">
        <span className="small">Would you take them again?</span>
        <span className="row" style={{ gap: 6 }}>
          <button className="chip" aria-pressed={takeAgain === true} onClick={() => setTakeAgain(true)}>Yes</button>
          <button className="chip" aria-pressed={takeAgain === false} onClick={() => setTakeAgain(false)}>No</button>
        </span>
      </div>
      <div className="field"><label htmlFor="r-grade">Grade received (optional)</label>
        <select id="r-grade" className="select" value={grade} onChange={(e) => setGrade(e.target.value)}>
          <option value="">Prefer not to say</option>{['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'F'].map((g) => <option key={g}>{g}</option>)}
        </select>
      </div>
      <div className="field"><label>Tags (up to 3)</label>
        <div className="row wrap" style={{ gap: 6 }}>
          {REVIEW_TAGS.map((t) => (
            <button key={t} className="chip" aria-pressed={tags.includes(t)} onClick={() => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : x.length < 3 ? [...x, t] : x))}>{t}</button>
          ))}
        </div>
      </div>
      <div className="field"><label htmlFor="r-text">Your review</label>
        <textarea id="r-text" className="textarea" value={text} onChange={(e) => setText(e.target.value)} placeholder="What should future students know about the teaching, exams and workload?" maxLength={1200} />
        <span className="tiny" style={{ color: rude ? 'var(--danger)' : 'var(--ink-3)' }}>
          {rude ? 'Keep it about the teaching. No insults or personal attacks' : `${text.trim().length < 20 ? `${20 - text.trim().length} more characters needed` : 'Reviews are anonymous'}`}
        </span>
      </div>
      <button className="btn primary block" disabled={!ok} onClick={() => {
        add({ id: uid(), lecturerId: l.id, course, rating, clarity, helpfulness, workload, takeAgain: !!takeAgain, grade: grade || undefined, text: text.trim(), tags, date: Date.now(), helpful: 0, mine: true });
        toast({ text: 'Review posted anonymously' });
        onDone();
      }}>Post review</button>
    </div>
  );
}

export function LecturerPage({ id }: { id: string }) {
  const l = LECTURERS.find((x) => x.id === id);
  const reviews = useReviews(id);
  const [course, setCourse] = useState('All');
  const [sort, setSort] = useState<'recent' | 'helpful'>('recent');
  const [writing, setWriting] = useState(false);
  const openPlace = useStore((s) => s.openPlace);
  if (!l) return <><PageHeader tab="more" /><Empty icon={<BookOpen />} title="Not found" /></>;
  const filtered = reviews.filter((r) => course === 'All' || r.course === course).sort((a, b) => (sort === 'recent' ? b.date - a.date : b.helpful - a.helpful));
  const sum = summarise(reviews);
  const office = getPlace(l.office);
  return (
    <>
      <PageHeader tab="more" title="" />
      <div className="row" style={{ padding: '0 20px', gap: 14 }}>
        <Avatar name={l.name} hue={l.hue} size={64} />
        <div className="grow">
          <h1 className="display" style={{ fontSize: 26, lineHeight: 1.1 }}>{l.name}</h1>
          <div className="small muted">{l.title} · {l.school}</div>
          {office && <button className="tag" style={{ marginTop: 8 }} onClick={() => openPlace(office.id)}><MapPin size={11} /> Office in {office.code ?? office.name}</button>}
        </div>
      </div>
      <div style={{ padding: '10px 16px 0' }}><SampleBanner>Fictional demo profile.</SampleBanner></div>

      <div className="card pad" style={{ margin: '12px 16px 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 18, alignItems: 'center' }}>
        <div className="col" style={{ alignItems: 'center', gap: 4 }}>
          <span className="rating-big">{sum.n ? sum.rating.toFixed(1) : '–'}</span>
          <Stars value={sum.rating} size={13} />
          <span className="tiny faint">{sum.n} reviews</span>
        </div>
        <div className="col" style={{ gap: 8 }}>
          {([['Clarity', sum.clarity / 5], ['Helpfulness', sum.helpfulness / 5], ['Workload', sum.workload / 5]] as [string, number][]).map(([label, v]) => (
            <div key={label}>
              <div className="row between tiny"><span className="muted">{label}</span><span className="num">{(v * 5).toFixed(1)}</span></div>
              <Meter value={v} />
            </div>
          ))}
          <div className="tiny muted"><span className="num" style={{ color: 'var(--ink)' }}>{Math.round(sum.takeAgain * 100)}%</span> would take again</div>
        </div>
      </div>
      {sum.tags.length > 0 && <div className="row wrap" style={{ gap: 6, padding: '12px 16px 0' }}>{sum.tags.map((t) => <span key={t} className="tag">{t}</span>)}</div>}

      <div style={{ padding: '14px 16px 0' }}><button className="btn primary block" onClick={() => setWriting(true)}><PenLine size={16} /> Write a review</button></div>

      <div className="chips" style={{ paddingTop: 14 }}>
        {['All', ...l.courses.map((c) => c.code)].map((c) => <button key={c} className="chip" aria-pressed={course === c} onClick={() => setCourse(c)}>{c}</button>)}
        <span className="grow" />
        <button className="chip" onClick={() => setSort(sort === 'recent' ? 'helpful' : 'recent')}>{sort === 'recent' ? 'Newest' : 'Most helpful'}</button>
      </div>
      <div className="list">{filtered.map((r) => <ReviewCard key={r.id} r={r} />)}</div>

      <Modal open={writing} onClose={() => setWriting(false)} title={`Review ${l.name.split(' ').slice(-1)[0]}`}>
        <ReviewForm l={l} onDone={() => setWriting(false)} />
      </Modal>
    </>
  );
}
