import { Inbox } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AnimatedNumber } from '../components/AnimatedNumber';
import { EquityChart } from '../components/EquityChart';
import { DashboardHeroSkeleton } from '../components/SkeletonRows';
import { Button, Card, SegmentedControl } from '../components/ui';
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
    <div className="space-y-10">
      {/* Portfolio Hero + Equity Chart */}
      {isLoadingTokens && equityHistory.length === 0 ? (
        <DashboardHeroSkeleton />
      ) : (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-[13px] font-medium text-[var(--text-secondary)]">
                Portfolio value
              </div>
              <div className="mt-1 text-[42px] sm:text-[48px] leading-[1.08] font-light tracking-tight text-[var(--text-primary)]">
                <AnimatedNumber value={metrics.portfolioValue} formatter={(v) => formatUsd(v)} />
              </div>
              <div className="mt-2 flex items-center gap-2 text-[14px] tabular-nums">
                <span
                  className="font-medium"
                  style={{
                    color: metrics.totalPnlUsd >= 0 ? 'var(--gain)' : 'var(--loss)',
                  }}
                >
                  {formatSignedUsd(metrics.totalPnlUsd)} ({formatPct(metrics.totalPnlPct)})
                </span>
                <span className="text-[var(--text-secondary)]">today</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={isScanning}
                onClick={() => refreshMarketAndTick(true)}
              >
                {isScanning ? 'Scanning…' : 'Scan now'}
              </Button>
              <Button
                variant={botStatus === 'running' ? 'secondary' : 'primary'}
                size="sm"
                onClick={toggleBot}
              >
                {botStatus === 'running' ? 'Pause bot' : 'Start bot'}
              </Button>
            </div>
          </div>

          <Card className="p-6">
            <EquityChart data={equityHistory} startingBalance={startingBalance} />
          </Card>

          {/* Secondary Stats Row separated by whitespace & hairlines (not boxed cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-4 border-t border-b border-[var(--border-hairline)]">
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">Cash available</div>
              <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
                {formatUsd(cashBalance)}
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">Win rate</div>
              <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
                {metrics.winRate.toFixed(1)}%{' '}
                <span className="text-[13px] font-normal text-[var(--text-secondary)]">
                  ({metrics.wins}W / {metrics.losses}L)
                </span>
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">Open positions</div>
              <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
                {openPositions.length}{' '}
                <span className="text-[13px] font-normal text-[var(--text-secondary)]">
                  of {settings.maxPositions}
                </span>
              </div>
            </div>
            <div>
              <div className="text-[12px] text-[var(--text-secondary)]">Allocated</div>
              <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
                {formatUsd(metrics.openGrossValue)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Open Positions */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Open positions
          </h2>
          <Button variant="tertiary" size="sm" onClick={() => onNavigate('market')}>
            View market
          </Button>
        </div>

        <Card className="overflow-hidden">
          {openPositions.length === 0 ? (
            <div className="py-12 px-6 text-center space-y-2.5">
              <Inbox
                size={24}
                strokeWidth={1.5}
                className="mx-auto text-[var(--text-tertiary)]"
              />
              <p className="text-[14px] text-[var(--text-secondary)]">
                No open positions. The bot buys when a token scores {settings.scoreThreshold}+.
              </p>
              <div className="pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => refreshMarketAndTick(true)}
                >
                  Scan market
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[12px] font-medium text-[var(--text-secondary)]">
                    <th className="py-3 px-5 font-medium">Token</th>
                    <th className="py-3 px-4 font-medium">Chain</th>
                    <th className="py-3 px-4 font-medium text-right">Entry</th>
                    <th className="py-3 px-4 font-medium text-right">Current</th>
                    <th className="py-3 px-4 font-medium text-right">Size</th>
                    <th className="py-3 px-4 font-medium text-right">Net P&amp;L</th>
                    <th className="py-3 px-4 font-medium text-right">Hold</th>
                    <th className="py-3 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)] text-[14px]">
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
                        className={`h-[54px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ${flashClass}`}
                      >
                        <td className="px-5 whitespace-nowrap">
                          <div className="font-medium text-[var(--text-primary)]">
                            {pos.symbol}
                          </div>
                          <div className="text-[12px] text-[var(--text-secondary)] truncate max-w-[140px]">
                            {pos.name}
                          </div>
                        </td>
                        <td className="px-4 text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                          {formatChainName(pos.chainId)}
                        </td>
                        <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatTokenPrice(pos.entryPrice)}
                        </td>
                        <td className="px-4 text-right text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {formatTokenPrice(pos.currentPrice)}
                        </td>
                        <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatUsd(pos.sizeUsd)}
                        </td>
                        <td className="px-4 text-right tabular-nums whitespace-nowrap">
                          <div
                            className="text-[14px] font-medium"
                            style={{ color: pnlUsd >= 0 ? 'var(--gain)' : 'var(--loss)' }}
                          >
                            {formatSignedUsd(pnlUsd)}
                          </div>
                          <div
                            className="text-[12px]"
                            style={{ color: pnlPct >= 0 ? 'var(--gain)' : 'var(--loss)' }}
                          >
                            {formatPct(pnlPct)}
                          </div>
                        </td>
                        <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {formatDuration(pos.simulatedElapsedMs)}
                        </td>
                        <td
                          className="px-5 text-right whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="tertiary"
                            size="sm"
                            onClick={() => manualClosePosition(pos.id)}
                          >
                            Close
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      {/* Quiet Decision Log */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-semibold tracking-tight text-[var(--text-primary)]">
            Decision log
          </h2>

          <SegmentedControl
            value={decisionFilter}
            onChange={setDecisionFilter}
            options={[
              { label: 'All', value: 'all' },
              { label: 'Buys', value: 'buy' },
              { label: 'Sells', value: 'sell' },
              { label: 'Skips', value: 'skip' },
            ]}
          />
        </div>

        <Card className="overflow-hidden">
          {filteredDecisions.length === 0 ? (
            <div className="py-10 px-6 text-center text-[13px] text-[var(--text-secondary)]">
              No decision events recorded for this filter yet.
            </div>
          ) : (
            <div className="max-h-[320px] overflow-y-auto divide-y divide-[var(--border-hairline)]">
              {filteredDecisions.slice(0, 40).map((dec) => {
                const dotColor =
                  dec.action === 'buy'
                    ? 'var(--gain)'
                    : dec.action === 'sell'
                    ? 'var(--accent)'
                    : dec.action === 'hold'
                    ? '#D97706'
                    : 'var(--text-tertiary)';

                return (
                  <div
                    key={dec.id}
                    className="px-5 py-3 flex items-center gap-3.5 text-[13px]"
                  >
                    <span className="text-[12px] text-[var(--text-secondary)] tabular-nums shrink-0 w-[58px]">
                      {formatTime(dec.timestamp)}
                    </span>
                    <span
                      className="w-[6px] h-[6px] rounded-full shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span className="text-[var(--text-primary)] truncate flex-1">
                      {dec.reason}
                    </span>
                    <span className="hidden sm:inline text-[12px] text-[var(--text-secondary)] shrink-0">
                      {formatChainName(dec.chainId)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </section>
    </div>
  );
}
