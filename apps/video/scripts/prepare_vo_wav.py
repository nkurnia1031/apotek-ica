#!/usr/bin/env python3
"""Decode committed 48kHz mono MP3 voiceovers to 48kHz mono PCM WAV for HyperFrames."""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

VO_DIR = Path(__file__).resolve().parents[1] / "assets" / "vo"
EPISODES = [
    "ep01-kasir-resep",
    "ep02-edit-hapus-audit",
    "ep03-stok-fefo-harga",
    "ep04-keluar-rekap-excel",
    "ep05-master-soft-delete",
]


def main() -> int:
    for ep in EPISODES:
        wav = VO_DIR / f"{ep}.wav"
        mp3 = VO_DIR / f"{ep}.mp3"
        if wav.exists():
            continue
        if not mp3.exists():
            print(f"ERROR: neither {wav.name} nor {mp3.name} exists", file=sys.stderr)
            return 1
        subprocess.run(
            [
                "ffmpeg", "-y", "-loglevel", "error",
                "-i", str(mp3),
                "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le",
                str(wav),
            ],
            check=True,
        )
        print(f"Decoded {mp3.name} -> {wav.name} (48kHz mono PCM)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
