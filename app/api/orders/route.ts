import { NextResponse } from "next/server";
import { getStaffRole } from "@/lib/server/auth";
import { dataMode, listOrders } from "@/lib/server/orders";

export async function GET() {
  const role = await getStaffRole();
  if (!role) return NextResponse.json({ error: "auth" }, { status: 401 });
  const orders = await listOrders();
  return NextResponse.json({ orders, mode: dataMode(), role });
}
