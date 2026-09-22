export function formatCurrency(amount: number, symbol: string = "$"): string {
  const isNegative = amount < 0;
  const abs = Math.abs(amount).toFixed(2);
  return `${isNegative ? "-" : ""}${symbol}${abs}`;
}

export function formatSignedCurrency(amount: number, symbol: string = "$"): string {
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  const abs = Math.abs(amount).toFixed(2);
  return `${sign}${symbol}${abs}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

export function monthLabel(year: number, month: number): string {
  const d = new Date(year, month, 1);
  return d.toLocaleDateString(undefined, { month: "short" });
}

export function toPercent(value: number): string {
  return `${Math.round(value)}%`;
}
