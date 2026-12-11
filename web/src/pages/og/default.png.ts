// Site-wide link-preview image for pages that aren't a single paper.
import type { APIRoute } from 'astro';
import { renderOg } from '../../lib/og';

export const GET: APIRoute = async () => {
  const png = await renderOg({
    kicker: 'Bioinformatics, distilled.',
    title: 'Clear, few-minute summaries of the strongest new open-access research.',
    meta: 'Three new papers a week  ·  bioread.bio',
  });
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
};
