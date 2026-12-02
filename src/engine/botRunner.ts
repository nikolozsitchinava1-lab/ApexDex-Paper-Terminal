import { evaluateToken } from './scoring';
import {
  BotSettings,
  ClosedTrade,
  DecisionLog,
  DemoSpeed,
  ExitReason,
  Position,
  TokenPair,
} from '../types/trading';
import { formatPct, formatSignedUsd, formatUsd } from '../utils/format';

const SLIPPAGE_RATE = 0.01; // 1% slippage per side
const FEE_RATE = 0.01; // 1% fee per side

export interface BotTickInput {
  tokens: TokenPair[];
  cashBalance: number;
  openPositions: Position[];
  settings: BotSettings;
  demoSpeed: DemoSpeed;
  elapsedRealMs: number;
  nowMs?: number;
}

export interface BotTickOutput {
  cashBalance: number;
  openPositions: Position[];
  newlyClosedTrades: ClosedTrade[];
  newlyOpenedPositions: Position[];
  newDecisions: DecisionLog[];
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Closes a position at a given market price, applying 1% slippage and 1% exit fee.
 */
export function closePositionAtMarket(
  position: Position,
  marketPrice: number,
  reason: ExitReason,
  nowMs: number
): { closedTrade: ClosedTrade; proceedsAfterFee: number; decision: DecisionLog } {
  const effectiveExitPrice = marketPrice * (1 - SLIPPAGE_RATE);
  const grossExitUsd = position.qty * effectiveExitPrice;
  const exitFeeUsd = grossExitUsd * FEE_RATE;
  const proceedsAfterFee = grossExitUsd - exitFeeUsd;

  const totalCostBasis = position.sizeUsd + position.entryFeeUsd;
  const pnlUsd = proceedsAfterFee - totalCostBasis;
  const pnlPct = totalCostBasis > 0 ? (pnlUsd / totalCostBasis) * 100 : 0;

  const closedTrade: ClosedTrade = {
    id: makeId('trade'),
    tokenAddress: position.tokenAddress,
    pairAddress: position.pairAddress,
    symbol: position.symbol,
    name: position.name,
    chainId: position.chainId,
    entryPrice: position.entryPrice,
    exitPrice: effectiveExitPrice,
    qty: position.qty,
    sizeUsd: position.sizeUsd,
    feesUsd: Number((position.entryFeeUsd + exitFeeUsd).toFixed(2)),
    openedAt: position.openedAt,
    closedAt: nowMs,
    holdDurationMs: Math.max(1000, position.simulatedElapsedMs),
    pnlUsd: Number(pnlUsd.toFixed(2)),
    pnlPct: Number(pnlPct.toFixed(2)),
    exitReason: reason,
    score: position.score,
  };

  const reasonLabel =
    reason === 'take_profit'
      ? 'Take Profit hit'
      : reason === 'stop_loss'
      ? 'Stop Loss hit'
      : reason === 'trailing_stop'
      ? 'Trailing Stop triggered'
      : reason === 'max_hold_time'
      ? 'Max hold time reached'
      : 'Manual close executed';

  const decision: DecisionLog = {
    id: makeId('dec'),
    timestamp: nowMs,
    tokenSymbol: position.symbol,
    tokenAddress: position.tokenAddress,
    chainId: position.chainId,
    action: 'sell',
    reason: `Sold $${position.symbol}: ${reasonLabel} (${formatPct(pnlPct)} net, ${formatSignedUsd(pnlUsd)})`,
    score: position.score,
  };

  return { closedTrade, proceedsAfterFee, decision };
}

/**
 * Executes one evaluation & paper-trading cycle.
 */
export function runBotCycle(input: BotTickInput): BotTickOutput {
  const nowMs = input.nowMs ?? Date.now();
  const tokenByPair = new Map<string, TokenPair>(input.tokens.map((t) => [t.pairAddress, t]));
  const tokenByAddr = new Map<string, TokenPair>(
    input.tokens.map((t) => [t.tokenAddress.toLowerCase(), t])
  );

  let cashBalance = input.cashBalance;
  const remainingPositions: Position[] = [];
  const newlyClosedTrades: ClosedTrade[] = [];
  const newlyOpenedPositions: Position[] = [];
  const newDecisions: DecisionLog[] = [];

  const simulatedDeltaMs = input.elapsedRealMs * input.demoSpeed;

  // 1. Manage open positions
  for (const pos of input.openPositions) {
    const latestToken =
      tokenByPair.get(pos.pairAddress) ?? tokenByAddr.get(pos.tokenAddress.toLowerCase());
    const currentMarketPrice = latestToken ? latestToken.priceUsd : pos.currentPrice;
    const peakPrice = Math.max(pos.peakPrice, currentMarketPrice);
    const simulatedElapsedMs = pos.simulatedElapsedMs + simulatedDeltaMs;

    // Unrealized net return estimate (including exit slippage + fee)
    const estExitUsd = pos.qty * currentMarketPrice * (1 - SLIPPAGE_RATE) * (1 - FEE_RATE);
    const costBasis = pos.sizeUsd + pos.entryFeeUsd;
    const estPnlPct = costBasis > 0 ? ((estExitUsd - costBasis) / costBasis) * 100 : 0;

    // Peak unrealized % for trailing stop activation
    const peakGrossPct = ((peakPrice - pos.entryPrice) / pos.entryPrice) * 100;
    const drawdownFromPeakPct = peakPrice > 0 ? ((peakPrice - currentMarketPrice) / peakPrice) * 100 : 0;

    let exitReason: ExitReason | null = null;
    if (estPnlPct >= input.settings.takeProfitPct) {
      exitReason = 'take_profit';
    } else if (estPnlPct <= -input.settings.stopLossPct) {
      exitReason = 'stop_loss';
    } else if (
      input.settings.trailingStopEnabled &&
      peakGrossPct >= 6 &&
      drawdownFromPeakPct >= input.settings.trailingStopPct
    ) {
      exitReason = 'trailing_stop';
    } else if (simulatedElapsedMs >= input.settings.maxHoldMinutes * 60_000) {
      exitReason = 'max_hold_time';
    }

    if (exitReason) {
      const { closedTrade, proceedsAfterFee, decision } = closePositionAtMarket(
        { ...pos, currentPrice: currentMarketPrice, peakPrice, simulatedElapsedMs },
        currentMarketPrice,
        exitReason,
        nowMs
      );
      cashBalance += proceedsAfterFee;
      newlyClosedTrades.push(closedTrade);
      newDecisions.push(decision);
    } else {
      remainingPositions.push({
        ...pos,
        currentPrice: currentMarketPrice,
        peakPrice,
        simulatedElapsedMs,
      });
    }
  }

  // 2. Scan candidates for new entries
  const heldAddresses = new Set(remainingPositions.map((p) => p.tokenAddress.toLowerCase()));
  const candidates = [...input.tokens].filter(
    (t) => !heldAddresses.has(t.tokenAddress.toLowerCase())
  );

  // Evaluate up to 4 candidates per tick so the decision log stays readable & informative
  // Prioritize boosted / high-volume pairs plus 1 random pair so skips & buys both show up naturally
  const sortedByVol = [...candidates].sort((a, b) => b.volume1h - a.volume1h);
  const samplePool: TokenPair[] = [];
  if (sortedByVol.length > 0) {
    // Pick top 2 active + 2 rotating candidates
    samplePool.push(...sortedByVol.slice(0, 2));
    const rest = sortedByVol.slice(2);
    for (let i = 0; i < 2 && rest.length > 0; i++) {
      const idx = Math.floor(Math.random() * rest.length);
      samplePool.push(rest.splice(idx, 1)[0]);
    }
  }

  // Evaluate candidates
  let buysThisTick = 0;
  for (const token of samplePool) {
    const breakdown = evaluateToken(token, input.settings, nowMs);

    if (!breakdown.passedFilters) {
      newDecisions.push({
        id: makeId('dec'),
        timestamp: nowMs,
        tokenSymbol: token.symbol,
        tokenAddress: token.tokenAddress,
        chainId: token.chainId,
        action: 'skip',
        reason: `Skipped $${token.symbol}: ${breakdown.filterFailures[0]}`,
        score: breakdown.total,
      });
      continue;
    }

    if (breakdown.total < input.settings.scoreThreshold) {
      newDecisions.push({
        id: makeId('dec'),
        timestamp: nowMs,
        tokenSymbol: token.symbol,
        tokenAddress: token.tokenAddress,
        chainId: token.chainId,
        action: 'skip',
        reason: `Skipped $${token.symbol}: score ${breakdown.total} below ${input.settings.scoreThreshold} threshold`,
        score: breakdown.total,
      });
      continue;
    }

    if (remainingPositions.length >= input.settings.maxPositions || buysThisTick >= 1) {
      newDecisions.push({
        id: makeId('dec'),
        timestamp: nowMs,
        tokenSymbol: token.symbol,
        tokenAddress: token.tokenAddress,
        chainId: token.chainId,
        action: 'hold',
        reason: `Passed $${token.symbol} (score ${breakdown.total}): max open positions (${input.settings.maxPositions}) or cycle cap reached`,
        score: breakdown.total,
      });
      continue;
    }

    // Calculate portfolio equity for sizing
    const openMarkValue = remainingPositions.reduce(
      (acc, p) => acc + p.qty * p.currentPrice,
      0
    );
    const portfolioEquity = cashBalance + openMarkValue;
    const targetSizeUsd = portfolioEquity * (input.settings.positionSizePct / 100);
    const entryFeeUsd = targetSizeUsd * FEE_RATE;

    if (cashBalance < targetSizeUsd + entryFeeUsd || targetSizeUsd < 25) {
      newDecisions.push({
        id: makeId('dec'),
        timestamp: nowMs,
        tokenSymbol: token.symbol,
        tokenAddress: token.tokenAddress,
        chainId: token.chainId,
        action: 'skip',
        reason: `Skipped $${token.symbol}: insufficient paper cash (${formatUsd(cashBalance)})`,
        score: breakdown.total,
      });
      continue;
    }

    const effectiveEntryPrice = token.priceUsd * (1 + SLIPPAGE_RATE);
    const qty = targetSizeUsd / effectiveEntryPrice;

    cashBalance -= targetSizeUsd + entryFeeUsd;

    const newPosition: Position = {
      id: makeId('pos'),
      tokenAddress: token.tokenAddress,
      pairAddress: token.pairAddress,
      symbol: token.symbol,
      name: token.name,
      chainId: token.chainId,
      entryPrice: effectiveEntryPrice,
      marketEntryPrice: token.priceUsd,
      currentPrice: token.priceUsd,
      peakPrice: token.priceUsd,
      qty,
      sizeUsd: Number(targetSizeUsd.toFixed(2)),
      entryFeeUsd: Number(entryFeeUsd.toFixed(2)),
      openedAt: nowMs,
      simulatedElapsedMs: 0,
      score: breakdown.total,
      scoreBreakdown: breakdown,
    };

    remainingPositions.push(newPosition);
    newlyOpenedPositions.push(newPosition);
    buysThisTick += 1;

    newDecisions.push({
      id: makeId('dec'),
      timestamp: nowMs,
      tokenSymbol: token.symbol,
      tokenAddress: token.tokenAddress,
      chainId: token.chainId,
      action: 'buy',
      reason: `Bought $${token.symbol}: ${breakdown.summary} (${formatUsd(targetSizeUsd)} size)`,
      score: breakdown.total,
    });
  }

  return {
    cashBalance: Number(cashBalance.toFixed(2)),
    openPositions: remainingPositions,
    newlyClosedTrades,
    newlyOpenedPositions,
    newDecisions,
  };
}
