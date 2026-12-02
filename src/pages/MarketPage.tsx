import { ArrowDown, ArrowUp, ArrowUpDown, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TableSkeletonRows } from '../components/SkeletonRows';
import { evaluateToken } from '../engine/scoring';
import { useTradingStore } from '../store/useTradingStore';
import { ChainId } from '../types/trading';
import {
  formatAge,
  formatChainName,
  formatPct,
  formatTokenPrice,
  formatUsd,
} from '../utils/format';

type SortKey =
  | 'score'
  | 'priceUsd'
  | 'priceChange5m'
  | 'priceChange1h'
  | 'priceChange24h'
  | 'liquidityUsd'
  | 'volume24h'
  | 'pairCreatedAt';

export function MarketPage() {
  const tokens = useTradingStore((s) => s.tokens);
  const settings = useTradingStore((s) => s.settings);
  const priceDirections = useTradingStore((s) => s.priceDirections);
  const isLoadingTokens = useTradingStore((s) => s.isLoadingTokens);
  const isScanning = useTradingStore((s) => s.isScanning);
  const openTokenDrawer = useTradingStore((s) => s.openTokenDrawer);
  const refreshMarketAndTick = useTradingStore((s) => s.refreshMarketAndTick);

  const [search, setSearch] = useState('');
  const [chainFilter, setChainFilter] = useState<'all' | ChainId>('all');
  const [minLiquidity, setMinLiquidity] = useState<number>(0);
  const [ageFilter, setAgeFilter] = useState<'all' | 'min15' | 'under24h'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('score');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const now = Date.now();

  const scoredTokens = useMemo(() => {
    return tokens.map((token) => ({
      token,
      breakdown: evaluateToken(token, settings, now),
    }));
  }, [tokens, settings, now]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scoredTokens.filter(({ token }) => {
      if (chainFilter !== 'all' && token.chainId !== chainFilter) return false;
      if (token.liquidityUsd < minLiquidity) return false;

      const ageMin = (now - token.pairCreatedAt) / 60_000;
      if (ageFilter === 'min15' && ageMin < 15) return false;
      if (ageFilter === 'under24h' && ageMin > 24 * 60) return false;

      if (q) {
        const hay = `${token.symbol} ${token.name} ${token.tokenAddress} ${token.pairAddress}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      let valA: number;
      let valB: number;
      if (sortKey === 'score') {
        valA = a.breakdown.total;
        valB = b.breakdown.total;
      } else {
        valA = a.token[sortKey];
        valB = b.token[sortKey];
      }
      return sortDir === 'desc' ? valB - valA : valA - valB;
    });

    return list;
  }, [scoredTokens, search, chainFilter, minLiquidity, ageFilter, sortKey, sortDir, now]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 text-zinc-600" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="w-3 h-3 text-violet-400" />
    ) : (
      <ArrowUp className="w-3 h-3 text-violet-400" />
    );
  };

  const resetFilters = () => {
    setSearch('');
    setChainFilter('all');
    setMinLiquidity(0);
    setAgeFilter('all');
  };

  return (
    <div className="space-y-5">
      {/* Filter Toolbar */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111216] p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search symbol, name, or address..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-white/[0.08] bg-[#0B0C10] text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Refresh Action */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-zinc-400 font-mono tabular-nums">
              {filteredAndSorted.length} pairs
            </span>
            <button
              type="button"
              onClick={() => refreshMarketAndTick(false)}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Refresh Feed</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="flex flex-wrap items-center gap-4 text-xs">
          {/* Chain Segmented Filter */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0C10] border border-white/[0.06]">
            {(['all', 'solana', 'base', 'ethereum', 'arbitrum'] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setChainFilter(c)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  chainFilter === c
                    ? 'bg-violet-600/25 text-violet-200'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {c === 'all' ? 'All Chains' : formatChainName(c)}
              </button>
            ))}
          </div>

          {/* Min Liquidity Filter */}
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Min Liquidity</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0C10] border border-white/[0.06]">
              {[
                { label: 'Any', value: 0 },
                { label: '$30k+', value: 30_000 },
                { label: '$100k+', value: 100_000 },
                { label: '$1M+', value: 1_000_000 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMinLiquidity(opt.value)}
                  className={`px-2.5 py-1 rounded-md font-mono font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    minLiquidity === opt.value
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Age Filter */}
          <div className="flex items-center gap-2">
            <span className="text-zinc-500">Age</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0C10] border border-white/[0.06]">
              {[
                { label: 'All', value: 'all' as const },
                { label: '≥ 15m', value: 'min15' as const },
                { label: '< 24h', value: 'under24h' as const },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAgeFilter(opt.value)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    ageFilter === opt.value
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Live Token Feed Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111216] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] font-medium text-zinc-400">
                <th className="py-3.5 px-4">Token</th>
                <th className="py-3.5 px-4">Chain</th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceUsd')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>Price</span>
                    {renderSortIcon('priceUsd')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange5m')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>5m</span>
                    {renderSortIcon('priceChange5m')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange1h')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>1h</span>
                    {renderSortIcon('priceChange1h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange24h')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>24h</span>
                    {renderSortIcon('priceChange24h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('liquidityUsd')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>Liquidity</span>
                    {renderSortIcon('liquidityUsd')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('volume24h')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>24h Vol</span>
                    {renderSortIcon('volume24h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('pairCreatedAt')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>Age</span>
                    {renderSortIcon('pairCreatedAt')}
                  </button>
                </th>
                <th className="py-3.5 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('score')}
                    className="inline-flex items-center gap-1 hover:text-zinc-200 cursor-pointer"
                  >
                    <span>Bot Score</span>
                    {renderSortIcon('score')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-sm">
              {isLoadingTokens && tokens.length === 0 ? (
                <TableSkeletonRows rows={8} cols={10} />
              ) : filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 px-6 text-center">
                    <p className="text-sm font-medium text-zinc-300">
                      No pairs match your active filters
                    </p>
                    <p className="text-xs text-zinc-500 mt-1">
                      Try lowering the minimum liquidity or clearing the search query.
                    </p>
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="mt-4 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map(({ token, breakdown }) => {
                  const dir = priceDirections[token.pairAddress];
                  const flashClass =
                    dir === 'up'
                      ? 'animate-flash-up'
                      : dir === 'down'
                      ? 'animate-flash-down'
                      : '';
                  const eligible =
                    breakdown.passedFilters && breakdown.total >= settings.scoreThreshold;

                  return (
                    <tr
                      key={token.pairAddress}
                      onClick={() => openTokenDrawer(token.pairAddress)}
                      className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${flashClass}`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-zinc-100">${token.symbol}</span>
                          {token.boosted && (
                            <span className="text-[11px] text-violet-400">Boosted</span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 truncate max-w-[160px]">
                          {token.name}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-400 whitespace-nowrap">
                        {formatChainName(token.chainId)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-100 tabular-nums whitespace-nowrap">
                        {formatTokenPrice(token.priceUsd)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          token.priceChange5m >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatPct(token.priceChange5m)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          token.priceChange1h >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatPct(token.priceChange1h)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          token.priceChange24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatPct(token.priceChange24h)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatUsd(token.liquidityUsd, true)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-300 tabular-nums whitespace-nowrap">
                        {formatUsd(token.volume24h, true)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-zinc-400 tabular-nums whitespace-nowrap">
                        {formatAge(token.pairCreatedAt, now)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            eligible
                              ? 'font-semibold text-violet-300'
                              : !breakdown.passedFilters
                              ? 'text-zinc-500'
                              : 'text-zinc-300'
                          }
                        >
                          {breakdown.total}
                        </span>
                        <span className="text-zinc-600">/100</span>
                        {!breakdown.passedFilters && (
                          <div className="text-[10px] font-sans text-zinc-500">Filtered</div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
