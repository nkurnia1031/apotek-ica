# `apps/api` — Backend Starter

Kerangka awal untuk backend Apotek Ica. Skema `schema.sql` sudah diselaraskan 1:1 dengan state frontend di `apps/web/src/data/seed.js` dan `apps/web/src/stores/apotek.js`.

## Prinsip Inti
1. `stock_ledger` **append-only** (nol `DELETE` / `UPDATE` mutasi lama; koreksi wajib baris kompensasi `reversal_*`).
2. `price_history` mencatat setiap perubahan harga (`harga_lama`, `harga_baru`, `diubah_oleh`, `diubah_pada`).
3. `sale_items` menyimpan snapshot harga saat transaksi terjadi.

## Rekomendasi Stack Berikutnya
- Node.js + Hono / Express / Fastify (atau Supabase/PostgreSQL langsung)
- Jalankan `schema.sql` di PostgreSQL lokal / Supabase SQL Editor
- Salin `.env.example` ke `.env` dan sesuaikan `DATABASE_URL`
