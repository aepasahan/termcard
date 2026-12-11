// og.termcard.dev: the link-preview images of Termcard cards, served from Cloudflare.
//
// The images are drawn by termcard.dev (/api/og, on Vercel). X's image fetcher never reached them there,
// while it fetched the pages themselves, so they are served from here: this worker fetches the image
// from termcard.dev and answers with it, with a Content-Length, HEAD support and open CORS/CORP headers.
//
//   /c/<npm name>.png          a card on npm          (termcard.dev/c/<name>)
//   /<handle>.png              a Termcard Pro card    (termcard.dev/<handle>, custom domains)
//   /<team>/<name>.png         a colleague's card in a Termcard Team (termcard.dev/<team>/<name>)
//   ….square.png               the 800×800 version (WhatsApp)
//   ?v=<version>               changes when the card changes
//
//   &lang=<code>               the language the contact page was shown in
//
// Images are cached at Cloudflare's edge for a day; the ?v= in the URL changes when the card does.

const ORIGIN = 'https://termcard.dev';
const FALLBACK = `${ORIGIN}/og.png?v=32`;
const PATH = /^\/(c\/)?((?:@[a-z0-9][a-z0-9._~-]*\/)?[a-z0-9][a-z0-9._~-]{0,213}?)(\.square)?\.png$/;
const TEAM_PATH = /^\/([a-z0-9][a-z0-9-]{1,30}[a-z0-9]\/[a-z0-9][a-z0-9-]{0,30}[a-z0-9])(\.square)?\.png$/;
// ?v= is a card's version (a number or a date stamp); &lang= a language code. Anything else is dropped, so
// the cache can't be split with made-up parameters.
const VERSION = /^[0-9a-z.-]{1,32}$/i;
const LANG = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/;

/** The request reduced to what matters (path, v, lang): the cache key, and what is sent upstream. */
function normalise(request) {
  const url = new URL(request.url);
  let path;
  try { path = decodeURIComponent(url.pathname); } catch { return null; }
  const clean = new URL(`${url.origin}${url.pathname}`);
  const v = url.searchParams.get('v');
  const lang = url.searchParams.get('lang');
  if (v && VERSION.test(v)) clean.searchParams.set('v', v);
  if (lang && LANG.test(lang)) clean.searchParams.set('lang', lang);
  return { path, url: clean };
}

const headers = (type, length, maxAge) => ({
  'content-type': type,
  'content-length': String(length),
  'cache-control': `public, max-age=${maxAge}`,
  'access-control-allow-origin': '*',
  'cross-origin-resource-policy': 'cross-origin',
  'x-content-type-options': 'nosniff',
});

async function image(request, wanted) {
  const url = wanted.url;
  if (url.pathname === '/robots.txt') {
    return new Response('User-agent: *\nAllow: /\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }
  if (url.pathname === '/') return Response.redirect(ORIGIN, 302);
  const team = TEAM_PATH.exec(wanted.path);
  const match = team ? [null, undefined, team[1], team[2]] : PATH.exec(wanted.path);
  if (!match) return new Response('Not found', { status: 404 });
  const [, npm, name, square] = match;
  const upstream = new URL(`${ORIGIN}/api/og`);
  upstream.searchParams.set(npm ? 'name' : 'handle', name);
  if (square) upstream.searchParams.set('size', 'square');
  upstream.searchParams.set('v', url.searchParams.get('v') ?? '1');
  const lang = url.searchParams.get('lang');
  if (lang) upstream.searchParams.set('lang', lang);
  let res = await fetch(upstream, { headers: { 'user-agent': 'termcard-og/1.0' }, redirect: 'manual' });
  let maxAge = 86400;
  if (res.status !== 200) {
    // Unknown or paused card: Termcard's own image.
    res = await fetch(FALLBACK);
    maxAge = 300;
    if (res.status !== 200 || !(res.headers.get('content-type') ?? '').startsWith('image/')) return new Response('Not available', { status: 502 });
  }
  const body = await res.arrayBuffer();
  return new Response(body, { headers: headers('image/png', body.byteLength, maxAge) });
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const wanted = normalise(request);
    if (!wanted) return new Response('Not found', { status: 404 });
    // Cached at the edge by the normalised URL (a GET key, so HEAD is answered from it too).
    const key = new Request(wanted.url.toString(), { method: 'GET' });
    const cache = globalThis.caches?.default;
    let res = cache ? await cache.match(key) : null;
    if (!res) {
      res = await image(request, wanted);
      if (cache && res.status === 200) ctx?.waitUntil?.(cache.put(key, res.clone()));
    }
    return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
  },
};
