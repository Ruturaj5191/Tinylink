
require("dotenv").config();

const express = require('express');
const bodyParser = require('body-parser');
const { Pool } = require('pg');
const db = require('./db');
const app = express();
const PORT = process.env.PORT || 3000;
const BASE = process.env.NEXT_PUBLIC_BASE_URL || ('http://localhost:'+PORT);

app.use(bodyParser.json());
app.use(express.static('public'));

// Healthcheck
app.get('/healthz', (req, res) => {
  res.json({ ok: true, version: "1.0", uptime_seconds: Math.floor(process.uptime()) });
});

// Create link
app.post('/api/links', async (req, res) => {
  try {
    const { url, code } = req.body || {};
    if (!url || typeof url !== 'string') return res.status(400).json({ error: 'Invalid url' });
    // basic url validation
    if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'URL must include http:// or https://' });

    const codeRegex = /^[A-Za-z0-9]{6,8}$/;
    let finalCode = code;
    if (finalCode) {
      if (!codeRegex.test(finalCode)) return res.status(400).json({ error: 'Invalid code format' });
    } else {
      // generate until unique (simple attempt loop)
      const gen = () => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let s = '';
        for (let i=0;i<7;i++) s += chars.charAt(Math.floor(Math.random()*chars.length));
        return s;
      };
      let attempts = 0;
      while (!finalCode && attempts < 5) {
        const c = gen();
        const existing = await db.query('SELECT 1 FROM links WHERE code=$1', [c]);
        if (existing.rowCount === 0) finalCode = c;
        attempts++;
      }
      if (!finalCode) return res.status(500).json({ error: 'Could not generate unique code' });
    }

    // try insert
    const q = `INSERT INTO links(code, url, created_at, updated_at, clicks) VALUES($1,$2,now(),now(),0) RETURNING code,url,clicks,last_clicked,created_at`;
    const result = await db.query(q, [finalCode, url]);
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    // duplicate key
    if (err && err.code === '23505') return res.status(409).json({ error: 'Code already exists' });
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
});

// List all links
app.get('/api/links', async (req, res) => {
  try {
    const q = 'SELECT code,url,clicks,last_clicked,created_at FROM links ORDER BY created_at DESC';
    const result = await db.query(q);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single link stats
app.get('/api/links/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const q = 'SELECT code,url,clicks,last_clicked,created_at FROM links WHERE code=$1';
    const result = await db.query(q, [code]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete link
app.delete('/api/links/:code', async (req, res) => {
  try {
    const { code } = req.params;
    const q = 'DELETE FROM links WHERE code=$1 RETURNING code';
    const result = await db.query(q, [code]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Not found' });
    res.status(204).send();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Redirect
app.get('/:code', async (req, res) => {
  try {
    const { code } = req.params;
    // avoid matching API or healthz or static files: basic guard
    if (code === 'api' || code === 'healthz' || code === '') return res.status(404).send('Not found');

    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const select = await client.query('SELECT url FROM links WHERE code=$1 FOR UPDATE', [code]);
      if (select.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).send('Not found');
      }
      const url = select.rows[0].url;
      await client.query('UPDATE links SET clicks = clicks + 1, last_clicked = now(), updated_at = now() WHERE code=$1', [code]);
      await client.query('COMMIT');
      return res.redirect(302, url);
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error(err);
    res.status(500).send('Server error');
  }
});

app.listen(PORT, () => {
  console.log(`TinyLink server running on port ${PORT} (BASE=${BASE})`);
});
