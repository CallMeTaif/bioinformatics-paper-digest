// RSS feed of published papers (newest first), rebuilt on every deploy — so each
// Mon/Wed/Fri publish updates it automatically. Served at /rss.xml.
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { allPapers, tagLabel } from '../lib/papers';

const FEED_SIZE = 50;

export function GET(context: APIContext) {
  const papers = allPapers().slice(0, FEED_SIZE);
  return rss({
    title: 'BioRead',
    description:
      'Clear, few-minute summaries of the strongest new open-access bioinformatics research — three new papers a week.',
    site: context.site ?? 'https://www.bioread.bio',
    // The self link is recommended by the W3C feed validator.
    xmlns: { atom: 'http://www.w3.org/2005/Atom' },
    customData:
      '<language>en</language>' +
      `<atom:link href="${new URL('/rss.xml', context.site ?? 'https://www.bioread.bio').href}" rel="self" type="application/rss+xml"/>`,
    items: papers.map((p) => {
      const topic = tagLabel(p.subfield_tags?.[0] ?? 'bioinformatics');
      const meta = [p.venue, p.is_preprint ? 'preprint' : null].filter(Boolean).join(' · ');
      return {
        title: p.title,
        link: `/paper/${p.slug}/`,
        pubDate: new Date(p.date_posted ?? p.publication_date ?? Date.now()),
        description: `${p.summary.tldr}${meta ? ` (${meta})` : ''}`,
        categories: [topic],
      };
    }),
  });
}
