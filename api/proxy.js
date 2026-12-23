// AiTv proxy (Vercel serverless). Allowlist: CMS hosts + poster hosts + signed-API hosts.
// Forwards x-ai-movie-* signature headers + POST body for the signed /v1 API;
// maps x-aitv-cookie -> Cookie and Set-Cookie -> x-aitv-set-cookie (anonymous session).
const ALLOW = new Set([
  'www.hongniuzy2.com','moduzy.com','cj.rycjapi.com','jinyingzy.com','api.apibdzy.com','360zy.com','ikunzyapi.com',
  'cj.ffzyapi.com','cj.lziapi.com','bfzyapi.com',
  'kanju53.com','kanju.ai','kanju3.com','dongpian6.com','dongpian2.com','dongpian27.com','ai.dongpian20.com'
,
  'slapibf.com','lbapi9.com','155api.com','shayuapi.com',
  '91md.me','jkunzyapi.com','aosikazy.com','naixxzy.com','fhapi9.com','www.jingpinx.com','apilj.com','xingba111.com','www.xrbsp.com','apiyutu.com','www.kxgav.com','www.msnii.com','apilsbzy1.com','www.gdlsp.com','www.pgxdy.com','hsckzy888.com','api.souavzy.vip','mozhuazy.com','www.xxibaozyw.com'
]);
const IMG_RE = /hongniuzyimage|mdzypic|ry-pic|ryzypics|jinyingimg|ynztctv|bdzyimg|imgzy360|feifeiacc|lzp261211|bfp261211|slp[0-9]|lbp[0-9]|155p[0-9]|shayu[0-9]/;
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Expose-Headers', 'x-aitv-set-cookie');
  if (req.method === 'OPTIONS') return res.status(204).end();
  const target = (req.query && req.query.url) || '';
  if (!target) return res.status(200).json({ ok: true, service: 'aitv-site-proxy' });
  let u;
  try { u = new URL(target); } catch { return res.status(400).json({ error: 'bad url' }); }
  if (!ALLOW.has(u.hostname) && !IMG_RE.test(u.hostname) && !u.hostname.endsWith('baidu.com')) {
    return res.status(403).json({ error: 'host not allowed' });
  }
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    'Accept': 'application/json, text/html;q=0.9, */*;q=0.8',
    'Accept-Language': 'zh-CN,zh;q=0.9',
    'Referer': u.origin + '/',
    'Origin': u.origin
  };
  for (const [k, v] of Object.entries(req.headers || {})) {
    if (k.startsWith('x-ai-movie-')) headers[k] = v;
  }
  if (req.headers && req.headers['x-aitv-cookie']) headers['Cookie'] = req.headers['x-aitv-cookie'];
  if (req.headers && req.headers['content-type']) headers['Content-Type'] = req.headers['content-type'];
  let body;
  if (req.method === 'POST') {
    body = typeof req.body === 'string' ? req.body
      : req.body ? JSON.stringify(req.body) : '{}';
  }
  try {
    const r = await fetch(u.toString(), { method: req.method, headers, body, redirect: 'follow' });
    const buf = Buffer.from(await r.arrayBuffer());
    res.status(r.status);
    const ct = r.headers.get('content-type');
    if (ct) res.setHeader('Content-Type', ct);
    const sc = r.headers.get('set-cookie');
    if (sc) res.setHeader('x-aitv-set-cookie', sc);
    res.setHeader('Cache-Control', req.method === 'GET' ? 'public, s-maxage=300, stale-while-revalidate=600' : 'no-store');
    return res.send(buf);
  } catch (e) {
    return res.status(502).json({ error: 'upstream failed' });
  }
};
