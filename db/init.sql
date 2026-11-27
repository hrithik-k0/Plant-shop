-- One PostgreSQL server, one database per service (each service owns its data).
CREATE DATABASE products_db;
CREATE DATABASE orders_db;

\connect products_db
CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  name        TEXT    NOT NULL,
  description TEXT    NOT NULL,
  category    TEXT    NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  stock       INTEGER NOT NULL DEFAULT 0,
  emoji       TEXT    NOT NULL DEFAULT '🪴'
);
INSERT INTO products (name, description, category, price_cents, stock, emoji) VALUES
 ('Monstera',        'Big split leaves. Likes bright, indirect light.',          'Plants', 89900, 12, '🌿'),
 ('Snake plant',     'Nearly unkillable. Water once every two weeks.',           'Plants', 54900, 25, '🪴'),
 ('Pothos',          'Trailing vine that grows in low light.',                   'Plants', 29900, 30, '🍃'),
 ('Cactus trio',     'Three small cacti in one pot. Full sun, little water.',    'Plants', 39900,  9, '🌵'),
 ('Terracotta pot',  '15 cm pot with a drainage hole and saucer.',               'Pots',   24900, 40, '🏺'),
 ('Hanging planter', 'Cotton rope hanger with a glazed ceramic pot.',            'Pots',   59900, 14, '🧺'),
 ('Watering can',    '1.5 litre brass can with a long, thin spout.',             'Tools',  69900, 11, '🚿'),
 ('Pruning shears',  'Stainless steel blades for clean cuts.',                   'Tools',  49900, 18, '✂️'),
 ('Potting mix',     '10 litre bag of peat-free mix for indoor plants.',         'Soil',   19900, 50, '🌱');

\connect orders_db
CREATE TABLE orders (
  id             SERIAL PRIMARY KEY,
  customer_name  TEXT    NOT NULL,
  customer_email TEXT    NOT NULL,
  total_cents    INTEGER NOT NULL,
  status         TEXT    NOT NULL DEFAULT 'placed',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE order_items (
  id               SERIAL PRIMARY KEY,
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER NOT NULL,
  product_name     TEXT    NOT NULL,   -- snapshot, so history survives catalogue edits
  unit_price_cents INTEGER NOT NULL,
  quantity         INTEGER NOT NULL CHECK (quantity > 0)
);
