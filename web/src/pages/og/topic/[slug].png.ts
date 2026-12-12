// Link-preview image per topic page: /og/topic/<slug>.png
import type { APIRoute } from 'astro';
import { topicsWithPapers, topicTitle } from '../../../lib/papers';
import { renderOg } from '../../../lib/og';

export function getStaticPaths() {
  return topicsWithPapers().map(({ tag, count }) => ({ params: { slug: tag }, props: { count } }));
}

export const GET: APIRoute = async ({ params, props }) => {
  const count = (props as { count: number }).count;
  const png = await renderOg({
    kicker: 'Topic',
    title: topicTitle(params.slug!),
    meta: `${count} paper summar${count === 1 ? 'y' : 'ies'}  ·  bioread.bio`,
  });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
