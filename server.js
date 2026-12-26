const express = require('express');
const fetch = require('node-fetch');
const app = express();

app.use(express.json({ limit: '15mb' }));

app.use((req, res, next) => {
  const allowed = ['https://quickappzoo.store', 'https://www.quickappzoo.store'];
  const origin = req.headers.origin;
  if (allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Accept');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.get('/', (req, res) => res.json({ ok: true }));

app.all('/repos/*', async (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return res.status(500).json({ message: 'Server key set nahi hai.' });

  const url = 'https://api.github.com' + req.url;
  try {
    const response = await fetch(url, {
      method: req.method,
      headers: {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github+json',
        'User-Agent': 'Admin-Server',
        'Content-Type': 'application/json'
      },
      body: req.body && Object.keys(req.body).length
        ? JSON.stringify(req.body)
        : undefined
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch (e) { data = { message: text }; }
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
