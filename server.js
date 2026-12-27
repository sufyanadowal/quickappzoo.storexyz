const express = require('express');

const app = express();
const PORT = process.env.PORT || 10000;

app.use(express.json());

// Env vars support (ADMIN_TOKEN primary, ADMIN_KEY fallback)
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || process.env.ADMIN_KEY;

function getMissingSettings() {
  const missing = [];
  if (!ADMIN_TOKEN) {
    missing.push('ADMIN_TOKEN');
  }
  return missing;
}

// Safe health/config check (never prints secret values)
app.get('/health', (req, res) => {
  const missing = getMissingSettings();
  res.json({
    ok: missing.length === 0,
    port: PORT,
    missingSettings: missing,
    hasAdminTokenEnv: Boolean(process.env.ADMIN_TOKEN),
    hasAdminKeyEnv: Boolean(process.env.ADMIN_KEY),
  });
});

// Sign-in / Admin auth route
app.post('/api/admin/signin', (req, res) => {
  const missing = getMissingSettings();
  if (missing.length > 0) {
    return res.status(500).json({
      error: 'Settings incomplete',
      message: 'سیٹنگ مکمل نہیں',
      missing,
    });
  }

  const { token } = req.body || {};
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  const providedToken = (token || bearerToken || '').trim();

  if (!providedToken || providedToken !== ADMIN_TOKEN) {
    return res.status(401).json({
      error: 'Invalid credentials',
      message: 'ایڈمن ٹوکن درست نہیں ہے',
    });
  }

  return res.json({
    ok: true,
    message: 'سائن ان کامیاب ہو گیا',
  });
});

app.listen(PORT, () => {
  const missing = getMissingSettings();
  console.log(`Server running on port ${PORT}`);
  if (missing.length > 0) {
    console.warn('Warning: Missing env vars:', missing.join(', '));
  }
});
