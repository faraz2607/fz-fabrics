export function formatCompactNumber(value: number): string {
  const absolute = Math.abs(value);
  const units: [number, string][] = [
    [10_000_000, "Cr"],
    [100_000, "L"],
    [1_000, "k"],
  ];
  const unit = units.find(([threshold]) => absolute >= threshold);
  if (!unit) return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
  const compact = value / unit[0];
  return `${Number(compact.toFixed(2))}${unit[1]}`;
}
