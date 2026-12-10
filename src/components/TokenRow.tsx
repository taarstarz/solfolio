// TokenRow: single token row for the Solfolio portfolio list.
import { formatCurrency, formatNumber, formatPct } from '../lib/format';

export interface TokenRowProps {
  symbol: string;
  name: string;
  logoUrl?: string;
  balance: number;
  price: number;
  value: number;
  change24h: number;
  currency: string;
}

export function TokenRow(props: TokenRowProps) {
  const { symbol, name, logoUrl, balance, price, value, change24h, currency } = props;

  return (
    <div className="token-row">
      {logoUrl ? (
        <img src={logoUrl} alt={symbol} className="token-logo" />
      ) : (
        <span className="token-logo token-logo-fallback">{symbol.slice(0, 2).toUpperCase()}</span>
      )}
      <div className="token-identity">
        <span className="token-name">{name}</span>
        <span className="token-symbol">{symbol}</span>
      </div>
      <div className="token-balance">
        {formatNumber(balance, 4)} <span className="token-balance-symbol">{symbol}</span>
      </div>
      <div className="token-price">
        {formatCurrency(price, currency)}
        <span className={change24h >= 0 ? 'change-positive' : 'change-negative'}>
          {formatPct(change24h)}
        </span>
      </div>
      <div className="token-value">{formatCurrency(value, currency)}</div>
    </div>
  );
}
