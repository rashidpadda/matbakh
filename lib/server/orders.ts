import { promises as fs } from "fs";
import path from "path";
import { connection } from "next/server";
import { isKitchenVisible } from "@/lib/pricing";
import { createPublicClient, createServiceClient, createStaffWriter, isSupabaseAdminConfigured, isSupabaseConfigured } from "@/lib/supabase";
import type { OrderRecord, OrderStatus, PaymentStatus } from "@/lib/types";

const ordersPath = path.join(process.cwd(), "data", "orders.json");

export function dataMode(): "supabase" | "file" {
  return isSupabaseAdminConfigured() || isSupabaseConfigured() ? "supabase" : "file";
}

export async function listOrders(): Promise<OrderRecord[]> {
  await connection();
  const service = createServiceClient();
  if (service) {
    const { data, error } = await service.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
    if (!error && data) return (data as OrderRecord[]).map(normalizeOrder);
  }
  const writer = await createStaffWriter();
  if (writer && writer !== service) {
    const { data, error } = await writer.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
    if (!error && data && data.length > 0) return (data as OrderRecord[]).map(normalizeOrder);
  }
  const pub = createPublicClient();
  if (pub && pub !== service) {
    const { data, error } = await pub.from("orders").select("*").order("created_at", { ascending: false }).limit(200);
    if (!error && data) return (data as OrderRecord[]).map(normalizeOrder);
  }
  return readFileOrders();
}

export async function createOrder(order: OrderRecord) {
  const supabase = createServiceClient() ?? createPublicClient();
  if (supabase) {
    const { error } = await supabase.from("orders").insert(order);
    if (error) throw new Error(error.message);
    return;
  }
  const orders = await readFileOrders();
  orders.unshift(order);
  await writeFileOrders(orders);
}

export async function updateOrderStatus(id: string, status: OrderStatus) {
  const writer = (await createStaffWriter()) ?? createServiceClient();
  if (writer) {
    const { data, error } = await writer.from("orders").update({ order_status: status }).eq("id", id).select("*").maybeSingle();
    if (!error && data) return normalizeOrder(data as OrderRecord);
    if (error && isSupabaseAdminConfigured()) throw new Error(error.message);
  }
  const orders = await readFileOrders();
  const index = orders.findIndex((order) => order.id === id);
  if (index < 0) return null;
  orders[index] = { ...orders[index], order_status: status };
  await writeFileOrders(orders);
  return orders[index];
}

export async function setPaymentStatus(orderNumber: string, status: PaymentStatus) {
  if (isSupabaseAdminConfigured()) {
    const supabase = createServiceClient();
    if (supabase) {
      const { error } = await supabase
        .from("orders")
        .update({ payment_status: status })
        .eq("order_number", orderNumber);
      if (error) throw new Error(error.message);
      return;
    }
  }
  const orders = await readFileOrders();
  const index = orders.findIndex((order) => order.order_number === orderNumber);
  if (index < 0) return;
  orders[index] = { ...orders[index], payment_status: status };
  await writeFileOrders(orders);
}

export async function findOrder(orderNumber: string, phone: string) {
  const orders = await listOrders();
  return (
    orders.find(
      (order) => order.order_number.toLowerCase() === orderNumber.toLowerCase() && order.customer_phone === phone,
    ) ?? null
  );
}

export async function nextOrderNumber() {
  const orders = await listOrders();
  const nums = orders.map((order) => Number(order.order_number.replace(/\D/g, ""))).filter((value) => value > 0);
  const next = Math.max(1041, ...nums) + 1;
  return `SHJ-${next}`;
}

export function visibleToKitchen(orders: OrderRecord[]) {
  return orders.filter(isKitchenVisible);
}

async function readFileOrders(): Promise<OrderRecord[]> {
  try {
    const raw = await fs.readFile(ordersPath, "utf8");
    const parsed = JSON.parse(raw) as OrderRecord[];
    return Array.isArray(parsed) ? parsed.map(normalizeOrder) : [];
  } catch {
    return [];
  }
}

async function writeFileOrders(orders: OrderRecord[]) {
  await fs.mkdir(path.dirname(ordersPath), { recursive: true });
  await fs.writeFile(ordersPath, JSON.stringify(orders, null, 2));
}

function normalizeOrder(order: OrderRecord): OrderRecord {
  return {
    ...order,
    subtotal_aed: Number(order.subtotal_aed),
    delivery_fee_aed: Number(order.delivery_fee_aed),
    total_aed: Number(order.total_aed),
    items: Array.isArray(order.items) ? order.items : [],
  };
}
