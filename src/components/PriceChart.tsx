// Sparkline price chart rendering CoinGecko market_chart prices data as a pure SVG line with gradient area fill.
export interface PriceChartProps {
  data: number[][];
  width?: number;
  height?: number;
}

const TREND_RISING = '#16a34a';
const TREND_FALLING = '#dc2626';
const VERTICAL_PADDING = 6;

function buildPaths(points: [number, number][]): { line: string; area: string } {
  const line = points
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${fmt(x)},${fmt(y)}`)
    .join(' ');
  const last = points[points.length - 1];
  const bottom = last ? last[1] : 0;
  const area = `${line} L${fmt(last ? points[points.length - 1][0] : 0)},${fmt(bottom)} Z`;
  return { line, area };
}

function fmt(n: number): string {
  return String(Math.round(n * 100) / 100);
}

export function PriceChart(props: PriceChartProps) {
  const { data, width = 320, height = 96 } = props;

  if (!data || data.length < 2) {
    return <div className="price-chart-empty">Not enough data</div>;
  }

  let min = Infinity;
  let max = -Infinity;
  for (const point of data) {
    const price = point[1];
    if (price < min) min = price;
    if (price > max) max = price;
  }
  if (min === max) {
    max = min + 1;
  }

  const innerHeight = height - VERTICAL_PADDING * 2;
  const step = data.length > 1 ? width / (data.length - 1) : width;

  const points: [number, number][] = data.map(([, price], i) => {
    const x = i * step;
    const y = VERTICAL_PADDING + (1 - (price - min) / (max - min)) * innerHeight;
    return [x, y];
  });

  const rising = data[data.length - 1][1] >= data[0][1];
  const trendColor = rising ? TREND_RISING : TREND_FALLING;

  const { line, area } = buildPaths(points);
  const areaPath = `${area}`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="price-chart"
      role="img"
      aria-label="Price chart"
    >
      <defs>
        <linearGradient id="price-chart-gradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={trendColor} stopOpacity={0.35} />
          <stop offset="100%" stopColor={trendColor} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaPath} fill="url(#price-chart-gradient)" />
      <path
        d={line}
        fill="none"
        stroke={trendColor}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
