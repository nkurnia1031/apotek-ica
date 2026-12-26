# 04: Migrasi Cue Aksi Visual EP 03, EP 04 & EP 05 + Verifikasi Snapshot

**What to build:** Memigrasikan seluruh Cue Aksi Visual pada Episode 03 (Stok FEFO & Harga), Episode 04 (Pengeluaran & Rekap Excel), dan Episode 05 (Master & Soft-Delete) dari offset angka manual menjadi penjangkaran berbasis kata/frasa pemicu agar aksi UI serentak dengan narasi dan caption, kemudian memverifikasi keenam komposisi (Desktop dan Mobile) melalui Seam 1 dan Seam 2 termasuk inspeksi visual snapshot PNG pada titik cue kunci.

**Blocked by:** 02 (Penyelarasan DP Pause Alignment & Helper Penjangkaran Kata)

**Status:** ready-for-agent

- [ ] Seluruh Cue Aksi Visual di Episode 03, Episode 04, dan Episode 05 menggunakan penjangkaran kata/frasa pemicu dan tercatat lengkap dalam manifes cue.
- [ ] Gerbang Seam 1 lulus (`PASS`) untuk Episode 03, Episode 04, dan Episode 05 tanpa drift melebihi ambang batas dan tanpa cue yang meluber keluar segmen.
- [ ] Pemeriksaan runtime dan layout HyperFrames (Seam 2) lulus untuk 6/6 komposisi (EP 03, EP 04, dan EP 05 versi Desktop dan Mobile).
- [ ] Snapshot PNG pada titik cue kunci setiap segmen (Desktop dan Mobile) telah diperiksa secara visual dan terkonfirmasi cocok antara tampilan UI, teks caption aktif, serta berada di dalam safe zone tanpa cacat tata letak.
