/** short number for the UI: 950 / 1.2K / 34K / 5.6M / 7.8B */
export function fmt(n: number): string {
  if (n < 10) return n > 0 && n < 1 ? n.toFixed(1) : Math.floor(n).toString();
  if (n < 1000) return Math.round(n).toString();
  if (n < 1e6) return (n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'K';
  if (n < 1e9) return (n / 1e6).toFixed(1) + 'M';
  return (n / 1e9).toFixed(1) + 'B';
}
