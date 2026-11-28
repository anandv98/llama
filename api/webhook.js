import { stripe } from "../lib/stripe.js";

// POST /api/webhook — receives events from Stripe.
// Signature verification needs the raw request body, so read it as text.
export async function POST(request) {
  const signature = request.headers.get("stripe-signature");
  const body = await request.text();

  let event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("webhook_signature_invalid", err.message);
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const s = event.data.object;
        // TODO: once Llama has user accounts, grant plan access here (s.customer, s.metadata.plan),
        // and enable friend invites (up to 5) when s.metadata.together === "yes".
        console.log("subscription_started", {
          customer: s.customer,
          plan: s.metadata?.plan,
          period: s.metadata?.period,
          together: s.metadata?.together === "yes",
        });
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object;
        // Lists every item, so the Together add-on shows up next to the plan.
        console.log("subscription_updated", {
          id: sub.id,
          status: sub.status,
          prices: sub.items.data.map((i) => i.price?.lookup_key),
        });
        break;
      }
      case "customer.subscription.deleted":
        await refundUnusedTime(event.data.object);
        break;
      case "invoice.payment_failed": {
        // Smart Retries and Stripe's failed-payment emails handle recovery; log for visibility.
        const inv = event.data.object;
        console.warn("invoice_payment_failed", { invoice: inv.id, customer: inv.customer, attempt: inv.attempt_count });
        break;
      }
      default:
        break;
    }
  } catch (err) {
    // Returning 500 makes Stripe retry the event later.
    console.error("webhook_handler_failed", { type: event.type, id: event.id, message: err.message });
    return new Response("Handler error", { status: 500 });
  }

  return Response.json({ received: true });
}

// Terms of service: cancellations are refunded pro rata for the unused part of the paid period.
async function refundUnusedTime(sub) {
  const item = sub.items.data[0];
  const canceledAt = sub.ended_at || sub.canceled_at;
  if (!item || !canceledAt || !sub.latest_invoice) return;

  const { current_period_start: start, current_period_end: end } = item;
  const unused = Math.max(0, Math.min(1, (end - canceledAt) / (end - start)));
  if (unused === 0) return;

  const invoiceId = typeof sub.latest_invoice === "string" ? sub.latest_invoice : sub.latest_invoice.id;
  const payments = await stripe.invoicePayments.list({ invoice: invoiceId, status: "paid", limit: 1 });
  const paymentIntentId = payments.data[0]?.payment?.payment_intent;
  if (!paymentIntentId) {
    // Nothing was paid (for example, canceled during the free trial).
    console.log("refund_skipped_no_payment", { subscription: sub.id });
    return;
  }

  const pi = await stripe.paymentIntents.retrieve(
    typeof paymentIntentId === "string" ? paymentIntentId : paymentIntentId.id
  );
  const amount = Math.floor(pi.amount_received * unused);
  if (amount <= 0) return;

  const refund = await stripe.refunds.create(
    {
      payment_intent: pi.id,
      amount,
      reason: "requested_by_customer",
      metadata: { subscription: sub.id, policy: "prorata_cancellation", unused_fraction: unused.toFixed(4) },
    },
    // Stripe can deliver the same event more than once; this prevents double refunds.
    { idempotencyKey: `prorata-refund-${sub.id}` }
  );
  console.log("prorata_refund_issued", { subscription: sub.id, refund: refund.id, amount, currency: pi.currency });
}
