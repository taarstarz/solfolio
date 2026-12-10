import { useWallet } from '@solana/wallet-adapter-react';
import {
  WalletMultiButton,
  WalletDisconnectButton,
} from '@solana/wallet-adapter-react-ui';
import { truncateAddress } from '../lib/solana';

export interface WalletPanelProps {
  onTryDemo: () => void;
  onExitDemo: () => void;
  demoActive: boolean;
}

export function WalletPanel({ onTryDemo, onExitDemo, demoActive }: WalletPanelProps) {
  const { publicKey, connected, disconnect } = useWallet();

  return (
    <section className="wallet-panel">
      {connected && publicKey ? (
        <>
          <p className="wallet-status">
            Connected: {truncateAddress(publicKey.toBase58(), 4)}
          </p>
          <WalletDisconnectButton onClick={() => void disconnect()} />
        </>
      ) : demoActive ? (
        <>
          <p className="wallet-status">Demo mode: viewing a public sample wallet</p>
          <button className="demo-button" onClick={onExitDemo}>
            Exit demo
          </button>
        </>
      ) : (
        <>
          <WalletMultiButton />
          <button className="demo-button" onClick={onTryDemo}>
            Try a sample wallet
          </button>
          <p className="wallet-note">No wallet needed - view a public demo wallet.</p>
        </>
      )}
    </section>
  );
}
