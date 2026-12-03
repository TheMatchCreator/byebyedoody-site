// byebyedoody-cron: Cloudflare scheduled Worker (owner request 2026-12-03).
// GitHub's scheduled Actions were only firing about once a day, so this Worker now drives the site's
// background jobs on Cloudflare's own clock:
//   every 5 minutes  -> /api/cron/sweepandgo (Sweep&Go lead sync backup + pro payout release)
//   minute 17 hourly -> /api/cron/reminders  (next-cleanup reminder emails)
// Each call is authorised the same way as before: a one-time nonce written straight into the
// production database (this Worker is bound to it as DB), which the site deletes when it uses it.
const SITE = "https://www.byebyedoody.com";

async function call(env, path) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const nonce = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  await env.DB.prepare("INSERT INTO cron_nonces (nonce) VALUES (?)").bind(nonce).run();
  const r = await fetch(SITE + path, { method: "POST", headers: { "Content-Type": "application/json", "User-Agent": "byebyedoody-cron" }, body: JSON.stringify({ nonce }) });
  const text = (await r.text()).slice(0, 300);
  console.log(path, r.status, text);
  return r.status;
}

export default {
  async scheduled(event, env, ctx) {
    const jobs = [call(env, "/api/cron/sweepandgo")];
    if (new Date(event.scheduledTime).getUTCMinutes() === 15) jobs.push(call(env, "/api/cron/reminders"));
    ctx.waitUntil(Promise.allSettled(jobs).then(() =>
      env.DB.prepare("DELETE FROM cron_nonces WHERE created_at < datetime('now','-1 day')").run().catch(() => {})));
  },
  async fetch() { return new Response("byebyedoody-cron: scheduled jobs only", { status: 200 }); }
};
