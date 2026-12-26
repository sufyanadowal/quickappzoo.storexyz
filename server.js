constconst express = require('express');
const fetch = require('node-fetch');
const app = express();

app.use(express.json());

app.all('/api/*', async (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  const url = 'https://api.github.com' + req.url.replace('/api', '');

  try {
    const response = await fetch(url, {
      method: req.method,
      headers: {
        'Authorization': 'Bearer ' + token,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'Admin-Server'
      },
      body: req.method !== 'GET' ? JSON.stringify(req.body) : undefined
    });
    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
