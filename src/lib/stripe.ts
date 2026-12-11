import Stripe from "stripe";
export function stripe() { const k = process.env.STRIPE_SECRET_KEY; if (!k) throw new Error("Payments are not configured yet (STRIPE_SECRET_KEY is missing)."); return new Stripe(k); }
