// Link-preview image per weekly recap: /og/week/<id>.png
import type { APIRoute } from 'astro';
import { allWeeks, weekRange, weekTopics, tagLabel } from '../../../lib/papers';
import { renderOg } from '../../../lib/og';

export function getStaticPaths() {
  return allWeeks().map((w) => ({ params: { id: w.id } }));
}

export const GET: APIRoute = async ({ params }) => {
  const w = allWeeks().find((x) => x.id === params.id)!;
  const n = w.papers.length;
  const png = await renderOg({
    kicker: `Weekly recap · ${weekRange(w)}`,
    title: 'This week in bioinformatics',
    meta: `${n} paper${n === 1 ? '' : 's'}  ·  ${weekTopics(w).slice(0, 3).map(tagLabel).join(', ')}`,
  });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
