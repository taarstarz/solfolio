# Solfolio — Screenshots

The Superteam Earn bounty README and submission require **4 screenshots**. Capture all of them from the live deployed app (or `npm run preview` locally) **with real data loaded**: prices fetched, charts rendered, no skeleton placeholders or error boxes visible.

## Recommended size and format

- Capture at a **1440x900** desktop browser viewport (**1280x800** minimum).
- Save as **PNG**.
- Keep each file **under 1 MB** if possible; compress with any PNG optimizer (e.g. `pngquant`, TinyPNG) if a capture is larger.
- Use the **same browser window size** for all four screenshots so the set looks consistent side by side in the README.
- Keep the full page height reasonable: capture the viewport showing the required elements, not an unbounded full-page scroll.

## 1. `docs/screenshot-1.png` — Landing page, no wallet connected

**Required state:** app freshly opened, wallet **not** connected, landing page fully rendered.

1. Open the deployed app URL (or the local preview URL) in a clean browser profile.
2. Make sure no wallet is connected; if one is, click **Disconnect** and reload the page.
3. Wait for the hero, the **Connect Wallet** button, the **Try a sample wallet** demo button, and the trending section to all finish loading.
4. Set the browser window to 1440x900 and hide all toolbars (see "How to capture").
5. Capture the viewport including: hero, **Connect Wallet** button, **Try a sample wallet** button, and the trending section.
6. Save as `docs/screenshot-1.png`.

## 2. `docs/screenshot-2.png` — Portfolio connected

**Required state:** wallet connected (or demo mode active), portfolio data fully loaded.

1. Click **Connect Wallet** and connect (or click **Try a sample wallet** to enter demo mode).
2. Wait for the total portfolio value and all per-token rows to load with live prices.
3. Set the **currency selector to USD** before capturing.
4. Confirm each token row shows: token name, current price, and its allocation bar.
5. Capture the viewport including: total portfolio value, 24h change, per-token rows with prices, allocation bars, and the currency selector set to USD.
6. Save as `docs/screenshot-2.png`.

## 3. `docs/screenshot-3.png` — Trending

**Required state:** trending data loaded from the market source, attribution visible.

1. From the connected state, navigate to the **Trending** section or tab.
2. Wait for the trending tokens list and the top movers section to fully render.
3. Confirm the **"Data by CoinGecko"** attribution text is visible in the frame.
4. Capture the viewport including: trending tokens list, top movers section, and the **Data by CoinGecko** attribution.
5. Save as `docs/screenshot-3.png`.

## 4. `docs/screenshot-4.png` — Weekly digest

**Required state:** digest generated, 7-day chart rendered, summary text present.

1. Navigate to the **Weekly digest** section or tab while connected (or in demo mode).
2. Wait for the 7-day SOL chart to finish drawing and the digest card to populate.
3. Confirm top gainers and losers among the current holdings are listed.
4. Confirm the plain-language summary paragraph is visible.
5. Capture the viewport including: digest card, 7-day SOL chart, top gainers/losers among holdings, and the plain-language summary.
6. Save as `docs/screenshot-4.png`.

## How to capture

- Use the browser's built-in screenshot command (e.g. Chrome DevTools: `Ctrl+Shift+P` → "Capture screenshot", or "Capture screenshot" on the node element) or the OS screenshot tool (macOS: `Cmd+Shift+4`, Windows: `Win+Shift+S`).
- Hide the bookmarks bar and disable distracting extensions before capturing; use a **clean browser profile** with no personal tabs or autofill visible.
- **Wait for all prices and charts to finish loading** before every capture: no skeletons, spinners, or error boxes in frame.
- **Never capture private keys, seed phrases, or personal wallet balances that are not the demo wallet.** If a capture might show them, discard it and retake with the demo wallet only.
- If the wallet popup or any sign dialog appears on screen, close it before capturing; no signature prompts should be visible in any screenshot.

## Final checklist

- [ ] All 4 files exist in `docs/`: `screenshot-1.png`, `screenshot-2.png`, `screenshot-3.png`, `screenshot-4.png`.
- [ ] Each screenshot shows **real loaded data**: no skeletons, spinners, or error boxes.
- [ ] File names match exactly (lowercase, hyphens, `.png` extension).
- [ ] Each screenshot shows the required elements listed in its section above.
- [ ] `README.md` references `docs/screenshot-1.png` (and the other three) with correct relative paths.
- [ ] No real API keys, seed phrases, private keys, or personal addresses are visible anywhere in any screenshot.