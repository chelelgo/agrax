import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * An `<input type="date">` value (YYYY-MM-DD) as the ISO datetime the API
 * requires, pinned to UTC midnight so the stored day is the day that was picked.
 * `days` shifts the result, e.g. to derive a withdrawal end date.
 */
export function dateInputToIso(value: string, days = 0): string {
  return new Date(Date.parse(`${value}T00:00:00Z`) + days * 86_400_000).toISOString();
}
