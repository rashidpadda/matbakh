import { cookies } from "next/headers";
import { STAFF_COOKIE, verifyStaffToken } from "@/lib/staff-token";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase";
import type { StaffRole } from "@/lib/types";

export async function getStaffRole(): Promise<StaffRole | null> {
  const jar = await cookies();
  const demo = verifyStaffToken(jar.get(STAFF_COOKIE)?.value);
  if (demo) return demo;
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: row } = await supabase
    .from("staff_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .limit(1)
    .maybeSingle();
  if (row?.role === "admin" || row?.role === "kitchen") return row.role;
  return null;
}
