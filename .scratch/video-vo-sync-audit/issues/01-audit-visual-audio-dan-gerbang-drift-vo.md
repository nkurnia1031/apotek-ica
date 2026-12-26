# 01: Gerbang Audit Visual-Audio & Verifikasi Drift VO (Seam 1)

**What to build:** Memperluas perintah audit CLI (Seam 1) sehingga dalam satu eksekusi dapat mendeteksi secara objektif ketidaksesuaian Triad Sinkronisasi (VO-Caption-Aksi) di seluruh 5 episode (10 komposisi Desktop dan Mobile), memverifikasi batas drift audio nyata terhadap metadata timing dan caption, memeriksa validitas manifes Cue Aksi Visual, serta melaporkan peringatan untuk batas segmen yang memakai fallback lembah energi RMS.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Audit mengukur akhir suara bicara aktual dari sinyal audio WAV 48 kHz dan gagal (`FAIL`) apabila drift akhir caption terhadap akhir suara asli melebihi 200 ms.
- [ ] Audit memverifikasi setiap batas antar Segmen VO terhadap jeda hening/onset aktual pada audio WAV dan gagal (`FAIL`) apabila drift melebihi 150 ms.
- [ ] Audit memverifikasi ketiadaan overlap antar segmen dan antar frasa caption serta memastikan seluruh kontrak dasar komposisi tetap terpenuhi.
- [ ] Audit membaca dan memvalidasi manifes Cue Aksi Visual tiap episode (kata pemicu valid di dalam segmennya, waktu cue berada di rentang segmen dengan toleransi lead-in kursor, dan tidak melewati durasi audio).
- [ ] Audit mencetak penanda `WARN` yang jelas untuk setiap batas segmen yang menggunakan fallback lembah energi RMS.
- [ ] Saat dijalankan pada kondisi sebelum perbaikan, perintah audit terbukti gagal (`FAIL`) secara akurat dengan melaporkan drift 2 hingga 4,4 detik pada kelima episode.
