# 05: Audit Penuh 10/10, Render Ulang EP 01 & Unggah ke Drive

**What to build:** Menjalankan verifikasi akhir pada seluruh 10/10 komposisi (EP 01 sampai EP 05, Desktop dan Mobile) melalui Seam 1 dan Seam 2, melaksanakan peninjauan kode dua sumbu (Standards dan Spec), lalu merender ulang penuh 30fps untuk Episode 01 (Desktop 1920x1080 dan Mobile 1080x1920) serta mengunggah kedua MP4 hasil perbaikan ke folder `video-tutorial` di Google Drive untuk peninjauan pengguna sebelum melanjutkan render Episode 02 sampai Episode 05.

**Blocked by:** 03 (Migrasi Cue Aksi Visual EP 01 & EP 02), 04 (Migrasi Cue Aksi Visual EP 03, EP 04 & EP 05)

**Status:** ready-for-agent

- [ ] Seam 1 (Audit Visual-Audio CLI) dan Seam 2 (pemeriksaan runtime & layout HyperFrames) lulus 10/10 komposisi tanpa error.
- [ ] Seluruh commit perubahan lolos peninjauan kode dua sumbu (Standards dan Spec) dan temuan yang ada telah diperbaiki.
- [ ] Episode 01 versi Desktop (1920x1080) dan Mobile (1080x1920) berhasil dirender ulang penuh pada 30fps (H.264 + AAC 48 kHz) tanpa lint error dan terverifikasi durasi serta stream-nya.
- [ ] Kedua file MP4 Episode 01 hasil perbaikan tersedia untuk ditinjau dan telah diunggah rapi ke folder `video-tutorial` di Google Drive.
