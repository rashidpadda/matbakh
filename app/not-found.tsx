import Link from "next/link";
import { getBranchSettings } from "@/lib/server/branch-settings";

export default async function RootNotFound() {
  const shop = await getBranchSettings();
  return (
    <html lang="en">
      <body style={{ fontFamily: "sans-serif", margin: 0, minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <Link href="/en" style={{ color: "#0F172A" }}>
          {shop.name_en}
        </Link>
      </body>
    </html>
  );
}
