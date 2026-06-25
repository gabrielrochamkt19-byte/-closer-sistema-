// Local proxy for Anthropic API.
// Holds the API key server-side so it never reaches the browser.
// Run with: node server.js
// Then open http://localhost:3000/closer.html in your browser.

const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';

if (!API_KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

// Parse JSON request bodies (raise the limit so long conversations fit).
app.use(express.json({ limit: '10mb' }));

// Serve closer.html and any sibling assets from this folder.
app.use(express.static(__dirname));

// Proxy endpoint — your closer.html keeps calling fetch('/api/chat').
app.post('/api/chat', async (req, res) => {
  try {
    // Pass through whatever the page sent; if the page didn't include a model,
    // fall back to the env default so the request is always valid.
    const payload = { model: MODEL, ...req.body };

    const upstream = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(payload),
    });

    const text = await upstream.text();
    res.status(upstream.status)
       .type(upstream.headers.get('content-type') || 'application/json')
       .send(text);
  } catch (err) {
    console.error('Proxy error:', err);
    res.status(500).json({ error: { type: 'proxy_error', message: err.message } });
  }
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Proxy running at http://localhost:${PORT}`);
  console.log(`Open http://localhost:${PORT}/closer.html`);
});
