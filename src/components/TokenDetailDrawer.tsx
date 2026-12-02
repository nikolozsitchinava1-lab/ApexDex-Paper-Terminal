import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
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
import { Button, SegmentedControl } from './ui';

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
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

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
      // Clipboard blocked in sandboxed iframe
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
    ? `https://dexscreener.com/${token.chainId}/${token.pairAddress}?embed=1&theme=${isDark ? 'dark' : 'light'}&trades=0&info=0`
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
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={closeTokenDrawer}
            className="fixed inset-0 bg-black/25 dark:bg-black/55"
          />

          {/* macOS Inspector Slide-Over Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[500px] h-full bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] flex flex-col overflow-hidden"
            aria-label={`${token.symbol} inspector`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[var(--border-hairline)]">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <h2 className="text-[20px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
                    {token.symbol}
                  </h2>
                  <span className="text-[13px] text-[var(--text-secondary)] truncate">
                    {token.name}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-secondary)]">
                  <span>{formatChainName(token.chainId)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{token.dexId}</span>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(token.tokenAddress)}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer rounded"
                    title="Copy contract address"
                  >
                    <span>{shortenAddress(token.tokenAddress)}</span>
                    {copied ? (
                      <Check className="w-3 h-3" style={{ color: 'var(--gain)' }} />
                    ) : (
                      <Copy className="w-3 h-3 opacity-60" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={token.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-[12px] font-medium text-[var(--accent)] hover:bg-[var(--bg-hover)] transition-colors whitespace-nowrap"
                >
                  <span>DexScreener</span>
                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                </a>
                <button
                  type="button"
                  onClick={closeTokenDrawer}
                  className="p-1.5 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Scrollable Inspector Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
              {/* Large Price at Top */}
              <div>
                <div className="text-[12px] text-[var(--text-secondary)]">Current price</div>
                <div className="mt-1 text-[34px] leading-tight font-light tracking-tight text-[var(--text-primary)] tabular-nums">
                  {formatTokenPrice(token.priceUsd)}
                </div>
                <div className="mt-2 flex items-center gap-4 text-[13px] tabular-nums">
                  <div>
                    <span className="text-[var(--text-secondary)] mr-1.5">5m</span>
                    <span
                      style={{
                        color: token.priceChange5m >= 0 ? 'var(--gain)' : 'var(--loss)',
                      }}
                    >
                      {formatPct(token.priceChange5m)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)] mr-1.5">1h</span>
                    <span
                      style={{
                        color: token.priceChange1h >= 0 ? 'var(--gain)' : 'var(--loss)',
                      }}
                    >
                      {formatPct(token.priceChange1h)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)] mr-1.5">24h</span>
                    <span
                      style={{
                        color: token.priceChange24h >= 0 ? 'var(--gain)' : 'var(--loss)',
                      }}
                    >
                      {formatPct(token.priceChange24h)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Chart Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[var(--text-primary)]">
                    Price chart
                  </span>
                  <SegmentedControl
                    value={chartTab}
                    onChange={setChartTab}
                    options={[
                      { label: 'DexScreener', value: 'embed' },
                      { label: 'Session', value: 'sparkline' },
                    ]}
                  />
                </div>

                <div className="rounded-[12px] border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-canvas)]">
                  {chartTab === 'embed' ? (
                    <div className="h-[250px] w-full">
                      <iframe
                        src={embedUrl}
                        title={`${token.symbol} chart`}
                        className="w-full h-full border-0"
                        loading="lazy"
                      />
                    </div>
                  ) : (
                    <div className="h-[200px] w-full px-3 pt-4 pb-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={sparkData}>
                          <defs>
                            <linearGradient id="inspectorSparkFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.08} />
                              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <YAxis domain={['auto', 'auto']} hide />
                          <Tooltip
                            content={({ active, payload }) => {
                              if (!active || !payload?.length) return null;
                              const val = Number(payload[0].value);
                              return (
                                <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[12px] text-[var(--text-primary)] tabular-nums shadow-sm">
                                  {formatTokenPrice(val)}
                                </div>
                              );
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="price"
                            stroke="var(--accent)"
                            strokeWidth={1.5}
                            fill="url(#inspectorSparkFill)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Key Stats as Clean Hairline Rows */}
              <div>
                <h3 className="text-[13px] font-medium text-[var(--text-primary)] mb-2">
                  Market details
                </h3>
                <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)] text-[13px]">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Liquidity</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatUsd(token.liquidityUsd, true)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">24h volume</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatUsd(token.volume24h, true)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">1h volume</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatUsd(token.volume1h, true)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Fully diluted value</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {token.fdvUsd > 0 ? formatUsd(token.fdvUsd, true) : '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">Pair age</span>
                    <span className="font-medium text-[var(--text-primary)] tabular-nums">
                      {formatAge(token.pairCreatedAt)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-[var(--text-secondary)]">1h transactions</span>
                    <span className="font-medium tabular-nums">
                      <span style={{ color: 'var(--gain)' }}>{token.txns1hBuys} buys</span>
                      <span className="text-[var(--text-tertiary)] mx-1.5">/</span>
                      <span style={{ color: 'var(--loss)' }}>{token.txns1hSells} sells</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Score Breakdown: Simple Neutral Horizontal Bars */}
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <h3 className="text-[13px] font-medium text-[var(--text-primary)]">
                      Bot score
                    </h3>
                    <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                      {breakdown.passedFilters
                        ? `Passes all risk filters · threshold ${settings.scoreThreshold}`
                        : `Filtered out: ${breakdown.filterFailures.join(', ')}`}
                    </p>
                  </div>
                  <div className="text-[22px] font-light text-[var(--text-primary)] tabular-nums">
                    {breakdown.total}
                    <span className="text-[13px] text-[var(--text-secondary)]"> / 100</span>
                  </div>
                </div>

                <div className="space-y-3.5">
                  {breakdown.factors.map((factor) => {
                    const pct = Math.round((factor.score / factor.maxScore) * 100);
                    return (
                      <div key={factor.key}>
                        <div className="flex items-center justify-between text-[12px] mb-1.5">
                          <span className="text-[var(--text-primary)]">{factor.label}</span>
                          <span className="text-[var(--text-secondary)] tabular-nums">
                            {factor.detail} · {factor.score}/{factor.maxScore}
                          </span>
                        </div>
                        <div
                          className="h-[5px] w-full rounded-full overflow-hidden"
                          style={{ backgroundColor: 'var(--bar-track)' }}
                        >
                          <div
                            className="h-full rounded-full transition-all duration-200 ease-out"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: 'var(--bar-fill)',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-4">
              <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                {settings.positionSizePct}% allocation · 1% slip + 1% fee
              </div>
              <Button
                variant="primary"
                disabled={isHeld}
                onClick={() => manualBuyToken(token)}
              >
                {isHeld ? 'Position open' : 'Open paper position'}
              </Button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
