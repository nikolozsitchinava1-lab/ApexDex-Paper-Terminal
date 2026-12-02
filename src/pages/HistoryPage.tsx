import { Clock, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button, Card, SegmentedControl } from '../components/ui';
import { useTradingStore } from '../store/useTradingStore';
import { ExitReason } from '../types/trading';
import {
  formatChainName,
  formatDuration,
  formatExitReason,
  formatPct,
  formatShortDateTime,
  formatSignedUsd,
  formatTokenPrice,
  formatUsd,
} from '../utils/format';

export function HistoryPage() {
  const closedTrades = useTradingStore((s) => s.closedTrades);
  const openTokenDrawer = useTradingStore((s) => s.openTokenDrawer);

  const [search, setSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState<'all' | ExitReason>('all');

  const filteredTrades = useMemo(() => {
    const q = search.trim().toLowerCase();
    return closedTrades.filter((t) => {
      if (reasonFilter !== 'all' && t.exitReason !== reasonFilter) return false;
      if (q) {
        const hay = `${t.symbol} ${t.name} ${t.tokenAddress}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [closedTrades, search, reasonFilter]);

  const summary = useMemo(() => {
    const realizedPnl = filteredTrades.reduce((acc, t) => acc + t.pnlUsd, 0);
    const totalFees = filteredTrades.reduce((acc, t) => acc + t.feesUsd, 0);
    const avgHold =
      filteredTrades.length > 0
        ? filteredTrades.reduce((acc, t) => acc + t.holdDurationMs, 0) / filteredTrades.length
        : 0;
    const wins = filteredTrades.filter((t) => t.pnlUsd > 0).length;
    return { realizedPnl, totalFees, avgHold, wins };
  }, [filteredTrades]);

  const handleExportCsv = () => {
    if (filteredTrades.length === 0) {
      toast.info('No trades to export');
      return;
    }

    const headers = [
      'id',
      'symbol',
      'name',
      'chain',
      'token_address',
      'opened_at',
      'closed_at',
      'hold_seconds',
      'entry_price_usd',
      'exit_price_usd',
      'size_usd',
      'fees_usd',
      'pnl_usd',
      'pnl_pct',
      'exit_reason',
      'score',
    ];

    const rows = filteredTrades.map((t) => [
      t.id,
      t.symbol,
      `"${t.name.replace(/"/g, '""')}"`,
      t.chainId,
      t.tokenAddress,
      new Date(t.openedAt).toISOString(),
      new Date(t.closedAt).toISOString(),
      Math.round(t.holdDurationMs / 1000),
      t.entryPrice,
      t.exitPrice,
      t.sizeUsd,
      t.feesUsd,
      t.pnlUsd,
      t.pnlPct,
      t.exitReason,
      t.score,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `apexdex-trades-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${filteredTrades.length} trades to CSV`);
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--text-primary)]">
            History
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Completed paper trades including simulated slippage and fees.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={handleExportCsv}>
          Export CSV
        </Button>
      </div>

      {/* Plain Hairline Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 py-4 border-t border-b border-[var(--border-hairline)]">
        <div>
          <div className="text-[12px] text-[var(--text-secondary)]">Closed trades</div>
          <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
            {filteredTrades.length}{' '}
            <span className="text-[13px] font-normal text-[var(--text-secondary)]">
              ({summary.wins} wins)
            </span>
          </div>
        </div>
        <div>
          <div className="text-[12px] text-[var(--text-secondary)]">Realized net P&amp;L</div>
          <div
            className="mt-1 text-[18px] font-medium tabular-nums"
            style={{
              color: summary.realizedPnl >= 0 ? 'var(--gain)' : 'var(--loss)',
            }}
          >
            {formatSignedUsd(summary.realizedPnl)}
          </div>
        </div>
        <div>
          <div className="text-[12px] text-[var(--text-secondary)]">Simulated fees</div>
          <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
            {formatUsd(summary.totalFees)}
          </div>
        </div>
        <div>
          <div className="text-[12px] text-[var(--text-secondary)]">Average hold</div>
          <div className="mt-1 text-[18px] font-medium text-[var(--text-primary)] tabular-nums">
            {filteredTrades.length > 0 ? formatDuration(summary.avgHold) : '—'}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-[240px]">
          <Search
            size={15}
            strokeWidth={1.5}
            className="text-[var(--text-tertiary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by symbol"
            className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
        </div>

        <SegmentedControl
          value={reasonFilter}
          onChange={setReasonFilter}
          className="overflow-x-auto max-w-full"
          options={[
            { label: 'All', value: 'all' },
            { label: 'Take profit', value: 'take_profit' },
            { label: 'Stop loss', value: 'stop_loss' },
            { label: 'Trailing', value: 'trailing_stop' },
            { label: 'Max hold', value: 'max_hold_time' },
            { label: 'Manual', value: 'manual_close' },
          ]}
        />
      </div>

      {/* Borderless Hairline Table */}
      <Card className="overflow-hidden">
        {filteredTrades.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <Clock
              size={24}
              strokeWidth={1.5}
              className="mx-auto text-[var(--text-tertiary)]"
            />
            <p className="text-[14px] text-[var(--text-secondary)]">
              {closedTrades.length === 0
                ? 'Closed trades will appear here after the bot exits a position.'
                : 'No closed trades match your active filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="sticky top-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[12px] text-[var(--text-secondary)]">
                  <th className="py-3.5 px-5 font-medium">Closed</th>
                  <th className="py-3.5 px-4 font-medium">Token</th>
                  <th className="py-3.5 px-4 font-medium">Chain</th>
                  <th className="py-3.5 px-4 font-medium text-right">Entry</th>
                  <th className="py-3.5 px-4 font-medium text-right">Exit</th>
                  <th className="py-3.5 px-4 font-medium text-right">Size</th>
                  <th className="py-3.5 px-4 font-medium text-right">Fees</th>
                  <th className="py-3.5 px-4 font-medium text-right">Hold</th>
                  <th className="py-3.5 px-4 font-medium">Reason</th>
                  <th className="py-3.5 px-5 font-medium text-right">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)] text-[14px]">
                {filteredTrades.map((trade) => {
                  const isWin = trade.pnlUsd >= 0;
                  return (
                    <tr
                      key={trade.id}
                      onClick={() => openTokenDrawer(trade.pairAddress)}
                      className="h-[54px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                      <td className="px-5 text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatShortDateTime(trade.closedAt)}
                      </td>
                      <td className="px-4 whitespace-nowrap">
                        <span className="font-medium text-[var(--text-primary)]">
                          {trade.symbol}
                        </span>
                        <span className="ml-2 text-[12px] text-[var(--text-tertiary)] tabular-nums">
                          {trade.score}/100
                        </span>
                      </td>
                      <td className="px-4 text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                        {formatChainName(trade.chainId)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatTokenPrice(trade.entryPrice)}
                      </td>
                      <td className="px-4 text-right text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatTokenPrice(trade.exitPrice)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatUsd(trade.sizeUsd)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-tertiary)] tabular-nums whitespace-nowrap">
                        {formatUsd(trade.feesUsd)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatDuration(trade.holdDurationMs)}
                      </td>
                      <td className="px-4 text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                        {formatExitReason(trade.exitReason)}
                      </td>
                      <td className="px-5 text-right tabular-nums whitespace-nowrap">
                        <div
                          className="text-[14px] font-medium"
                          style={{ color: isWin ? 'var(--gain)' : 'var(--loss)' }}
                        >
                          {formatSignedUsd(trade.pnlUsd)}
                        </div>
                        <div
                          className="text-[12px]"
                          style={{ color: isWin ? 'var(--gain)' : 'var(--loss)' }}
                        >
                          {formatPct(trade.pnlPct)}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
