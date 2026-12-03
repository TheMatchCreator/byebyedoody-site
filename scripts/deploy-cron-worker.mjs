// Deploys workers/cron/index.js as the "byebyedoody-cron" Worker with a D1 binding to the production
// database and a */5 schedule, using the Cloudflare API (no wrangler needed).
import { readFileSync } from "node:fs";
const RAW = String(process.env.CLOUDFLARE_API_TOKEN || "");
const TOKEN = (RAW.match(/[A-Za-z0-9_-]{30,}/g) || []).sort((a, b) => b.length - a.length)[0] || "";
const ACCOUNT = "7b5e41c1cbfb0ed1280523fcebd5936c";
const NAME = "byebyedoody-cron";
const api = async (path, options = {}) => {
  const r = await fetch("https://api.cloudflare.com/client/v4" + path, { ...options, headers: { Authorization: "Bearer " + TOKEN, ...(options.headers || {}) } });
  const b = await r.json().catch(() => ({}));
  if (!r.ok || b.success === false) throw new Error(path + ": " + ((b.errors || []).map((e) => `${e.code} ${e.message}`).join("; ") || "HTTP " + r.status));
  return b.result;
};
const db = (await api(`/accounts/${ACCOUNT}/d1/database?name=byebyedoody-marketplace-prod`)).find((d) => d.name === "byebyedoody-marketplace-prod");
if (!db) throw new Error("production database not found");
const form = new FormData();
form.append("metadata", JSON.stringify({
  main_module: "index.js", compatibility_date: "2026-11-01",
  bindings: [{ type: "d1", name: "DB", id: db.uuid }]
}));
form.append("index.js", new Blob([readFileSync("workers/cron/index.js")], { type: "application/javascript+module" }), "index.js");
await api(`/accounts/${ACCOUNT}/workers/scripts/${NAME}`, { method: "PUT", body: form });
console.log("Worker uploaded.");
await api(`/accounts/${ACCOUNT}/workers/scripts/${NAME}/schedules`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify([{ cron: "*/5 * * * *" }]) });
console.log("Schedule set: every 5 minutes.");
const s = await api(`/accounts/${ACCOUNT}/workers/scripts/${NAME}/schedules`);
console.log("Schedules now:", JSON.stringify(s.schedules || s));
