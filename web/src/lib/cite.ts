// Citation strings for the paper page's "Cite" box, built at build time from
// the paper record (authors are stored as "Given Family" strings).
import type { Paper } from './papers';

function splitName(full: string): { family: string; given: string[] } {
  const parts = full.trim().split(/\s+/);
  const family = parts.pop() ?? '';
  return { family, given: parts };
}

// "Michael Antonov" -> "Antonov, M."
function shortName(full: string): string {
  const { family, given } = splitName(full);
  const initials = given
    .map((g) => g.split('-').map((s) => (s ? s[0].toUpperCase() + '.' : '')).join('-'))
    .join(' ');
  return initials ? `${family}, ${initials}` : family;
}

// "Michael Antonov" -> "Antonov, Michael" (BibTeX author form)
function bibName(full: string): string {
  const { family, given } = splitName(full);
  return given.length ? `${family}, ${given.join(' ')}` : family;
}

const year = (p: Paper) => p.publication_date?.slice(0, 4) ?? 'n.d.';
const link = (p: Paper) => (p.doi ? `https://doi.org/${p.doi}` : p.original_url ?? '');

// Author-year style: up to three authors listed, otherwise "First et al."
export function citationText(p: Paper): string {
  const authors = p.authors ?? [];
  let who = '';
  if (authors.length > 3) who = `${shortName(authors[0])} et al.`;
  else if (authors.length) {
    const n = authors.map(shortName);
    who = n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')}, & ${n[n.length - 1]}`;
  }
  const title = p.title.trim().replace(/\.$/, '');
  const venue = p.venue ? ` ${p.venue}${p.is_preprint ? ' (preprint)' : ''}.` : '';
  const url = link(p);
  return `${who ? who + ' ' : ''}(${year(p)}). ${title}.${venue}${url ? ' ' + url : ''}`;
}

const bibEscape = (s: string) => s.replace(/[{}]/g, '').replace(/([&%$#_])/g, '\\$1');

export function bibtex(p: Paper): string {
  const authors = p.authors ?? [];
  const first = authors[0] ? splitName(authors[0]).family : 'anon';
  const word = (p.title.match(/[A-Za-z]{3,}/) ?? ['paper'])[0];
  const key = `${first}${year(p)}${word}`
    .normalize('NFD')
    .replace(/[^A-Za-z0-9]/g, '')
    .toLowerCase();
  const fields: [string, string | undefined][] = [
    ['title', `{${bibEscape(p.title.trim())}}`],
    ['author', authors.length ? bibEscape(authors.map(bibName).join(' and ')) : undefined],
    [p.is_preprint ? 'howpublished' : 'journal', p.venue ? bibEscape(p.venue) : undefined],
    ['year', year(p)],
    ['doi', p.doi ?? undefined],
    ['url', link(p) || undefined],
  ];
  const body = fields
    .filter(([, v]) => v)
    .map(([k, v]) => `  ${k} = {${v}}`)
    .join(',\n');
  return `@${p.is_preprint ? 'misc' : 'article'}{${key},\n${body}\n}`;
}
