# Penyelarasan Audio-Visual Berbasis Jeda Nyata dan Penjangkaran Kata untuk Video Tutorial

Seluruh 5 episode video tutorial (10 komposisi Desktop dan Mobile) di `apps/video` diselaraskan menggunakan Dynamic Programming Pause Alignment terhadap rekaman WAV 48 kHz yang sudah ada, dengan seluruh Cue Aksi Visual dijangkarkan ke kata/frasa pemicu di `timings.json` alih-alih angka offset manual. Pendekatan ini menghilangkan drift sinkronisasi akhir sebesar 2 hingga 4,4 detik akibat estimasi panjang karakter serta menjamin Triad Sinkronisasi (VO, caption, dan aksi visual) dapat diverifikasi secara deterministik lewat skrip audit otomatis, `hyperframes check`, dan inspeksi snapshot PNG per segmen.

## Considered Options

- **Regenerasi VO per segmen dengan stitching jeda tetap**: Ditolak untuk tahap ini agar 5 rekaman WAV yang sudah ada tidak perlu di-generate ulang sekaligus; tetap menjadi opsi resmi hanya jika ada VO baru yang direkam atau di-generate ulang di masa depan.
- **Forced-alignment berbasis model ASR lokal (Whisper/Vosk)**: Ditolak sebagai ketergantungan wajib karena tidak tersedia di environment kerja lokal dan menambah beban dependensi, sementara 5 file WAV yang ada sudah memiliki jeda hening antar-kalimat yang jelas.

## Consequences

- Batas segmen yang tidak memiliki jeda hening antar-kalimat (diucapkan menyambung) akan jatuh ke titik lembah energi RMS terendah dan wajib memunculkan penanda `WARN` pada laporan audit untuk verifikasi manual lewat snapshot visual.
- Setiap penambahan atau revisi animasi di `ep01.js` sampai `ep05.js` wajib menggunakan helper penjangkaran kata/frasa agar kontrak Triad Sinkronisasi tetap terlindungi oleh gerbang audit otomatis.
