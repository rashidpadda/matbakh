/** Admin edits to interface text. Keys are dotted message paths, for example "hero.order". */
export type TextOverrides = Record<string, { en?: string; ar?: string }>;

type Messages = { [key: string]: string | Messages };

export function flattenMessages(messages: Messages, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[path] = value;
    else Object.assign(out, flattenMessages(value, path));
  }
  return out;
}

function placeholders(text: string) {
  return new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]));
}

/**
 * An edit may only use the placeholders the original text has, so a typo cannot break the page.
 * Returns the cleaned text, or null when the edit is not usable.
 */
export function cleanOverride(base: string, value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().slice(0, 1000);
  if (!text) return null;
  if (/<\/?\w/.test(text)) return null;
  const allowed = placeholders(base);
  const stripped = text.replace(/\{(\w+)\}/g, (match, name: string) => (allowed.has(name) ? "" : match));
  if (/[{}]/.test(stripped)) return null;
  return text;
}

/** Returns a copy of the message tree with the admin's edits for one language applied. */
export function applyOverrides<T extends Messages>(messages: T, overrides: TextOverrides, locale: "en" | "ar"): T {
  const copy = structuredClone(messages) as Messages;
  for (const [path, value] of Object.entries(overrides)) {
    const text = value[locale];
    if (!text) continue;
    const parts = path.split(".");
    let node: Messages = copy;
    for (const part of parts.slice(0, -1)) {
      const next = node[part];
      if (typeof next !== "object") {
        node = {};
        break;
      }
      node = next;
    }
    const leaf = parts[parts.length - 1];
    if (typeof node[leaf] === "string" && cleanOverride(node[leaf] as string, text)) node[leaf] = text;
  }
  return copy as T;
}
