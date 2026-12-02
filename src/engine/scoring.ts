import { BotSettings, ScoreBreakdown, ScoreFactor, TokenPair } from '../types/trading';
import { formatUsd } from '../utils/format';

export const DEFAULT_BOT_SETTINGS: BotSettings = {
  takeProfitPct: 25,
  stopLossPct: 10,
  trailingStopEnabled: true,
  trailingStopPct: 8,
  maxHoldMinutes: 120,
  maxPositions: 5,
  positionSizePct: 10,
  minLiquidityUsd: 30_000,
  minAgeMinutes: 15,
  minVolume24hUsd: 15_000,
  scoreThreshold: 64, // Slightly relaxed default so trades trigger reliably in demo
};

/**
 * Evaluates hard filters and computes a 0-100 explainable score breakdown.
 */
export function evaluateToken(
  token: TokenPair,
  settings: BotSettings,
  nowMs: number = Date.now()
): ScoreBreakdown {
  const filterFailures: string[] = [];
  const ageMinutes = Math.max(0, (nowMs - token.pairCreatedAt) / 60_000);

  if (token.liquidityUsd < settings.minLiquidityUsd) {
    filterFailures.push(
      `liquidity ${formatUsd(token.liquidityUsd, true)} below ${formatUsd(settings.minLiquidityUsd, true)} minimum`
    );
  }

  if (ageMinutes < settings.minAgeMinutes) {
    filterFailures.push(
      `pair age ${Math.floor(ageMinutes)}m below ${settings.minAgeMinutes}m minimum`
    );
  }

  if (token.volume24h < settings.minVolume24hUsd) {
    filterFailures.push(
      `24h volume ${formatUsd(token.volume24h, true)} below ${formatUsd(settings.minVolume24hUsd, true)} minimum`
    );
  }

  if (token.priceUsd <= 0) {
    filterFailures.push('invalid zero price quote');
  }

  const totalTx1h = token.txns1hBuys + token.txns1hSells;
  if (totalTx1h < 6) {
    filterFailures.push(`low 1h activity (${totalTx1h} txns)`);
  }

  // 1. Volume Spike (0 - 30 pts)
  // Compare annualized/daily run-rate from 1h volume against actual 24h volume
  const avgHourlyVol = Math.max(1, token.volume24h / 24);
  const volumeSpikeRatio = token.volume1h / avgHourlyVol;
  let volumeScore = 0;
  if (volumeSpikeRatio >= 3.5) volumeScore = 30;
  else if (volumeSpikeRatio >= 2.5) volumeScore = 25;
  else if (volumeSpikeRatio >= 1.8) volumeScore = 20;
  else if (volumeSpikeRatio >= 1.2) volumeScore = 14;
  else if (volumeSpikeRatio >= 0.8) volumeScore = 8;
  else volumeScore = 3;

  // 2. Price Momentum (0 - 30 pts)
  // Reward positive 5m and 1h momentum, penalize severe overextension (> +120% in 1h) or dumps
  let momentumScore = 0;
  if (token.priceChange5m > 0 && token.priceChange5m <= 18) {
    momentumScore += Math.min(14, Math.round(token.priceChange5m * 1.4));
  } else if (token.priceChange5m > 18) {
    momentumScore += 10; // slightly overextended short-term
  } else if (token.priceChange5m > -2) {
    momentumScore += 4;
  }

  if (token.priceChange1h >= 4 && token.priceChange1h <= 45) {
    momentumScore += Math.min(16, Math.round(token.priceChange1h * 0.55 + 4));
  } else if (token.priceChange1h > 45 && token.priceChange1h <= 95) {
    momentumScore += 11;
  } else if (token.priceChange1h > 0) {
    momentumScore += 7;
  } else if (token.priceChange1h > -5) {
    momentumScore += 2;
  }
  momentumScore = Math.max(0, Math.min(30, momentumScore));

  // 3. Order Flow / Buy-Sell Ratio (0 - 20 pts)
  const buyRatio = totalTx1h > 0 ? token.txns1hBuys / totalTx1h : 0.5;
  let flowScore = 0;
  if (buyRatio >= 0.65) flowScore = 20;
  else if (buyRatio >= 0.58) flowScore = 17;
  else if (buyRatio >= 0.52) flowScore = 13;
  else if (buyRatio >= 0.46) flowScore = 8;
  else flowScore = 3;

  // 4. Liquidity Depth & Health (0 - 20 pts)
  let liqScore = 0;
  if (token.liquidityUsd >= 500_000) liqScore = 20;
  else if (token.liquidityUsd >= 200_000) liqScore = 17;
  else if (token.liquidityUsd >= 90_000) liqScore = 14;
  else if (token.liquidityUsd >= 45_000) liqScore = 10;
  else if (token.liquidityUsd >= 30_000) liqScore = 7;
  else liqScore = 2;

  const total = Math.max(0, Math.min(100, volumeScore + momentumScore + flowScore + liqScore));
  const passedFilters = filterFailures.length === 0;

  const factors: ScoreFactor[] = [
    {
      key: 'volumeSpike',
      label: 'Volume Spike',
      score: volumeScore,
      maxScore: 30,
      detail: `${volumeSpikeRatio.toFixed(1)}x vs 24h hourly avg`,
    },
    {
      key: 'momentum',
      label: '5m / 1h Momentum',
      score: momentumScore,
      maxScore: 30,
      detail: `5m ${token.priceChange5m >= 0 ? '+' : ''}${token.priceChange5m.toFixed(1)}% · 1h ${token.priceChange1h >= 0 ? '+' : ''}${token.priceChange1h.toFixed(1)}%`,
    },
    {
      key: 'orderFlow',
      label: 'Buy / Sell Flow',
      score: flowScore,
      maxScore: 20,
      detail: `${Math.round(buyRatio * 100)}% buys (${token.txns1hBuys}B / ${token.txns1hSells}S in 1h)`,
    },
    {
      key: 'liquidityDepth',
      label: 'Liquidity Depth',
      score: liqScore,
      maxScore: 20,
      detail: `${formatUsd(token.liquidityUsd, true)} pooled`,
    },
  ];

  const summary = passedFilters
    ? `volume spike ${volumeSpikeRatio.toFixed(1)}x, buy flow ${Math.round(buyRatio * 100)}%, score ${total}`
    : filterFailures[0];

  return {
    total,
    passedFilters,
    filterFailures,
    factors,
    summary,
  };
}
