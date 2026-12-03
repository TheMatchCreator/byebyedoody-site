// Site-wide middleware.
// 1) Send visitors on the bare domain (byebyedoody.com) to www.byebyedoody.com. Sign-in only allows the www
//    address, so without this, signing up failed with "Callback URL mismatch" for anyone who typed the short
//    address (common on iPhones). Only page loads (GET/HEAD) are redirected, so webhooks are never affected.
// 2) Run the site's built-in background jobs after each response (see _shared/background.js).
import { backgroundTick } from "./_shared/background.js";

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  if (url.hostname === "byebyedoody.com" && (request.method === "GET" || request.method === "HEAD")) {
    url.hostname = "www.byebyedoody.com";
    return Response.redirect(url.toString(), 301);
  }
  const response = await context.next();
  try { if (context.env?.DB) context.waitUntil(backgroundTick(context.env)); } catch { /* never affect the visitor */ }
  return response;
}
