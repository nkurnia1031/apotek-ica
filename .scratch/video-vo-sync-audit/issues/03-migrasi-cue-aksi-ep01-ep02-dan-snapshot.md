# 03: Migrasi Cue Aksi Visual EP 01 & EP 02 + Verifikasi Snapshot

**What to build:** Memigrasikan seluruh Cue Aksi Visual pada Episode 01 (Kasir & Resep) dan Episode 02 (Edit, Hapus & Audit) dari offset angka manual menjadi penjangkaran berbasis kata/frasa pemicu agar setiap aksi UI di layar terjadi serentak dengan suara narasi dan caption, kemudian memverifikasi keempat komposisi (Desktop dan Mobile) melalui Seam 1 dan Seam 2 termasuk inspeksi visual snapshot PNG pada titik cue kunci.

**Blocked by:** 02 (Penyelarasan DP Pause Alignment & Helper Penjangkaran Kata)

**Status:** ready-for-agent

- [ ] Seluruh Cue Aksi Visual di Episode 01 dan Episode 02 menggunakan penjangkaran kata/frasa pemicu dan tercatat lengkap dalam manifes cue tanpa offset manual yang rapuh.
- [ ] Gerbang Seam 1 lulus (`PASS`) untuk Episode 01 dan Episode 02 tanpa drift melebihi ambang batas dan tanpa cue yang meluber keluar segmen.
- [ ] Pemeriksaan runtime dan layout HyperFrames (Seam 2) lulus untuk 4/4 komposisi (EP 01 Desktop, EP 01 Mobile, EP 02 Desktop, EP 02 Mobile).
- [ ] Snapshot PNG pada titik cue kunci setiap segmen (Desktop dan Mobile) telah diperiksa secara visual dan terkonfirmasi cocok antara tampilan UI, teks caption aktif, serta berada di dalam safe zone tanpa elemen terpotong atau menumpuk.
