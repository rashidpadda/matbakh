import type { Metadata } from "next";
import { siteUrl } from "@/lib/site-config";

export function pageAlternates(locale: string, path = ""): Metadata["alternates"] {
  const suffix = path.startsWith("/") ? path : path ? `/${path}` : "";
  return {
    canonical: `${siteUrl}/${locale}${suffix}`,
    languages: {
      "en-AE": `${siteUrl}/en${suffix}`,
      "ar-AE": `${siteUrl}/ar${suffix}`,
      "x-default": `${siteUrl}/en${suffix}`,
    },
  };
}

export function socialMeta(locale: string, title: string, description: string, path = ""): Pick<Metadata, "openGraph" | "twitter"> {
  const suffix = path.startsWith("/") ? path : path ? `/${path}` : "";
  return {
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${locale}${suffix}`,
      siteName: "Al Taj Al Ramady",
      locale: locale === "ar" ? "ar_AE" : "en_AE",
      alternateLocale: locale === "ar" ? ["en_AE"] : ["ar_AE"],
      type: "website",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
