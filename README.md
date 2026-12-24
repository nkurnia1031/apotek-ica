# Apotek Ica — All-in-One Monorepo

Satu repo untuk seluruh kebutuhan **Apotek Ica**:
- `apps/web/` — MVP frontend **Vue 3 + Vite + Pinia + Vue Router + Tailwind CSS v3** (Anti-Slop + Caveman UI)
- `apps/api/` — Starter skema database & kerangka **backend** (siap lanjut Node/Hono/Express/Laravel + PostgreSQL)
- `apps/video/` — Seri 4 video demo **HyperFrames 9:16** (VO bahasa Indonesia `.wav`, caption CapCut, panah `#D9480F`)
- `docs/` — Spec & tiket MVP + video
- `references/` — Bahan asli (`chat.md`, `chat.txt`, 3 `.xlsx`, 5 `.jpeg`)

## Quick Start

### 1. Frontend (`apps/web`)
```bash
npm run web:install
npm run web:dev
```

### 2. Video Demo HyperFrames (`apps/video`)
```bash
npm run video:lint
npm run video:preview
npm run video:render:all
```

### 3. Backend (`apps/api`)
Lihat `apps/api/README.md` dan `apps/api/schema.sql` (append-only `stock_ledger` & `price_history`).

### 4. Init Git
```bash
git init
git add .
git commit -m "init: apotek ica all-in-one monorepo"
```
