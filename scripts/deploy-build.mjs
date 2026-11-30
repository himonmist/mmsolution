// Production build for Vercel and Hostinger: apply DB migrations (direct connection), seed
// idempotently, then build. Neon provides DATABASE_URL (pooled) and DATABASE_URL_UNPOOLED (direct).
import { execSync } from "node:child_process";

const run = (cmd, extraEnv = {}) => execSync(cmd, { stdio: "inherit", env: { ...process.env, ...extraEnv } });
const direct = process.env.DATABASE_URL_UNPOOLED || process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!direct) throw new Error("DATABASE_URL is not set — set it in your host's environment variables (Vercel: Settings → Environment Variables; Hostinger: Web App → Environment variables).");

run("npx prisma migrate deploy", { DATABASE_URL: direct });
// Idempotent: creates roles, the first super admin (only if missing) and sample content (only if missing).
if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) run("npx tsx prisma/seed.ts", { DATABASE_URL: direct });
else console.log("[deploy-build] SEED_ADMIN_* not set — skipping seed.");
run("npx next build");
