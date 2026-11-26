import { stripe, PRICE_LOOKUP_KEYS, TRIAL_DAYS, siteUrl } from "../lib/stripe.js";

// POST /api/checkout  (form fields: plan=explorer|globetrotter, period=monthly|yearly)
// Creates a Stripe-hosted Checkout Session with Managed Payments and redirects to it.
export async function POST(request) {
  const form = await request.formData();
  const plan = String(form.get("plan") || "");
  const period = String(form.get("period") || "monthly");
  const lookupKey = PRICE_LOOKUP_KEYS[plan]?.[period];
  if (!lookupKey) {
    return new Response("Unknown plan", { status: 400 });
  }

  const origin = siteUrl(request);
  try {
    const prices = await stripe.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
    const price = prices.data[0];
    if (!price) throw new Error(`No active price for lookup key ${lookupKey}`);

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: price.id, quantity: 1 }],
      // Stripe acts as merchant of record: global tax, fraud and disputes.
      // Adaptive Pricing (local currency) is enabled automatically.
      managed_payments: { enabled: true },
      subscription_data: {
        trial_period_days: TRIAL_DAYS[period],
        metadata: { plan, period },
      },
      allow_promotion_codes: true,
      success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscribe.html`,
      metadata: { plan, period },
    });

    return Response.redirect(session.url, 303);
  } catch (err) {
    console.error("checkout_session_failed", { plan, period, message: err.message });
    return Response.redirect(`${origin}/subscribe.html?error=checkout`, 303);
  }
}
