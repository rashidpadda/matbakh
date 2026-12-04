import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { setPaymentStatus } from "@/lib/server/orders";
import { getStripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) return NextResponse.json({ error: "stripe" }, { status: 501 });
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "signature" }, { status: 400 });

  try {
    const event = stripe.webhooks.constructEvent(body, signature, secret);
    if (event.type === "payment_intent.succeeded" || event.type === "payment_intent.payment_failed") {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderNumber = intent.metadata.order_number;
      if (orderNumber) {
        await setPaymentStatus(orderNumber, event.type === "payment_intent.succeeded" ? "paid" : "failed");
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
}
