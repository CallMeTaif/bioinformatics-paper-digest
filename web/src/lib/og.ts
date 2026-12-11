// Build-time Open Graph images (1200×630 PNG) for link previews on X, LinkedIn,
// WhatsApp, Slack… Rendered with satori (layout → SVG) + resvg (SVG → PNG).
import fs from 'node:fs';
import path from 'node:path';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const font = (pkg: string, file: string) =>
  fs.readFileSync(path.join(process.cwd(), 'node_modules', '@fontsource', pkg, 'files', file));

let fonts: any[] | null = null;
function loadFonts() {
  fonts ??= [
    { name: 'Grotesk', weight: 500, style: 'normal', data: font('space-grotesk', 'space-grotesk-latin-500-normal.woff') },
    { name: 'Grotesk', weight: 700, style: 'normal', data: font('space-grotesk', 'space-grotesk-latin-700-normal.woff') },
    { name: 'Grotesk', weight: 500, style: 'normal', data: font('space-grotesk', 'space-grotesk-latin-ext-500-normal.woff') },
    { name: 'Serif', weight: 600, style: 'normal', data: font('source-serif-4', 'source-serif-4-latin-600-normal.woff') },
    { name: 'Serif', weight: 600, style: 'normal', data: font('source-serif-4', 'source-serif-4-latin-ext-600-normal.woff') },
  ];
  return fonts;
}

const C = {
  bg: '#0A0F1C', text: '#F1F5F9', muted: '#94A3B8', border: '#1F2937', primary: '#14B8A6',
  A: '#22C55E', Cc: '#3B82F6', G: '#F59E0B', T: '#F43F5E',
};
export const accentHex = (a?: string | null) =>
  ({ A: C.A, C: C.Cc, G: C.G, T: C.T } as Record<string, string>)[a ?? 'A'] ?? C.A;

const h = (type: string, style: Record<string, any>, children?: any) => ({ type, props: { style, children } });

function clip(s: string, max: number) {
  return s.length <= max ? s : s.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

export interface OgInput { title: string; topic?: string; meta?: string; accent?: string; kicker?: string }

export async function renderOg({ title, topic, meta, accent, kicker }: OgInput): Promise<Buffer> {
  const t = clip(title.trim(), 150);
  const size = t.length > 110 ? 50 : t.length > 70 ? 58 : 66;
  const acc = accent ?? C.primary;

  // Satori sizes padding on top of the box, so lay out an explicitly sized inner
  // area (1056×560 inside the 1200×630 canvas) instead of padding the root.
  const W = 1200, H = 630, PX = 72, PT = 58, STRIPE = 10;
  const tree = h('div', {
    width: W, height: H, display: 'flex', flexDirection: 'column',
    background: C.bg, fontFamily: 'Grotesk', color: C.text,
    backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.10) 1px, transparent 0)',
    backgroundSize: '32px 32px',
  }, [
    h('div', {
      width: W - 2 * PX, height: H - PT - STRIPE - 40, marginLeft: PX, marginTop: PT,
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
    }, [
    // top row: wordmark + topic chip
    h('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between' }, [
      h('div', { display: 'flex', alignItems: 'center', gap: 14, fontSize: 34, fontWeight: 700 }, [
        h('div', { width: 18, height: 18, borderRadius: 9, background: C.primary }),
        'BioRead',
      ]),
      topic
        ? h('div', {
            display: 'flex', alignItems: 'center', gap: 12, fontSize: 24, fontWeight: 500, color: C.text,
            border: `2px solid ${C.border}`, borderRadius: 999, padding: '8px 20px',
          }, [h('div', { width: 13, height: 13, borderRadius: 7, background: acc }), topic])
        : h('div', { display: 'flex' }),
    ]),
    // title block
    h('div', { display: 'flex', flexDirection: 'column', gap: 18, width: W - 2 * PX }, [
      kicker ? h('div', { fontSize: 24, fontWeight: 500, color: C.primary, letterSpacing: 3, textTransform: 'uppercase' }, kicker) : null,
      h('div', { fontFamily: 'Serif', fontWeight: 600, fontSize: size, lineHeight: 1.14, color: C.text, letterSpacing: -0.5 }, t),
    ].filter(Boolean)),
    // meta line
    h('div', { fontSize: 26, fontWeight: 500, color: C.muted }, meta ?? 'bioread.bio'),
    ]),
    // full-bleed nucleotide stripe pinned to the bottom edge
    h('div', { display: 'flex', width: W, height: STRIPE, marginTop: 'auto' }, [
      h('div', { flex: 1, background: C.A }), h('div', { flex: 1, background: C.Cc }),
      h('div', { flex: 1, background: C.G }), h('div', { flex: 1, background: C.T }),
    ]),
  ]);

  const svg = await satori(tree as any, { width: 1200, height: 630, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}
