// AiTv CMS proxy (Vercel serverless). Allowlist only the 7 CMS hosts + poster hosts.
const ALLOW = new Set([
  'www.hongniuzy2.com','moduzy.com','cj.rycjapi.com','jinyingzy.com','api.apibdzy.com','360zy.com','ikunzyapi.com'
]);
const IMG_RE = /hongniuzyimage|mdzypic|ry-pic|ryzypics|jinyingimg|ynztctv|bdzyimg|imgzy360/;
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const target = (req.query && req.query.url) || '';
  if (!target) return res.status(200).json({ ok: true, service: 'aitv-site-proxy' });
  let u;
  try { u = new URL(target); } catch { return res.status(400).json({ error: 'bad url' }); }
  if (!ALLOW.has(u.hostname) && !IMG_RE.test(u.hostname) && !u.hostname.endsWith('baidu.com')) {
    return res.status(403).json({ error: 'host not allowed' });
  }
  try {
    const r = await fetch(u.toString(), {
      headers: { 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15' },
      redirect: 'follow'
    });
    const buf = Buffer.from(await r.arrayBuffer());
    res.status(r.status);
    const ct = r.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.send(buf);
  } catch (e) {
    return res.status(502).json({ error: 'upstream failed' });
  }
};
