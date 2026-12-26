#!/usr/bin/env python3
"""
Contract, Audio-Visual Sync & Anti-Slop Audit for Video Explainer Responsif v2 (10 Compositions).
Seam 1 (CLI Audit Gate) verifies:
- 5 episodes x 2 viewports (mobile 1080x1920, desktop 1920x1080) = 10 compositions
- HyperFrames attributes: data-composition-id, data-start="0", data-duration >= audio + 0.5s
- Audio files: 48 kHz mono PCM WAV, matching <audio data-track="vo">
- Real WAV speech bounds vs timings.json (end drift <= 200 ms, start drift <= 200 ms)
- Segment boundary alignment vs real WAV pauses (drift <= 150 ms; WARN on rms_valley_fallback)
- Zero overlap between segments and between caption phrases; valid SRT
- Visual action cue anchoring: ep01.js..ep05.js use atWord/atWordEnd (no fragile S[i].start + offset),
  every referenced keyword exists in its segment, and resolved cue time stays within segment bounds
- Zero forbidden runtime patterns in executable JS: repeat: -1, Math.random, Date.now, .play(
- Zero banned legacy terms (case-insensitive) & zero em dashes (R-02)
- Zero orphaned legacy v1 compositions/WAVs/SRTs and clean sfx-cues.json
"""
from __future__ import annotations

import json
import math
import re
import struct
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
VIDEO_DIR = ROOT / "apps" / "video"
WEB_TUTORIAL = ROOT / "apps" / "web" / "src" / "views" / "TutorialView.vue"

EPISODES = [
    ("ep01-kasir-resep", "ep01.js"),
    ("ep02-edit-hapus-audit", "ep02.js"),
    ("ep03-stok-fefo-harga", "ep03.js"),
    ("ep04-keluar-rekap-excel", "ep04.js"),
    ("ep05-master-soft-delete", "ep05.js"),
]

VIEWPORTS = {
    "mobile": (1080, 1920),
    "desktop": (1920, 1080),
}

MAX_SEGMENT_DRIFT_MS = 150.0
MAX_END_DRIFT_MS = 200.0
MAX_START_DRIFT_MS = 200.0
CURSOR_LEAD_TOLERANCE_SEC = 0.20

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
    r"\bep01-kasir-racikan\b",
]

FORBIDDEN_JS_PATTERNS = [
    (r"repeat\s*:\s*-1", "infinite repeat: -1"),
    (r"Math\.random\s*\(", "non-deterministic Math.random()"),
    (r"Date\.now\s*\(", "non-deterministic Date.now()"),
    (r"\.play\s*\(", "manual .play() call"),
]


def fail(errors: list[str], msg: str) -> None:
    errors.append(msg)


def warn(warnings: list[str], msg: str) -> None:
    warnings.append(msg)


def strip_comments(text: str) -> str:
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    text = re.sub(r"(?m)^\s*//.*$", "", text)
    return text


def normalize_token(tok: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", tok.lower())


def analyze_wav_speech_bounds(path: Path, thresh_db: float = -38.0, win_ms: int = 20) -> tuple[float, float, float]:
    """Return (duration, speech_start, speech_end) from actual 16-bit PCM RMS envelope."""
    with wave.open(str(path), "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    dur = n / float(sr) if sr else 0.0
    if not n:
        return 0.0, 0.0, 0.0
    samples = struct.unpack(f"<{n}h", raw)
    step = max(1, int(sr * win_ms / 1000))
    first_t = None
    last_t = None
    for i in range(0, n, step):
        chunk = samples[i : i + step]
        if not chunk:
            continue
        rms = math.sqrt(sum(s * s for s in chunk) / len(chunk)) / 32768.0
        db = 20.0 * math.log10(rms + 1e-12)
        if db > thresh_db:
            t = i / float(sr)
            if first_t is None:
                first_t = t
            last_t = min(dur, (i + len(chunk)) / float(sr))
    return dur, (first_t if first_t is not None else 0.0), (last_t if last_t is not None else dur)


def detect_wav_pauses(path: Path) -> list[tuple[float, float, float]]:
    """Detect real silence pauses in WAV using ffmpeg silencedetect."""
    pauses: list[tuple[float, float, float]] = []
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
            pauses.append((float(a), float(b), float(d)))
    return pauses


def check_wav(path: Path, errors: list[str]) -> tuple[float, float, float]:
    if not path.exists():
        fail(errors, f"Missing WAV: {path.relative_to(ROOT)}")
        return 0.0, 0.0, 0.0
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
    _, speech_start, speech_end = analyze_wav_speech_bounds(path)
    return dur, speech_start, speech_end


def check_banned_terms(path: Path, text: str, errors: list[str], check_em_dash: bool = True) -> None:
    content = strip_comments(text)
    for pat in BANNED_LEGACY_PATTERNS:
        m = re.search(pat, content, flags=re.IGNORECASE)
        if m:
            fail(errors, f"Banned legacy term '{m.group(0)}' in {path.relative_to(ROOT)}")
    if check_em_dash and "\u2014" in content:
        fail(errors, f"R-02 forbidden em dash (—) in {path.relative_to(ROOT)}")


def resolve_word_in_segment(ep_timing: dict, seg_idx: int, keyword: str, use_end: bool = False) -> float | None:
    segs = ep_timing.get("segments", [])
    if seg_idx < 0 or seg_idx >= len(segs):
        return None
    seg = segs[seg_idx]
    seg_words = [
        w for w in ep_timing.get("words", [])
        if w["start"] >= seg["start"] - 0.02 and w["end"] <= seg["end"] + 0.02
    ]
    if not seg_words:
        return None
    target_toks = [normalize_token(t) for t in keyword.split() if normalize_token(t)]
    if not target_toks:
        return None
    norm_words = [normalize_token(w["text"]) for w in seg_words]
    for i in range(len(norm_words) - len(target_toks) + 1):
        matched = True
        for j, tk in enumerate(target_toks):
            if tk != norm_words[i + j] and not norm_words[i + j].startswith(tk):
                matched = False
                break
        if matched:
            return seg_words[i + len(target_toks) - 1]["end"] if use_end else seg_words[i]["start"]
    return None


def check_episode_cues(ep_id: str, js_path: Path, ep_timing: dict, audio_dur: float, errors: list[str]) -> int:
    code = strip_comments(js_path.read_text(encoding="utf-8"))

    # Detect legacy hardcoded segment-offset cues (e.g. S[1].start + 1.6)
    legacy_offsets = re.findall(r"S\[\d+\]\.(?:start|end)\s*[+-]\s*([0-9]+(?:\.[0-9]+)?)", code)
    if legacy_offsets:
        fail(
            errors,
            f"{js_path.name}: found {len(legacy_offsets)} legacy manual S[i].start + offset cue(s) "
            f"(e.g. +{legacy_offsets[0]}s); migrate to atWord()/atWordEnd() keyword anchors",
        )

    # Validate every atWord(epId/idx, keyword, offset?) and atWordEnd(...) call
    cue_pattern = re.compile(
        r"\b(atWord|atWordEnd)\s*\(\s*(\d+)\s*,\s*(['\"])([^'\"]+)\3(?:\s*,\s*([-+]?[0-9]+(?:\.[0-9]+)?))?"
    )
    matches = list(cue_pattern.finditer(code))
    if not matches:
        fail(errors, f"{js_path.name}: no keyword-anchored atWord()/atWordEnd() visual cues found")
        return 0

    segs = ep_timing.get("segments", [])
    for m in matches:
        fn_name = m.group(1)
        seg_idx = int(m.group(2))
        keyword = m.group(4)
        offset = float(m.group(5)) if m.group(5) is not None else 0.0
        if seg_idx < 0 or seg_idx >= len(segs):
            fail(errors, f"{js_path.name}: {fn_name}({seg_idx}, '{keyword}') out of segment range (0..{len(segs)-1})")
            continue
        base_t = resolve_word_in_segment(ep_timing, seg_idx, keyword, use_end=(fn_name == "atWordEnd"))
        if base_t is None:
            fail(
                errors,
                f"{js_path.name}: {fn_name}({seg_idx}, '{keyword}') keyword not found in segment {seg_idx}: "
                f"\"{segs[seg_idx].get('text', '')}\"",
            )
            continue
        resolved_t = round(base_t + offset, 3)
        seg = segs[seg_idx]
        if resolved_t < seg["start"] - CURSOR_LEAD_TOLERANCE_SEC:
            fail(
                errors,
                f"{js_path.name}: {fn_name}({seg_idx}, '{keyword}', {offset}) resolves to {resolved_t:.2f}s "
                f"< segment start {seg['start']:.2f}s - {CURSOR_LEAD_TOLERANCE_SEC}s",
            )
        if resolved_t > seg["end"] + 0.05:
            fail(
                errors,
                f"{js_path.name}: {fn_name}({seg_idx}, '{keyword}', {offset}) resolves to {resolved_t:.2f}s "
                f"> segment end {seg['end']:.2f}s",
            )
        if resolved_t < 0.0 or resolved_t > audio_dur:
            fail(
                errors,
                f"{js_path.name}: {fn_name}({seg_idx}, '{keyword}', {offset}) resolves to {resolved_t:.2f}s "
                f"outside audio duration 0..{audio_dur:.2f}s",
            )
    return len(matches)


def main() -> int:
    errors: list[str] = []
    warnings: list[str] = []

    timings_path = VIDEO_DIR / "assets" / "timings.json"
    if not timings_path.exists():
        fail(errors, "Missing apps/video/assets/timings.json")
        timings = {}
    else:
        timings = json.loads(timings_path.read_text(encoding="utf-8"))

    vo_dir = VIDEO_DIR / "assets" / "vo"
    cap_dir = VIDEO_DIR / "assets" / "captions"
    comp_dir = VIDEO_DIR / "compositions"
    ep_slugs = [e[0] for e in EPISODES]

    expected_wavs = {f"{ep}.wav" for ep in ep_slugs}
    actual_wavs = {p.name for p in vo_dir.glob("*.wav")}
    extra_wavs = actual_wavs - expected_wavs
    if extra_wavs:
        fail(errors, f"Orphaned WAV files in assets/vo/: {sorted(extra_wavs)}")

    expected_srts = {f"{ep}.srt" for ep in ep_slugs}
    actual_srts = {p.name for p in cap_dir.glob("*.srt")}
    extra_srts = actual_srts - expected_srts
    if extra_srts:
        fail(errors, f"Orphaned SRT files in assets/captions/: {sorted(extra_srts)}")

    expected_comps = {f"{ep}-{vp}.html" for ep in ep_slugs for vp in VIEWPORTS}
    actual_comps = {p.name for p in comp_dir.glob("*.html")}
    extra_comps = actual_comps - expected_comps
    if extra_comps:
        fail(errors, f"Orphaned composition HTML files: {sorted(extra_comps)}")

    sfx_path = VIDEO_DIR / "assets" / "sfx" / "sfx-cues.json"
    if sfx_path.exists():
        check_banned_terms(sfx_path, sfx_path.read_text(encoding="utf-8"), errors)

    wav_durations: dict[str, float] = {}
    total_cues_verified = 0

    for ep, js_name in EPISODES:
        wav_path = vo_dir / f"{ep}.wav"
        dur, speech_start, speech_end = check_wav(wav_path, errors)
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
            continue

        segs = ep_timing.get("segments", [])
        phrases = ep_timing.get("phrases", [])
        if not segs or not phrases:
            fail(errors, f"Missing segments or phrases in timings.json for {ep}")
            continue

        # Zero overlap & monotonicity for segments
        for idx in range(len(segs)):
            if segs[idx]["end"] <= segs[idx]["start"]:
                fail(errors, f"Invalid segment duration in {ep}[{idx}]")
            if idx > 0 and segs[idx]["start"] < segs[idx - 1]["end"] - 0.001:
                fail(errors, f"Overlapping segments in {ep}: S[{idx-1}].end={segs[idx-1]['end']} > S[{idx}].start={segs[idx]['start']}")

        # Zero overlap & monotonicity for caption phrases
        prev_end = -1.0
        for idx, ph in enumerate(phrases):
            if ph["start"] < prev_end - 0.001 or ph["end"] <= ph["start"]:
                fail(errors, f"Overlapping or non-monotonic phrase timing in {ep}[{idx}]")
            prev_end = ph["end"]

        # Audio speech start/end drift check (<= 200 ms)
        start_drift_ms = abs(phrases[0]["start"] - speech_start) * 1000.0
        end_drift_ms = abs(phrases[-1]["end"] - speech_end) * 1000.0
        if start_drift_ms > MAX_START_DRIFT_MS:
            fail(
                errors,
                f"{ep}: VO start drift {start_drift_ms:.0f}ms > {MAX_START_DRIFT_MS:.0f}ms "
                f"(WAV speech start {speech_start:.2f}s vs caption start {phrases[0]['start']:.2f}s)",
            )
        if end_drift_ms > MAX_END_DRIFT_MS:
            fail(
                errors,
                f"{ep}: VO end drift {end_drift_ms:.0f}ms > {MAX_END_DRIFT_MS:.0f}ms "
                f"(WAV speech end {speech_end:.2f}s vs caption end {phrases[-1]['end']:.2f}s)",
            )

        # Segment boundary pause alignment check (<= 150 ms)
        alignment = ep_timing.get("alignment")
        if not alignment or len(alignment) != len(segs) - 1:
            fail(
                errors,
                f"{ep}: missing DP pause alignment metadata in timings.json "
                f"(expected {len(segs) - 1} boundaries)",
            )
        else:
            real_pauses = detect_wav_pauses(wav_path)
            for b in alignment:
                b_idx = b.get("boundaryIndex")
                method = b.get("method")
                prev_end_t = float(b.get("prevEnd", 0.0))
                next_start_t = float(b.get("nextStart", 0.0))
                if method == "rms_valley_fallback":
                    warn(
                        warnings,
                        f"{ep} boundary S[{b_idx}]->S[{b_idx+1}] at {prev_end_t:.2f}s..{next_start_t:.2f}s "
                        f"used rms_valley_fallback (verify visually via snapshot)",
                    )
                elif method == "pause":
                    # Verify against independently detected ffmpeg pauses
                    best_drift = min(
                        (max(abs(pa - prev_end_t), abs(pb - next_start_t)) * 1000.0 for pa, pb, _ in real_pauses),
                        default=9999.0,
                    )
                    if best_drift > MAX_SEGMENT_DRIFT_MS:
                        fail(
                            errors,
                            f"{ep} boundary S[{b_idx}]->S[{b_idx+1}] pause drift {best_drift:.0f}ms > "
                            f"{MAX_SEGMENT_DRIFT_MS:.0f}ms (at {prev_end_t:.2f}s..{next_start_t:.2f}s)",
                        )
                else:
                    fail(errors, f"{ep} boundary {b_idx}: unknown alignment method '{method}'")

        # Visual action cue manifest validation
        js_path = VIDEO_DIR / "scripts" / "episodes" / js_name
        if js_path.exists():
            total_cues_verified += check_episode_cues(ep, js_path, ep_timing, dur, errors)

    for ep in ep_slugs:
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
        for ep in ep_slugs:
            if ep not in tut:
                fail(errors, f"TutorialView.vue missing episode slug: {ep}")
        if "1024" not in tut or "aspect-video" not in tut or "aspect-[9/16]" not in tut:
            fail(errors, "TutorialView.vue missing responsive 16:9 / 9:16 breakpoint logic")
        check_banned_terms(WEB_TUTORIAL, tut, errors)

    if warnings:
        print(f"AUDIT WARNINGS ({len(warnings)}):")
        for w in warnings:
            print(f"  [WARN] {w}")

    if errors:
        print(f"AUDIT FAILED ({len(errors)} issue(s)):")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(
        f"AUDIT PASSED: 10/10 compositions, 5/5 48kHz mono WAVs, 5/5 SRTs, "
        f"5/5 VO-aligned timings (<=150ms seg, <=200ms end), {total_cues_verified} keyword-anchored cues, "
        f"0 forbidden GSAP/JS patterns, 0 banned legacy terms, 0 R-02 em dashes, 0 orphaned v1 files."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
