// Sends due "time for your next cleanup" reminders. Called hourly by a scheduled GitHub Action,
// which first stores a one-time nonce in the database (only it has database access).
import { json } from "../../_shared/http.js";
import { sendDueReminders } from "../../_shared/reminders.js";

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ error: "no database" }, 503);
  let input; try { input = await request.json(); } catch { return json({ error: "bad request" }, 400); }
  const nonce = typeof input.nonce === "string" ? input.nonce.slice(0, 100) : "";
  if (nonce.length < 30) return json({ error: "unauthorized" }, 401);
  const used = await env.DB.prepare("DELETE FROM cron_nonces WHERE nonce = ? AND created_at >= datetime('now','-15 minutes')").bind(nonce).run();
  if (!used.meta?.changes) return json({ error: "unauthorized" }, 401);
  await env.DB.prepare("DELETE FROM cron_nonces WHERE created_at < datetime('now','-1 day')").run();
  const r = await sendDueReminders(env);
  return json({ ok: true, ...r });
}
