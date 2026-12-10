// Solfolio weekly digest card: chart, computed summary, and highlights.
import { useEffect, useState } from 'react';
import { getSolWeekChart } from '../lib/coingecko';
import { formatCurrency, formatPct } from '../lib/format';
import { PriceChart } from './PriceChart';

export interface HoldingSummary {
  symbol: string;
  value: number;
  change24h: number;
}

export interface DigestProps {
  holdings: HoldingSummary[];
  currency: string;
}

export function Digest(props: DigestProps) {
  const { holdings, currency } = props;

  const [chart, setChart] = useState<number[][] | null>(null);
  const [chartError, setChartError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setChart(null);
    setChartError(false);

    getSolWeekChart(currency)
      .then((data) => {
        if (!cancelled) {
          setChart(data);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setChartError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currency]);

  const totalValue = holdings.reduce((sum, h) => sum + h.value, 0);

  const topGainer: HoldingSummary | null =
    holdings.length > 0
      ? holdings.reduce((best, h) => (h.change24h > best.change24h ? h : best))
      : null;

  const topLoser: HoldingSummary | null =
    holdings.length > 0
      ? holdings.reduce((worst, h) => (h.change24h < worst.change24h ? h : worst))
      : null;

  const solChange: number | null =
    chart !== null && chart.length >= 2
      ? ((chart[chart.length - 1][1] - chart[0][1]) / chart[0][1]) * 100
      : null;

  const highlights: string[] = [];
  if (topGainer !== null) {
    highlights.push(`Top gainer: ${topGainer.symbol} ${formatPct(topGainer.change24h)}`);
  }
  if (topLoser !== null) {
    highlights.push(`Top loser: ${topLoser.symbol} ${formatPct(topLoser.change24h)}`);
  }
  if (solChange !== null) {
    highlights.push(`SOL this week: ${formatPct(solChange)}`);
  }

  const summary = buildSummary(holdings, totalValue, currency, topGainer, topLoser, solChange);

  return (
    <section className="digest">
      <h2>This week</h2>
      {chart !== null && chart.length >= 2 ? (
        <PriceChart data={chart} width={320} height={96} />
      ) : chartError ? (
        <p className="digest-chart-error">Chart unavailable right now.</p>
      ) : (
        <p className="digest-chart-loading">Loading chart…</p>
      )}
      <p className="digest-summary">{summary}</p>
      {highlights.length > 0 && (
        <ul className="digest-highlights">
          {highlights.slice(0, 3).map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
      <p className="digest-own-label">
        Summary and highlights calculated by Solfolio from CoinGecko prices — not a CoinGecko field.
      </p>
      <p className="digest-note">Prices refresh every minute. Data by CoinGecko</p>
    </section>
  );
}

function buildSummary(
  holdings: HoldingSummary[],
  totalValue: number,
  currency: string,
  topGainer: HoldingSummary | null,
  topLoser: HoldingSummary | null,
  solChange: number | null
): string {
  const total = `Your portfolio is worth ${formatCurrency(totalValue, currency.toUpperCase())}`;

  if (holdings.length === 0) {
    return `${total}. Your portfolio is empty.`;
  }

  const parts: string[] = [`${total}.`];
  if (topGainer !== null) {
    parts.push(` ${topGainer.symbol} leads with ${formatPct(topGainer.change24h)} in the last 24h.`);
  }
  if (topLoser !== null) {
    parts.push(` ${topLoser.symbol} trails at ${formatPct(topLoser.change24h)}.`);
  }
  if (solChange !== null) {
    parts.push(` SOL has moved ${formatPct(solChange)} over 7 days.`);
  }

  return parts.join('');
}
