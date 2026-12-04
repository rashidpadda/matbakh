"use server";

import { randomUUID } from "crypto";
import { clampQuantity, priceLines, spiceOrNull, toSnapshot } from "@/lib/pricing";
import { getBranchSettings } from "@/lib/server/branch-settings";
import { getCatalog } from "@/lib/server/catalog";
import { getStaffRole } from "@/lib/server/auth";
import { createOrder, findOrder, listOrders, nextOrderNumber, setPaymentStatus, updateOrderStatus } from "@/lib/server/orders";
import { getStripe, isStripeConfigured } from "@/lib/stripe";
import { BRANCH_ID } from "@/lib/seed-data";
import { isUaeMobile, normalizePhone } from "@/lib/format";
import type { CheckoutInput, OrderRecord, OrderStatus, StaffRole } from "@/lib/types";

export async function placeOrder(input: CheckoutInput) {
  const name = input.customerName.trim();
  const phone = normalizePhone(input.customerPhone);
  const address = input.address.trim();
  const notes = input.notes.trim();
  const settings = await getBranchSettings();
  const zone = settings.delivery_zones.find((entry) => entry.id === input.zoneId) ?? null;

  if (name.length < 2 || name.length > 80) return fail("name");
  if (!isUaeMobile(phone)) return fail("phone");
  if (address.length < 8 || address.length > 240) return fail("address");
  if (!zone) return fail("zone");
  if (input.paymentMethod !== "cod" && input.paymentMethod !== "stripe") return fail("payment");
  if (notes.length > 400) return fail("notes");
  if (!input.lines.length || input.lines.length > 30) return fail("empty");

  const catalog = await getCatalog();
  const priced = priceLines(catalog, input.lines);
  if (priced.some((line) => line == null)) return fail("missing");
  const lines = priced.filter((line): line is NonNullable<typeof line> => line != null);
  const soldout = lines.find((line) => !line.item.is_available);
  if (soldout) {
    return {
      ok: false as const,
      error: "soldout" as const,
      name_en: soldout.item.name_en,
      name_ar: soldout.item.name_ar,
    };
  }

  const snapshots = lines.map((line) =>
    toSnapshot(
      line.item,
      line.portion,
      spiceOrNull(line.item, line.line.spice),
      line.line.addonIds,
      clampQuantity(line.quantity),
      line.unit,
    ),
  );
  const subtotal = snapshots.reduce((sum, line) => sum + line.line_total_aed, 0);
  const total = subtotal + zone.fee_aed;
  if (input.paymentMethod === "stripe" && !isStripeConfigured()) return fail("stripe_config");

  const order: OrderRecord = {
    id: randomUUID(),
    order_number: await nextOrderNumber(),
    branch_id: BRANCH_ID,
    customer_id: null,
    customer_name: name,
    customer_phone: phone,
    delivery_area: zone.id,
    delivery_address: address,
    order_notes: notes || null,
    items: snapshots,
    subtotal_aed: subtotal,
    delivery_fee_aed: zone.fee_aed,
    total_aed: total,
    payment_method: input.paymentMethod,
    payment_status: "pending",
    order_status: "new",
    created_at: new Date().toISOString(),
  };

  try {
    await createOrder(order);
  } catch {
    return fail("save");
  }

  if (input.paymentMethod === "cod") {
    return { ok: true as const, order, clientSecret: null };
  }

  const stripe = getStripe();
  if (!stripe) return fail("stripe_config");
  try {
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: "aed",
      automatic_payment_methods: { enabled: true },
      metadata: { order_number: order.order_number, branch_id: BRANCH_ID },
      description: `Al Taj Al Ramady ${order.order_number}`,
    });
    return { ok: true as const, order, clientSecret: intent.client_secret };
  } catch {
    await setPaymentStatus(order.order_number, "failed");
    return fail("stripe");
  }
}

export async function finalizeStripePayment(orderNumber: string, paymentIntentId: string) {
  const stripe = getStripe();
  if (!stripe) return fail("stripe_config");
  try {
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (intent.status !== "succeeded" || intent.metadata.order_number !== orderNumber) {
      await setPaymentStatus(orderNumber, "failed");
      return fail("unpaid");
    }
    await setPaymentStatus(orderNumber, "paid");
    const orders = await listOrders();
    const order = orders.find((entry) => entry.order_number === orderNumber) ?? null;
    return { ok: true as const, order };
  } catch {
    return fail("stripe");
  }
}

export async function lookupOrder(orderNumber: string, phone: string) {
  const normalized = normalizePhone(phone);
  if (!isUaeMobile(normalized) || orderNumber.trim().length < 4) return fail("lookup");
  const order = await findOrder(orderNumber.trim(), normalized);
  if (!order) return fail("notfound");
  return { ok: true as const, order };
}

export async function advanceOrder(id: string, status: OrderStatus) {
  const role = await getStaffRole();
  if (!role) return fail("auth");
  const orders = await listOrders();
  const current = orders.find((order) => order.id === id);
  if (!current) return fail("missing");
  if (!canTransition(role, current.order_status, status)) return fail("status");
  const updated = await updateOrderStatus(id, status);
  if (!updated) return fail("save");
  return { ok: true as const, order: updated };
}

function canTransition(role: StaffRole, from: OrderStatus, to: OrderStatus) {
  const forward: Partial<Record<OrderStatus, OrderStatus[]>> = {
    new: ["preparing"],
    preparing: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
  };
  if (forward[from]?.includes(to)) return true;
  if (role === "admin" && (from === "new" || from === "preparing") && to === "cancelled") return true;
  return false;
}

function fail(error: string) {
  return { ok: false as const, error };
}
