import { DateKey } from "@/types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Converts a Date (or ISO string) to a "YYYY-MM-DD" key using LOCAL time,
 * so a game logged at 11pm groups under the day the player actually experienced it. */
export function toDateKey(input: Date | string): DateKey {
  const d = typeof input === "string" ? new Date(input) : input;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): DateKey {
  return toDateKey(new Date());
}

export function keyToDate(key: DateKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function isSameDateKey(a: DateKey, b: DateKey): boolean {
  return a === b;
}

/** Builds a 6x7 grid of dates (Sunday-start) covering the given month, including
 * the leading/trailing days from adjacent months needed to fill whole weeks. */
export function buildMonthGrid(year: number, month: number): Date[] {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay(); // 0 = Sunday
  const gridStart = new Date(year, month, 1 - startOffset);

  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    days.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  }
  return days;
}
