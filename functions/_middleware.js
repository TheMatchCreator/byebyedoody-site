// Runs the site's built-in background jobs after each response (see _shared/background.js).
import { backgroundTick } from "./_shared/background.js";

export async function onRequest(context) {
  const response = await context.next();
  try { if (context.env?.DB) context.waitUntil(backgroundTick(context.env)); } catch { /* never affect the visitor */ }
  return response;
}
