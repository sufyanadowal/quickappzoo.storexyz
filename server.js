const express = require('express');
const fetch = require('node-fetch');
const crypto = require('crypto');
const app = express();

const ALLOWED_ORIGINS = ['https://quickappzoo.store', 'https://www.quickappzoo.store'];
// Sirf yehi files padhi ya badli ja sakti hain
const SAFE_PATH = /^\/contents\/(apps\.json|(apks|icons|screenshots)\/[a-z0-9-]+\.(apk|png|jpg))$/;

const same = (a, b) => {
  const hash = s => crypto.createHash('sha256').update(s).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};

app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGINS.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/', (req, res) => res.json({ ok: true }));

// Pehle khufia key check hoti hai, us ke baad hi data parha jata hai
function guard(req, res, next) {
  const { ADMIN_TOKEN, ADMIN_KEY, REPO } = process.env;
  if (!ADMIN_TOKEN || !ADMIN_KEY || ADMIN_KEY.length < 24 || !REPO) {
    return res.status(500).json({ message: 'Server settings mukammal nahi.' });
  }
  // Address: /repos/KEY/owner/repo/...
  const parts = req.path.split('/');
  const key = parts[2] || '';
  const repo = (parts[3] || '') + '/' + (parts[4] || '');
  const rest = parts.length > 5 ? '/' + parts.slice(5).join('/') : '';

  if (!same(key, ADMIN_KEY)) return res.status(401).json({ message: 'Ijazat nahi.' });

  const rootRead = rest === '' && req.method === 'GET';
  const fileAction = SAFE_PATH.test(rest) && ['GET', 'PUT', 'DELETE'].includes(req.method);
  if (repo.toLowerCase() !== REPO.toLowerCase() || !(rootRead || fileAction)) {
    return res.status(403).json({ message: 'Ye kaam allowed nahi.' });
  }

  const q = req.url.indexOf('?');
  req.target = 'https://api.github.com/repos/' + REPO + rest + (q >= 0 ? req.url.slice(q) : '');
  next();
}

app.all('/repos/*', guard, express.json({ limit: '45mb' }), async (req, res) => {
  try {
    const response = await fetch(req.target, {
      method: req.method,
      headers: {
        'Authorization': 'Bearer ' + process.env.ADMIN_TOKEN,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'Admin-Server',
        'Content-Type': 'application/json'
      },
      body: req.method !== 'GET' && req.body && Object.keys(req.body).length
        ? JSON.stringify(req.body) : undefined
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { data = { message: text }; }
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ message: 'Server error.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
