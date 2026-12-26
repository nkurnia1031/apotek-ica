#!/usr/bin/env python3
"""
Contract & Anti-Slop Audit for Video Explainer Responsif v2 (10 Compositions).
Verifies:
- 5 episodes x 2 viewports (mobile 1080x1920, desktop 1920x1080) = 10 compositions
- HyperFrames attributes: data-composition-id, data-start="0", data-duration >= audio + 0.5s
- Audio files: 48 kHz mono PCM WAV, matching <audio data-track="vo">
- Captions: valid SRT + monotonic word/phrase timings in timings.json
- Zero forbidden runtime patterns in executable JS: repeat: -1, Math.random, Date.now, .play(
- Zero banned legacy terms (case-insensitive) & zero em dashes (R-02) in UI/VO/SRT/compositions/TutorialView.vue
- Zero orphaned legacy v1 compositions/WAVs/SRTs
"""
from __future__ import annotations

import json
import re
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
VIDEO_DIR = ROOT / "apps" / "video"
WEB_TUTORIAL = ROOT / "apps" / "web" / "src" / "views" / "TutorialView.vue"

EPISODES = [
    "ep01-kasir-resep",
    "ep02-edit-hapus-audit",
    "ep03-stok-fefo-harga",
    "ep04-keluar-rekap-excel",
    "ep05-master-soft-delete",
]

VIEWPORTS = {
    "mobile": (1080, 1920),
    "desktop": (1920, 1080),
}

BANNED_LEGACY_PATTERNS = [
    r"\bapotek\s+ica\b",
    r"\bracikan\s+cepat\b",
    r"\bauto-potong\s+stok\b",
    r"\bpiutang\b",
    r"\bterhutang\b",
    r"\bhutang\b",
    r"\btempo\b",
    r"\barsipkan\b",
    r"\barsip\b",
    r"\bvoid\b",
    r"\breversal\b",
    r"\bexport\s+csv\b",
    r"\bcsv\s+bulanan\b",
]

FORBIDDEN_JS_PATTERNS = [
    (r"repeat\s*:\s*-1", "infinite repeat: -1"),
    (r"Math\.random\s*\(", "non-deterministic Math.random()"),
    (r"Date\.now\s*\(", "non-deterministic Date.now()"),
    (r"\.play\s*\(", "manual .play() call"),
]


def fail(errors: list[str], msg: str) -> None:
    errors.append(msg)


def strip_comments(text: str) -> str:
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"(?m)^\s*//.*$", "", text)
    return text


def check_wav(path: Path, errors: list[str]) -> float:
    if not path.exists():
        fail(errors, f"Missing WAV: {path.relative_to(ROOT)}")
        return 0.0
    with wave.open(str(path), "rb") as w:
        sr = w.getframerate()
        ch = w.getnchannels()
        sw = w.getsampwidth()
        frames = w.getnframes()
        dur = frames / float(sr) if sr else 0.0
    if sr != 48000:
        fail(errors, f"{path.name}: sample rate {sr} != 48000 Hz")
    if ch != 1:
        fail(errors, f"{path.name}: channels {ch} != 1 (mono)")
    if sw != 2:
        fail(errors, f"{path.name}: sample width {sw} != 2 (16-bit PCM)")
    if dur < 10.0:
        fail(errors, f"{path.name}: suspiciously short duration {dur:.2f}s")
    return dur


def check_banned_terms(path: Path, text: str, errors: list[str], check_em_dash: bool = True) -> None:
    content = strip_comments(text)
    for pat in BANNED_LEGACY_PATTERNS:
        m = re.search(pat, content, flags=re.IGNORECASE)
        if m:
            fail(errors, f"Banned legacy term '{m.group(0)}' in {path.relative_to(ROOT)}")
    if check_em_dash and "\u2014" in content:
        fail(errors, f"R-02 forbidden em dash (—) in {path.relative_to(ROOT)}")


def main() -> int:
    errors: list[str] = []

    timings_path = VIDEO_DIR / "assets" / "timings.json"
    if not timings_path.exists():
        fail(errors, "Missing apps/video/assets/timings.json")
        timings = {}
    else:
        timings = json.loads(timings_path.read_text(encoding="utf-8"))

    vo_dir = VIDEO_DIR / "assets" / "vo"
    cap_dir = VIDEO_DIR / "assets" / "captions"
    comp_dir = VIDEO_DIR / "compositions"

    expected_wavs = {f"{ep}.wav" for ep in EPISODES}
    actual_wavs = {p.name for p in vo_dir.glob("*.wav")}
    extra_wavs = actual_wavs - expected_wavs
    if extra_wavs:
        fail(errors, f"Orphaned WAV files in assets/vo/: {sorted(extra_wavs)}")

    expected_srts = {f"{ep}.srt" for ep in EPISODES}
    actual_srts = {p.name for p in cap_dir.glob("*.srt")}
    extra_srts = actual_srts - expected_srts
    if extra_srts:
        fail(errors, f"Orphaned SRT files in assets/captions/: {sorted(extra_srts)}")

    expected_comps = {f"{ep}-{vp}.html" for ep in EPISODES for vp in VIEWPORTS}
    actual_comps = {p.name for p in comp_dir.glob("*.html")}
    extra_comps = actual_comps - expected_comps
    if extra_comps:
        fail(errors, f"Orphaned composition HTML files: {sorted(extra_comps)}")

    wav_durations: dict[str, float] = {}
    for ep in EPISODES:
        wav_path = vo_dir / f"{ep}.wav"
        dur = check_wav(wav_path, errors)
        wav_durations[ep] = dur

        srt_path = cap_dir / f"{ep}.srt"
        if not srt_path.exists():
            fail(errors, f"Missing SRT: {srt_path.relative_to(ROOT)}")
        else:
            srt_text = srt_path.read_text(encoding="utf-8")
            if "-->" not in srt_text:
                fail(errors, f"Invalid SRT format: {srt_path.name}")
            check_banned_terms(srt_path, srt_text, errors)

        ep_timing = timings.get(ep)
        if not ep_timing:
            fail(errors, f"Missing timings.json entry for {ep}")
        else:
            phrases = ep_timing.get("phrases", [])
            if not phrases:
                fail(errors, f"No phrases in timings.json for {ep}")
            prev_end = -1.0
            for idx, ph in enumerate(phrases):
                if ph["start"] < prev_end - 0.01 or ph["end"] <= ph["start"]:
                    fail(errors, f"Non-monotonic phrase timing in {ep}[{idx}]")
                prev_end = ph["end"]

    for ep in EPISODES:
        for vp, (w, h) in VIEWPORTS.items():
            comp_file = comp_dir / f"{ep}-{vp}.html"
            if not comp_file.exists():
                fail(errors, f"Missing composition: {comp_file.relative_to(ROOT)}")
                continue
            html = comp_file.read_text(encoding="utf-8")
            comp_id = f"{ep}-{vp}"

            if f'data-composition-id="{comp_id}"' not in html:
                fail(errors, f"{comp_file.name}: missing data-composition-id=\"{comp_id}\"")
            if f'data-width="{w}"' not in html or f'data-height="{h}"' not in html:
                fail(errors, f"{comp_file.name}: expected dimensions {w}x{h}")
            if 'data-start="0"' not in html:
                fail(errors, f"{comp_file.name}: missing data-start=\"0\"")

            m_dur = re.search(r'data-duration="([0-9.]+)"', html)
            if not m_dur:
                fail(errors, f"{comp_file.name}: missing data-duration")
            else:
                comp_dur = float(m_dur.group(1))
                min_dur = wav_durations.get(ep, 0.0) + 0.5
                if comp_dur < min_dur:
                    fail(errors, f"{comp_file.name}: data-duration {comp_dur}s < audio+0.5s ({min_dur:.2f}s)")

            if f'src="../assets/vo/{ep}.wav"' not in html:
                fail(errors, f"{comp_file.name}: missing <audio> pointing to ../assets/vo/{ep}.wav")
            if 'data-track="vo"' not in html:
                fail(errors, f"{comp_file.name}: missing data-track=\"vo\"")

            check_banned_terms(comp_file, html, errors)

    hub_html = VIDEO_DIR / "index.html"
    if hub_html.exists():
        check_banned_terms(hub_html, hub_html.read_text(encoding="utf-8"), errors)

    js_files = [
        VIDEO_DIR / "scripts" / "motion-kit.js",
        *sorted((VIDEO_DIR / "scripts" / "episodes").glob("*.js")),
    ]
    for jf in js_files:
        if not jf.exists():
            fail(errors, f"Missing JS file: {jf.relative_to(ROOT)}")
            continue
        code = strip_comments(jf.read_text(encoding="utf-8"))
        for pat, desc in FORBIDDEN_JS_PATTERNS:
            if re.search(pat, code):
                fail(errors, f"{jf.relative_to(ROOT)}: forbidden pattern ({desc})")
        check_banned_terms(jf, code, errors)

    if not WEB_TUTORIAL.exists():
        fail(errors, "Missing apps/web/src/views/TutorialView.vue")
    else:
        tut = WEB_TUTORIAL.read_text(encoding="utf-8")
        for ep in EPISODES:
            if ep not in tut:
                fail(errors, f"TutorialView.vue missing episode slug: {ep}")
        if "1024" not in tut or "aspect-video" not in tut or "aspect-[9/16]" not in tut:
            fail(errors, "TutorialView.vue missing responsive 16:9 / 9:16 breakpoint logic")
        check_banned_terms(WEB_TUTORIAL, tut, errors)

    if errors:
        print(f"AUDIT FAILED ({len(errors)} issue(s)):")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(
        "AUDIT PASSED: 10/10 compositions, 5/5 48kHz mono WAVs, 5/5 SRTs, "
        "0 forbidden GSAP/JS patterns, 0 banned legacy terms (case-insensitive), "
        "0 R-02 em dashes, 0 orphaned v1 files."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
