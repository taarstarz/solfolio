// CoinGecko API helpers: public Demo API only at runtime, no API keys in the browser; build-time snapshots live in ./data.
import { getCached, setCached, TTL_PRICE_MS, TTL_TRENDING_MS } from './cache';

const API_BASE = 'https://api.coingecko.com/api/v3';
const SNAPSHOT_BASE = './data';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

// Local TTL constants as safety defaults in case ./cache does not export them.
const DEFAULT_PRICE_TTL = 60_000;
const DEFAULT_TRENDING_TTL = 300_000;

const priceTtl = typeof TTL_PRICE_MS === 'number' ? TTL_PRICE_MS : DEFAULT_PRICE_TTL;
const trendingTtl = typeof TTL_TRENDING_MS === 'number' ? TTL_TRENDING_MS : DEFAULT_TRENDING_TTL;

// Minimal in-memory cache adapter so getCached/setCached signatures stay simple.
function cacheGet<T>(key: string): T | undefined {
  try {
    const raw = getCached(key);
    if (raw === undefined || raw === null) return undefined;
    if (typeof raw === 'object' && 'value' in (raw as Record<string, unknown>) && 'expiresAt' in (raw as Record<string, unknown>)) {
      const entry = raw as unknown as CacheEntry<T>;
      if (typeof entry.expiresAt === 'number' && entry.expiresAt < Date.now()) return undefined;
      return entry.value;
    }
    return raw as T;
  } catch {
    return undefined;
  }
}

function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  try {
    setCached(key, value, ttlMs);
  } catch {
    try {
      setCached(key, { value, expiresAt: Date.now() + ttlMs } as unknown as Parameters<typeof setCached>[1], ttlMs);
    } catch {
      /* cache unavailable: proceed without */
    }
  }
}

async function cgFetch<T>(path: string, cacheKey: string, ttlMs: number): Promise<T> {
  const cached = cacheGet<T>(cacheKey);
  if (cached !== undefined) return cached;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`CoinGecko request failed: ${message}`);
  }

  if (!response.ok) {
    throw new Error(`CoinGecko request failed: ${response.status} ${response.statusText} for ${path}`);
  }

  const data = (await response.json()) as T;
  cacheSet(cacheKey, data, ttlMs);
  return data;
}

async function fetchSnapshot<T>(file: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${SNAPSHOT_BASE}/${file}`, {
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Snapshot fetch failed: ${message} for ${file}`);
  }
  if (!response.ok) {
    throw new Error(`Snapshot fetch failed: ${response.status} ${response.statusText} for ${file}`);
  }
  return (await response.json()) as T;
}

export interface TokenPrice {
  usd?: number;
  idr?: number;
  eur?: number;
  gbp?: number;
  usd_24h_change?: number;
  idr_24h_change?: number;
  eur_24h_change?: number;
  gbp_24h_change?: number;
}

export interface TrendingCoin {
  id: string;
  symbol: string;
  name: string;
  thumb: string;
  price_btc: number;
  market_cap_rank: number;
}

export interface TopMover {
  id: string;
  symbol: string;
  name: string;
  current_price: number;
  price_change_percentage_24h: number;
  image: string;
}

export interface TokenInfo {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string;
  gtScore: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
}

export interface DemoHolding {
  address: string;
  name: string;
  symbol: string;
  balance: number;
  priceUsd: number | null;
  valueUsd: number | null;
  change24hPct: number | null;
  imageUrl: string;
}

export interface DemoWalletSnapshot {
  holdings: DemoHolding[];
  fetchedAt: string;
  totalValueUsd: number | null;
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function num(value: unknown): number {
  if (typeof value !== 'number') return 0;
  return Number.isFinite(value) ? value : 0;
}

function mapTrendingCoins(raw: unknown): TrendingCoin[] {
  const coins =
    raw !== null && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>).coins)
      ? ((raw as Record<string, unknown>).coins as unknown[])
      : [];
  const out: TrendingCoin[] = [];
  for (const entry of coins) {
    if (entry === null || typeof entry !== 'object') continue;
    const item = (entry as Record<string, unknown>).item;
    if (item === null || typeof item !== 'object') continue;
    const it = item as Record<string, unknown>;
    out.push({
      id: str(it.id),
      symbol: str(it.symbol),
      name: str(it.name),
      thumb: str(it.thumb),
      price_btc: num(it.price_btc),
      market_cap_rank: num(it.market_cap_rank),
    });
  }
  return out;
}

function mapTopMovers(raw: unknown): TopMover[] {
  if (!Array.isArray(raw)) return [];
  const out: TopMover[] = [];
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue;
    const it = entry as Record<string, unknown>;
    out.push({
      id: str(it.id),
      symbol: str(it.symbol),
      name: str(it.name),
      current_price: num(it.current_price),
      price_change_percentage_24h: num(it.price_change_percentage_24h),
      image: str(it.image),
    });
  }
  out.sort((a, b) => Math.abs(b.price_change_percentage_24h) - Math.abs(a.price_change_percentage_24h));
  return out.slice(0, 6);
}

export async function getTokenPrices(mints: string[], vsCurrencies: string[]): Promise<Record<string, TokenPrice>> {
  if (mints.length === 0) return {};
  const mintsParam = encodeURIComponent(mints.join(','));
  const vsParam = encodeURIComponent(vsCurrencies.join(','));
  const path = `/simple/token_price/solana?contract_addresses=${mintsParam}&vs_currencies=${vsParam}&include_24hr_change=true`;
  return cgFetch<Record<string, TokenPrice>>(path, `token-prices:${mints.join(',')}:${vsCurrencies.join(',')}`, priceTtl);
}

export async function getSolPrice(vsCurrencies: string[]): Promise<Record<string, number>> {
  const vsParam = encodeURIComponent(vsCurrencies.join(','));
  const path = `/simple/price?ids=solana&vs_currencies=${vsParam}&include_24hr_change=true`;
  const data = await cgFetch<Record<string, unknown>>(path, `sol-price:${vsCurrencies.join(',')}`, priceTtl);
  const solana = data.solana;
  if (solana !== null && typeof solana === 'object') {
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(solana as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isFinite(value)) out[key] = value;
    }
    return out;
  }
  return {};
}

export async function getTrending(): Promise<TrendingCoin[]> {
  let liveError: unknown;
  try {
    const data = await cgFetch<unknown>('/search/trending', 'trending', trendingTtl);
    const mapped = mapTrendingCoins(data);
    if (mapped.length > 0) return mapped;
  } catch (error) {
    liveError = error;
  }
  try {
    const snapshot = await fetchSnapshot<unknown>('trending-snapshot.json');
    return mapTrendingCoins(snapshot);
  } catch {
    throw liveError instanceof Error ? liveError : new Error('CoinGecko trending request failed');
  }
}

export async function getTopMovers(vsCurrency: string): Promise<TopMover[]> {
  let liveError: unknown;
  try {
    const vsParam = encodeURIComponent(vsCurrency);
    const path = `/coins/markets?vs_currency=${vsParam}&order=market_cap_desc&per_page=10&page=1&price_change_percentage=24h`;
    const data = await cgFetch<unknown>(path, `top-movers:${vsCurrency}`, trendingTtl);
    const mapped = mapTopMovers(data);
    if (mapped.length > 0) return mapped;
  } catch (error) {
    liveError = error;
  }
  try {
    const snapshot = await fetchSnapshot<unknown>('movers-snapshot.json');
    return mapTopMovers(snapshot);
  } catch {
    throw liveError instanceof Error ? liveError : new Error('CoinGecko top movers request failed');
  }
}

export async function getSolWeekChart(vsCurrency: string): Promise<number[][]> {
  const vsParam = encodeURIComponent(vsCurrency);
  const path = `/coins/solana/market_chart?vs_currency=${vsParam}&days=7`;
  let data: unknown;
  try {
    data = await cgFetch<unknown>(path, `sol-week-chart:${vsCurrency}`, trendingTtl);
  } catch (liveError) {
    // Fallback: build-time snapshot (USD-denominated; the sparkline shape and
    // 7-day % change are currency-invariant).
    try {
      data = await fetchSnapshot<unknown>('sol-week-chart.json');
    } catch {
      throw liveError instanceof Error ? liveError : new Error('CoinGecko week chart request failed');
    }
  }
  const prices =
    data !== null && typeof data === 'object' && Array.isArray((data as Record<string, unknown>).prices)
      ? ((data as Record<string, unknown>).prices as unknown[])
      : [];
  const out: number[][] = [];
  for (const pair of prices) {
    if (!Array.isArray(pair) || pair.length < 2) continue;
    const ts = pair[0];
    const price = pair[1];
    if (typeof ts !== 'number' || !Number.isFinite(ts)) continue;
    if (typeof price !== 'number' || !Number.isFinite(price)) continue;
    out.push([ts, price]);
  }
  return out;
}

export async function getTokenInfo(address: string): Promise<TokenInfo | null> {
  const encoded = encodeURIComponent(address);
  const cacheKey = `token-info:${address}`;
  const cached = cacheGet<TokenInfo | null>(cacheKey);
  if (cached !== undefined) return cached;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/onchain/networks/solana/tokens/${encoded}/info`, {
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`CoinGecko token info request failed: ${message}`);
  }
  if (!response.ok) {
    throw new Error(`CoinGecko token info request failed: ${response.status} ${response.statusText} for /onchain/networks/solana/tokens/${encoded}/info`);
  }

  let raw: unknown;
  try {
    raw = await response.json();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`CoinGecko token info request failed: ${message}`);
  }

  let attributes: Record<string, unknown> | null = null;
  if (raw !== null && typeof raw === 'object') {
    const data = (raw as Record<string, unknown>).data;
    if (data !== null && typeof data === 'object') {
      const attrs = (data as Record<string, unknown>).attributes;
      if (attrs !== null && typeof attrs === 'object') {
        attributes = attrs as Record<string, unknown>;
      }
    }
  }
  if (!attributes) {
    cacheSet(cacheKey, null, trendingTtl);
    return null;
  }

  const info: TokenInfo = {
    address: str(attributes.address) || address,
    name: str(attributes.name),
    symbol: str(attributes.symbol),
    imageUrl: str(attributes.image_url),
    gtScore: typeof attributes.gt_score === 'number' && Number.isFinite(attributes.gt_score) ? attributes.gt_score : null,
    mintAuthority:
      typeof attributes.mint_authority === 'string' && attributes.mint_authority.length > 0 ? attributes.mint_authority : null,
    freezeAuthority:
      typeof attributes.freeze_authority === 'string' && attributes.freeze_authority.length > 0
        ? attributes.freeze_authority
        : null,
  };
  cacheSet(cacheKey, info, trendingTtl);
  return info;
}

function pickString(source: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = source[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return '';
}

export async function getDemoWalletSnapshot(): Promise<DemoWalletSnapshot | null> {
  let raw: unknown;
  try {
    raw = await fetchSnapshot<unknown>('demo-wallet.json');
  } catch {
    return null;
  }

  if (!isRecord(raw)) {
    return null;
  }

  const data = raw['data'];

  let holdingsRaw: unknown;
  let totalValueRaw: unknown;
  let fetchedAtRaw: unknown;

  if (Array.isArray(data)) {
    // Legacy shape: top-level data is the holdings array.
    holdingsRaw = data;
  } else if (isRecord(data)) {
    const attributes = data['attributes'];
    if (!isRecord(attributes)) {
      return null;
    }
    holdingsRaw = attributes['balances'];
    totalValueRaw = attributes['total_value_usd'];
    fetchedAtRaw = pickFetchedAt(attributes);
  } else {
    return null;
  }

  if (typeof fetchedAtRaw === 'string' && fetchedAtRaw !== '') {
    // fallthrough, use it
  } else {
    if (isRecord(data)) {
      fetchedAtRaw = pickOne(data, 'fetched_at', 'timestamp');
    }
  }

  const holdings: DemoHolding[] = [];
  if (Array.isArray(holdingsRaw)) {
    for (const entry of holdingsRaw) {
      if (!isRecord(entry)) {
        continue;
      }
      const holding = mapHolding(entry);
      if (holding !== null) {
        holdings.push(holding);
      }
    }
  }

  let totalValueUsd: number | null = null;
  if (typeof totalValueRaw === 'number' && Number.isFinite(totalValueRaw)) {
    totalValueUsd = totalValueRaw;
  } else if (typeof totalValueRaw === 'string') {
    const parsed = Number(totalValueRaw);
    if (Number.isFinite(parsed)) {
      totalValueUsd = parsed;
    }
  }

  let fetchedAt: string;
  if (typeof fetchedAtRaw === 'string' && fetchedAtRaw !== '') {
    fetchedAt = fetchedAtRaw;
  } else {
    fetchedAt = new Date().toISOString();
  }

  return {
    holdings,
    fetchedAt,
    totalValueUsd,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickOne(source: Record<string, unknown>, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = source[key];
    if (value !== undefined) {
      return value;
    }
  }
  return undefined;
}

function pickFetchedAt(attributes: Record<string, unknown>): unknown {
  const networks = attributes['networks'];
  if (Array.isArray(networks) && networks.length > 0) {
    const first = networks[0];
    if (isRecord(first)) {
      const lastUpdated = first['last_updated_at'];
      if (typeof lastUpdated === 'string' && lastUpdated !== '') {
        return lastUpdated;
      }
    }
  }
  const direct = attributes['last_updated_at'];
  if (typeof direct === 'string' && direct !== '') {
    return direct;
  }
  return undefined;
}

// The onchain wallet endpoint returns balance/price/value as numeric STRINGS.
// Accept both JSON numbers and numeric strings.
function numVal(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function pickNumVal(source: Record<string, unknown>, keys: string[]): number | null {
  for (const key of keys) {
    const v = numVal(source[key]);
    if (v !== null) return v;
  }
  return null;
}

function mapHolding(entry: Record<string, unknown>): DemoHolding | null {
  const address = pickString(entry, ['token_address', 'address']);
  const name = pickString(entry, ['name']);
  const symbol = pickString(entry, ['symbol']);
  const balance = numVal(entry['balance']) ?? 0;
  if (address === '' && name === '' && symbol === '' && balance === 0) {
    return null;
  }
  const priceUsd = pickNumVal(entry, ['price_usd']);
  const valueUsd = pickNumVal(entry, ['value_usd']);
  const change24hPct = pickNumVal(entry, [
    'h24_price_change_percentage',
    'price_24h_change_percentage',
    'price_change_percentage_24h',
  ]);
  const imageUrl = pickString(entry, ['image_url', 'logo']);
  return {
    address,
    name,
    symbol,
    balance,
    priceUsd,
    valueUsd,
    change24hPct,
    imageUrl,
  };
}

export async function getDemoPnlSnapshot(): Promise<unknown> {
  try {
    return await fetchSnapshot<unknown>('demo-pnl.json');
  } catch {
    return null;
  }
}
