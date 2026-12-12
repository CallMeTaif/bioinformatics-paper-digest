import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import pagefind from 'astro-pagefind';

// Pages that should never be listed for search engines (they also carry noindex).
const PRIVATE = /\/(control|login|my-library|auth)(\/|$)/;

// Static output — SEO-friendly, deployable to Vercel/Netlify free tier.
export default defineConfig({
  site: 'https://www.bioread.bio',
  output: 'static',
  integrations: [
    sitemap({ filter: (page) => !PRIVATE.test(new URL(page).pathname) }),
    // Builds a static full-text search index (dist/pagefind) of the paper pages.
    pagefind(),
  ],
});
