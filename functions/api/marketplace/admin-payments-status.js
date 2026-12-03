// Owner-only health check for money flow: is the platform Stripe account able to take payments,
// pay out to the owner's bank, and pay pros (Connect)? Read-only; shows no full account numbers.
import { requireUser } from "../../_shared/marketplace-auth.js";
import { json, sameOrigin, activeAccount } from "../../_shared/http.js";
import { stripe, paymentsMode } from "../../_shared/stripe.js";

export async function onRequestGet({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "Request origin could not be verified." }, 403);
  const auth = await requireUser(request, env, ["admin"]);
  if (auth.response) return auth.response;
  if (!(await activeAccount(env, auth.user))) return json({ error: "Administrator account is not active." }, 403);
  const out = { mode: paymentsMode(env) };
  try {
    const a = await stripe(env, "GET", "/account");
    const bank = (a.external_accounts?.data || [])[0];
    out.platform = {
      chargesEnabled: !!a.charges_enabled, payoutsEnabled: !!a.payouts_enabled, detailsSubmitted: !!a.details_submitted,
      payoutSchedule: a.settings?.payouts?.schedule?.interval || null,
      bank: bank ? { name: bank.bank_name || bank.brand || null, last4: bank.last4 || null } : null,
      requirementsDue: (a.requirements?.currently_due || []).length, disabledReason: a.requirements?.disabled_reason || null
    };
  } catch (e) { out.platformError = e.message; }
  try { const l = await stripe(env, "GET", "/accounts?limit=3"); out.connect = { ok: true, connectedAccounts: (l.data || []).length }; }
  catch (e) { out.connect = { ok: false, error: e.message }; }
  try { const b = await stripe(env, "GET", "/balance"); out.balance = { availableCents: (b.available || []).reduce((s, x) => s + (x.amount || 0), 0), pendingCents: (b.pending || []).reduce((s, x) => s + (x.amount || 0), 0) }; }
  catch (e) { out.balanceError = e.message; }
  return json(out);
}
