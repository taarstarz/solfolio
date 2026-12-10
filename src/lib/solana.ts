//
// Solfolio: read-only Solana data helpers.
//
// This module NEVER signs or submits transactions. It only reads public
// blockchain state (SOL balance, SPL token balances) via RPC. There is no
// key material involved anywhere.
//
// DEMO_ADDRESS is a well-known PUBLIC Solana wallet used for demo mode.
// It is read-only observation of public on-chain data; no private keys,
// seed phrases, or signing are involved.

import { Connection, PublicKey } from '@solana/web3.js';

// @solana/spl-token is not a dependency, so the SPL Token Program ID
// constant is declared directly here.
const TOKEN_PROGRAM_ID: PublicKey = new PublicKey(
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
);

export type Currency = 'usd' | 'idr' | 'eur' | 'gbp';

export const SOLANA_RPC_URL = 'https://api.mainnet-beta.solana.com';

// Public demo wallet (read-only, no keys involved).
// "Memecoin whale" preset from the CoinGecko Long Tail Builder Kit
// (presets.json, 30 Nov 2026) — verified live: ~$12.0M, 181 holdings.
export const DEMO_ADDRESS = '6QJzieMYfp7yr3EdrePaQoG3Ghxs2wM98xSLRu8Xh56U';

export interface TokenHolding {
  mint: string;
  amount: number;
  decimals: number;
  symbol: string;
  name: string;
}

export const KNOWN_TOKENS: Record<string, { symbol: string; name: string }> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: { symbol: 'USDC', name: 'USD Coin' },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { symbol: 'USDT', name: 'Tether USD' },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPBmk: { symbol: 'BONK', name: 'Bonk' },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: { symbol: 'JUP', name: 'Jupiter' },
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6': { symbol: 'RAY', name: 'Raydium' },
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zc: { symbol: 'WIF', name: 'dogwifhat' },
  HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt: { symbol: 'PYTH', name: 'Pyth Network' },
  rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nudg9v9E2: { symbol: 'RENDER', name: 'Render' },
  orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE: { symbol: 'ORCA', name: 'Orca' },
  MNDEFzGvMt87ueuHJq4p1f6B1vA5kDgDq9tTjR4D9tJ: { symbol: 'MNDE', name: 'Marinade' },
};

const LAMPORTS_PER_SOL = 1_000_000_000;

export async function getSolBalance(
  connection: Connection,
  pubkey: PublicKey
): Promise<number> {
  const lamports = await connection.getBalance(pubkey);
  return lamports / LAMPORTS_PER_SOL;
}

// Narrows an unknown parsed value into the shape emitted by
// getParsedTokenAccountsByOwner with jsonParsed encoding.
interface ParsedTokenAccountData {
  mint?: unknown;
  tokenAmount?: {
    uiAmount?: unknown;
    decimals?: unknown;
  };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : null;
}

export async function getTokenAccounts(
  connection: Connection,
  pubkey: PublicKey
): Promise<TokenHolding[]> {
  const response = await connection.getParsedTokenAccountsByOwner(pubkey, {
    programId: TOKEN_PROGRAM_ID,
  });

  const holdings: TokenHolding[] = [];

  for (const { account } of response.value) {
    const outer = asRecord(account.data);
    if (!outer) continue;

    const parsed = asRecord(outer.parsed);
    if (!parsed) continue;

    const info = asRecord(parsed.info);
    if (!info) continue;

    const data = info as ParsedTokenAccountData;

    const mint = typeof data.mint === 'string' ? data.mint : null;
    if (!mint) continue;

    const uiAmount =
      typeof data.tokenAmount?.uiAmount === 'number' ? data.tokenAmount.uiAmount : null;
    const decimals =
      typeof data.tokenAmount?.decimals === 'number' ? data.tokenAmount.decimals : 0;

    if (uiAmount === null || uiAmount <= 0) continue;

    const known = KNOWN_TOKENS[mint];

    holdings.push({
      mint,
      amount: uiAmount,
      decimals,
      symbol: known ? known.symbol : 'Unknown',
      name: known ? known.name : 'Unknown token',
    });
  }

  return holdings;
}

export function truncateAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}
