#!/usr/bin/env python3
"""
Deterministic Indonesian VO + WordBoundary Timing Generator for Aplikasi Apotek Video v2.
Uses edge-tts (id-ID-GadisNeural) -> 48kHz mono PCM WAV + SRT + timings.json + timings-data.js.
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path
import edge_tts

VOICE = "id-ID-GadisNeural"
RATE = "+7%"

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
        "code": "EP 01 / 05",
        "title": "Kasir Cepat: Barang & Resep 1-Klik",
        "segments": [
            "Di Aplikasi Apotek, transaksi kasir cukup beberapa klik saja.",
            "Ketik nama obat di kotak cari, misalnya Amlodipine, lalu tekan tambah.",
            "Tanggal expired otomatis dipilih dari batch paling dekat sesuai aturan FEFO.",
            "Mau jual resep? Pindah ke tab Resep, lalu cukup satu klik pada R Demam.",
            "Langsung masuk keranjang, tanpa ketik ulang dan tanpa memotong stok obat.",
            "Perlu resep baru? Buka Resep Lain, lalu centang simpan ke daftar resep biar besok tinggal klik.",
            "Pilih Cash atau Transfer, tambahkan diskon bila perlu, lalu tekan Simpan Transaksi.",
            "Terakhir, klik Export Excel untuk langsung mengunduh rekap penjualan harian yang rapi."
        ],
    },
    {
        "id": "ep02-edit-hapus-audit",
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
        "code": "EP 03 / 05",
        "title": "Stok, Expired Date (FEFO) & Barang Masuk",
        "segments": [
            "Pantau stok dan tanggal expired obat kini jauh lebih rapi di tab Stok.",
            "Obat yang stoknya menipis atau mendekati kadaluarsa langsung ditandai jelas, tinggal klik filter Dekat ED.",
            "Barang baru datang dari distributor? Pindah ke sub-tab Barang Masuk.",
            "Isi nomor nota, nama supplier, jumlah, tanggal expired, dan harga beli, lalu simpan.",
            "Stok otomatis bertambah tepat pada batch tanggal expired yang sesuai.",
            "Ada penyesuaian harga jual? Klik Edit Harga pada Amlodipine 10 miligram HJ, lalu masukkan harga baru.",
            "Buka Riwayat Harga untuk melihat jejak perubahannya, sementara nota lama tetap mengunci harga lama."
        ],
    },
    {
        "id": "ep04-keluar-rekap-excel",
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
        "code": "EP 05 / 05",
        "title": "Kelola Master Data & Hapus Aman",
        "segments": [
            "Kelola master obat, daftar resep, hingga akun kasir dengan rapi tanpa merusak riwayat lama.",
            "Di tab Stok, klik tambah Obat untuk mendaftarkan barang baru kapan saja.",
            "Pindah ke sub-tab Resep untuk menambah atau mengubah nama dan harga resep dengan praktis.",
            "Perlu menghapus data yang tidak dipakai? Klik Hapus — sistem memakai soft delete agar nota lama tetap utuh.",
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


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def group_caption_phrases(words, max_words=5):
    """Group WordBoundary tokens into crisp 3-5 word CapCut caption phrases."""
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


async def generate_episode(ep):
    ep_id = ep["id"]
    VO_DIR.mkdir(parents=True, exist_ok=True)
    CAP_DIR.mkdir(parents=True, exist_ok=True)

    full_text = " ".join(ep["segments"])
    communicate = edge_tts.Communicate(
        full_text,
        voice=VOICE,
        rate=RATE,
        boundary="WordBoundary",
    )

    with tempfile.TemporaryDirectory() as tmpdir:
        mp3_path = Path(tmpdir) / f"{ep_id}.mp3"
        words = []
        with open(mp3_path, "wb") as f:
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    f.write(chunk["data"])
                elif chunk["type"] == "WordBoundary":
                    start = chunk["offset"] / 10_000_000.0
                    dur = chunk["duration"] / 10_000_000.0
                    end = start + dur
                    words.append({
                        "text": chunk["text"],
                        "start": round(start, 3),
                        "end": round(end, 3),
                    })

        wav_path = VO_DIR / f"{ep_id}.wav"
        subprocess.run(
            [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(mp3_path),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
                str(wav_path),
            ],
            check=True,
        )

    audio_dur = round(probe_duration(wav_path), 3)

    # Ensure strictly monotonic non-overlapping word timings
    for i in range(1, len(words)):
        if words[i]["start"] < words[i - 1]["end"]:
            words[i]["start"] = words[i - 1]["end"]
        if words[i]["end"] <= words[i]["start"]:
            words[i]["end"] = round(words[i]["start"] + 0.06, 3)

    # Map segments to approximate word spans sequentially
    segments_out = []
    word_idx = 0
    for s_idx, seg_text in enumerate(ep["segments"]):
        seg_tokens = re.findall(r"[A-Za-z0-9À-ÿ]+", seg_text)
        n = max(1, len(seg_tokens))
        start_i = min(word_idx, max(0, len(words) - 1))
        end_i = min(len(words) - 1, start_i + n - 1) if s_idx < len(ep["segments"]) - 1 else len(words) - 1
        seg_words = words[start_i : end_i + 1] if words else []
        word_idx = end_i + 1
        s_start = seg_words[0]["start"] if seg_words else 0.0
        s_end = seg_words[-1]["end"] if seg_words else audio_dur
        segments_out.append({
            "index": s_idx,
            "text": seg_text,
            "start": round(s_start, 3),
            "end": round(s_end, 3),
        })

    phrases = group_caption_phrases(words, max_words=5)

    # Write SRT from phrases
    srt_lines = []
    for idx, ph in enumerate(phrases, 1):
        srt_lines.append(str(idx))
        srt_lines.append(f"{format_srt_time(ph['start'])} --> {format_srt_time(ph['end'])}")
        srt_lines.append(ph["text"])
        srt_lines.append("")
    srt_path = CAP_DIR / f"{ep_id}.srt"
    srt_path.write_text("\n".join(srt_lines), encoding="utf-8")

    # Recommended composition duration >= audio_dur + 1.0s (rounded to 0.1s)
    comp_dur = round(audio_dur + 1.1, 1)

    print(f"  [OK] {ep_id}: wav={audio_dur:.2f}s (comp={comp_dur:.1f}s), words={len(words)}, phrases={len(phrases)}")
    return {
        "id": ep_id,
        "code": ep["code"],
        "title": ep["title"],
        "voice": VOICE,
        "rate": RATE,
        "audioFile": f"../assets/vo/{ep_id}.wav",
        "srtFile": f"../assets/captions/{ep_id}.srt",
        "audioDuration": audio_dur,
        "compositionDuration": comp_dur,
        "segments": segments_out,
        "phrases": phrases,
        "words": words,
    }


async def main():
    check_banned_terms()
    print(f"Generating 5 Indonesian VO tracks ({VOICE}, rate={RATE})...")
    all_data = {}
    for ep in EPISODES:
        all_data[ep["id"]] = await generate_episode(ep)

    TIMINGS_JSON.write_text(json.dumps(all_data, indent=2, ensure_ascii=False), encoding="utf-8")
    TIMINGS_JS.write_text(
        "// Auto-generated by scripts/generate_vo.py — do not edit manually\n"
        f"window.__VIDEO_TIMINGS__ = {json.dumps(all_data, ensure_ascii=False)};\n",
        encoding="utf-8",
    )
    print(f"Wrote {TIMINGS_JSON.relative_to(ROOT)} and {TIMINGS_JS.relative_to(ROOT)}")


if __name__ == "__main__":
    asyncio.run(main())
