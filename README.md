# Solfolio

Your Solana wallet, in plain language.

![Solfolio — landing and trending](docs/screenshot-1.png)
![Solfolio — demo portfolio with allocation](docs/screenshot-2.png)
![Solfolio — trending tokens and movers](docs/screenshot-3.png)
![Solfolio — weekly digest](docs/screenshot-4.png)

## What it is

Solfolio is a read-only Solana wallet companion. Connect a wallet (Phantom or Solflare) and instantly see:

- **Total portfolio value** in your local currency
- **24h change** for your holdings
- **Per-token balances with live prices**
- **Allocation bars** showing how your portfolio is split
- **Trending tokens** from across the Solana ecosystem
- **A weekly digest** written in plain language, not jargon

There are no transactions, no signing, and no way for funds to move. Solfolio only reads what is already on-chain and pairs it with market data. Judges can try it instantly without a wallet via **Demo mode** (see below).

## How CoinGecko API is used

All market data comes from the CoinGecko public API:

| Endpoint | What it powers |
| --- | --- |
| `GET /simple/token_price/solana` | Prices for every holding mint in one batched call, including 24h change |
| `GET /simple/price` | The SOL price used for the native SOL balance |
| `GET /search/trending` | The trending coins section |
| `GET /coins/markets` | Top movers by market cap |
| `GET /coins/{id}/market_chart` | The 7-day SOL chart shown in the weekly digest |
| `GET /onchain/simple/networks/solana/token_price/{addresses}` | Fallback pricing by mint address, from on-chain DEX pools |
| `GET /onchain/networks/solana/tokens/{address}/info` | Token name, logo, and safety data (mint/freeze authority) |

**Build-time snapshots (Pro API, never in the browser):** `scripts/fetch-snapshot.mjs` uses an Analyst key from `.env` to refresh `public/data/` at build time: the demo wallet's priced holdings (`GET /onchain/wallets/{address}/balances`), its PnL (`GET /onchain/wallets/{address}/pnl`), trending, movers, and the SOL week chart. The app falls back to these snapshots whenever a live request fails, so the demo and trending sections keep working offline. The key is never embedded in the client bundle.

**Caching:** requests are cached client-side to respect rate limits: a 60 second TTL for prices and a 10 minute TTL for trending data.

**API key (build-time only, optional):** the app runs entirely on the public CoinGecko Demo API with no key. If you hold a CoinGecko Pro/Analyst key, you may set `COINGECKO_API_KEY` in `.env` — it is used ONLY by the build-time script `scripts/fetch-snapshot.mjs` to refresh the demo data snapshots in `public/data/`. The key is never embedded in the client bundle and never sent from the browser. Never use a `VITE_` prefix for it.

## How Solana is used

- Wallet connection is read-only via `@solana/wallet-adapter-react`, supporting Phantom and Solflare.
- On-chain balances are fetched with `getParsedTokenAccountsByOwner` against the SPL token program, plus the wallet's SOL balance.
- Data is read from the public RPC endpoint `https://api.mainnet-beta.solana.com`.
- **No transactions are ever sent or signed.** The app has no transaction-building code at all.

## Getting started

Requires **Node 18+**.

```bash
npm install --legacy-peer-deps
cp .env.example .env
npm run dev
```

To build for production:

```bash
npm run build
```

The app is fully static with no backend, so `dist/` can be dropped onto any static host. It deploys as-is to GitHub Pages.

## Demo mode

Click **"Try a sample wallet"** on the landing screen and Solfolio loads a fixed public demo wallet address. Anyone can explore the full portfolio view without connecting a wallet. No private keys are involved at any point: the demo address is a public one, and the app never asks for anything beyond a public address.

The demo wallet is the "Memecoin whale" preset from the official CoinGecko Long Tail Builder Kit (a real, active public wallet). Its priced holdings come from a build-time snapshot (`public/data/demo-wallet.json`, refreshed by `scripts/fetch-snapshot.mjs` from the CoinGecko Pro API), so the demo loads instantly even if the public RPC is slow; the app falls back to live on-chain data when the snapshot is unavailable.

## Attribution

Data by [CoinGecko](https://www.coingecko.com/en/api).

The same attribution appears in the app footer and next to prices throughout the interface.

## Built during the Long Tail hackathon (Dec 2026)

Solfolio was built during the Long Tail hackathon in December 2026 for the Superteam Earn CoinGecko Consumer Apps track.