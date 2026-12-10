import { useCallback, useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletPanel } from './components/WalletPanel';
import { Portfolio } from './components/Portfolio';
import { Trending } from './components/Trending';
import { Digest } from './components/Digest';
import type { HoldingSummary } from './components/Digest';
import { DEMO_ADDRESS } from './lib/solana';

export default function App() {
  const { publicKey } = useWallet();
  const [currency, setCurrency] = useState<string>('USD');
  const [demoActive, setDemoActive] = useState<boolean>(false);
  const [digestHoldings, setDigestHoldings] = useState<HoldingSummary[]>([]);

  const connectedAddress = publicKey ? publicKey.toBase58() : null;
  const address = connectedAddress ?? (demoActive ? DEMO_ADDRESS : null);

  const handleTryDemo = useCallback(() => {
    setDemoActive(true);
  }, []);

  const handleExitDemo = useCallback(() => {
    setDemoActive(false);
    setDigestHoldings([]);
  }, []);

  const handleHoldingsChange = useCallback((h: HoldingSummary[]) => {
    setDigestHoldings(h);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <span className="logo-mark">S</span>
          <span className="logo-name">Solfolio</span>
          <span className="logo-tagline">Your Solana wallet, in plain language</span>
        </div>
        <WalletPanel
          onTryDemo={handleTryDemo}
          onExitDemo={handleExitDemo}
          demoActive={demoActive}
        />
        <label className="currency-selector">
          Currency
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            aria-label="Display currency"
          >
            <option value="USD">USD</option>
            <option value="IDR">IDR</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>
        </label>
      </header>
      <main className="app-main">
        {address ? (
          <>
            <Portfolio
              address={address}
              currency={currency}
              onHoldingsChange={handleHoldingsChange}
            />
            <Digest holdings={digestHoldings} currency={currency} />
          </>
        ) : (
          <section className="hero">
            <h1>Your Solana wallet, in plain language.</h1>
            <p>
              Connect your wallet to see what you own, what it's worth, and how it
              changed - no jargon, no transactions, read-only.
            </p>
            <p>
              No wallet? Try the sample wallet above - it loads a public demo
              wallet so you can explore.
            </p>
          </section>
        )}
        <Trending currency={currency} />
      </main>
      <footer className="app-footer">
        <p>Data by CoinGecko</p>
        <p>
          Solfolio is read-only - it never moves funds or asks you to sign a
          transaction.
        </p>
      </footer>
    </div>
  );
}
