# 2027 — Your Goals. Your Year.

A free, private, mobile-first **2027 goal tracker** built with pure HTML5, CSS3 and vanilla JavaScript.
No frameworks, no backend, no database, no accounts. All data stays in the visitor's browser.

- Add unlimited goals with categories, priorities, target dates, milestones and subtasks
- Live countdown to Jan 1, 2027 and Dec 31, 2027, plus a real-time year progress bar
- Dashboard with stats, overdue tracking, upcoming deadlines and daily motivation
- Optional daily reminders (default 6:00 AM local time) via the Notification API
- Dark & light themes, works fully offline, installable as a PWA
- Export / import JSON backups, clear-all with double confirmation

## Project structure

```
2027/
  index.html              # Main tracker app
  style.css               # All styles (mobile-first, dark/light)
  script.js               # All app logic (vanilla JS, LocalStorage)
  manifest.json           # PWA manifest
  service-worker.js       # Offline cache + update flow
  robots.txt
  sitemap.xml
  404.html                # Custom not-found page
  offline.html            # Offline fallback page
  about.html
  how-it-works.html
  goal-setting-guide.html
  2027-resolutions.html
  2027-countdown.html
  privacy.html
  terms.html
  assets/
    favicon.ico
    icon-192.png
    icon-512.png
    og-image.jpg
```

## Run locally

It is a static site — no build step.

```bash
# Option 1: just open index.html in a browser (most features work)

# Option 2 (recommended, enables the service worker):
python3 -m http.server 8000
# then visit http://localhost:8000
```

Service workers require `http://localhost` or HTTPS. Opening via `file://` works for
goals/countdown, but offline mode and installation need a local server or GitHub Pages.

## Deploy to GitHub Pages (project site)

1. **Create the repository.** On GitHub, click *New repository*, name it `2027`
   (any name works), keep it **Public**, and do not initialize it with a README.
2. **Upload the files.** Download/clone this project and upload **all files** (keep the
   folder structure — `assets/` included) using *Add file → Upload files*, or push with git:

   ```bash
   git init
   git add .
   git commit -m "2027 goal tracker"
   git branch -M main
   git remote add origin https://github.com/<your-username>/2027.git
   git push -u origin main
   ```

3. **Enable Pages.** In the repo: *Settings → Pages → Source: Deploy from a branch*,
   select `main` and `/ (root)`, then Save. Your site goes live at
   `https://<your-username>.github.io/2027/` within a minute or two.
4. **Project-site base paths.** This project already uses relative paths
   (`manifest.json`, `service-worker.js`, `./` start_url and scope), so it works
   under the `/2027/` sub-path without changes.
5. **Set your real domain in the SEO files** (search for `https://example.com` and replace):
   - `index.html` — canonical + Open Graph URLs
   - each content page — canonical + OG URLs
   - `robots.txt` — Sitemap line
   - `sitemap.xml` — all `<loc>` values
6. Done. Test installability in Chrome/Edge (install icon in the address bar),
   and on Android via *Add to Home Screen*.

## Custom domain (optional, later)

1. In repo *Settings → Pages*, enter your domain under *Custom domain* and save.
2. At your DNS provider, add the records GitHub shows you
   (A records to GitHub's IPs, or a CNAME for `www`).
3. Tick *Enforce HTTPS* once the certificate is issued.
4. Update the canonical URLs, `sitemap.xml` and `robots.txt` to the new domain
   (steps above) so SEO signals consolidate on one URL.

## Releasing updates

Users get new versions automatically: the service worker detects changes, shows an
"Update available — Refresh" button, and swaps the cache after the user confirms.
Bump `CACHE_NAME` (e.g. `v1` → `v2`) in `service-worker.js` whenever you change
cached files so old caches are cleaned up.

## Reminder limitation (honest note)

Browser-only apps cannot guarantee notifications while fully closed or offline.
Reminders are checked while the page/installed app runs. A future server-based
Web Push implementation can provide guaranteed delivery without changing the UI.

## Data & privacy

Everything lives in `localStorage` (`y2027.goals`, `y2027.settings`). Clearing browser
data deletes goals — use *Export Backup* regularly. See `privacy.html`.
