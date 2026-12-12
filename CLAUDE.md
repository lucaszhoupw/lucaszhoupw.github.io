# CLAUDE.md — lucaszhoupw.github.io

Bilingual (EN/中文) personal academic site for Peiwen (Lucas) Zhou, served by
**GitHub Pages from `main`**. Pure static HTML/CSS/JS — **no build step, no
frameworks, no CDNs** (the sandbox network policy blocks jsDelivr/aliyun etc.;
`raw.githubusercontent.com` and `api.github.com` are reachable).

## Git workflow

- Develop on `claude/funny-dirac-bYso2`, commit there, then merge into `main`
  with `git merge --no-ff` and push both. Pages only deploys from `main`.
- The user also commits directly to `main` from the website UI (schedule
  updates, photo uploads) — **always `git pull origin main` before
  merging**, and check for binary conflicts on `private/attic.enc`.
- If a push "didn't show up" on the live site: check the latest
  **"pages build and deployment"** workflow run. Pages builds occasionally get
  `cancelled`; retrigger with an empty commit to `main`.

## Files

| File | What it is |
|---|---|
| `index.html` | Homepage (about, publications, skills, links and score modals) |
| `gallery.html` | Photo feed by year; `cities.html` province/city maps; `404.html`, `sitemap.xml`, `robots.txt` |
| `components.js` | Shared navigation, travels, schedule and CV dialogs. Load before `site.js` on all three public pages |
| `site.js` | Shared JS: language toggle, modals, lightbox, map and schedule loading, schedule shortcut |
| `styles.css` | All shared styles; 3 themes via `[data-theme]` (green/red/blue) |
| `attic.html` | **Hidden schedule manager** — calendar, forms and conflict prompts |
| `attic-sync.js` | Encryption, per-item merges and GitHub commits for the schedule manager |
| `schedule.json` | Shared public schedule on the homepage, gallery and cities (≤1 day past = normal, 2–6 = greyed, ≥7 = hidden) |
| `private/attic.enc` | AES ciphertext only. Repo is public — this is by design |
| `assets/maps/` | Generated SVGs: world/china/usa + `cities/<adcode>.svg` per province |
| `fonts/` | Self-hosted Noto Serif SC (site-specific 400/700 subsets + full variable fallback); Latin = Georgia |

## Core conventions

- **Bilingual model**: every translatable element carries `data-en` / `data-zh`;
  `applyLang()` swaps `textContent` (or `innerHTML` when `data-html` present).
  Language is **never persisted** — every load starts in English (no flash).
- **Cache busting**: keep `?v=N` on all shared scripts and styles consistent
  across HTML pages. Refresh font URLs in CSS when rebuilding subsets.
  Map SVGs have their own versions.
- **Fonts**: run `python3 fonts/build-fonts.py` after adding Chinese text
  (requires fonttools and brotli). It scans top-level HTML, JS, CSS and
  `schedule.json`; unlisted Han characters can trigger the full font download.
- **Themes**: homepage picks a random theme per session (sessionStorage
  `plz-theme`); attic persists a chosen theme in localStorage `plz_theme`.
- **Images**: before committing photos, resize to width 1100px, JPEG q82, and
  **strip EXIF (user photos often contain GPS — privacy!)**. Re-save via PIL
  without exif achieves this.
- **Pinyin/romanization**: NEVER trust pypinyin blindly — heteronyms bite
  (长治 Changzhi not "Zhangzhi", 朝阳 Chaoyang). Manually verify every new
  city/place name.
- **Maps**: province city maps are generated from
  `https://raw.githubusercontent.com/lyhmyd1211/GeoMapData_CN/master/province/<adcode>.json`
  (DataV-derived, China-compliant boundaries incl. Taiwan/South Tibet/SCS on
  the national map). Projection: equirectangular scaled by cos(mid-latitude),
  width 820, coordinate thinning tol≈0.6, classes
  `rg` / `rg--lived` / `rg--travel` / `rg--pass`. Regenerate the whole SVG to
  change a city's class (paths are anonymous); keep the same viewBox.

## Schedule manager & crypto (do not weaken)

- Typing `attic` opens `attic.html` (`initSecretEntrance()` in site.js).
- Crypto: PBKDF2-SHA256 **120k iterations** → AES-256-GCM. Blob layout
  `salt(16) | iv(12) | ciphertext`. Keep only the non-exportable key and
  salt while unlocked. **Never persist passwords or tokens**.
- The fine-grained PAT (Contents: Read/write, this repo only) is entered
  per unlocked session and cleared on lock or page exit. Only API calls
  during saves use it. Raw file downloads are unauthenticated.
- Read both files at one commit SHA. Replay a single item on the latest
  snapshot, preserving unrelated changes. Keep the draft on a conflict.
  Publish encrypted data and any public changes in one Git commit with
  a non-forced ref update. On 409/422, reload and recheck before retrying.
- Keep private schedule details and passwords out of code, commits and chat.
  Never re-add raw uploads with GPS EXIF.

## Validation before committing

```bash
node -c site.js
node -c components.js
node -c attic-sync.js
node --test tests/attic-sync.test.cjs
# inline scripts of every page:
for f in *.html; do node -e "const h=require('fs').readFileSync('$f','utf8');(h.match(/<script>([\s\S]*?)<\/script>/g)||[]).forEach((b,i)=>{try{new Function(b.replace(/^<script>/,'').replace(/<\/script>$/,''))}catch(e){console.log('$f',i,e.message);process.exit(1)}});console.log('$f OK')"; done
node -e "JSON.parse(require('fs').readFileSync('schedule.json','utf8'))"
python3 -c "import xml.dom.minidom as m,glob; [m.parse(f) for f in glob.glob('assets/maps/**/*.svg',recursive=True)]"
```

## Known deliberate quirks

- `404.html` uses absolute paths (`/styles.css`) — correct for a 404 page.
- Serve previews over HTTP to load maps and the public schedule. Failed
  requests show a localized retry action, not an outdated static list.
