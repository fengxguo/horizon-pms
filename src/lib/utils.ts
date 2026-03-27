import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import { v4 as uuidv4 } from "uuid";

/**
 * Merge Tailwind CSS class names with conflict resolution.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format an integer amount in cents to a USD currency string.
 * Example: 123456 → "$1,234.56"
 */
export function formatCents(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

/**
 * Parse a dollar string (e.g. "1234.56" or "1,234.56") into cents (integer).
 * Returns 0 for invalid input.
 */
export function parseCents(dollars: string): number {
  if (!dollars) return 0;
  const cleaned = dollars.replace(/[^0-9.\-]/g, "");
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) return 0;
  return Math.round(parsed * 100);
}

/**
 * Format a date using date-fns.
 * Accepts Date objects, ISO strings, or timestamps.
 * Default format: "MMM d, yyyy" → "Jan 5, 2026"
 */
export function formatDate(
  date: Date | string | number,
  formatStr: string = "MMM d, yyyy"
): string {
  const d = typeof date === "string" ? parseISO(date) : new Date(date);
  return format(d, formatStr);
}

/**
 * Format a check-in / check-out date range.
 * Example: "Jan 5 – Jan 12, 2026"
 */
export function formatDateRange(
  checkin: Date | string,
  checkout: Date | string
): string {
  const cin = typeof checkin === "string" ? parseISO(checkin) : checkin;
  const cout = typeof checkout === "string" ? parseISO(checkout) : checkout;

  const sameYear = cin.getFullYear() === cout.getFullYear();
  const sameMonth =
    sameYear && cin.getMonth() === cout.getMonth();

  if (sameMonth) {
    return `${format(cin, "MMM d")} – ${format(cout, "d, yyyy")}`;
  }
  if (sameYear) {
    return `${format(cin, "MMM d")} – ${format(cout, "MMM d, yyyy")}`;
  }
  return `${format(cin, "MMM d, yyyy")} – ${format(cout, "MMM d, yyyy")}`;
}

/**
 * Generate a unique share token (UUID v4).
 */
export function generateShareToken(): string {
  return uuidv4();
}
