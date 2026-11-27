const express = require('express');
const { Pool } = require('pg');

const app = express();
app.use(express.json());
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const PRODUCTS = process.env.PRODUCT_SERVICE_URL;

app.get('/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ status: 'ok' }); }
  catch { res.status(503).json({ status: 'db unavailable' }); }
});

// Ask the product service for the real price and stock. Never trust prices sent by the browser.
async function fetchProduct(id) {
  const r = await fetch(`${PRODUCTS}/products/${id}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`product-service responded ${r.status}`);
  return r.json();
}

app.post('/orders', async (req, res) => {
  const { customer, items } = req.body || {};
  if (!customer?.name?.trim() || !/^\S+@\S+\.\S+$/.test(customer?.email || ''))
    return res.status(400).json({ error: 'Enter a name and a valid email address.' });
  if (!Array.isArray(items) || !items.length)
    return res.status(400).json({ error: 'Your cart is empty.' });

  let lines;
  try {
    lines = [];
    for (const { productId, quantity } of items) {
      const qty = Number(quantity);
      if (!Number.isInteger(qty) || qty < 1)
        return res.status(400).json({ error: 'Quantities must be whole numbers of 1 or more.' });
      const p = await fetchProduct(productId);
      if (!p) return res.status(400).json({ error: `Product ${productId} no longer exists.` });
      if (qty > p.stock) return res.status(409).json({ error: `Only ${p.stock} of ${p.name} left in stock.` });
      lines.push({ productId: p.id, name: p.name, price: p.price_cents, qty });
    }
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: 'The catalogue is unavailable. Try again in a moment.' });
  }

  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: [order] } = await client.query(
      `INSERT INTO orders (customer_name, customer_email, total_cents)
       VALUES ($1, $2, $3) RETURNING id, status, total_cents, created_at`,
      [customer.name.trim(), customer.email.trim(), total]);
    for (const l of lines)
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, unit_price_cents, quantity)
         VALUES ($1, $2, $3, $4, $5)`, [order.id, l.productId, l.name, l.price, l.qty]);
    await client.query('COMMIT');
    res.status(201).json({ ...order, items: lines });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    res.status(500).json({ error: 'Could not save your order.' });
  } finally { client.release(); }
});

app.get('/orders/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid order id.' });
  try {
    const { rows } = await pool.query('SELECT * FROM orders WHERE id = $1', [id]);
    if (!rows.length) return res.status(404).json({ error: 'Order not found.' });
    const { rows: items } = await pool.query('SELECT * FROM order_items WHERE order_id = $1', [id]);
    res.json({ ...rows[0], items });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Could not load order.' }); }
});

const port = process.env.PORT || 4002;
app.listen(port, () => console.log(`order-service listening on ${port}`));
