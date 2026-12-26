# 01: Produksi VO Bahasa Indonesia & Word-Level Timings (EP 01–05)

**What to build:** Menghasilkan 5 track audio Voiceover (VO) Bahasa Indonesia baru yang natural dan 100% sinkron dengan fitur aplikasi terbaru (brand Aplikasi Apotek, Resep 1-klik tanpa bahan, Barang FEFO ED, Edit/Hapus konsep reverse, Pengeluaran + Rekap + Export Excel, Soft Delete + Pulihkan, tanpa Piutang/Hutang), lengkap dengan file subtitle SRT dan metadata timestamp per kalimat serta per kata (`WordBoundary`) agar seluruh animasi dan caption CapCut tersinkronisasi sampai milidetik.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Skrip VO EP 01–05 bebas dari istilah lama (*Apotek Ica*, *bahan potong stok racikan*, *tombol Reverse*, *arsip*, *kasbon/piutang/terhutang/DP*).
- [ ] Tersedia 5 file audio WAV PCM (`48 kHz` mono) untuk EP 01–05 yang terverifikasi durasinya via `ffprobe`.
- [ ] Tersedia 5 file SRT valid dan 1 file metadata timing terstruktur (per segmen + per kata) dengan timestamp monoton tanpa tumpang tindih.
- [ ] Generator VO bersifat deterministik dan bisa dijalankan ulang kapan saja saat skrip diperbarui.
