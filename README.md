# Adhyayan Desk

A mobile-first directory of **291** live-verified official and open-source portals for Indian competitive exams, from UPSC to Group D. Every URL is taken verbatim from the December 2026 verified-links directory. The app does not re-host textbooks.

## What you can do

- Search names, exam tags, tiers, and URLs as you type
- Filter by all 10 directory sections, license (`Safe to mirror` vs `Link only`), and exam chips
- Switch between cards and a compact table
- Open a portal, copy its link, and save bookmarks in this browser
- Switch light and dark theme (remembered on this device)
- Read the licensing rules and 2024–2026 domain migrations

Data lives in [`src/data/links.json`](src/data/links.json) (same file also at [`data/links.json`](data/links.json)).

`mirrorable: true` is set only for CC BY, CC BY-SA, CC BY-NC-SA, and GODL / Open Data items. NIMI stays link-only unless a specific PDF states CC BY.

## Push to GitHub

```bash
git init
git add .
git commit -m "Add Adhyayan Desk verified exam library"
git branch -M main
git remote add origin git@github.com:YOUR_USER/adhyayan-desk.git
git push -u origin main
```

## Import on Vercel

1. In Vercel, choose **Add New → Project** and import the GitHub repository.
2. Framework preset: **TanStack Start** (or Other, with the default `npm run build`).
3. Leave environment variables empty. Do not add a database.
4. Deploy. Clean URLs are handled by the app router. Security headers are in `vercel.json`.
