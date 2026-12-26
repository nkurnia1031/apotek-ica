#!/usr/bin/env python3
"""
Deterministic 48kHz PCM WAV Normalizer + SRT & Word-Level Timings Builder
for Aplikasi Apotek Video v2 (EP 01 - EP 05).
Reads source WAVs (from --src-dir or assets/vo/), normalizes to 48kHz mono PCM,
detects speech envelope via ffmpeg, and outputs:
  - assets/vo/<ep>.wav (48kHz mono PCM)
  - assets/captions/<ep>.srt
  - assets/timings.json
  - scripts/timings-data.js
"""
import argparse
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VO_DIR = ROOT / "assets" / "vo"
CAP_DIR = ROOT / "assets" / "captions"
TIMINGS_JSON = ROOT / "assets" / "timings.json"
TIMINGS_JS = ROOT / "scripts" / "timings-data.js"

BANNED_PATTERNS = [
    r"apotek\s+ica",
    r"bahan\s+potong\s+stok",
    r"tombol\s+reverse",
    r"\barsip\b",
    r"\bkasbon\b",
    r"\bpiutang\b",
    r"\bterhutang\b",
    r"\bdp\b",
    r"hutang\s+supplier",
]

EPISODES = [
    {
        "id": "ep01-kasir-resep",
        "src_name": "ep01_kasir_resep.wav",
        "code": "EP 01 / 05",
        "title": "Kasir Terpadu: Katalog Foto & Keranjang Sticky",
        "segments": [
            "Di Aplikasi Apotek, katalog obat berfoto dan resep tampil satu layar tanpa pindah tab.",
            "Ketik nama obat atau resep di pencarian terpadu, lalu klik tambah pada Amlodipine.",
            "Tanggal expired langsung terpilih dari batch paling dekat sesuai aturan FEFO.",
            "Mau tambah resep? Cukup satu klik pada R Demam di bagian atas, langsung masuk tanpa memotong stok.",
            "Lihat shortcut keranjang di pojok kanan atas yang selalu menempel dengan angka item aktif.",
            "Klik shortcut keranjang untuk membuka laci keranjang, atur jumlah, harga, atau diskon langsung di sana.",
            "Pilih Cash atau Transfer, lalu tekan Simpan Transaksi untuk mencatat nota secara otomatis.",
            "Terakhir, klik Export Excel untuk mengunduh rekap penjualan harian yang rapi."
        ],
    },
    {
        "id": "ep02-edit-hapus-audit",
        "src_name": "ep02_edit_hapus_audit.wav",
        "code": "EP 02 / 05",
        "title": "Salah Input? Edit & Hapus Aman + Audit Log",
        "segments": [
            "Salah input transaksi di kasir? Tenang, datanya tetap aman dan bisa dilacak.",
            "Di tabel penjualan, cukup klik tombol Edit atau Hapus yang sudah familiar.",
            "Ketik alasan pembatalan singkat di kotak konfirmasi, lalu tekan simpan.",
            "Di balik layar, sistem memakai konsep reverse: nota lama dicoret bertanda BATAL dan tetap tersimpan.",
            "Stok obat yang sempat terpotong otomatis kembali utuh ke batch tanggal expired semula.",
            "Sekarang buka tab Audit untuk melihat seluruh jejak transaksi secara permanen.",
            "Nama kasir, jam kejadian, hingga alasan pembatalan semuanya tercatat rapi tanpa ada data yang hilang."
        ],
    },
    {
        "id": "ep03-stok-fefo-harga",
        "src_name": "ep03_stok_fefo_harga.wav",
        "code": "EP 03 / 05",
        "title": "Stok, Expired Date (FEFO) & Barang Masuk",
        "segments": [
            "Pantau stok dan tanggal expired obat kini jauh lebih rapi di tab Stok.",
            "Obat yang stoknya menipis atau mendekati kadaluarsa langsung ditandai jelas, tinggal klik filter Dekat ED.",
            "Barang baru datang dari distributor? Pindah ke sub-tab Barang Masuk.",
            "Isi nomor nota, nama supplier, jumlah, tanggal expired, dan harga beli, lalu simpan.",
            "Stok otomatis bertambah tepat pada batch tanggal expired yang sesuai.",
            "Ada penyesuaian harga jual? Klik Edit Harga pada AMLODIPINE 10MG HJ, lalu masukkan harga baru.",
            "Buka Riwayat Harga untuk melihat jejak perubahannya, sementara nota lama tetap mengunci harga lama."
        ],
    },
    {
        "id": "ep04-keluar-rekap-excel",
        "src_name": "ep04_keluar_rekap_excel.wav",
        "code": "EP 04 / 05",
        "title": "Pengeluaran, Rekap & Export Excel Rapi",
        "segments": [
            "Catat pengeluaran harian sampai tutup kas kini selesai dalam hitungan detik.",
            "Di tab Pengeluaran, pilih kategori yang sudah familiar: Investor, Belanja Uang Icha, Sales, Bensin, atau Makan.",
            "Ketik keterangan dan nominal pengeluaran, lalu tekan simpan.",
            "Sekarang pindah ke tab Laporan, lalu pilih tampilan Harian atau Bulanan.",
            "Lima ringkasan kas langsung terhitung otomatis: Cash, Transfer, Diskon, Pengeluaran, dan Sisa Bersih.",
            "Tinggal klik Export Excel untuk mengunduh laporan siap kirim dengan tiga sheet terformat rapi:",
            "Ringkasan Arus Kas, Detail Penjualan, dan Detail Pengeluaran."
        ],
    },
    {
        "id": "ep05-master-soft-delete",
        "src_name": "ep05_master_soft_delete.wav",
        "code": "EP 05 / 05",
        "title": "Kelola Master Data & Hapus Aman",
        "segments": [
            "Kelola master obat, daftar resep, hingga akun kasir dengan rapi tanpa merusak riwayat lama.",
            "Di tab Stok, klik tambah Obat untuk mendaftarkan barang baru kapan saja.",
            "Pindah ke sub-tab Resep untuk menambah atau mengubah nama dan harga resep dengan praktis.",
            "Perlu menghapus data yang tidak dipakai? Klik Hapus, sistem memakai soft delete agar nota lama tetap utuh.",
            "Ingin mengaktifkannya lagi? Cukup centang Tampilkan terhapus, lalu klik Pulihkan.",
            "Terakhir, buka menu Pengguna Aktif lalu klik Kelola untuk menambah atau menonaktifkan akun kasir."
        ],
    },
]


def check_banned_terms():
    for ep in EPISODES:
        full = " ".join(ep["segments"])
        for pat in BANNED_PATTERNS:
            if re.search(pat, full, re.IGNORECASE):
                raise ValueError(f"Banned term matched ({pat}) in {ep['id']}: {full}")


def format_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h = ms // 3600000
    ms %= 3600000
    m = ms // 60000
    ms %= 60000
    s = ms // 1000
    ms %= 1000
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def probe_audio(path: Path):
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration:stream=sample_rate,channels",
            "-of", "json",
            str(path),
        ],
        text=True,
    )
    info = json.loads(out)
    dur = float(info["format"]["duration"])
    sr = int(info["streams"][0]["sample_rate"])
    ch = int(info["streams"][0]["channels"])
    return dur, sr, ch


def detect_speech_bounds(path: Path, total_dur: float):
    """Detect leading/trailing silence so word timing hugs actual spoken audio."""
    proc = subprocess.run(
        ["ffmpeg", "-i", str(path), "-af", "silencedetect=noise=-38dB:d=0.18", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    stderr = proc.stderr
    start_speech = 0.08
    end_speech = max(0.5, total_dur - 0.12)
    m_first = re.search(r"silence_start:\s*([0-9.]+).*?silence_end:\s*([0-9.]+)", stderr, re.S)
    if m_first and float(m_first.group(1)) < 0.05:
        start_speech = min(0.5, float(m_first.group(2)))
    starts = [float(x) for x in re.findall(r"silence_start:\s*([0-9.]+)", stderr)]
    if starts and starts[-1] > total_dur * 0.85:
        end_speech = max(start_speech + 1.0, starts[-1])
    return round(start_speech, 3), round(end_speech, 3)


def word_weight(token: str) -> float:
    clean = re.sub(r"[^A-Za-z0-9]", "", token)
    base = max(1.6, len(clean) * 0.72)
    if token.endswith((".", "?", "!")):
        base += 2.6
    elif token.endswith((",", ":", ";")):
        base += 1.3
    return base


def group_caption_phrases(words, max_words=5):
    phrases = []
    cur = []
    for w in words:
        cur.append(w)
        ends_punct = bool(re.search(r"[.,?!:;]$", w["text"]))
        if len(cur) >= max_words or (ends_punct and len(cur) >= 2):
            phrases.append({
                "start": round(cur[0]["start"], 3),
                "end": round(cur[-1]["end"], 3),
                "text": " ".join(x["text"] for x in cur),
                "words": cur,
            })
            cur = []
    if cur:
        phrases.append({
            "start": round(cur[0]["start"], 3),
            "end": round(cur[-1]["end"], 3),
            "text": " ".join(x["text"] for x in cur),
            "words": cur,
        })
    return phrases


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--src-dir", type=Path, default=None, help="Optional directory containing raw generated WAVs")
    args = parser.parse_args()

    check_banned_terms()
    VO_DIR.mkdir(parents=True, exist_ok=True)
    CAP_DIR.mkdir(parents=True, exist_ok=True)

    all_data = {}
    for ep in EPISODES:
        ep_id = ep["id"]
        dst_wav = VO_DIR / f"{ep_id}.wav"
        src_wav = (args.src_dir / ep["src_name"]) if args.src_dir else dst_wav
        if not src_wav.exists():
            raise FileNotFoundError(f"Missing source WAV: {src_wav}")

        tmp_wav = VO_DIR / f".{ep_id}.tmp.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(src_wav),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
                str(tmp_wav),
            ],
            check=True,
        )
        tmp_wav.replace(dst_wav)

        audio_dur, sr, ch = probe_audio(dst_wav)
        speech_start, speech_end = detect_speech_bounds(dst_wav, audio_dur)
        span = max(1.0, speech_end - speech_start)

        # Build monotonic word-level timings weighted by syllable/punctuation length
        all_tokens = []
        seg_token_counts = []
        for seg in ep["segments"]:
            toks = seg.split()
            seg_token_counts.append(len(toks))
            all_tokens.extend(toks)

        weights = [word_weight(t) for t in all_tokens]
        total_w = sum(weights)
        t_cur = speech_start
        words = []
        for tok, w in zip(all_tokens, weights):
            dur = span * (w / total_w)
            w_start = round(t_cur, 3)
            w_end = round(t_cur + dur, 3)
            if w_end <= w_start:
                w_end = round(w_start + 0.05, 3)
            words.append({"text": tok, "start": w_start, "end": w_end})
            t_cur += dur

        # Enforce exact monotonic boundaries
        for i in range(1, len(words)):
            if words[i]["start"] < words[i - 1]["end"]:
                words[i]["start"] = words[i - 1]["end"]
            if words[i]["end"] <= words[i]["start"]:
                words[i]["end"] = round(words[i]["start"] + 0.05, 3)

        segments_out = []
        idx = 0
        for s_i, (seg_text, count) in enumerate(zip(ep["segments"], seg_token_counts)):
            seg_w = words[idx : idx + count]
            idx += count
            segments_out.append({
                "index": s_i,
                "text": seg_text,
                "start": seg_w[0]["start"],
                "end": seg_w[-1]["end"],
            })

        phrases = group_caption_phrases(words, max_words=5)
        srt_lines = []
        for p_i, ph in enumerate(phrases, 1):
            srt_lines.append(str(p_i))
            srt_lines.append(f"{format_srt_time(ph['start'])} --> {format_srt_time(ph['end'])}")
            srt_lines.append(ph["text"])
            srt_lines.append("")
        (CAP_DIR / f"{ep_id}.srt").write_text("\n".join(srt_lines), encoding="utf-8")

        comp_dur = round(audio_dur + 1.1, 1)
        print(f"[OK] {ep_id}: {audio_dur:.2f}s ({sr}Hz {ch}ch) -> comp={comp_dur:.1f}s | segs={len(segments_out)} | words={len(words)} | phrases={len(phrases)}")

        all_data[ep_id] = {
            "id": ep_id,
            "code": ep["code"],
            "title": ep["title"],
            "audioFile": f"../assets/vo/{ep_id}.wav",
            "srtFile": f"../assets/captions/{ep_id}.srt",
            "audioDuration": round(audio_dur, 3),
            "compositionDuration": comp_dur,
            "segments": segments_out,
            "phrases": phrases,
            "words": words,
        }

    TIMINGS_JSON.write_text(json.dumps(all_data, indent=2, ensure_ascii=False), encoding="utf-8")
    TIMINGS_JS.write_text(
        "// Auto-generated by scripts/build_timings.py\n"
        f"window.__VIDEO_TIMINGS__ = {json.dumps(all_data, ensure_ascii=False)};\n",
        encoding="utf-8",
    )
    print(f"Wrote {TIMINGS_JSON.relative_to(ROOT)} and {TIMINGS_JS.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
