import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/server/catalog";

export async function GET() {
  const items = await getCatalog();
  return NextResponse.json(items);
}
