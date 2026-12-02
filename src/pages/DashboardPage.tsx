import { ArrowUpRight, Play, Pause, RefreshCw, SlidersHorizontal, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { EquityChart } from '../components/EquityChart';
import { KpiSkeletonGrid } from '../components/SkeletonRows';
import { useTradingStore } from '../store/useTradingStore';
import { DecisionAction, NavTab } from '../types/trading';
import {
  formatChainName,
  formatDuration,
  formatPct,
  formatSignedUsd,
  formatTime,
  formatTokenPrice,
  formatUsd,
} from '../utils/format';

interface DashboardPageProps {
  onNavigate: (tab: NavTab) => void;
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const startingBalance = useTradingStore((s) => s.startingBalance);
  const cashBalance = useTradingStore((s) => s.cashBalance);
  const openPositions = useTradingStore((s) => s.openPositions);
  const closedTrades = useTradingStore((s) => s.closedTrades);
  const decisions = useTradingStore((s) => s.decisions);
  const equityHistory = useTradingStore((s) => s.equityHistory);
  const settings = useTradingStore((s) => s.settings);
  const priceDirections = useTradingStore((s) => s.priceDirections);
  const isLoadingTokens = useTradingStore((s) => s.isLoadingTokens);
  const botStatus = useTradingStore((s) => s.botStatus);
  const isScanning = useTradingStore((s) => s.isScanning);
  const toggleBot = useTradingStore((s) => s.toggleBot);
  const refreshMarketAndTick = useTradingStore((s) => s.refreshMarketAndTick);
  const manualClosePosition = useTradingStore((s) => s.manualClosePosition);
  const openTokenDrawer = useTradingStore((s) => s.openTokenDrawer);

  const [decisionFilter, setDecisionFilter] = useState<'all' | DecisionAction>('all');

  const metrics = useMemo(() => {
    const openGrossValue = openPositions.reduce(
      (sum, p) => sum + p.qty * p.currentPrice,
      0
    );
    const portfolioValue = cashBalance + openGrossValue;
    const totalPnlUsd = portfolioValue - startingBalance;
    const totalPnlPct = startingBalance > 0 ? (totalPnlUsd / startingBalance) * 100 : 0;

    const wins = closedTrades.filter((t) => t.pnlUsd > 0).length;
    const losses = closedTrades.filter((t) => t.pnlUsd <= 0).length;
    const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;

    return {
      portfolioValue,
      totalPnlUsd,
      totalPnlPct,
      wins,
      losses,
      winRate,
      openGrossValue,
    };
  }, [cashBalance, openPositions, closedTrades, startingBalance]);

  const filteredDecisions = useMemo(() => {
    if (decisionFilter === 'all') return decisions;
    return decisions.filter((d) => d.action === decisionFilter);
  }, [decisions, decisionFilter]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      {isLoadingTokens && equityHistory.length === 0 ? (
        <KpiSkeletonGrid />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {/* Card 1: Portfolio Value */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-5">
            <div className="text-xs font-medium text-zinc-400">Portfolio Value</div>
            <div className="mt-2 text-2xl font-semibold text-zinc-100">
              <AnimatedNumber value={metrics.portfolioValue} formatter={(v) => formatUsd(v)} />
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">
              <span>Cash</span>
              <span className="font-mono text-zinc-300 tabular-nums">
                {formatUsd(cashBalance)}
              </span>
              <span aria-hidden="true">·</span>
              <span>Start {formatUsd(startingBalance, true)}</span>
            </div>
          </div>

          {/* Card 2: Total / 24h P&L */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-5">
            <div className="text-xs font-medium text-zinc-400">Net P&L (24h Session)</div>
            <div
              className={`mt-2 text-2xl font-semibold ${
                metrics.totalPnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              <AnimatedNumber value={metrics.totalPnlUsd} formatter={(v) => formatSignedUsd(v)} />
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs">
              <span
                className={`font-mono font-medium tabular-nums ${
                  metrics.totalPnlPct >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatPct(metrics.totalPnlPct)}
              </span>
              <span className="text-zinc-500">incl. 1% slip &amp; 1% fee/side</span>
            </div>
          </div>

          {/* Card 3: Win Rate */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-5">
            <div className="text-xs font-medium text-zinc-400">Win Rate</div>
            <div className="mt-2 text-2xl font-semibold text-zinc-100">
              <AnimatedNumber
                value={metrics.winRate}
                formatter={(v) => `${v.toFixed(1)}%`}
              />
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400 font-mono tabular-nums">
              <span className="text-emerald-400">{metrics.wins}W</span>
              <span aria-hidden="true">/</span>
              <span className="text-red-400">{metrics.losses}L</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-zinc-500">
                {closedTrades.length} closed trades
              </span>
            </div>
          </div>

          {/* Card 4: Open Positions */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Open Positions</span>
              <button
                type="button"
                onClick={() => onNavigate('bot')}
                className="text-xs text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
              >
                Rules
              </button>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
              {openPositions.length}{' '}
              <span className="text-base font-normal text-zinc-500">/ {settings.maxPositions}</span>
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-zinc-400">
              <span>Allocated</span>
              <span className="font-mono text-zinc-300 tabular-nums">
                {formatUsd(metrics.openGrossValue)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{settings.positionSizePct}% size</span>
            </div>
          </div>
        </div>
      )}

      {/* Middle Row: Equity Curve + Live Decision Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Equity Curve */}
        <section className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111216] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Portfolio Equity Curve
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Mark-to-market simulated wallet value over time
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => refreshMarketAndTick(true)}
                disabled={isScanning}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
                <span>Scan Now</span>
              </button>
              <button
                type="button"
                onClick={toggleBot}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  botStatus === 'running'
                    ? 'border border-white/[0.1] bg-zinc-800 hover:bg-zinc-700 text-zinc-100'
                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                }`}
              >
                {botStatus === 'running' ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Bot</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Start Bot</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-[260px]">
            <EquityChart data={equityHistory} startingBalance={startingBalance} />
          </div>
        </section>

        {/* Live Decision Log */}
        <section className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111216] p-5 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Decision Log
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Plain-English rationale for every scan
              </p>
            </div>

            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/[0.06]">
              {(['all', 'buy', 'sell', 'skip'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDecisionFilter(tab)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    decisionFilter === tab
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 max-h-[272px] overflow-y-auto divide-y divide-white/[0.06] pr-1">
            {filteredDecisions.length === 0 ? (
              <div className="h-[220px] flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm text-zinc-400">No decision events match this filter yet.</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Start the bot or click Scan Now to evaluate live candidate pairs.
                </p>
              </div>
            ) : (
              filteredDecisions.slice(0, 40).map((dec) => {
                const actionLabel =
                  dec.action === 'buy'
                    ? 'BUY'
                    : dec.action === 'sell'
                    ? 'SELL'
                    : dec.action === 'hold'
                    ? 'HOLD'
                    : 'SKIP';
                const actionColor =
                  dec.action === 'buy'
                    ? 'text-emerald-400'
                    : dec.action === 'sell'
                    ? 'text-violet-400'
                    : dec.action === 'hold'
                    ? 'text-amber-400'
                    : 'text-zinc-500';

                return (
                  <div key={dec.id} className="py-2.5 flex items-start gap-3 text-xs">
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums shrink-0 mt-0.5">
                      {formatTime(dec.timestamp)}
                    </span>
                    <span className={`font-mono font-semibold w-9 shrink-0 mt-0.5 ${actionColor}`}>
                      {actionLabel}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-zinc-200 leading-relaxed">{dec.reason}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-zinc-500">
                        <span>{formatChainName(dec.chainId)}</span>
                        {dec.score !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">Score {dec.score}/100</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Open Positions Table */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111216] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 border-b border-white/[0.08]">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Open Positions
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Live mark-to-market P&amp;L (net of estimated 1% exit slippage &amp; 1% fee)
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span>
              TP <span className="font-mono text-emerald-400">+{settings.takeProfitPct}%</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              SL <span className="font-mono text-red-400">-{settings.stopLossPct}%</span>
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onNavigate('market')}
              className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
            >
              <span>Browse Market</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {openPositions.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-300">No open positions right now</p>
            <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
              The bot automatically opens positions when a candidate passes all filters and scores{' '}
              {settings.scoreThreshold}+ out of 100.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => refreshMarketAndTick(true)}
                className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                Scan Market Now
              </button>
              <button
                type="button"
                onClick={() => onNavigate('bot')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] text-xs font-medium text-zinc-200 transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Adjust Thresholds</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.06] text-[11px] font-medium text-zinc-400">
                  <th className="py-3 px-4">Token</th>
                  <th className="py-3 px-4">Chain</th>
                  <th className="py-3 px-4 text-right">Entry (eff.)</th>
                  <th className="py-3 px-4 text-right">Current Price</th>
                  <th className="py-3 px-4 text-right">Size</th>
                  <th className="py-3 px-4 text-right">Est. Net P&amp;L</th>
                  <th className="py-3 px-4 text-right">Hold (Sim)</th>
                  <th className="py-3 px-4 text-right">Score</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {openPositions.map((pos) => {
                  const estExitNet = pos.qty * pos.currentPrice * 0.99 * 0.99;
                  const costBasis = pos.sizeUsd + pos.entryFeeUsd;
                  const pnlUsd = estExitNet - costBasis;
                  const pnlPct = costBasis > 0 ? (pnlUsd / costBasis) * 100 : 0;
                  const dir = priceDirections[pos.pairAddress];
                  const flashClass =
                    dir === 'up'
                      ? 'animate-flash-up'
                      : dir === 'down'
                      ? 'animate-flash-down'
                      : '';

                  return (
                    <tr
                      key={pos.id}
                      onClick={() => openTokenDrawer(pos.pairAddress)}
                      className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${flashClass}`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-zinc-100">${pos.symbol}</div>
                        <div className="text-xs text-zinc-500 truncate max-w-[140px]">
                          {pos.name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                        {formatChainName(pos.chainId)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatTokenPrice(pos.entryPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-100 tabular-nums whitespace-nowrap">
                        {formatTokenPrice(pos.currentPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatUsd(pos.sizeUsd)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            pnlUsd >= 0 ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatSignedUsd(pnlUsd)}
                        </div>
                        <div
                          className={`text-[11px] ${
                            pnlPct >= 0 ? 'text-emerald-400/80' : 'text-red-400/80'
                          }`}
                        >
                          {formatPct(pnlPct)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatDuration(pos.simulatedElapsedMs)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-violet-300 tabular-nums whitespace-nowrap">
                        {pos.score}/100
                      </td>
                      <td
                        className="py-3 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => manualClosePosition(pos.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-white/[0.1] bg-white/[0.03] hover:bg-red-500/15 hover:border-red-500/30 hover:text-red-300 text-xs text-zinc-300 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
