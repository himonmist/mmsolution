# Auto-deploy to Hostinger (Business / Unlimited / Cloud — Node.js Web App)

Every push to the connected GitHub branch makes Hostinger rebuild and restart the site automatically.
The app keeps using the same **Neon database** and **Vercel Blob** image storage as the Vercel deployment,
so both addresses show identical content and the CMS works on either.

## 1. Create the Web App (one time, ~5 minutes)
1. hPanel → **Websites** → **Add Website** → **Node.js web app**.
2. **Connect with GitHub** → install the Hostinger GitHub App → allow the repository **himonmist/mmsolution**.
3. Pick the repository → **Deploy**, then on the settings screen set:

| Setting | Value |
|---|---|
| Framework preset | **Next.js** |
| Branch | `claude/fervent-sagan-yl3hgc` (or `main` once merged) |
| Node.js version | **22** |
| Package manager | npm |
| Build command / script | **`deploy-build`** (runs migrations → seed → `next build`) |
| Output directory | `.next` |
| Entry file | leave empty (ignored for Next.js) |

## 2. Environment variables (Web App → Environment variables)
Copy the values from Vercel → Project **mmsolution** → Settings → Environment Variables (click to reveal):

| Name | Value |
|---|---|
| `DATABASE_URL` | same as Vercel (Neon pooled URL) |
| `DATABASE_URL_UNPOOLED` | same as Vercel (Neon direct URL — used for migrations) |
| `BLOB_READ_WRITE_TOKEN` | same as Vercel — **required**, otherwise uploaded images are lost on the next deploy |
| `IP_HASH_SALT` | same as Vercel |
| `SITE_URL` | `https://your-domain.com` (the Hostinger domain) |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | optional — set them on **one** host only, or with identical values on both |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | `smtp.hostinger.com` / `465` / `info@mmbsbd.com` / mailbox password — e-mails every inquiry to info@mmbsbd.com |

Click **Deploy**. The build log shows `Applying migration…` / `Seed complete.` / `Compiled successfully`.

## 3. Domain & HTTPS
Attach your domain to the Web App in hPanel; Hostinger issues the SSL certificate. Then set `SITE_URL` to it and redeploy.

## Notes
* **Why `deploy-build`?** It is the same script Vercel uses, so the database schema is always migrated before the new code starts. Running it from two hosts is safe (migrations are idempotent and locked).
* **Files on Hostinger are replaced on each deploy** (`hbuilds/`), so never store uploads on disk there — Vercel Blob handles that.
* Build limits: 15 min for install and 15 min for build (this app needs ~1–2 min).
* Roll back: push the older commit (Hostinger keeps only the live build).
* Docker/VPS is unchanged: `Dockerfile` builds the standalone bundle (`STANDALONE=1`).
