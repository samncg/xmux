import { dayOffset } from '../lib/time';

export interface Review {
  id: string;
  lecturerId: string;
  course: string;
  rating: number; // overall 1–5
  clarity: number; // 1–5
  helpfulness: number; // 1–5
  workload: number; // 1 light – 5 heavy
  takeAgain: boolean;
  grade?: string;
  text: string;
  tags: string[];
  date: number;
  helpful: number;
  mine?: boolean;
}

export interface Lecturer {
  id: string;
  name: string;
  title: string;
  school: string;
  courses: { code: string; name: string }[];
  office?: string; // place id
  hue: number;
}

export const REVIEW_TAGS = [
  'Clear slides', 'Tough grader', 'Fair exams', 'Lots of homework', 'Inspiring', 'Attendance matters',
  'Helpful in office hours', 'Group projects', 'Funny', 'Real-world examples', 'Fast pace', 'Recorded lectures',
];

export const SCHOOLS = ['Computing & Data Science', 'Engineering', 'Business', 'Communication', 'Chinese Studies', 'Mathematics', 'Foundation'];

/**
 * FICTIONAL demo profiles and reviews. These are not real XMUM staff — swap in
 * your community's own data (and moderation!) before sharing the app.
 */
export const LECTURERS: Lecturer[] = [
  { id: 'l1', name: 'Dr. Mira Halden', title: 'Senior Lecturer', school: 'Computing & Data Science', office: 'a3', hue: 12,
    courses: [{ code: 'CDS201', name: 'Data Structures' }, { code: 'CDS305', name: 'Machine Learning' }] },
  { id: 'l2', name: 'Dr. Arif Kestrel', title: 'Lecturer', school: 'Engineering', office: 'a5', hue: 200,
    courses: [{ code: 'ENG112', name: 'Circuit Analysis' }, { code: 'ENG240', name: 'Signals & Systems' }] },
  { id: 'l3', name: 'Prof. Lian Varga', title: 'Professor', school: 'Business', office: 'a2', hue: 280,
    courses: [{ code: 'BUS101', name: 'Principles of Marketing' }, { code: 'BUS330', name: 'Brand Strategy' }] },
  { id: 'l4', name: 'Ms. Sofia Ardent', title: 'Lecturer', school: 'Communication', office: 'a1', hue: 340,
    courses: [{ code: 'COM120', name: 'Media Writing' }, { code: 'COM215', name: 'Visual Storytelling' }] },
  { id: 'l5', name: 'Dr. Wen Calloway', title: 'Associate Professor', school: 'Chinese Studies', office: 'a1', hue: 35,
    courses: [{ code: 'CHN201', name: 'Classical Chinese' }, { code: 'CHN110', name: 'Modern Chinese Literature' }] },
  { id: 'l6', name: 'Dr. Ravi Ostrander', title: 'Senior Lecturer', school: 'Mathematics', office: 'a4', hue: 160,
    courses: [{ code: 'MAT150', name: 'Calculus II' }, { code: 'MAT260', name: 'Linear Algebra' }] },
  { id: 'l7', name: 'Mr. Daniel Quill', title: 'Lecturer', school: 'Foundation', office: 'a2', hue: 90,
    courses: [{ code: 'FND101', name: 'Academic English' }, { code: 'FND120', name: 'Study Skills' }] },
  { id: 'l8', name: 'Dr. Nadia Fenwick', title: 'Lecturer', school: 'Computing & Data Science', office: 'a3', hue: 230,
    courses: [{ code: 'CDS110', name: 'Intro to Programming' }, { code: 'CDS220', name: 'Databases' }] },
];

const ago = (n: number) => dayOffset(-n).getTime() + 10 * 3600e3;
let k = 0;
const r = (lecturerId: string, course: string, rating: number, clarity: number, helpfulness: number, workload: number, takeAgain: boolean, text: string, tags: string[], daysAgo: number, grade?: string, helpful = 0): Review => ({
  id: `seed-${++k}`, lecturerId, course, rating, clarity, helpfulness, workload, takeAgain, text, tags, date: ago(daysAgo), grade, helpful,
});

export const SEED_REVIEWS: Review[] = [
  r('l1', 'CDS201', 5, 5, 5, 4, true, 'Explains every algorithm with drawings first, code second. Assignments are heavy but you actually learn.', ['Clear slides', 'Lots of homework', 'Inspiring'], 12, 'A-', 24),
  r('l1', 'CDS305', 4, 4, 5, 5, true, 'Great course, very math heavy in week 3–6. Go to office hours, she is patient.', ['Helpful in office hours', 'Fast pace'], 40, 'B+', 11),
  r('l1', 'CDS201', 4, 4, 4, 4, true, 'Fair exams that match the tutorials. Labs can run long.', ['Fair exams'], 75, 'B', 6),
  r('l2', 'ENG112', 3, 3, 4, 4, true, 'Knows his stuff but the slides are dense. Tutorials save you.', ['Tough grader', 'Attendance matters'], 9, 'B-', 8),
  r('l2', 'ENG240', 4, 4, 4, 5, true, 'Hard module, but the worked examples in class are gold.', ['Real-world examples', 'Fast pace'], 55, 'B+', 5),
  r('l3', 'BUS101', 5, 5, 4, 2, true, 'Super engaging, uses real Malaysian brands as case studies. Light workload.', ['Funny', 'Real-world examples', 'Inspiring'], 4, 'A', 31),
  r('l3', 'BUS330', 4, 4, 4, 3, true, 'Group project is the whole grade basically — pick your team well.', ['Group projects'], 60, 'A-', 9),
  r('l4', 'COM120', 4, 5, 4, 3, true, 'Detailed feedback on every draft. You will write a lot.', ['Clear slides', 'Lots of homework'], 21, 'A-', 7),
  r('l5', 'CHN201', 5, 5, 5, 3, true, '讲得很清楚，文言文也变有趣了。Highly recommend even for non-majors.', ['Inspiring', 'Fair exams'], 16, 'A', 19),
  r('l5', 'CHN110', 4, 4, 5, 3, true, 'Reading list is long but discussions are great.', ['Helpful in office hours'], 90, 'B+', 4),
  r('l6', 'MAT150', 3, 3, 3, 4, false, 'Moves fast through proofs. Recorded lectures help a lot.', ['Fast pace', 'Recorded lectures', 'Tough grader'], 7, 'C+', 13),
  r('l6', 'MAT260', 4, 4, 3, 4, true, 'Exams are fair if you do every tutorial question.', ['Fair exams'], 48, 'B', 6),
  r('l7', 'FND101', 5, 5, 5, 2, true, 'Friendliest lecturer in Foundation. Makes presentations less scary.', ['Funny', 'Helpful in office hours'], 3, 'A', 15),
  r('l8', 'CDS110', 4, 5, 4, 3, true, 'Perfect first programming course. Live-codes every lecture.', ['Clear slides', 'Real-world examples'], 14, 'A-', 10),
  r('l8', 'CDS220', 4, 4, 4, 4, true, 'SQL practice sets are long but the final is very fair.', ['Fair exams', 'Lots of homework'], 33, 'B+', 3),
];

export function summarise(reviews: Review[]) {
  const n = reviews.length;
  if (!n) return { n, rating: 0, clarity: 0, helpfulness: 0, workload: 0, takeAgain: 0, tags: [] as string[] };
  const avg = (f: (r: Review) => number) => reviews.reduce((s, x) => s + f(x), 0) / n;
  const tagCount = new Map<string, number>();
  reviews.forEach((x) => x.tags.forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1)));
  return {
    n,
    rating: avg((x) => x.rating),
    clarity: avg((x) => x.clarity),
    helpfulness: avg((x) => x.helpfulness),
    workload: avg((x) => x.workload),
    takeAgain: reviews.filter((x) => x.takeAgain).length / n,
    tags: [...tagCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([t]) => t),
  };
}
