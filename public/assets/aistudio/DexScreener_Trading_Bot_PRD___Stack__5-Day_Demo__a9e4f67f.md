# DexScreener Trading Bot: PRD & Stack (5-Day Demo)

*Prepared as project lead. Version 1.0. Timeline: 5 days. Priority: a polished, professional frontend with a basic but working backend.*

## 1. Summary

We are building **a demo of an autonomous trading bot** that scans DexScreener for new and trending tokens, scores them with simple rules, and opens and closes positions automatically. A clean web dashboard shows everything happening live.

**The demo wins on feel, not depth.** A viewer should open the site, see a live feed of tokens, watch the bot make a decision, and see a position open and close with a P&L chart, all without a glitch.

**Key decision: paper trading by default.** DexScreener's API is read-only (market data only); it cannot execute trades. Real execution needs a separate DEX integration (e.g. Jupiter on Solana), wallet key management and slippage handling. That is too risky and too slow for 5 days, and a demo that loses real money on stage is a failed demo. The bot will trade a **simulated wallet using real live prices**. Real execution is a clearly marked, disabled "Live mode" stub for the roadmap.

*Disclaimer: this is a software demo, not financial advice. Memecoin and low-liquidity token trading carries a high risk of total loss and scams.*

## 2. Goals and Non-Goals

### Goals

- A beautiful, responsive dashboard that looks like a real product.
- A bot that runs continuously, makes explainable decisions, and logs them.
- Live data from DexScreener, with a cached fallback so the demo never shows an empty screen.
- A smooth 3-minute demo flow.

### Non-Goals (explicitly out of scope)

- Real money execution, wallet connect, private key handling.
- Multi-user accounts, authentication, billing.
- Backtesting engine, ML models, advanced strategy optimization.
- Multi-chain support beyond one (Solana recommended).
- Mobile app. (Responsive web only.)

## 3. Target Audience

- **Primary:** whoever sees the demo (investors, clients, hiring managers, followers).
- **Secondary:** a crypto-curious trader who wants to see automated strategy behavior without risk.

## 4. Scope (MoSCoW)

### Must have

1. **Dashboard:** portfolio value, 24h P&L, win rate, open positions count, equity curve chart.
2. **Live Token Feed:** table of new/trending pairs (name, chain, price, 5m/1h/24h change, liquidity, volume, age) with live updates.
3. **Bot Control Panel:** Start / Pause toggle, status indicator (Running / Paused / Error), strategy settings (take profit, stop loss, max position size, min liquidity).
4. **Positions and Trade History:** open positions with live P&L, closed trades with entry/exit/reason.
5. **Decision Log (Activity Feed):** human-readable lines such as "Bought $PEPE: liquidity $120k, volume spike 3.2x, score 78" or "Skipped $XYZ: liquidity below $30k".
6. **Paper trading engine** with a simulated wallet (e.g. 10 SOL or $10,000 virtual).
7. **Rule-based strategy** (see section 6).

### Should have

- Token detail drawer: DexScreener price chart embed, key stats, bot's score breakdown.
- Dark / light theme toggle (default dark).
- Toast notifications on trade events.
- Skeleton loaders and empty states everywhere.

### Could have

- Sound or animation on trade execution.
- Exportable trade history (CSV).
- Telegram or Discord notification webhook.

### Won't have (this version)

- Real trade execution (shown as a disabled "Live mode: coming soon" toggle).

## 5. Screens (frontend is the priority)

| Screen | Contents |
| --- | --- |
| **Landing** (optional, 0.5 day) | Hero, one-line pitch, animated mock of the dashboard, "Launch Demo" button |
| **Dashboard** | KPI cards, equity curve, open positions, live decision log |
| **Market** | Live token feed with filters (chain, min liquidity, age), sortable, row click opens detail drawer |
| **Bot** | Start/Pause, strategy sliders, score weights, simulated balance reset |
| **History** | Closed trades table with P&L coloring and exit reason |

### Design direction

- Dark, fintech/terminal-inspired look: near-black background, one accent color (e.g. electric green or violet), green/red reserved for P&L only.
- Clean typography (Inter for UI, JetBrains Mono for numbers/addresses).
- Consistent 8px spacing grid, rounded cards, subtle borders, soft glows only on key elements.
- Motion: number count-ups, row flash on price change, smooth chart transitions. Subtle, never noisy.
- Every list has loading, empty and error states.
- Fully responsive down to tablet; usable on mobile.

## 6. Bot Logic (keep it simple and explainable)

**Loop every 15 to 30 seconds:**

1. **Fetch** candidate pairs from DexScreener (latest token profiles, boosted tokens, search).
2. **Filter** hard rules: liquidity above a minimum (default $30k), age above 15 min, 24h volume above a minimum, no obviously suspicious pairs.
3. **Score (0 to 100)** with a weighted sum: volume spike versus average, 5m/1h price momentum, buy/sell transaction ratio, liquidity depth.
4. **Buy** if score is at or above threshold (default 70) and open positions are below the max (default 5). Position size is a fixed percentage of the wallet (default 10%).
5. **Manage positions:** re-fetch prices; sell on take profit (+25%), stop loss (-10%), trailing stop, or max hold time (e.g. 2h).
6. **Log** every decision with its reason to the activity feed.

Simulated slippage and fees (e.g. 1% each way) are applied so results look realistic and not too perfect.

## 7. Architecture

```
[ Next.js Frontend ]  <--REST + SSE-->  [ Node/Fastify API + Bot Worker ]
                                              |            |
                                          [ SQLite ]   [ DexScreener API ]
```

- One backend process runs both the API and the bot loop (simplest to ship).
- **SSE (Server-Sent Events)** pushes live updates to the UI; simpler than WebSockets and sufficient.
- SQLite for persistence (zero setup, file-based).
- DexScreener responses are cached in memory for a few seconds to respect rate limits.

## 8. Tech Stack

### Frontend (where most time goes)

- **Next.js (App Router) + TypeScript**
- **Tailwind CSS + shadcn/ui** (fast, polished components)
- **Framer Motion** (animations)
- **Recharts** (equity curve) and the **DexScreener embed** or **TradingView Lightweight Charts** (token charts)
- **TanStack Query** (data fetching) and **Zustand** (small UI state)
- **Lucide icons**, **Sonner** (toasts)

### Backend (basic)

- **Node.js + Fastify + TypeScript**
- **SQLite** via **Drizzle ORM** (or better-sqlite3)
- **Zod** (validation)
- **node-cron** or a simple `setInterval` loop for the bot

### Data

- **DexScreener public API** (no key needed). Endpoints used: token profiles latest, token boosts latest, token pairs by address, search. Rate limits are roughly 60 requests/min for profile/boost endpoints and 300/min for pair/search endpoints, so cache and batch.
- **Mock/replay dataset:** a recorded JSON snapshot of real responses, used as an automatic fallback if the API is slow or down.

### Deployment

- Frontend on **Vercel**, backend on **Railway** or **Fly.io** (persistent process needed for the bot).
- Fallback plan: run everything locally with `docker compose up` for the demo.

## 9. Data Model (minimal)

- **wallet**: id, balance, starting\_balance, updated\_at
- **positions**: id, token\_address, symbol, chain, entry\_price, qty, size\_usd, opened\_at, status (open/closed), exit\_price, closed\_at, pnl\_usd, pnl\_pct, exit\_reason, score
- **decisions**: id, timestamp, token, action (buy/skip/sell/hold), reason, score
- **settings**: take\_profit, stop\_loss, max\_positions, position\_pct, min\_liquidity, score\_threshold, bot\_running
- **equity\_snapshots**: timestamp, total\_value (for the chart)

## 10. API (minimal)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/summary | KPIs and wallet |
| GET | /api/tokens | Filtered live feed |
| GET | /api/positions | Open and closed |
| GET | /api/decisions | Activity log |
| GET | /api/equity | Equity curve points |
| GET/PUT | /api/settings | Strategy config |
| POST | /api/bot/start, /api/bot/stop | Control |
| POST | /api/wallet/reset | Reset demo |
| GET | /api/stream | SSE live events |

## 11. Five-Day Plan

| Day | Focus | Deliverable |
| --- | --- | --- |
| **Day 1** | Setup + design foundation | Repo, Next.js + Tailwind + shadcn, design tokens, app shell/nav, all screens as static mocks with fake data. Fastify + SQLite skeleton. DexScreener fetch working in a script. |
| **Day 2** | Backend core | Token fetch + cache, filter + scoring, paper trading engine, position open/close, decisions log, REST endpoints. |
| **Day 3** | Connect frontend to live data | Replace mocks with API, SSE live updates, Market feed, positions, decision log, bot start/stop. |
| **Day 4** | Polish (most important day) | Animations, charts, token drawer, loading/empty/error states, responsive pass, toasts, settings page, fallback replay mode. |
| **Day 5** | Hardening + demo | Deploy, end-to-end test, bug bash, seed realistic demo data, rehearse demo, record backup video, README. **No new features after midday.** |

**Rule:** if something slips, cut a "Should/Could" item, never polish time on Day 4.

## 12. Team Roles (if more than one person)

- **Frontend lead:** screens, components, animations (about 60% of total effort)
- **Backend/bot dev:** API, scoring, paper engine (about 30%)
- **Lead/QA/DevOps:** deployment, fallback data, testing, demo script (about 10%)

Solo? Follow the same order: UI mocks first, backend second, then wire up and polish.

## 13. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| DexScreener rate limit or downtime | In-memory cache, batching, automatic fallback to recorded replay data |
| Demo shows no trades (quiet market) | Slightly relaxed default thresholds, plus a "Demo mode" with accelerated replay |
| Scope creep into real trading | Real execution is a Won't-have; Live mode toggle is a disabled stub |
| Ugly or inconsistent UI | Use shadcn/ui, a fixed design token set, and reserve all of Day 4 for polish |
| Deployment failure on Day 5 | Deploy a skeleton on Day 1 or 2; keep local Docker as backup; record a demo video |
| Scam or rug-pull tokens look "profitable" | Hard liquidity/age filters; clear labeling as simulation |

## 14. Success Criteria (Definition of Done)

- The app loads in under 3 seconds with no console errors.
- The bot runs for 30+ minutes unattended without crashing.
- At least one full buy-to-sell cycle is visible with a clear decision log.
- All screens have polished loading, empty and error states.
- UI looks consistent on desktop and tablet.
- A scripted 3-minute demo runs end to end without surprises.

## 15. Demo Script (3 minutes)

1. **Landing/Dashboard (20s):** state the pitch; show KPIs and equity curve.
2. **Market (40s):** live feed updating; open one token drawer and show its score breakdown.
3. **Bot panel (30s):** adjust a setting, hit Start.
4. **Decision log (40s):** watch the bot skip and buy with reasons; toast on trade.
5. **Positions (30s):** open position with live P\&L; a closed trade in History.
6. **Close (20s):** mention the roadmap: live execution, more chains, backtesting, custom strategies.

## 16. Roadmap (post-demo, not in scope)

Live execution via a DEX aggregator, wallet integration with secure key handling, backtesting, multiple strategies, multi-chain, user accounts, alerts via Telegram.
