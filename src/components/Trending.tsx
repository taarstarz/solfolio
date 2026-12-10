// Trending: shows trending Solana ecosystem tokens and biggest 24h movers.
import { useEffect, useState } from 'react';
import { getTrending, getTopMovers } from '../lib/coingecko';
import type { TrendingCoin, TopMover } from '../lib/coingecko';
import { formatCurrency, formatPct } from '../lib/format';

export interface TrendingProps {
  currency: string;
}

export function Trending(props: TrendingProps) {
  const { currency } = props;
  const [trending, setTrending] = useState<TrendingCoin[] | null>(null);
  const [movers, setMovers] = useState<TopMover[] | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([getTrending(), getTopMovers(currency)])
      .then(([trendingData, moversData]) => {
        if (cancelled) return;
        setTrending(trendingData);
        setMovers(moversData);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Could not load trending data. Please try again later.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currency]);

  if (loading && trending === null && movers === null) {
    return <div className="trending-loading">Loading trending tokens…</div>;
  }

  if (error && trending === null && movers === null) {
    return <div className="trending-error">{error}</div>;
  }

  const trendingList = trending ?? [];
  const moversList = movers ?? [];

  return (
    <section className="trending">
      <div className="trending-block">
        <h2>Trending now</h2>
        <ol className="trending-list">
          {trendingList.slice(0, 7).map((coin, index) => (
            <li className="trending-item" key={coin.id}>
              <span className="trending-rank">{index + 1}</span>
              {coin.thumb !== '' && (
                <img src={coin.thumb} alt={coin.name} className="trending-thumb" />
              )}
              <span className="trending-name">{coin.name}</span>
              <span className="trending-symbol">{coin.symbol.toUpperCase()}</span>
              {coin.market_cap_rank > 0 && (
                <span className="trending-mcap-rank">#{coin.market_cap_rank}</span>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div className="movers-block">
        <h2>Biggest movers 24h</h2>
        <ul className="movers-list">
          {moversList.map((mover) => (
            <li className="mover-item" key={mover.id}>
              {mover.image !== '' && (
                <img src={mover.image} alt={mover.name} className="mover-image" />
              )}
              <span className="mover-name">{mover.name}</span>
              <span className="mover-symbol">{mover.symbol.toUpperCase()}</span>
              <span className="mover-price">
                {formatCurrency(mover.current_price, currency.toUpperCase())}
              </span>
              <span
                className={
                  mover.price_change_percentage_24h >= 0 ? 'change-positive' : 'change-negative'
                }
              >
                {formatPct(mover.price_change_percentage_24h)}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="attribution">Data by CoinGecko</p>
    </section>
  );
}
