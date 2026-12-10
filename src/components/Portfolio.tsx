import { useEffect, useState } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useConnection } from '@solana/wallet-adapter-react';
import { DEMO_ADDRESS, getSolBalance, getTokenAccounts, TokenHolding } from '../lib/solana';
import { getDemoWalletSnapshot, getSolPrice, getTokenPrices, TokenPrice } from '../lib/coingecko';
import { formatCurrency, formatPct } from '../lib/format';
import { TokenRow } from './TokenRow';
import type { HoldingSummary } from './Digest';

export interface PortfolioProps {
  address: string;
  currency: string;
  onHoldingsChange?: (holdings: HoldingSummary[]) => void;
}

interface PortfolioRow {
  key: string;
  symbol: string;
  name: string;
  balance: number;
  price: number;
  value: number;
  change24h: number;
}

interface PortfolioData {
  rows: PortfolioRow[];
  totalValue: number;
  totalChangePct: number;
}

type FetchState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'loaded'; data: PortfolioData };

interface PriceInfo {
  price: number;
  change24h: number;
}

function extractPrice(
  tokenPrice: TokenPrice | undefined,
  code: string
): PriceInfo {
  if (!tokenPrice) {
    return { price: 0, change24h: 0 };
  }
  const record = tokenPrice as Record<string, number | undefined>;
  const price = record[code];
  const change = record[code + '_24h_change'];
  return {
    price: typeof price === 'number' ? price : 0,
    change24h: typeof change === 'number' ? change : 0,
  };
}

function buildRows(
  solBalance: number,
  solPriceInfo: PriceInfo,
  holdings: TokenHolding[],
  tokenPrices: Record<string, TokenPrice>,
  code: string
): PortfolioRow[] {
  const rows: PortfolioRow[] = [];

  rows.push({
    key: 'SOL',
    symbol: 'SOL',
    name: 'Solana',
    balance: solBalance,
    price: solPriceInfo.price,
    value: solBalance * solPriceInfo.price,
    change24h: solPriceInfo.change24h,
  });

  for (const holding of holdings) {
    const info = extractPrice(tokenPrices[holding.mint], code);
    rows.push({
      key: holding.mint,
      symbol: holding.symbol,
      name: holding.name,
      balance: holding.amount,
      price: info.price,
      value: holding.amount * info.price,
      change24h: info.change24h,
    });
  }

  rows.sort((a, b) => b.value - a.value);
  return rows;
}

export function Portfolio({ address, currency, onHoldingsChange }: PortfolioProps) {
  const { connection } = useConnection();
  const [state, setState] = useState<FetchState>({ status: 'loading' });
  const [reloadTick, setReloadTick] = useState(0);
  const [usedSnapshot, setUsedSnapshot] = useState(false);

  useEffect(() => {
    if (state.status === 'loaded' && onHoldingsChange) {
      onHoldingsChange(
        state.data.rows.map((row) => ({
          symbol: row.symbol,
          value: row.value,
          change24h: row.change24h,
        }))
      );
    }
  }, [state, onHoldingsChange]);


  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      const code = currency.toLowerCase();
      let pubkey: PublicKey;
      try {
        pubkey = new PublicKey(address);
      } catch {
        if (!cancelled) setState({ status: 'error' });
        return;
      }

      try {
        if (!cancelled) setUsedSnapshot(false);

        // Demo mode: prefer the build-time CoinGecko snapshot (priced holdings
        // from the Pro API, refreshed at build time). Instant, and immune to a
        // slow or blocked RPC during judging. Falls back to live RPC below.
        if (address === DEMO_ADDRESS) {
          try {
            const snapshot = await getDemoWalletSnapshot();
            if (snapshot && snapshot.holdings.length > 0) {
              // Currency conversion via the SOL price ratio; offline, fall
              // back to USD values from the snapshot.
              let rate = 1;
              try {
                const solPrices = await getSolPrice(code === 'usd' ? ['usd'] : ['usd', code]);
                const usdPrice = solPrices['usd'];
                const targetPrice = solPrices[code];
                if (code !== 'usd' && usdPrice && targetPrice && usdPrice !== 0) {
                  rate = targetPrice / usdPrice;
                }
              } catch {
                rate = 1;
              }
              if (cancelled) return;
              const rows: PortfolioRow[] = snapshot.holdings
                .map((h) => {
                  const price = (h.priceUsd ?? 0) * rate;
                  const value = (h.valueUsd ?? h.balance * (h.priceUsd ?? 0)) * rate;
                  return {
                    key: h.address || h.symbol,
                    symbol: h.symbol || 'Unknown',
                    name: h.name || 'Unknown token',
                    balance: h.balance,
                    price,
                    value,
                    change24h: h.change24hPct ?? 0,
                  };
                })
                .filter((row) => row.value > 0)
                .sort((a, b) => b.value - a.value);
              if (rows.length > 0) {
                const totalValue = rows.reduce((sum, row) => sum + row.value, 0);
                const yesterdayValue = rows.reduce(
                  (sum, row) => sum + row.value / (1 + row.change24h / 100),
                  0
                );
                const totalChangePct =
                  totalValue > 0 && yesterdayValue > 0
                    ? ((totalValue - yesterdayValue) / yesterdayValue) * 100
                    : 0;
                if (!cancelled) {
                  setUsedSnapshot(true);
                  setState({ status: 'loaded', data: { rows, totalValue, totalChangePct } });
                }
                return;
              }
            }
          } catch {
            // Snapshot unavailable: fall through to the live RPC path below.
          }
        }

        const solBalance = await getSolBalance(connection, pubkey);
        if (cancelled) return;
        const holdings = await getTokenAccounts(connection, pubkey);
        if (cancelled) return;

        const mints = holdings.map((h) => h.mint);
        const [solPrices, tokenPrices] = await Promise.all([
          getSolPrice([code]),
          mints.length > 0
            ? getTokenPrices(mints, [code])
            : Promise.resolve({} as Record<string, TokenPrice>),
        ]);
        if (cancelled) return;

        const solPriceInfo = extractPrice(solPrices as TokenPrice, code);
        const rows = buildRows(solBalance, solPriceInfo, holdings, tokenPrices, code);

        if (solBalance === 0 && holdings.length === 0) {
          if (!cancelled) {
            setState({ status: 'loaded', data: { rows: [], totalValue: 0, totalChangePct: 0 } });
          }
          return;
        }

        const totalValue = rows.reduce((sum, row) => sum + row.value, 0);
        const yesterdayValue = rows.reduce(
          (sum, row) => sum + row.value / (1 + row.change24h / 100),
          0
        );
        const totalChangePct =
          totalValue > 0 && yesterdayValue > 0
            ? ((totalValue - yesterdayValue) / yesterdayValue) * 100
            : 0;

        if (!cancelled) {
          setState({ status: 'loaded', data: { rows, totalValue, totalChangePct } });
        }
      } catch {
        if (!cancelled) setState({ status: 'error' });
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [address, currency, connection, reloadTick]);

  const handleRefresh = () => {
    setReloadTick((t) => t + 1);
  };

  const handleRetry = () => {
    setReloadTick((t) => t + 1);
  };

  if (state.status === 'loading') {
    return (
      <section className="portfolio">
        <div className="portfolio-loading">Loading your portfolio...</div>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="portfolio">
        <div className="portfolio-error">
          <p>We couldn&apos;t load this wallet. Check the address and try again.</p>
          <button type="button" onClick={handleRetry}>
            Retry
          </button>
        </div>
      </section>
    );
  }

  const { rows, totalValue, totalChangePct } = state.data;

  if (rows.length === 0) {
    return (
      <section className="portfolio">
        <div className="portfolio-empty">
          <p>This wallet is empty: no SOL or tokens found.</p>
          <p>Try the sample wallet from the button above to see how it looks.</p>
        </div>
      </section>
    );
  }

  const changeClass =
    totalChangePct >= 0 ? 'change-positive' : 'change-negative';

  return (
    <section className="portfolio">
      <header className="portfolio-header">
        <h2>Your portfolio</h2>
        <span className="portfolio-currency">{currency}</span>
        <button type="button" onClick={handleRefresh}>
          Refresh
        </button>
      </header>
      {usedSnapshot && (
        <p className="muted portfolio-demo-note">
          Demo data: snapshot of a public wallet from CoinGecko, refreshed at build time.
        </p>
      )}

      <div className="portfolio-total">
        <span className="portfolio-total-label">Total value</span>
        <span className="portfolio-total-value">
          {formatCurrency(totalValue, currency)}
        </span>
        <span className={`portfolio-total-change ${changeClass}`}>
          {formatPct(totalChangePct)}
        </span>
      </div>

      <div className="portfolio-allocation">
        {rows
          .filter((row) => row.value > 0)
          .map((row) => {
            const pct = totalValue > 0 ? (row.value / totalValue) * 100 : 0;
            return (
              <div className="allocation-row" key={`alloc-${row.key}`}>
                <span className="allocation-symbol">{row.symbol}</span>
                <div className="allocation-bar">
                  <div
                    className="allocation-bar-fill"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="allocation-pct">{formatPct(pct)}</span>
              </div>
            );
          })}
      </div>

      <div className="portfolio-tokens">
        {rows.map((row) => (
          <TokenRow
            key={row.key}
            symbol={row.symbol}
            name={row.name}
            balance={row.balance}
            price={row.price}
            value={row.value}
            change24h={row.change24h}
            currency={currency}
          />
        ))}
      </div>

      <footer className="attribution">Data by CoinGecko</footer>
    </section>
  );
}

export default Portfolio;
