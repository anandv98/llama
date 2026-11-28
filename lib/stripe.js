import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is not set. Add it with `vercel env add STRIPE_SECRET_KEY`.");
}

// The SDK pins its own API version (2026-11-18.endive), which supports Managed Payments.
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Plans offered on subscribe.html, keyed to the Stripe price lookup keys.
export const PRICE_LOOKUP_KEYS = {
  explorer: { monthly: "explorer_monthly", yearly: "explorer_yearly" },
  globetrotter: { monthly: "globetrotter_monthly", yearly: "globetrotter_yearly" },
};

// "Together" add-on (invite up to 5 friends). Monthly only: Checkout can't mix
// billing intervals, so it can be added to monthly plans only.
export const TOGETHER_LOOKUP_KEY = "together_monthly";

// Monthly plans get a 7-day trial; annual plans get one month free.
export const TRIAL_DAYS = { monthly: 7, yearly: 30 };

export function siteUrl(request) {
  return process.env.SITE_URL || new URL(request.url).origin;
}
