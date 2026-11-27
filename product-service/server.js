const express = require('express');
const { Pool } = require('pg');

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.get('/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok' }); }
  catch { res.status(503).json({ status: 'db unavailable' }); }
});

app.get('/products', async (req, res) => {
  try {
    const { category } = req.query;
    const { rows } = category
      ? await pool.query('SELECT * FROM products WHERE category = $1 ORDER BY id', [category])
      : await pool.query('SELECT * FROM products ORDER BY id');
    res.json(rows);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not load products.' }); }
});

app.get('/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid product id.' });
  try {
    const { rows } = await pool.query('SELECT * FROM products WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Product not found.' });
    res.json(rows[0]);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not load product.' }); }
});

const port = process.env.PORT || 4001;
app.listen(port, () => console.log(`product-service listening on ${port}`));
