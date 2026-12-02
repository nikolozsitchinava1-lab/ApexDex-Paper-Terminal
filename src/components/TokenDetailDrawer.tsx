import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Copy,
  ExternalLink,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from 'recharts';
import { evaluateToken } from '../engine/scoring';
import { useTradingStore } from '../store/useTradingStore';
import {
  formatAge,
  formatChainName,
  formatPct,
  formatTokenPrice,
  formatUsd,
  shortenAddress,
} from '../utils/format';

export function TokenDetailDrawer() {
  const selectedPairAddress = useTradingStore((s) => s.selectedPairAddress);
  const closeTokenDrawer = useTradingStore((s) => s.closeTokenDrawer);
  const tokens = useTradingStore((s) => s.tokens);
  const settings = useTradingStore((s) => s.settings);
  const openPositions = useTradingStore((s) => s.openPositions);
  const dataSource = useTradingStore((s) => s.dataSource);
  const manualBuyToken = useTradingStore((s) => s.manualBuyToken);

  const token = tokens.find((t) => t.pairAddress === selectedPairAddress) ?? null;

  const [copied, setCopied] = useState(false);
  const [chartTab, setChartTab] = useState<'embed' | 'sparkline'>('embed');

  useEffect(() => {
    setChartTab(dataSource === 'live' ? 'embed' : 'sparkline');
  }, [selectedPairAddress, dataSource]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedPairAddress) {
        closeTokenDrawer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPairAddress, closeTokenDrawer]);

  const handleCopy = async (addr: string) => {
    try {
      await navigator.clipboard.writeText(addr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard blocked in some iframe contexts
    }
  };

  const breakdown = token ? evaluateToken(token, settings) : null;
  const isHeld = token
    ? openPositions.some((p) => p.tokenAddress.toLowerCase() === token.tokenAddress.toLowerCase())
    : false;

  const sparkData =
    token?.sparkline?.map((price, idx) => ({ idx, price })) ??
    (token ? [{ idx: 0, price: token.priceUsd }, { idx: 1, price: token.priceUsd }] : []);

  const embedUrl = token
    ? `https://dexscreener.com/${token.chainId}/${token.pairAddress}?embed=1&theme=dark&trades=0&info=0`
    : '';

  return (
    <AnimatePresence>
      {token && breakdown && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeTokenDrawer}
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
          />

          {/* Slide-over panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[540px] h-full bg-[#0E0F13] border-l border-white/[0.08] flex flex-col overflow-hidden"
            aria-label={`${token.symbol} details`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-white/[0.08]">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <h2 className="font-display text-xl font-bold text-zinc-100 truncate">
                    ${token.symbol}
                  </h2>
                  <span className="text-xs text-zinc-400 truncate">{token.name}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span>{formatChainName(token.chainId)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{token.dexId}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(token.tokenAddress)}
                    className="inline-flex items-center gap-1 font-mono text-zinc-300 hover:text-violet-300 transition-colors cursor-pointer"
                    title="Copy token address"
                  >
                    <span>{shortenAddress(token.tokenAddress)}</span>
                    {copied ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3 text-zinc-500" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={token.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap"
                >
                  <span>DexScreener</span>
                  <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                </a>
                <button
                  type="button"
                  onClick={closeTokenDrawer}
                  className="p-2 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Price Hero Row */}
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <div className="text-xs text-zinc-400 mb-1">Current Price</div>
                  <div className="font-mono text-2xl font-semibold text-zinc-100 tabular-nums">
                    {formatTokenPrice(token.priceUsd)}
                  </div>
                </div>
                <div className="flex items-center gap-5 text-right">
                  <div>
                    <div className="text-xs text-zinc-500">5m</div>
                    <div
                      className={`font-mono text-sm font-medium tabular-nums ${
                        token.priceChange5m >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatPct(token.priceChange5m)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">1h</div>
                    <div
                      className={`font-mono text-sm font-medium tabular-nums ${
                        token.priceChange1h >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatPct(token.priceChange1h)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-zinc-500">24h</div>
                    <div
                      className={`font-mono text-sm font-medium tabular-nums ${
                        token.priceChange24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatPct(token.priceChange24h)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart Section */}
              <div className="rounded-xl border border-white/[0.08] bg-[#13141A] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.06]">
                  <span className="text-xs font-medium text-zinc-300">Price Action</span>
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-black/40 border border-white/[0.06]">
                    <button
                      type="button"
                      onClick={() => setChartTab('embed')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        chartTab === 'embed'
                          ? 'bg-violet-600/25 text-violet-200'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      DexScreener Embed
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartTab('sparkline')}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        chartTab === 'sparkline'
                          ? 'bg-violet-600/25 text-violet-200'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      Session Trend
                    </button>
                  </div>
                </div>

                {chartTab === 'embed' ? (
                  <div className="relative h-[280px] w-full bg-[#0B0C10]">
                    <iframe
                      src={embedUrl}
                      title={`${token.symbol} DexScreener Chart`}
                      className="w-full h-full border-0"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="h-[220px] w-full px-3 pt-4 pb-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={sparkData}>
                        <defs>
                          <linearGradient id="tokenSparkGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop
                              offset="0%"
                              stopColor={token.priceChange1h >= 0 ? '#10B981' : '#EF4444'}
                              stopOpacity={0.28}
                            />
                            <stop
                              offset="100%"
                              stopColor={token.priceChange1h >= 0 ? '#10B981' : '#EF4444'}
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <YAxis domain={['auto', 'auto']} hide />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const val = Number(payload[0].value);
                            return (
                              <div className="rounded border border-white/10 bg-[#14151A] px-2.5 py-1 text-xs font-mono text-zinc-100">
                                {formatTokenPrice(val)}
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="price"
                          stroke={token.priceChange1h >= 0 ? '#10B981' : '#EF4444'}
                          strokeWidth={2}
                          fill="url(#tokenSparkGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Key Stats Grid */}
              <div>
                <h3 className="text-xs font-medium text-zinc-400 mb-3">Market Liquidity & Flow</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">Liquidity</div>
                    <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                      {formatUsd(token.liquidityUsd, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">24h Volume</div>
                    <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                      {formatUsd(token.volume24h, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">1h Volume</div>
                    <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                      {formatUsd(token.volume1h, true)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">FDV</div>
                    <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                      {token.fdvUsd > 0 ? formatUsd(token.fdvUsd, true) : '—'}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">Pair Age</div>
                    <div className="mt-1 font-mono text-sm font-medium text-zinc-100 tabular-nums">
                      {formatAge(token.pairCreatedAt)}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-[#13141A] p-3">
                    <div className="text-xs text-zinc-500">1h Txns (B / S)</div>
                    <div className="mt-1 font-mono text-sm font-medium tabular-nums">
                      <span className="text-emerald-400">{token.txns1hBuys}</span>
                      <span className="text-zinc-600 mx-1">/</span>
                      <span className="text-red-400">{token.txns1hSells}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bot Score Breakdown */}
              <div className="rounded-xl border border-white/[0.08] bg-[#13141A] p-4 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-medium text-zinc-100">Bot Score Breakdown</div>
                    <div className="text-xs text-zinc-400 mt-0.5">
                      Entry threshold: {settings.scoreThreshold}/100
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-2xl font-bold text-violet-400 tabular-nums">
                      {breakdown.total}
                      <span className="text-sm font-normal text-zinc-500">/100</span>
                    </div>
                  </div>
                </div>

                {/* Hard Filter Check */}
                <div
                  className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-xs ${
                    breakdown.passedFilters
                      ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300'
                      : 'border-red-500/20 bg-red-500/5 text-red-300'
                  }`}
                >
                  {breakdown.passedFilters ? (
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  )}
                  <div>
                    {breakdown.passedFilters ? (
                      <span>
                        Passed all hard risk filters (liquidity, pair age, 24h volume, order activity).
                      </span>
                    ) : (
                      <span>
                        Failed hard filters: {breakdown.filterFailures.join(' · ')}
                      </span>
                    )}
                  </div>
                </div>

                {/* 4 Scoring Factors */}
                <div className="space-y-3">
                  {breakdown.factors.map((factor) => {
                    const pct = Math.round((factor.score / factor.maxScore) * 100);
                    return (
                      <div key={factor.key}>
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-zinc-200 font-medium">{factor.label}</span>
                          <div className="flex items-center gap-2.5">
                            <span className="text-zinc-400">{factor.detail}</span>
                            <span className="font-mono text-zinc-200 tabular-nums">
                              {factor.score}/{factor.maxScore}
                            </span>
                          </div>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-violet-500 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Action */}
            <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0E0F13] flex items-center justify-between gap-4">
              <div className="text-xs text-zinc-400">
                Paper size: <span className="font-mono text-zinc-200">{settings.positionSizePct}%</span> of wallet · 1% slip + 1% fee
              </div>
              <button
                type="button"
                disabled={isHeld}
                onClick={() => manualBuyToken(token)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isHeld
                    ? 'bg-zinc-800 text-zinc-400 cursor-not-allowed'
                    : 'bg-violet-600 hover:bg-violet-500 text-white'
                }`}
              >
                {isHeld ? 'Position Open' : 'Open Paper Position'}
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
