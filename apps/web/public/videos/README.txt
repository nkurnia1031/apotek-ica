File MP4 hasil render tidak disimpan di dalam git agar ukuran repo & bundle deploy web tetap ringan.

Seluruh 5 episode video tutorial (EP 01 - EP 05) dirender otomatis oleh GitHub Actions workflow `.github/workflows/render-videos.yml` dan dipublikasikan ke GitHub Release `videos-latest`:
  https://github.com/nkurnia1031/apotek-ica/releases/tag/videos-latest

Aplikasi web (`TutorialView.vue`) memuat video langsung dari URL GitHub Release tersebut (bisa di-override lewat `VITE_VIDEO_BASE_URL` untuk preview lokal).
