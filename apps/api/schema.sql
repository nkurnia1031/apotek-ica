-- Apotek Ica — PostgreSQL Schema Starter (1:1 with apps/web/src/data/seed.js)
-- Invariant: stock_ledger and price_history are append-only (never hard-delete).

CREATE TABLE actors (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  peran TEXT NOT NULL CHECK (peran IN ('kasir', 'owner')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  kode TEXT UNIQUE NOT NULL,
  nama TEXT NOT NULL,
  sediaan TEXT NOT NULL,
  satuan TEXT NOT NULL,
  harga_jual INTEGER NOT NULL CHECK (harga_jual >= 0),
  harga_beli INTEGER CHECK (harga_beli >= 0),
  stok_min INTEGER NOT NULL DEFAULT 0,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by TEXT NOT NULL REFERENCES actors(id)
);

CREATE TABLE racikan_templates (
  id TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  harga_default INTEGER NOT NULL CHECK (harga_default >= 0)
);

CREATE TABLE racikan_komponen (
  racikan_template_id TEXT NOT NULL REFERENCES racikan_templates(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES products(id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (racikan_template_id, product_id)
);

CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  tanggal DATE NOT NULL,
  waktu TEXT NOT NULL,
  metode TEXT NOT NULL CHECK (metode IN ('cash', 'transfer')),
  total INTEGER NOT NULL CHECK (total >= 0),
  status TEXT NOT NULL CHECK (status IN ('active', 'reversed')) DEFAULT 'active',
  reversed_at TIMESTAMPTZ,
  reversed_by TEXT REFERENCES actors(id),
  reversal_reason TEXT,
  reversal_ref_id TEXT,
  dibuat_oleh TEXT NOT NULL REFERENCES actors(id),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE sale_items (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL REFERENCES sales(id),
  tipe TEXT NOT NULL CHECK (tipe IN ('produk', 'racikan')),
  nama TEXT NOT NULL,
  racikan_template_id TEXT REFERENCES racikan_templates(id),
  qty INTEGER NOT NULL CHECK (qty > 0),
  harga_satuan INTEGER NOT NULL CHECK (harga_satuan >= 0), -- price snapshot
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0)
);

CREATE TABLE stock_ledger (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  tipe TEXT NOT NULL CHECK (tipe IN (
    'stok_awal', 'masuk', 'keluar_produk', 'keluar_racikan',
    'opname_plus', 'opname_minus',
    'reversal_produk', 'reversal_racikan', 'reversal_masuk', 'reversal_keluar'
  )),
  qty_delta INTEGER NOT NULL,
  referensi_tipe TEXT NOT NULL,
  referensi_id TEXT NOT NULL,
  label_sumber TEXT NOT NULL,
  catatan TEXT,
  reverses_entry_id TEXT REFERENCES stock_ledger(id),
  dibuat_oleh TEXT NOT NULL REFERENCES actors(id),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY,
  tanggal DATE NOT NULL,
  keterangan TEXT NOT NULL,
  nominal INTEGER NOT NULL CHECK (nominal >= 0),
  kategori TEXT NOT NULL CHECK (kategori IN ('modal_investor', 'belanja_sales', 'operasional', 'makan', 'lainnya')),
  status TEXT NOT NULL CHECK (status IN ('active', 'reversed')) DEFAULT 'active',
  reversed_at TIMESTAMPTZ,
  reversed_by TEXT REFERENCES actors(id),
  reversal_reason TEXT,
  dibuat_oleh TEXT NOT NULL REFERENCES actors(id),
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE price_history (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  harga_lama INTEGER NOT NULL,
  harga_baru INTEGER NOT NULL,
  catatan TEXT,
  diubah_oleh TEXT NOT NULL REFERENCES actors(id),
  diubah_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
