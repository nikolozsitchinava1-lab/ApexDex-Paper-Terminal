export type ChainId = 'solana' | 'base' | 'ethereum' | 'arbitrum';

export type DataSourceMode = 'live' | 'demo';

export type BotStatus = 'running' | 'paused' | 'error';

export type DemoSpeed = 1 | 5 | 20;

export type NavTab = 'dashboard' | 'market' | 'bot' | 'history';

export type DecisionAction = 'buy' | 'sell' | 'skip' | 'hold';

export type ExitReason =
  | 'take_profit'
  | 'stop_loss'
  | 'trailing_stop'
  | 'max_hold_time'
  | 'manual_close';

export interface TokenPair {
  pairAddress: string;
  tokenAddress: string;
  symbol: string;
  name: string;
  chainId: ChainId;
  dexId: string;
  priceUsd: number;
  priceChange5m: number;
  priceChange1h: number;
  priceChange24h: number;
  liquidityUsd: number;
  volume1h: number;
  volume6h: number;
  volume24h: number;
  txns1hBuys: number;
  txns1hSells: number;
  txns24hBuys: number;
  txns24hSells: number;
  fdvUsd: number;
  pairCreatedAt: number; // epoch ms
  url: string;
  boosted?: boolean;
  sparkline?: number[]; // recent mini price history for chart fallback
}

export interface ScoreFactor {
  key: 'volumeSpike' | 'momentum' | 'orderFlow' | 'liquidityDepth';
  label: string;
  score: number;
  maxScore: number;
  detail: string;
}

export interface ScoreBreakdown {
  total: number; // 0 - 100
  passedFilters: boolean;
  filterFailures: string[];
  factors: ScoreFactor[];
  summary: string;
}

export interface Position {
  id: string;
  tokenAddress: string;
  pairAddress: string;
  symbol: string;
  name: string;
  chainId: ChainId;
  entryPrice: number; // effective fill price incl. slippage
  marketEntryPrice: number; // quoted price before slippage
  currentPrice: number;
  peakPrice: number;
  qty: number;
  sizeUsd: number; // net allocated USD (before exit fees)
  entryFeeUsd: number;
  openedAt: number; // epoch ms
  simulatedElapsedMs: number; // advances faster in 5x/20x demo speed
  score: number;
  scoreBreakdown: ScoreBreakdown;
}

export interface ClosedTrade {
  id: string;
  tokenAddress: string;
  pairAddress: string;
  symbol: string;
  name: string;
  chainId: ChainId;
  entryPrice: number;
  exitPrice: number; // effective exit price incl. slippage
  qty: number;
  sizeUsd: number;
  feesUsd: number;
  openedAt: number;
  closedAt: number;
  holdDurationMs: number;
  pnlUsd: number;
  pnlPct: number;
  exitReason: ExitReason;
  score: number;
}

export interface DecisionLog {
  id: string;
  timestamp: number;
  tokenSymbol: string;
  tokenAddress: string;
  chainId: ChainId;
  action: DecisionAction;
  reason: string;
  score: number | null;
}

export interface EquityPoint {
  timestamp: number;
  totalValue: number;
  cashBalance: number;
  unrealizedValue: number;
}

export interface BotSettings {
  takeProfitPct: number; // e.g. 25
  stopLossPct: number; // e.g. 10
  trailingStopEnabled: boolean;
  trailingStopPct: number; // e.g. 8
  maxHoldMinutes: number; // e.g. 120
  maxPositions: number; // e.g. 5
  positionSizePct: number; // e.g. 10
  minLiquidityUsd: number; // e.g. 30000
  minAgeMinutes: number; // e.g. 15
  minVolume24hUsd: number; // e.g. 15000
  scoreThreshold: number; // e.g. 64 (relaxed default so trades trigger quickly)
}

export interface PriceDirectionMap {
  [pairAddress: string]: 'up' | 'down' | 'none';
}
