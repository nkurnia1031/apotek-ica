# 05: Verification, Two-Axis Code Review & Clean Drive Packaging

**What to build:** Verify production web build (`npm run web:build`), video audit & `hyperframes lint --include-unmounted`, local HyperFrames MP4 render check for EP 01, execute two-axis `/code-review` (Standards + Spec), apply any fixes, and upload a single clean `apotek-ica.zip` to Google Drive (archiving the previous zip to `_arsip-lama`).

**Blocked by:** 04: Video EP 01 v3 (Unified Photo Catalog + Sticky Cart Shortcut + Cart Drawer)

**Status:** ready-for-agent

- [ ] `npm run web:build` exits 0 with zero errors.
- [ ] `audit_video_v2.py` and `hyperframes lint --include-unmounted` exit 0 with 0 errors.
- [ ] Two-axis `/code-review` (Standards + Spec) completed and any findings resolved.
- [ ] Clean single `apotek-ica.zip` (<7 MB) uploaded to Drive folder `apotek-ica` with previous zip moved to `_arsip-lama`.
