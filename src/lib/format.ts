// Currency, number, percentage, and address formatting helpers for Solfolio.

const SUPPORTED_CURRENCIES = ['USD', 'IDR', 'EUR', 'GBP'] as const;
type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

function isSupportedCurrency(code: string): code is SupportedCurrency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(code);
}

function fractionDigitsFor(currency: SupportedCurrency): number {
  return currency === 'IDR' ? 0 : 2;
}

function formatCurrency(value: number, currency: string): string {
  const resolved: SupportedCurrency = isSupportedCurrency(currency) ? currency : 'USD';
  const safeValue = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: resolved,
    minimumFractionDigits: fractionDigitsFor(resolved),
    maximumFractionDigits: fractionDigitsFor(resolved),
  }).format(safeValue);
}

function formatNumber(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

function formatPct(n: number): string {
  const safeValue = Number.isFinite(n) ? n : 0;
  const fixed = safeValue.toFixed(2);
  return safeValue > 0 ? `+${fixed}%` : `${fixed}%`;
}

function shortenAddress(addr: string, chars = 4): string {
  if (addr.length < chars * 2 + 3) return addr;
  return `${addr.slice(0, chars)}...${addr.slice(-chars)}`;
}

export { formatCurrency, formatNumber, formatPct, shortenAddress };
