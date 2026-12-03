// Built-in background jobs (owner request 2026-12-03). GitHub's scheduled Actions were firing only about
// once a day, and a Cloudflare cron Worker needs an API permission the site's token doesn't have, so the
// site now runs its own jobs on the back of normal traffic (customers, pros' live-jobs polling, crawlers).
// Each job is claimed atomically in integration_state, so only one request runs it per interval:
//   every 1 min  -> release pro payouts whose 15-minute confirm window is over
//   every 5 min  -> Sweep&Go lead sync (backup for missed webhooks)
//   every 60 min -> next-cleanup reminder emails
// The work runs after the response is sent (waitUntil), so visitors never wait for it.
import { retryPayouts } from "./payouts.js";
import { syncSweepAndGo, sgReady } from "./sweepandgo.js";
import { sendDueReminders } from "./reminders.js";

const JOBS = [
  { key: "bg_payouts", everyMs: 60_000, run: (env) => retryPayouts(env) },
  { key: "bg_sweepandgo", everyMs: 5 * 60_000, run: (env) => (sgReady(env) ? syncSweepAndGo(env, "https://www.byebyedoody.com", { trigger: "background" }) : null) },
  { key: "bg_reminders", everyMs: 60 * 60_000, run: (env) => sendDueReminders(env) }
];
let lastLook = 0; // per-isolate: look at the database at most every 30 seconds

// Claim a job: succeeds for exactly one caller once the interval has passed.
async function claim(env, key, everyMs, now) {
  const r = await env.DB.prepare(
    `INSERT INTO integration_state (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
     WHERE CAST(integration_state.value AS INTEGER) <= ?`
  ).bind(key, String(now), now - everyMs).run();
  return Boolean(r.meta?.changes);
}

export async function backgroundTick(env, now = Date.now()) {
  if (!env.DB || now - lastLook < 30_000) return [];
  lastLook = now;
  const ran = [];
  for (const job of JOBS) {
    try {
      if (await claim(env, job.key, job.everyMs, now)) { await job.run(env); ran.push(job.key); }
    } catch (e) { console.error("Background job " + job.key + " failed:", e?.message || "error"); }
  }
  return ran;
}
export const _resetBackgroundForTests = () => { lastLook = 0; };
