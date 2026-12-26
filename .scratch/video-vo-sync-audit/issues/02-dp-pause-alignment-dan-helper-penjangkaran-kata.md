# 02: Penyelarasan DP Pause Alignment (5 WAV) & Helper Penjangkaran Kata

**What to build:** Memperbaiki deteksi akhir suara bicara dan menerapkan Dynamic Programming Pause Alignment terhadap 5 rekaman WAV 48 kHz yang sudah ada agar seluruh metadata timing dan file caption SRT selaras dengan jeda suara nyata (dengan fallback lembah energi RMS bertanda `WARN` bila dua kalimat diucapkan tanpa jeda), sekaligus menambahkan antarmuka penjangkaran Cue Aksi Visual berbasis kata/frasa beserta perekam manifes cue di pustaka motion kit dan membersihkan konfigurasi cue Foley lama yang usang.

**Blocked by:** 01 (Gerbang Audit Visual-Audio & Verifikasi Drift VO)

**Status:** ready-for-agent

- [ ] Batas akhir suara bicara untuk seluruh 5 episode terdeteksi dari akhir sinyal bicara aktual, bukan jeda napas sebelum kalimat terakhir.
- [ ] Seluruh batas Segmen VO pada 5 episode diselaraskan memakai Dynamic Programming Pause Alignment sehingga drift batas segmen <= 150 ms dan drift akhir caption <= 200 ms.
- [ ] Setiap batas segmen yang memakai fallback lembah energi RMS tercatat secara eksplisit agar otomatis memunculkan `WARN` pada laporan audit.
- [ ] Seluruh frasa caption, kata, dan file SRT terdistribusi monotonik di dalam rentang segmen masing-masing tanpa overlap.
- [ ] Pustaka motion kit menyediakan antarmuka publik penjangkaran berbasis indeks segmen dan kata/frasa pemicu (dengan opsi lead-in tipis untuk antisipasi gerak kursor) yang otomatis merekam manifes Cue Aksi Visual untuk diverifikasi Seam 1.
- [ ] Konfigurasi cue Foley lama yang masih memuat istilah usang telah dibersihkan atau diselaraskan.
