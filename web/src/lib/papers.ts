import data from '../data/papers.json';

export interface Summary {
  tldr: string;
  problem: string;
  methods: string;
  findings: string;
  why: string;
  limitations: string;
  takeaway: string;
  model?: string;
  provider?: string;
}

export interface Paper {
  slug: string;
  doi: string | null;
  title: string;
  authors: string[];
  venue: string | null;
  publication_date: string | null;
  source: string;
  is_preprint: boolean;
  oa_status: string | null;
  license: string;
  original_url: string | null;
  pdf_original_url: string | null;
  hosted_pdf_path: string | null;
  can_host: boolean;
  abstract: string | null;
  subfield_tags: string[];
  tag_accent: string | null;
  difficulty_level: 'intro' | 'intermediate' | 'advanced';
  summary: Summary;
  summary_provider: string;
  used_full_text: boolean;
  verifier_verdict?: 'pass' | 'flag' | null;
  verifier_score?: number | null;
  verifier_provider?: string | null;
  verifier_notes?: string | null;
  verifier_unsupported_claims?: string[] | null;
  status: string;
  date_posted?: string;
  key_terms?: { term: string; definition: string }[];
}

// True only when a real (non-mock) verifier checked this summary.
export function isVerified(p: Paper): boolean {
  return (
    !!p.verifier_provider &&
    p.verifier_provider !== 'mock' &&
    p.verifier_verdict === 'pass'
  );
}

const papers = data as unknown as Paper[];

export function allPapers(): Paper[] {
  return papers
    .filter((p) => p.status === 'published')
    .sort((a, b) => (b.date_posted ?? '').localeCompare(a.date_posted ?? ''));
}

export function getPaper(slug: string): Paper | undefined {
  return papers.find((p) => p.slug === slug);
}

// Ordered 7-section template for rendering the reading page.
export const SUMMARY_SECTIONS: { key: keyof Summary; label: string }[] = [
  { key: 'tldr', label: 'TL;DR' },
  { key: 'problem', label: 'Problem / question' },
  { key: 'methods', label: 'Methods' },
  { key: 'findings', label: 'Key findings' },
  { key: 'why', label: 'Why it matters' },
  { key: 'limitations', label: 'Limitations' },
  { key: 'takeaway', label: 'Takeaway' },
];

// The full topic vocabulary (mirrors pipeline/topics.py CANONICAL_TAGS), so the
// Library filter can show every category the site covers — not only the ones that
// happen to have a paper yet.
export const ALL_TOPICS: string[] = [
  'single-cell', 'transcriptomics', 'proteomics', 'genomics', 'phylogenetics',
  'metagenomics', 'epigenomics', 'ml-in-bio', 'systems-biology',
  'clinical-informatics', 'drug-discovery', 'bioinformatics',
];

// Every source the pipeline pulls papers from (see pipeline/sources), so the
// Library filter lists them all — not only the ones with a paper yet.
export const ALL_SOURCES: string[] = ['openalex', 'biorxiv', 'medrxiv'];

// Nice display name for a source slug; falls back to the slug itself.
const SOURCE_LABELS: Record<string, string> = {
  openalex: 'OpenAlex',
  biorxiv: 'bioRxiv',
  medrxiv: 'medRxiv',
};
export function sourceLabel(src: string): string {
  return SOURCE_LABELS[src] ?? src;
}

// Human-readable label for a subfield-tag slug. Falls back to a de-hyphenated
// version of the slug so a new tag still reads cleanly without a code change.
const TAG_LABELS: Record<string, string> = {
  'single-cell': 'single cell',
  'ml-in-bio': 'machine learning in biology',
  'systems-biology': 'systems biology',
  'clinical-informatics': 'clinical informatics',
  'drug-discovery': 'drug discovery',
};
export function tagLabel(tag: string): string {
  return TAG_LABELS[tag] ?? tag.replace(/-/g, ' ');
}

// Display title for a topic page: the label with its first letter capitalized.
export function topicTitle(tag: string): string {
  const l = tagLabel(tag);
  return l.charAt(0).toUpperCase() + l.slice(1);
}

// One-line intro for each topic page.
export const TOPIC_INTROS: Record<string, string> = {
  'single-cell':
    'Measuring genes, chromatin and proteins one cell at a time — atlases, cell states and the methods that make sense of millions of cells.',
  transcriptomics:
    'Which genes are switched on, where and when: RNA-seq, expression analysis and the regulation of gene activity.',
  proteomics:
    'Proteins at scale — structure prediction, mass spectrometry and how proteins fold, interact and function.',
  genomics:
    'Reading and interpreting whole genomes: assembly, variant calling, benchmarks and population-scale sequencing.',
  phylogenetics:
    'Reconstructing evolutionary relationships — tree inference, models of molecular evolution and the software behind them.',
  metagenomics:
    'Microbial communities sequenced straight from the environment or the body — microbiomes, symbionts and their genomes.',
  epigenomics:
    'Chemical marks that shape gene activity without changing DNA — methylation, chromatin accessibility and their measurement.',
  'ml-in-bio':
    'Machine learning and AI applied to biology — language models, deep learning and the questions of how far they can be trusted.',
  'systems-biology':
    'Biology as networks and systems — interactions, pathways, models and the tools for analysing them.',
  'clinical-informatics':
    'Computation in medicine — health records, clinical data, diagnostics and the biases that come with them.',
  'drug-discovery':
    'Finding and designing new treatments with computation — target discovery, screening and network pharmacology.',
  bioinformatics:
    'Methods, software and data infrastructure that cut across biology — the tools the rest of the field is built on.',
};

// --- weekly recaps -------------------------------------------------------
// Weeks run Monday–Sunday (ISO weeks) and group papers by when they went live
// on BioRead (date_posted). Week ids look like "2026-50".
export interface Week { id: string; year: number; week: number; start: Date; end: Date; papers: Paper[] }

// The recap week a paper belongs to (by when it went live on BioRead).
export function weekOfPaper(p: Paper): Week | undefined {
  const iso = p.date_posted ?? p.publication_date;
  if (!iso) return undefined;
  const id = isoWeekOf(new Date(iso)).id;
  return allWeeks().find((w) => w.id === id);
}

// The week to feature on the home page: the newest one, unless it has only just
// started (fewer than 2 papers) — then the last full week reads better.
export function featuredWeek(): Week | undefined {
  const w = allWeeks();
  return w[0] && w[0].papers.length < 2 && w[1] ? w[1] : w[0];
}

function isoWeekOf(d: Date): { id: string; year: number; week: number; start: Date; end: Date } {
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dow = day.getUTCDay() || 7;                     // Mon=1 … Sun=7
  const start = new Date(day); start.setUTCDate(day.getUTCDate() - (dow - 1));
  const end = new Date(start); end.setUTCDate(start.getUTCDate() + 6);
  const thu = new Date(start); thu.setUTCDate(start.getUTCDate() + 3);   // ISO year = year of Thursday
  const year = thu.getUTCFullYear();
  const week = Math.ceil(((thu.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return { id: `${year}-${String(week).padStart(2, '0')}`, year, week, start, end };
}

export function allWeeks(): Week[] {
  const map = new Map<string, Week>();
  for (const p of allPapers()) {
    const iso = p.date_posted ?? p.publication_date;
    if (!iso) continue;
    const w = isoWeekOf(new Date(iso));
    if (!map.has(w.id)) map.set(w.id, { ...w, papers: [] });
    map.get(w.id)!.papers.push(p);
  }
  return [...map.values()].sort((a, b) => b.start.getTime() - a.start.getTime());
}

// "Dec 7 – 13, 2026" · "Nov 30 – Dec 6, 2026" · "Dec 28, 2026 – Jan 3, 2027"
export function weekRange(w: { start: Date; end: Date }): string {
  const m = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const s = w.start, e = w.end;
  if (s.getUTCFullYear() !== e.getUTCFullYear())
    return `${m(s)} ${s.getUTCDate()}, ${s.getUTCFullYear()} – ${m(e)} ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  if (s.getUTCMonth() !== e.getUTCMonth())
    return `${m(s)} ${s.getUTCDate()} – ${m(e)} ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  return `${m(s)} ${s.getUTCDate()} – ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
}

// Topics covered in a week, most papers first.
export function weekTopics(w: Week): string[] {
  const c = new Map<string, number>();
  for (const p of w.papers) { const t = p.subfield_tags?.[0] ?? 'bioinformatics'; c.set(t, (c.get(t) ?? 0) + 1); }
  return [...c.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
}

// Topics that currently have at least one published paper, most papers first.
export function topicsWithPapers(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of allPapers()) {
    const t = p.subfield_tags?.[0] ?? 'bioinformatics';
    counts.set(t, (counts.get(t) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || tagLabel(a.tag).localeCompare(tagLabel(b.tag)));
}

// Nucleotide accent -> CSS var (see global.css)
export function accentVar(accent: string | null): string {
  const map: Record<string, string> = { A: '--nt-a', C: '--nt-c', G: '--nt-g', T: '--nt-t' };
  return `var(${map[accent ?? 'A'] ?? '--nt-a'})`;
}

// Estimated minutes to read the summary itself (~200 wpm), min 1.
export function readingMinutes(p: Paper): number {
  const text = SUMMARY_SECTIONS.map((s) => (p.summary[s.key] as string) || '').join(' ');
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function formatDate(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}
