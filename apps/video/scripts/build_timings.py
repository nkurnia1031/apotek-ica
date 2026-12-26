#!/usr/bin/env python3
"""
Deterministic 48kHz PCM WAV Normalizer + DP Pause-Aligned SRT & Word-Level Timings Builder
for Aplikasi Apotek Video v2 (EP 01 - EP 05).
Reads source WAVs (from --src-dir or assets/vo/), normalizes to 48kHz mono PCM,
detects actual speech bounds via RMS energy, aligns segment boundaries via Dynamic Programming
to real silence pauses (with RMS energy valley fallback marked as 'rms_valley_fallback'), and outputs:
  - assets/vo/<ep>.wav (48kHz mono PCM)
  - assets/captions/<ep>.srt
  - assets/timings.json
  - scripts/timings-data.js
"""
from __future__ import annotations

import argparse
import json
import math
import re
import struct
import subprocess
import wave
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
            "Terakhir, klik Export Excel untuk mengunduh rekap penjualan harian yang rapi.",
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
            "Nama kasir, jam kejadian, hingga alasan pembatalan semuanya tercatat rapi tanpa ada data yang hilang.",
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
            "Buka Riwayat Harga untuk melihat jejak perubahannya, sementara nota lama tetap mengunci harga lama.",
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
            "Ringkasan Arus Kas, Detail Penjualan, dan Detail Pengeluaran.",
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
            "Terakhir, buka menu Pengguna Aktif lalu klik Kelola untuk menambah atau menonaktifkan akun kasir.",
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


def compute_rms_envelope(path: Path, win_ms: int = 20) -> tuple[float, list[tuple[float, float]]]:
    """Compute (total_duration, [(time_sec, db), ...]) from 16-bit mono PCM WAV."""
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    dur = n / float(sr) if sr else 0.0
    if not n:
        return 0.0, []
    samples = struct.unpack(f"<{n}h", raw)
    step = max(1, int(sr * win_ms / 1000))
    env = []
    for i in range(0, n, step):
        chunk = samples[i : i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk)) / 32768.0
        db = 20.0 * math.log10(rms + 1e-12)
        env.append((i / float(sr), db))
    return dur, env


def detect_speech_bounds(path: Path, total_dur: float, thresh_db: float = -38.0) -> tuple[float, float, list[tuple[float, float]]]:
    """Detect actual leading and trailing speech bounds from 20ms RMS energy envelope."""
    _, env = compute_rms_envelope(path, win_ms=20)
    first_t = None
    last_t = None
    for t, db in env:
        if db > thresh_db:
            if first_t is None:
                first_t = t
            last_t = min(total_dur, t + 0.02)
    start_speech = first_t if first_t is not None else 0.0
    end_speech = last_t if last_t is not None else total_dur
    return round(start_speech, 3), round(end_speech, 3), env


def detect_internal_pauses(path: Path, speech_start: float, speech_end: float) -> list[tuple[float, float, float]]:
    """Detect candidate internal silence pauses via ffmpeg silencedetect (primary + secondary pass)."""
    raw_pauses: list[tuple[float, float, float]] = []
    for noise_db, min_d in [("-35dB", "0.14"), ("-32dB", "0.10")]:
        proc = subprocess.run(
            ["ffmpeg", "-i", str(path), "-af", f"silencedetect=noise={noise_db}:d={min_d}", "-f", "null", "-"],
            capture_output=True,
            text=True,
        )
        for a, b, d in re.findall(
            r"silence_start:\s*([0-9.]+).*?silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)",
            proc.stderr,
            flags=re.S,
        ):
            pa, pb, pd = float(a), float(b), float(d)
            if pa > speech_start + 0.45 and pb < speech_end - 0.35:
                raw_pauses.append((pa, pb, pd))

    # Deduplicate overlapping pauses (prefer longer / cleaner -35dB detection)
    raw_pauses.sort(key=lambda x: (x[0], -x[2]))
    merged: list[tuple[float, float, float]] = []
    for pa, pb, pd in raw_pauses:
        if merged and abs(((pa + pb) / 2.0) - ((merged[-1][0] + merged[-1][1]) / 2.0)) < 0.18:
            if pd > merged[-1][2]:
                merged[-1] = (pa, pb, pd)
        else:
            merged.append((pa, pb, pd))
    return merged


def word_weight(token: str) -> float:
    clean = re.sub(r"[^A-Za-z0-9]", "", token)
    base = max(1.6, len(clean) * 0.72)
    if token.endswith((".", "?", "!")):
        base += 2.6
    elif token.endswith((",", ":", ";")):
        base += 1.3
    return base


def find_rms_valley(env: list[tuple[float, float]], center: float, half_win: float = 1.2, lo: float = 0.0, hi: float = 999.0) -> float:
    """Find lowest-energy RMS valley inside [max(lo, center-half_win), min(hi, center+half_win)]."""
    w_lo = max(lo, center - half_win)
    w_hi = min(hi, center + half_win)
    best_t = max(lo, min(hi, center))
    best_score = 1e9
    for t, db in env:
        if w_lo <= t <= w_hi:
            # Prefer genuinely quiet valleys close to expected center
            score = db + abs(t - center) * 4.0
            if score < best_score:
                best_score = score
                best_t = t
    return round(best_t, 3)


def align_segments_dp(
    seg_texts: list[str],
    speech_start: float,
    speech_end: float,
    pauses: list[tuple[float, float, float]],
    env: list[tuple[float, float]],
) -> tuple[list[tuple[float, float]], list[dict]]:
    """
    Dynamic Programming Pause Alignment:
    Maps the K-1 internal boundaries of K segments onto strictly increasing real pauses,
    minimizing |pause_mid - expected_time| - pause_duration_bonus.
    If no pause exists within +-3.2s of an expected boundary, falls back to lowest RMS energy valley
    and marks method='rms_valley_fallback'.
    """
    k = len(seg_texts)
    if k <= 1:
        return [(speech_start, speech_end)], []

    seg_weights = [sum(word_weight(t) for t in s.split()) for s in seg_texts]
    total_w = sum(seg_weights)
    span = max(1.0, speech_end - speech_start)

    expected = []
    cum = 0.0
    for w in seg_weights[:-1]:
        cum += w
        expected.append(speech_start + span * (cum / total_w))

    # Build candidate list per boundary i in 0..k-2:
    # Each candidate: (prev_end, next_start, mid, method, pause_dur, cost)
    candidates_per_b: list[list[tuple[float, float, float, str, float, float]]] = []
    for i, exp_t in enumerate(expected):
        cands = []
        for pa, pb, pd in pauses:
            mid = (pa + pb) / 2.0
            dist = abs(mid - exp_t)
            if dist <= 3.2:
                # Strong preference for longer sentence pauses (>= 0.28s) close to expected position
                bonus = min(1.1, pd * 2.2)
                cost = dist - bonus
                cands.append((round(pa, 3), round(pb, 3), round(mid, 3), "pause", round(pd, 3), cost))
        # Always include an RMS valley fallback option with high penalty so DP only uses it if no pause fits
        vt = find_rms_valley(env, exp_t, half_win=1.2, lo=speech_start + 0.8, hi=speech_end - 0.8)
        cands.append((vt, round(vt + 0.02, 3), vt, "rms_valley_fallback", 0.02, 5.5))
        candidates_per_b.append(cands)

    # DP over boundaries 0..k-2
    num_b = k - 1
    dp = [[(1e9, -1) for _ in candidates_per_b[i]] for i in range(num_b)]
    for j, c in enumerate(candidates_per_b[0]):
        if c[0] - speech_start >= 1.2:
            dp[0][j] = (c[5], -1)

    for i in range(1, num_b):
        for j, c_cur in enumerate(candidates_per_b[i]):
            best = (1e9, -1)
            for p_idx, c_prev in enumerate(candidates_per_b[i - 1]):
                prev_cost = dp[i - 1][p_idx][0]
                if prev_cost >= 1e8:
                    continue
                seg_dur = c_cur[0] - c_prev[1]
                if seg_dur < 1.2:
                    continue
                # Slight duration-ratio regularizer so segments stay proportional
                exp_seg_dur = span * (seg_weights[i] / total_w)
                dur_pen = abs(seg_dur - exp_seg_dur) * 0.25
                cand_cost = prev_cost + c_cur[5] + dur_pen
                if cand_cost < best[0]:
                    best = (cand_cost, p_idx)
            dp[i][j] = best

    # Pick best final boundary ensuring last segment >= 1.0s
    best_last_cost = 1e9
    best_last_idx = 0
    for j, c_last in enumerate(candidates_per_b[num_b - 1]):
        if speech_end - c_last[1] < 1.0:
            continue
        if dp[num_b - 1][j][0] < best_last_cost:
            best_last_cost = dp[num_b - 1][j][0]
            best_last_idx = j

    chosen = [None] * num_b
    cur_idx = best_last_idx
    for i in range(num_b - 1, -1, -1):
        chosen[i] = candidates_per_b[i][cur_idx]
        cur_idx = dp[i][cur_idx][1]
        if cur_idx < 0 and i > 0:
            cur_idx = 0

    seg_bounds: list[tuple[float, float]] = []
    alignment_meta: list[dict] = []
    cur_start = speech_start
    for i, c in enumerate(chosen):
        prev_end, next_start, mid, method, pd, _ = c
        seg_bounds.append((round(cur_start, 3), round(prev_end, 3)))
        alignment_meta.append({
            "boundaryIndex": i,
            "prevEnd": round(prev_end, 3),
            "nextStart": round(next_start, 3),
            "pauseDuration": round(pd, 3),
            "expectedTime": round(expected[i], 3),
            "method": method,
            "offsetFromExpectedMs": round((mid - expected[i]) * 1000.0, 1),
        })
        cur_start = next_start
    seg_bounds.append((round(cur_start, 3), round(speech_end, 3)))
    return seg_bounds, alignment_meta


def group_caption_phrases_for_segment(seg_words: list[dict], max_words: int = 5) -> list[dict]:
    phrases = []
    cur = []
    for w in seg_words:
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
        speech_start, speech_end, env = detect_speech_bounds(dst_wav, audio_dur)
        pauses = detect_internal_pauses(dst_wav, speech_start, speech_end)
        seg_bounds, alignment_meta = align_segments_dp(ep["segments"], speech_start, speech_end, pauses, env)

        words = []
        segments_out = []
        phrases = []
        for s_i, (seg_text, (s_start, s_end)) in enumerate(zip(ep["segments"], seg_bounds)):
            toks = seg_text.split()
            weights = [word_weight(t) for t in toks]
            total_w = sum(weights)
            seg_span = max(0.3, s_end - s_start)
            t_cur = s_start
            seg_words = []
            for idx_w, (tok, w) in enumerate(zip(toks, weights)):
                dur = seg_span * (w / total_w)
                w_start = round(t_cur, 3)
                w_end = round(s_end if idx_w == len(toks) - 1 else (t_cur + dur), 3)
                if w_end <= w_start:
                    w_end = round(w_start + 0.04, 3)
                seg_words.append({"text": tok, "start": w_start, "end": w_end})
                t_cur += dur

            # Guarantee monotonic inside segment and exact segment end
            for k_w in range(1, len(seg_words)):
                if seg_words[k_w]["start"] < seg_words[k_w - 1]["end"]:
                    seg_words[k_w]["start"] = seg_words[k_w - 1]["end"]
                if seg_words[k_w]["end"] <= seg_words[k_w]["start"]:
                    seg_words[k_w]["end"] = round(seg_words[k_w]["start"] + 0.04, 3)
            seg_words[-1]["end"] = round(s_end, 3)

            words.extend(seg_words)
            segments_out.append({
                "index": s_i,
                "text": seg_text,
                "start": seg_words[0]["start"],
                "end": seg_words[-1]["end"],
            })
            phrases.extend(group_caption_phrases_for_segment(seg_words, max_words=5))

        srt_lines = []
        for p_i, ph in enumerate(phrases, 1):
            srt_lines.append(str(p_i))
            srt_lines.append(f"{format_srt_time(ph['start'])} --> {format_srt_time(ph['end'])}")
            srt_lines.append(ph["text"])
            srt_lines.append("")
        (CAP_DIR / f"{ep_id}.srt").write_text("\n".join(srt_lines), encoding="utf-8")

        comp_dur = round(audio_dur + 1.1, 1)
        fb_count = sum(1 for a in alignment_meta if a["method"] != "pause")
        print(
            f"[OK] {ep_id}: WAV={audio_dur:.2f}s speech={speech_start:.2f}..{speech_end:.2f}s -> "
            f"comp={comp_dur:.1f}s | segs={len(segments_out)} (pause={len(alignment_meta)-fb_count}, rms_fb={fb_count}) | "
            f"words={len(words)} | phrases={len(phrases)}"
        )

        all_data[ep_id] = {
            "id": ep_id,
            "code": ep["code"],
            "title": ep["title"],
            "audioFile": f"../assets/vo/{ep_id}.wav",
            "srtFile": f"../assets/captions/{ep_id}.srt",
            "audioDuration": round(audio_dur, 3),
            "speechStart": speech_start,
            "speechEnd": speech_end,
            "compositionDuration": comp_dur,
            "alignment": alignment_meta,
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
