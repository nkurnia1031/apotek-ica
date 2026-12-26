# 04: Video EP 01 v3 (Unified Photo Catalog + Sticky Cart Shortcut + Cart Drawer)

**What to build:** Update EP 01 (`ep01-kasir-resep`) Desktop `16:9` and Mobile `9:16` HyperFrames compositions, voice-over narration (48kHz mono MP3 + WAV), SRT captions, `timings.json`, and `TutorialView.vue` episode metadata to demonstrate the new Unified Catalog with product photos, top-right sticky cart shortcut badge increment, and slide-over Cart Drawer CRUD + save flow.

**Blocked by:** 02: Sticky Top-Right Cart Shortcut & Global Slide-Over Cart Drawer, 03: Unified Kasir Photo Catalog & Stok Product Photo CRUD

**Status:** ready-for-agent

- [ ] New Indonesian VO recorded via TTS, encoded to 48kHz mono MP3 (`ep01-kasir-resep.mp3`) and decoded to WAV (`ep01-kasir-resep.wav`), with updated SRT and `timings.json`.
- [ ] EP 01 Desktop (`1920x1080`) & Mobile (`1080x1920`) show Unified Catalog (Resep section + Photo Obat grid), top-right sticky Cart Shortcut incrementing badge count, clicking shortcut to open slide-over Cart Drawer, CRUD adjustments (qty/diskon), and saving transaction.
- [ ] `audit_video_v2.py` and `hyperframes lint --include-unmounted` pass with 0 errors across all 10 compositions.
