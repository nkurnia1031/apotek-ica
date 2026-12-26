# Spec: Audit Visual-Audio & Sinkronisasi VO (EP 01 sampai EP 05)

**Triage Label:** `ready-for-agent`  
**Status:** Siap dipecah menjadi tiket (`/to-tickets`)

## Problem Statement

Seluruh 5 episode video tutorial Aplikasi Apotek (10 komposisi Desktop dan Mobile) saat ini lulus pemeriksaan kontrak statis, tetapi seluruhnya mengalami **Drift Sinkronisasi** antara 2,03 detik hingga 4,42 detik sebelum narasi berakhir. Penyebabnya ada tiga: deteksi batas akhir suara keliru memotong pada jeda napas sebelum kalimat terakhir, waktu segmen dan kata hanya diestimasi dari panjang karakter alih-alih jeda suara nyata, dan seluruh **Cue Aksi Visual** dijadwalkan memakai angka offset manual terhadap segmen yang sudah terkompres. Akibatnya, di paruh akhir video, caption dan aksi UI berjalan jauh mendahului suara narasi, sementara skrip audit yang ada tidak mampu mendeteksi ketidaksesuaian **Triad Sinkronisasi (VO-Caption-Aksi)** maupun cacat tampilan visual.

## Solution

Memperbaiki pipeline penyelarasan audio agar batas setiap **Segmen VO** dipetakan langsung ke jeda hening nyata pada 5 rekaman WAV 48 kHz yang sudah ada menggunakan Dynamic Programming Pause Alignment (dengan fallback lembah energi RMS terendah bertanda `WARN`), memigrasikan seluruh **Cue Aksi Visual** pada EP 01 hingga EP 05 dari offset angka manual menjadi penjangkaran berbasis kata atau frasa pemicu, serta membangun **Audit Visual-Audio** dua tingkat yang memverifikasi sinkronisasi audio-timeline secara deterministik sekaligus memeriksa hasil render runtime dan snapshot PNG pada titik cue kunci di Desktop maupun Mobile. Setelah seluruh 10 komposisi lolos audit, Episode 01 (Desktop dan Mobile) dirender ulang dan diunggah ke folder `video-tutorial` untuk peninjauan sebelum melanjutkan render Episode 02 sampai Episode 05.

## User Stories

1. Sebagai pemilik Apotek Ica yang menonton video tutorial, saya ingin suara narasi, teks caption, dan aksi UI di layar bergerak serentak pada detik yang sama, sehingga saya bisa langsung paham langkah yang dijelaskan tanpa bingung oleh visual yang terlalu cepat atau terlambat.
2. Sebagai pemilik Apotek Ica yang menonton di layar ponsel (Mobile 9:16) maupun komputer (Desktop 16:9), saya ingin setiap tombol, laci keranjang, modal, dan highlight benar-benar muncul tepat saat kata pemicunya diucapkan, sehingga kedua versi video terasa sama rapinya.
3. Sebagai pengelola konten video tutorial, saya ingin batas akhir **Segmen VO** selalu mengikuti akhir suara bicara nyata pada file WAV dan tidak terpotong oleh jeda napas sebelum kalimat terakhir, sehingga tidak ada lagi **Drift Sinkronisasi** 2 hingga 4 detik di akhir video.
4. Sebagai pengelola konten video tutorial, saya ingin seluruh 5 rekaman WAV 48 kHz yang sudah ada tetap dipertahankan tanpa perlu merekam atau meng-generate ulang narasi, sehingga karakter suara tetap konsisten dan pengerjaan lebih efisien.
5. Sebagai pengembang komposisi video, saya ingin menjangkarkan setiap **Cue Aksi Visual** ke kata atau frasa pemicu di dalam segmennya (dengan opsi lead-in tipis untuk antisipasi gerak kursor), sehingga perubahan durasi atau penyesuaian timing tidak pernah mematahkan sinkronisasi animasi.
6. Sebagai pengembang komposisi video, saya ingin sistem secara otomatis menandai peringatan (`WARN`) apabila ada dua kalimat yang diucapkan menyambung tanpa jeda hening jelas dan harus dipisah lewat lembah energi RMS terendah, sehingga saya tahu titik mana yang wajib dicek ekstra pada snapshot visual.
7. Sebagai peninjau kualitas (QA), saya ingin satu perintah **Audit Visual-Audio** yang langsung gagal (`FAIL`) apabila ada batas **Segmen VO** meleset lebih dari 150 ms dari jeda/onset nyata, atau akhir caption meleset lebih dari 200 ms dari akhir suara bicara asli, sehingga regresi sinkronisasi tidak pernah lolos diam-diam.
8. Sebagai peninjau kualitas (QA), saya ingin audit otomatis juga langsung gagal apabila ada **Cue Aksi Visual** yang merujuk kata pemicu tidak valid, meluber keluar batas segmennya, melewati durasi audio, atau menyebabkan overlap antar caption, sehingga seluruh **Triad Sinkronisasi** terjaga.
9. Sebagai peninjau kualitas (QA), saya ingin audit visual menjalankan pemeriksaan runtime dan layout pada seluruh 10 komposisi serta menghasilkan snapshot PNG pada titik cue kunci di Desktop dan Mobile, sehingga saya bisa memverifikasi secara nyata bahwa tampilan layar cocok dengan caption yang tampil pada detik tersebut.
10. Sebagai pemilik Apotek Ica, saya ingin Episode 01 (Desktop dan Mobile) yang sudah lulus audit 10/10 dirender ulang terlebih dahulu dan tersedia di folder `video-tutorial`, sehingga saya bisa mengecek hasilnya dulu sebelum Episode 02 sampai Episode 05 ikut dirender.

## Implementation Decisions

- **Perbaikan Deteksi Batas Bicara & DP Pause Alignment**: Modul pembangun timing diperbaiki agar akhir suara bicara dideteksi dari energi sinyal audio aktual (bukan mengambil jeda hening terakhir di atas 85% durasi), lalu batas antar **Segmen VO** diselaraskan menggunakan Dynamic Programming Pause Alignment terhadap daftar jeda hening nyata dari analisis audio. Jika suatu batas segmen tidak memiliki jeda hening yang cukup panjang, algoritma memilih titik lembah energi RMS terendah di sekitar jendela proporsionalnya dan mencatat status fallback tersebut agar muncul sebagai `WARN` saat audit.
- **Distribusi Kata dan Caption di Dalam Segmen**: Setelah batas mulai dan selesai setiap **Segmen VO** terkunci pada jeda nyata, waktu per kata dan pengelompokan frasa caption (serta file SRT) didistribusikan secara monotonik di dalam rentang segmen masing-masing tanpa overlap dan tanpa melampaui akhir suara bicara asli.
- **Penjangkaran Cue Aksi Visual Berbasis Kata Pemicu**: Pustaka motion kit menyediakan antarmuka publik untuk menyelesaikan timestamp dari pasangan indeks segmen dan kata/frasa pemicu (plus parameter opsional lead-in tipis, misalnya -0,10 detik khusus untuk antisipasi gerak kursor) sekaligus mendaftarkan setiap cue yang dipakai ke dalam manifes cue episode. Seluruh 5 skrip episode dimigrasi dari offset angka manual ke antarmuka penjangkaran kata ini.
- **Perluasan Gerbang Audit Visual-Audio**: Skrip audit ditingkatkan agar selain memeriksa kontrak statis (10 komposisi, WAV 48 kHz mono, SRT valid, bebas pola JS terlarang, bebas istilah lama, bebas em dash), juga memverifikasi seluruh metrik sinkronisasi: drift batas segmen `<= 150 ms`, drift akhir suara vs akhir caption `<= 200 ms`, validitas manifes **Cue Aksi Visual** (kata pemicu ada di segmennya, waktu cue berada di dalam rentang segmen dengan toleransi lead-in kursor, tidak melewati durasi audio), serta laporan `WARN` untuk batas fallback RMS.
- **Inspeksi Visual & Snapshot Keyframe**: Gerbang audit visual menjalankan pemeriksaan lint, runtime, dan layout HyperFrames untuk 10/10 komposisi serta menangkap snapshot PNG pada titik **Cue Aksi Visual** kunci untuk setiap segmen di viewport Desktop (1920x1080) dan Mobile (1080x1920) guna memastikan tampilan UI dan caption selaras serta bebas cacat tata letak.
- **Strategi Render Bertahap**: Setelah seluruh 5 episode (10 komposisi) lolos kedua gerbang audit, hanya Episode 01 (Desktop dan Mobile) yang dirender ulang penuh 30fps dan diunggah ke folder `video-tutorial` Google Drive untuk peninjauan pengguna sebelum melanjutkan render Episode 02 sampai Episode 05.
- **Keputusan Arsitektur**: Strategi alignment berbasis jeda nyata, penjangkaran kata, dan fallback RMS telah dicatat sebagai ADR 0001 di repositori dan seluruh istilah domain telah diselaraskan dengan kamus domain proyek.

## Testing Decisions

- **Prinsip Pengujian**: Pengujian hanya memverifikasi perilaku eksternal melalui antarmuka publik (file WAV asli, metadata timing, SRT, manifes cue, keluaran CLI audit, hasil pemeriksaan runtime HyperFrames, dan frame PNG hasil render), tanpa menguji fungsi pembantu privat atau detail implementasi internal. Nilai acuan diambil dari sinyal audio WAV aktual dan definisi kontrak, bukan dihitung ulang dengan rumus yang sama.
- **Seam 1 (Utama): Gerbang Audit Audio-Timeline & Manifes Cue (CLI Audit)**:
  - Menguji satu perintah audit terhadap seluruh 5 episode (10 komposisi) untuk memverifikasi: drift batas **Segmen VO** `<= 150 ms`, drift akhir suara vs akhir caption `<= 200 ms`, ketiadaan overlap caption, validitas setiap **Cue Aksi Visual** terhadap kata pemicu dan batas segmennya, serta pelaporan `WARN` bila terjadi fallback lembah RMS.
  - Skenario red-green: saat pertama kali dijalankan pada kondisi sebelum perbaikan, Seam 1 wajib gagal (`FAIL`) karena mendeteksi drift +2,03 hingga +4,42 detik dan cue yang tidak terjangkar ke kata pemicu; setelah perbaikan selesai, Seam 1 wajib hijau (`PASS`) untuk 10/10 komposisi.
- **Seam 2 (Visual & Runtime): Gerbang Pemeriksaan HyperFrames + Inspeksi Snapshot PNG per Cue**:
  - Menjalankan pemeriksaan runtime dan layout HyperFrames untuk 10/10 komposisi serta menghasilkan snapshot PNG pada titik **Cue Aksi Visual** kunci setiap segmen (Desktop 1920x1080 dan Mobile 1080x1920).
  - Memverifikasi secara visual bahwa tampilan UI pada frame di detik `t` benar-benar cocok dengan teks caption yang sedang aktif, caption berada di dalam safe zone, dan tidak ada elemen yang terpotong atau menumpuk.
- **Prior Art**: Menggunakan dan memperluas skrip audit video v2 yang sudah ada di proyek serta memanfaatkan perintah bawaan CLI HyperFrames untuk pemeriksaan runtime, layout, dan snapshot.

## Out of Scope

- Merekam ulang atau meng-generate ulang file audio VO (WAV/MP3) untuk Episode 01 sampai Episode 05 (kecuali jika di kemudian hari ditemukan segmen yang tidak dapat diselaraskan secara layak dan disetujui terpisah).
- Memasang model ASR lokal berat (seperti Whisper atau Vosk) sebagai dependensi wajib repositori.
- Merender ulang MP4 untuk Episode 02 sampai Episode 05 sebelum pengguna meninjau hasil render ulang Episode 01.
- Mengubah alur fitur aplikasi web kasir atau menambahkan efek suara Foley baru.

## Further Notes

- Jika ada file konfigurasi cue lama yang tidak terhubung ke komposisi aktif (seperti catatan cue Foley lama yang masih menyebut istilah usang), file tersebut dibersihkan atau diselaraskan agar tidak menimbulkan kebingungan saat audit.
- Seluruh dokumen dan teks UI/caption tetap mematuhi aturan gaya proyek (tanpa em dash, tanpa istilah lama yang dilarang, dan bebas pola animasi non-deterministik).
