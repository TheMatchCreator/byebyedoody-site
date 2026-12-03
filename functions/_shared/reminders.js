// Sends due "time for your next cleanup" reminder emails (shared by the cron endpoint and the
// site's built-in background tick).
import { decryptPrivate } from "./crypto.js";
import { sendEmail } from "./email.js";

const SERVICE = { one_time: "cleanup", weekly: "weekly cleanup", twice_weekly: "twice-weekly cleanup", custom: "cleanup" };

export async function sendDueReminders(env) {
  const due = (await env.DB.prepare(
    `SELECT m.id, m.request_id, r.service_type, r.service_zip, c.contact_email_ciphertext
       FROM rebook_reminders m JOIN customer_profiles c ON c.user_id = m.customer_id JOIN service_requests r ON r.id = m.request_id
      WHERE m.sent_at IS NULL AND m.due_at <= datetime('now') AND c.reminders_opt_in = 1 AND c.contact_email_ciphertext IS NOT NULL
      LIMIT 100`).all()).results || [];
  const site = "https://www.byebyedoody.com";
  let sent = 0;
  for (const m of due) {
    let to = ""; try { to = await decryptPrivate(m.contact_email_ciphertext, env); } catch { continue; }
    const weekly = m.service_type === "one_time" ? `\nWant it handled every week? Tap "Make it weekly" on the same page and never think about it again.` : "";
    const r = await sendEmail(env, {
      to,
      subject: "🐾 Time for your next yard cleanup?",
      text: `Hi! It's about time for your next ${SERVICE[m.service_type] || "cleanup"} in ${m.service_zip}.

Book again in one tap (same address and details): ${site}/app/?rebook=${m.request_id}${weekly}

Local pros get it live, and you only pay after one accepts.

To stop these reminders, open ${site}/app/ and turn off "Reminder emails".
ByeByeDoody`
    });
    await env.DB.prepare("UPDATE rebook_reminders SET sent_at = ? WHERE id = ?").bind(r.ok ? new Date().toISOString() : "failed", m.id).run();
    if (r.ok) sent++;
  }
  return { due: due.length, sent };
}
