import { Download, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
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
    <div className="space-y-5">
      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4">
          <div className="text-xs text-zinc-400">Closed Trades</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {filteredTrades.length}
            <span className="ml-2 text-xs font-normal text-zinc-500">
              ({summary.wins} wins)
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4">
          <div className="text-xs text-zinc-400">Realized Net P&amp;L</div>
          <div
            className={`mt-1.5 font-mono text-xl font-semibold tabular-nums ${
              summary.realizedPnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatSignedUsd(summary.realizedPnl)}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4">
          <div className="text-xs text-zinc-400">Total Simulated Fees</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {formatUsd(summary.totalFees)}
          </div>
        </div>
        <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4">
          <div className="text-xs text-zinc-400">Avg Hold Duration</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-zinc-100 tabular-nums">
            {filteredTrades.length > 0 ? formatDuration(summary.avgHold) : '—'}
          </div>
        </div>
      </div>

      {/* Filter + Export Toolbar */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by symbol..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-white/[0.08] bg-[#0B0C10] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#0B0C10] border border-white/[0.06] text-xs">
            {(
              [
                { label: 'All', value: 'all' },
                { label: 'Take Profit', value: 'take_profit' },
                { label: 'Stop Loss', value: 'stop_loss' },
                { label: 'Trailing Stop', value: 'trailing_stop' },
                { label: 'Max Hold', value: 'max_hold_time' },
                { label: 'Manual', value: 'manual_close' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setReasonFilter(opt.value)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  reasonFilter === opt.value
                    ? 'bg-violet-600/25 text-violet-200'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Closed Trades Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111216] overflow-hidden">
        {filteredTrades.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <p className="text-sm font-medium text-zinc-300">No closed trades found</p>
            <p className="text-xs text-zinc-500 mt-1">
              {closedTrades.length === 0
                ? 'Closed paper trades will appear here as soon as the bot exits a position.'
                : 'Try clearing your search or exit-reason filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                  <th className="py-3.5 px-4">Closed</th>
                  <th className="py-3.5 px-4">Token</th>
                  <th className="py-3.5 px-4">Chain</th>
                  <th className="py-3.5 px-4 text-right">Entry</th>
                  <th className="py-3.5 px-4 text-right">Exit</th>
                  <th className="py-3.5 px-4 text-right">Size</th>
                  <th className="py-3.5 px-4 text-right">Fees</th>
                  <th className="py-3.5 px-4 text-right">Hold</th>
                  <th className="py-3.5 px-4">Exit Reason</th>
                  <th className="py-3.5 px-4 text-right">Net P&amp;L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-sm">
                {filteredTrades.map((trade) => {
                  const isWin = trade.pnlUsd >= 0;
                  return (
                    <tr
                      key={trade.id}
                      onClick={() => openTokenDrawer(trade.pairAddress)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatShortDateTime(trade.closedAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="font-semibold text-zinc-100">${trade.symbol}</span>
                        <span className="ml-2 text-xs text-zinc-500 font-mono">
                          {trade.score}/100
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                        {formatChainName(trade.chainId)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatTokenPrice(trade.entryPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-200 tabular-nums whitespace-nowrap">
                        {formatTokenPrice(trade.exitPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatUsd(trade.sizeUsd)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-500 tabular-nums whitespace-nowrap">
                        {formatUsd(trade.feesUsd)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatDuration(trade.holdDurationMs)}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-300 whitespace-nowrap">
                        {formatExitReason(trade.exitReason)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <div
                          className={`font-semibold ${
                            isWin ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {formatSignedUsd(trade.pnlUsd)}
                        </div>
                        <div
                          className={`text-[11px] ${
                            isWin ? 'text-emerald-400/80' : 'text-red-400/80'
                          }`}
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
      </div>
    </div>
  );
}
