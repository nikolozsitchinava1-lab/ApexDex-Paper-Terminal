import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { TableSkeletonRows } from '../components/SkeletonRows';
import { Button, Card, SegmentedControl } from '../components/ui';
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
      const valA = sortKey === 'score' ? a.breakdown.total : a.token[sortKey];
      const valB = sortKey === 'score' ? b.breakdown.total : b.token[sortKey];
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

  const renderSortArrow = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'desc' ? (
      <ArrowDown size={12} strokeWidth={1.75} className="inline ml-1 text-[var(--accent)]" />
    ) : (
      <ArrowUp size={12} strokeWidth={1.75} className="inline ml-1 text-[var(--accent)]" />
    );
  };

  const resetFilters = () => {
    setSearch('');
    setChainFilter('all');
    setMinLiquidity(0);
    setAgeFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--text-primary)]">
            Market
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Live candidate pairs ranked by rule-based score. Click a row to inspect.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          disabled={isScanning}
          onClick={() => refreshMarketAndTick(false)}
        >
          {isScanning ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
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
              placeholder="Search token or address"
              className="w-full pl-9 pr-3 py-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
            />
          </div>

          <SegmentedControl
            value={chainFilter}
            onChange={setChainFilter}
            options={[
              { label: 'All', value: 'all' },
              { label: 'Solana', value: 'solana' },
              { label: 'Base', value: 'base' },
              { label: 'Ethereum', value: 'ethereum' },
              { label: 'Arbitrum', value: 'arbitrum' },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedControl
            value={minLiquidity}
            onChange={setMinLiquidity}
            options={[
              { label: 'Any liq', value: 0 },
              { label: '$30k+', value: 30_000 },
              { label: '$100k+', value: 100_000 },
              { label: '$1M+', value: 1_000_000 },
            ]}
          />

          <SegmentedControl
            value={ageFilter}
            onChange={setAgeFilter}
            options={[
              { label: 'All ages', value: 'all' },
              { label: '≥ 15m', value: 'min15' },
              { label: '< 24h', value: 'under24h' },
            ]}
          />
        </div>
      </div>

      {/* Borderless Hairline Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="sticky top-0 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] text-[12px] text-[var(--text-secondary)]">
                <th className="py-3.5 px-5 font-medium">Token</th>
                <th className="py-3.5 px-4 font-medium">Chain</th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceUsd')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Price{renderSortArrow('priceUsd')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange5m')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    5m{renderSortArrow('priceChange5m')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange1h')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    1h{renderSortArrow('priceChange1h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('priceChange24h')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    24h{renderSortArrow('priceChange24h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('liquidityUsd')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Liquidity{renderSortArrow('liquidityUsd')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('volume24h')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    24h vol{renderSortArrow('volume24h')}
                  </button>
                </th>
                <th className="py-3.5 px-4 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('pairCreatedAt')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Age{renderSortArrow('pairCreatedAt')}
                  </button>
                </th>
                <th className="py-3.5 px-5 font-medium text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('score')}
                    className="hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    Score{renderSortArrow('score')}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[14px]">
              {isLoadingTokens && tokens.length === 0 ? (
                <TableSkeletonRows rows={8} cols={10} />
              ) : filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-14 px-6 text-center space-y-2.5">
                    <p className="text-[14px] text-[var(--text-secondary)]">
                      No pairs match your active filters.
                    </p>
                    <div>
                      <Button variant="secondary" size="sm" onClick={resetFilters}>
                        Reset filters
                      </Button>
                    </div>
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
                      className={`h-[54px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer ${flashClass}`}
                    >
                      <td className="px-5 whitespace-nowrap">
                        <div className="font-medium text-[var(--text-primary)]">
                          {token.symbol}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)] truncate max-w-[150px]">
                          {token.name}
                        </div>
                      </td>
                      <td className="px-4 text-[13px] text-[var(--text-secondary)] whitespace-nowrap">
                        {formatChainName(token.chainId)}
                      </td>
                      <td className="px-4 text-right text-[14px] text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatTokenPrice(token.priceUsd)}
                      </td>
                      <td
                        className="px-4 text-right text-[13px] tabular-nums whitespace-nowrap"
                        style={{
                          color: token.priceChange5m >= 0 ? 'var(--gain)' : 'var(--loss)',
                        }}
                      >
                        {formatPct(token.priceChange5m)}
                      </td>
                      <td
                        className="px-4 text-right text-[13px] tabular-nums whitespace-nowrap"
                        style={{
                          color: token.priceChange1h >= 0 ? 'var(--gain)' : 'var(--loss)',
                        }}
                      >
                        {formatPct(token.priceChange1h)}
                      </td>
                      <td
                        className="px-4 text-right text-[13px] tabular-nums whitespace-nowrap"
                        style={{
                          color: token.priceChange24h >= 0 ? 'var(--gain)' : 'var(--loss)',
                        }}
                      >
                        {formatPct(token.priceChange24h)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatUsd(token.liquidityUsd, true)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatUsd(token.volume24h, true)}
                      </td>
                      <td className="px-4 text-right text-[13px] text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatAge(token.pairCreatedAt, now)}
                      </td>
                      <td className="px-5 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`text-[14px] font-medium ${
                            eligible
                              ? 'text-[var(--accent)]'
                              : !breakdown.passedFilters
                              ? 'text-[var(--text-tertiary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {breakdown.total}
                        </span>
                        <span className="text-[12px] text-[var(--text-tertiary)]"> / 100</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
