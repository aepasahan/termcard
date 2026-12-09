// og.termcard.dev: the link-preview images of Termcard cards, served from Cloudflare.
//
// The images are drawn by termcard.dev (/api/og, on Vercel). X's image fetcher never reached them there,
// while it fetched the pages themselves, so they are served from here: this worker fetches the image
// from termcard.dev and answers with it, with a Content-Length, HEAD support and open CORS/CORP headers.
//
//   /c/<npm name>.png          a card on npm          (termcard.dev/c/<name>)
//   /<handle>.png              a Termcard Pro card    (termcard.dev/<handle>, custom domains)
//   ….square.png               the 800×800 version (WhatsApp)
//   ?v=<version>               changes when the card changes
//
// Nothing is stored here. While X previews are being debugged, the crawler's User-Agent is passed on to
// termcard.dev (x-original-user-agent) so its crawler log shows who fetched the image.

const ORIGIN = 'https://termcard.dev';
const FALLBACK = `${ORIGIN}/og.png?v=32`;
const PATH = /^\/(c\/)?((?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]{0,213}?)(\.square)?\.png$/;

const headers = (type, length, maxAge) => ({
  'content-type': type,
  'content-length': String(length),
  'cache-control': `public, max-age=${maxAge}`,
  'access-control-allow-origin': '*',
  'cross-origin-resource-policy': 'cross-origin',
  'x-content-type-options': 'nosniff',
});

async function image(request) {
  const url = new URL(request.url);
  if (url.pathname === '/robots.txt') {
    return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  if (url.pathname === '/') return Response.redirect(ORIGIN, 302);
  const match = PATH.exec(decodeURIComponent(url.pathname));
  if (!match) return new Response('Not found', { status: 404 });
  const [, npm, name, square] = match;
  const upstream = new URL(`${ORIGIN}/api/og`);
  upstream.searchParams.set(npm ? 'name' : 'handle', name);
  if (square) upstream.searchParams.set('size', 'square');
  upstream.searchParams.set('v', url.searchParams.get('v') ?? '1');
  const ua = request.headers.get('user-agent') ?? '';
  // While debugging: crawlers skip termcard.dev's cache, so each of their fetches shows in its log.
  if (/bot|whatsapp|facebookexternalhit|preview/i.test(ua)) upstream.searchParams.set('_', String(Date.now()));
  let res = await fetch(upstream, { headers: { 'user-agent': 'termcard-og/1.0', 'x-original-user-agent': ua.slice(0, 200) }, redirect: 'manual' });
  let maxAge = 3600;
  if (res.status !== 200) {
    // Unknown or paused card: Termcard's own image.
    res = await fetch(FALLBACK);
    maxAge = 300;
  }
  const body = await res.arrayBuffer();
  return new Response(body, { headers: headers('image/png', body.byteLength, maxAge) });
}

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const res = await image(request);
    return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
  },
};
