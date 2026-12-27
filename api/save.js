// Agent总部虚拟云存档 (Vercel serverless). 前端只认同步码，不用填地址。
// 存储走免注册 KV，key = 同步码哈希，存档不含 Key/令牌（前端已剥离）。
const crypto = require('crypto');
const BUCKET = process.env.HQ_SAVE_BUCKET || '5eL2fLMZkTBUan5ULT7XWX'; // 配好Vercel环境变量HQ_SAVE_BUCKET后可删回退值
const _hits=new Map();
function rateOk(req,code){const ip=String((req.headers&&req.headers['x-forwarded-for'])||'').split(',')[0].trim()||'unknown';const k=ip+':'+code+':'+req.method;const now=Date.now();const arr=(_hits.get(k)||[]).filter(t=>now-t<60000);if(arr.length>=30)return false;arr.push(now);_hits.set(k,arr);if(_hits.size>500)_hits.clear();return true}
const keyOf = code => 'hq_' + crypto.createHash('sha256').update('hongwu:' + code).digest('hex').slice(0, 40);
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  try {
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
      const code = String(body.code || '').trim().toUpperCase();
      const data = String(body.data || '');
      if (!/^[A-Z0-9]{4,32}$/.test(code)) return res.status(400).json({ error: '同步码不对' });
      if (!rateOk(req,code)) return res.status(429).json({ error: '太频繁，稍后再试' });
      if (!data || data.length > 600000) return res.status(400).json({ error: '存档太大或为空' });
      const parsed = JSON.parse(data);
      if (!parsed || parsed.treasury == null) return res.status(400).json({ error: '不是有效存档' });
      const r = await fetch('https://kvdb.io/' + BUCKET + '/' + keyOf(code), {
        method: 'POST', body: JSON.stringify({ ts: Date.now(), data })
      });
      if (!r.ok) return res.status(502).json({ error: '云存储返回' + r.status });
      return res.status(200).json({ ok: true, ts: Date.now() });
    }
    if (req.method === 'GET') {
      const code = String((req.query && req.query.code) || '').trim().toUpperCase();
      if (!/^[A-Z0-9]{4,32}$/.test(code)) return res.status(400).json({ error: '同步码不对' });
      if (!rateOk(req,code)) return res.status(429).json({ error: '太频繁，稍后再试' });
      const r = await fetch('https://kvdb.io/' + BUCKET + '/' + keyOf(code));
      if (r.status === 404) return res.status(404).json({ error: '云端没有这个同步码的存档' });
      if (!r.ok) return res.status(502).json({ error: '云存储返回' + r.status });
      const j = await r.json();
      return res.status(200).json({ ok: true, ts: j.ts, data: j.data });
    }
    return res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    return res.status(500).json({ error: String(e && e.message || e) });
  }
};
