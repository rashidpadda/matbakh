export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function formatAed(value: number, locale: string) {
  const number = new Intl.NumberFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE", {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return locale === "ar" ? `${number} د.إ` : `AED ${number}`;
}

export function formatWhen(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE", {
    timeZone: "Asia/Dubai",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatKg(value: number, locale: string) {
  const number = new Intl.NumberFormat(locale === "ar" ? "ar-AE-u-nu-latn" : "en-AE", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  }).format(value);
  return locale === "ar" ? `${number} كغ` : `${number} kg`;
}

export function dubaiDayBounds(now = new Date()) {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dubai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return {
    date,
    start: new Date(`${date}T00:00:00+04:00`),
    end: new Date(`${date}T23:59:59.999+04:00`),
  };
}

export function isTodayInDubai(iso: string, now = new Date()) {
  const { start, end } = dubaiDayBounds(now);
  const time = new Date(iso).getTime();
  return time >= start.getTime() && time <= end.getTime();
}

function minutesOf(clock: string) {
  const [hour, minute] = clock.split(":").map(Number);
  return (hour || 0) * 60 + (minute || 0);
}

/** Opening hours come from the admin. A closing time before the opening time runs past midnight. */
export function isKitchenOpen(opens: string, closes: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dubai",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  const mins = hour * 60 + minute;
  const start = minutesOf(opens);
  const end = minutesOf(closes);
  if (start === end) return true;
  return start < end ? mins >= start && mins < end : mins >= start || mins < end;
}

export function normalizePhone(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("971")) return digits;
  if (digits.startsWith("00")) return normalizePhone(digits.slice(2));
  if (digits.startsWith("0")) return `971${digits.slice(1)}`;
  if (digits.startsWith("5")) return `971${digits}`;
  return digits;
}

export function isUaeMobile(input: string) {
  return /^9715\d{8}$/.test(normalizePhone(input));
}

export function displayPhone(input: string) {
  const phone = normalizePhone(input);
  if (!/^9715\d{8}$/.test(phone)) return input;
  return `+971 ${phone.slice(3, 5)} ${phone.slice(5, 8)} ${phone.slice(8)}`;
}
