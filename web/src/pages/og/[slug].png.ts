// One link-preview image per paper, generated at build time: /og/<slug>.png
import type { APIRoute } from 'astro';
import { allPapers, getPaper, tagLabel, formatDate } from '../../lib/papers';
import { renderOg, accentHex } from '../../lib/og';

export function getStaticPaths() {
  return allPapers().map((p) => ({ params: { slug: p.slug } }));
}

export const GET: APIRoute = async ({ params }) => {
  const p = getPaper(params.slug!)!;
  const meta = [p.venue, formatDate(p.publication_date), p.is_preprint ? 'preprint' : null]
    .filter(Boolean).join('  ·  ');
  const png = await renderOg({
    title: p.title,
    topic: tagLabel(p.subfield_tags?.[0] ?? 'bioinformatics'),
    accent: accentHex(p.tag_accent),
    meta,
  });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
