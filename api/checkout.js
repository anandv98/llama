import { stripe, PRICE_LOOKUP_KEYS, TOGETHER_LOOKUP_KEY, TRIAL_DAYS, siteUrl } from "../lib/stripe.js";

// POST /api/checkout
//   form fields: plan=explorer|globetrotter, period=monthly|yearly, together=on (optional add-on)
// Creates a Stripe-hosted Checkout Session with Managed Payments and redirects to it.
export async function POST(request) {
  const form = await request.formData();
  const plan = String(form.get("plan") || "");
  const period = String(form.get("period") || "monthly");
  const lookupKey = PRICE_LOOKUP_KEYS[plan]?.[period];
  if (!lookupKey) {
    return new Response("Unknown plan", { status: 400 });
  }
  const wantsTogether = form.get("together") === "on";
  // Together is a monthly add-on; Checkout can't combine it with a yearly plan.
  if (wantsTogether && period !== "monthly") {
    return new Response("Together can only be added to a monthly plan", { status: 400 });
  }
  const together = wantsTogether ? "yes" : "no";

  const origin = siteUrl(request);
  try {
    const keys = wantsTogether ? [lookupKey, TOGETHER_LOOKUP_KEY] : [lookupKey];
    const prices = await stripe.prices.list({ lookup_keys: keys, active: true, limit: keys.length });
    const byKey = Object.fromEntries(prices.data.map((p) => [p.lookup_key, p]));
    const missing = keys.filter((k) => !byKey[k]);
    if (missing.length) throw new Error(`No active price for lookup key(s) ${missing.join(", ")}`);

    // Plan and add-on share one subscription: one invoice, one renewal date, one trial.
    const line_items = keys.map((k) => ({ price: byKey[k].id, quantity: 1 }));

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items,
      // Stripe acts as merchant of record: global tax, fraud and disputes.
      // Adaptive Pricing (local currency) is enabled automatically.
      managed_payments: { enabled: true },
      subscription_data: {
        trial_period_days: TRIAL_DAYS[period],
        metadata: { plan, period, together },
      },
      allow_promotion_codes: true,
      success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscribe.html`,
      metadata: { plan, period, together },
    });

    return Response.redirect(session.url, 303);
  } catch (err) {
    console.error("checkout_session_failed", { plan, period, together, message: err.message });
    return Response.redirect(`${origin}/subscribe.html?error=checkout`, 303);
  }
}
