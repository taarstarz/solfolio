// Fetch CoinGecko snapshots for demo mode
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
// Demo wallet: "Memecoin whale" preset from the official CoinGecko Long Tail
// Builder Kit (presets.json, picked 30 Nov 2026 from top holders of xStocks
// and memecoins). Verified live 10 Dec 2026: ~$12.0M, 181 holdings.
// The previous address (DYw8...) was empty (0 holdings) — replaced by coordinator.
const DEMO_ADDRESS = '6QJzieMYfp7yr3EdrePaQoG3Ghxs2wM98xSLRu8Xh56U';

function readEnv() {
  const envPath = path.join(projectRoot, '.env');
  
  try {
    const content = fs.readFileSync(envPath, 'utf8');
    const lines = content.split('\n');
    
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      
      const eqIndex = trimmed.indexOf('=');
      if (eqIndex === -1) continue;
      
      const key = trimmed.slice(0, eqIndex).trim();
      if (key !== 'COINGECKO_API_KEY') continue;
      
      let value = trimmed.slice(eqIndex + 1).trim();
      
      if ((value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }
      
      return value;
    }
  } catch {
    // File read error, continue
  }
  
  return null;
}

async function proFetch(apiKey, fetchPath) {
  const fullUrl = `${PRO_BASE}${fetchPath}`;
  
  const response = await fetch(fullUrl, {
    headers: {
      'Accept': 'application/json',
      'x-cg-pro-api-key': apiKey
    }
  });
  
  if (!response.ok) {
    throw new Error(`CoinGecko Pro request failed: ${response.status} ${response.statusText} for ${fetchPath}`);
  }
  
  return response.json();
}

async function main() {
  const apiKey = readEnv();
  
  if (!apiKey) {
    console.warn('fetch-snapshot: COINGECKO_API_KEY not set, skipping snapshot fetch (build continues without fresh snapshots).');
    process.exit(0);
    return;
  }
  
  const outputDir = path.join(projectRoot, 'public', 'data');
  fs.mkdirSync(outputDir, { recursive: true });
  
  try {
    const balances = await proFetch(apiKey, `/onchain/wallets/${DEMO_ADDRESS}/balances?networks=solana`);
    fs.writeFileSync(path.join(outputDir, 'demo-wallet.json'), JSON.stringify(balances, null, 2) + '\n');
    
    const pnl = await proFetch(apiKey, `/onchain/wallets/${DEMO_ADDRESS}/pnl?networks=solana`);
    fs.writeFileSync(path.join(outputDir, 'demo-pnl.json'), JSON.stringify(pnl, null, 2) + '\n');
    
    const trending = await proFetch(apiKey, '/search/trending');
    fs.writeFileSync(path.join(outputDir, 'trending-snapshot.json'), JSON.stringify(trending, null, 2) + '\n');
    
    const movers = await proFetch(apiKey, '/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=10&page=1&price_change_percentage=24h');
    fs.writeFileSync(path.join(outputDir, 'movers-snapshot.json'), JSON.stringify(movers, null, 2) + '\n');

    const weekChart = await proFetch(apiKey, '/coins/solana/market_chart?vs_currency=usd&days=7');
    fs.writeFileSync(path.join(outputDir, 'sol-week-chart.json'), JSON.stringify(weekChart, null, 2) + '\n');

    console.log('fetch-snapshot: wrote 5 snapshots to public/data/');
    process.exit(0);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`fetch-snapshot: ${msg} — keeping existing snapshots (if any).`);
    process.exit(0);
  }
}

main();
