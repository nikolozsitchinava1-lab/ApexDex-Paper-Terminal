import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DEFAULT_BOT_SETTINGS } from '../engine/scoring';
import { useTradingStore } from '../store/useTradingStore';
import { DemoSpeed } from '../types/trading';
import { formatTime, formatUsd } from '../utils/format';

export function BotPage() {
  const botStatus = useTradingStore((s) => s.botStatus);
  const demoSpeed = useTradingStore((s) => s.demoSpeed);
  const settings = useTradingStore((s) => s.settings);
  const cashBalance = useTradingStore((s) => s.cashBalance);
  const openPositions = useTradingStore((s) => s.openPositions);
  const lastBotTickAt = useTradingStore((s) => s.lastBotTickAt);
  const isScanning = useTradingStore((s) => s.isScanning);
  const errorMessage = useTradingStore((s) => s.errorMessage);

  const toggleBot = useTradingStore((s) => s.toggleBot);
  const setDemoSpeed = useTradingStore((s) => s.setDemoSpeed);
  const updateSettings = useTradingStore((s) => s.updateSettings);
  const resetWallet = useTradingStore((s) => s.resetWallet);
  const refreshMarketAndTick = useTradingStore((s) => s.refreshMarketAndTick);

  const [confirmReset, setConfirmReset] = useState(false);

  const handleRestoreDefaults = () => {
    updateSettings(DEFAULT_BOT_SETTINGS);
    toast.info('Strategy defaults restored');
  };

  const handleConfirmReset = () => {
    resetWallet();
    setConfirmReset(false);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Engine Control Card */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111216] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-semibold text-zinc-100">
                Autonomous Execution Engine
              </h2>
              {botStatus === 'running' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Running</span>
                </span>
              )}
              {botStatus === 'paused' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
                  <Pause className="w-3.5 h-3.5" />
                  <span>Paused</span>
                </span>
              )}
              {botStatus === 'error' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Error</span>
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400 max-w-xl leading-relaxed">
              Evaluates candidate pairs every{' '}
              <span className="font-mono text-zinc-300">
                {demoSpeed === 1 ? '18s' : demoSpeed === 5 ? '6s' : '3s'}
              </span>{' '}
              against hard risk filters and scores momentum, volume spikes, order flow, and liquidity
              depth.
              {lastBotTickAt && (
                <span className="text-zinc-500">
                  {' '}
                  · Last cycle {formatTime(lastBotTickAt)}
                </span>
              )}
            </p>
            {errorMessage && (
              <p className="text-xs text-red-400 pt-1">Last error: {errorMessage}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => refreshMarketAndTick(true)}
              disabled={isScanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              <span>Run Cycle Now</span>
            </button>

            <button
              type="button"
              onClick={toggleBot}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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

        {/* Demo Speed + Live Mode Disabled Row */}
        <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-zinc-300">Demo Speed</span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0C10] border border-white/[0.06]">
              {([
                { label: '1x Real-time', speed: 1 as DemoSpeed },
                { label: '5x Fast', speed: 5 as DemoSpeed },
                { label: '20x Turbo', speed: 20 as DemoSpeed },
              ]).map((item) => (
                <button
                  key={item.speed}
                  type="button"
                  onClick={() => setDemoSpeed(item.speed)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    demoSpeed === item.speed
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-zinc-500">
              Accelerates scan interval &amp; max-hold clock
            </span>
          </div>

          {/* Disabled Live Mode Toggle */}
          <div
            className="inline-flex items-center gap-3 px-3.5 py-2 rounded-lg border border-white/[0.06] bg-[#0B0C10] opacity-70 cursor-not-allowed select-none"
            title="Live DEX execution is disabled in paper trading demo mode"
          >
            <Lock className="w-3.5 h-3.5 text-zinc-500" />
            <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">
              Live mode (coming soon)
            </span>
            <div className="w-8 h-4 rounded-full bg-zinc-800 border border-white/[0.08] p-0.5 flex items-center">
              <div className="w-3 h-3 rounded-full bg-zinc-600" />
            </div>
          </div>
        </div>
      </section>

      {/* Strategy Parameters */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111216] p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Strategy Parameters
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Changes apply immediately to the next bot evaluation cycle and persist locally.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRestoreDefaults}
            className="text-xs text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
          >
            Restore Defaults
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-6">
          {/* Score Threshold */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="score-threshold" className="font-medium text-zinc-200">
                Minimum Entry Score
              </label>
              <span className="font-mono text-violet-300 tabular-nums">
                {settings.scoreThreshold} / 100
              </span>
            </div>
            <input
              id="score-threshold"
              type="range"
              min={40}
              max={90}
              step={2}
              value={settings.scoreThreshold}
              onChange={(e) => updateSettings({ scoreThreshold: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Candidates scoring at or above this threshold qualify for entry.
            </p>
          </div>

          {/* Min Liquidity */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="min-liquidity" className="font-medium text-zinc-200">
                Minimum Pool Liquidity
              </label>
              <span className="font-mono text-zinc-200 tabular-nums">
                {formatUsd(settings.minLiquidityUsd, true)}
              </span>
            </div>
            <input
              id="min-liquidity"
              type="range"
              min={10_000}
              max={250_000}
              step={5_000}
              value={settings.minLiquidityUsd}
              onChange={(e) => updateSettings({ minLiquidityUsd: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Hard filter rejecting shallow pools prone to extreme slippage.
            </p>
          </div>

          {/* Take Profit */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="take-profit" className="font-medium text-zinc-200">
                Take Profit Target
              </label>
              <span className="font-mono text-emerald-400 tabular-nums">
                +{settings.takeProfitPct}%
              </span>
            </div>
            <input
              id="take-profit"
              type="range"
              min={5}
              max={100}
              step={1}
              value={settings.takeProfitPct}
              onChange={(e) => updateSettings({ takeProfitPct: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Closes position automatically when net return hits target.
            </p>
          </div>

          {/* Stop Loss */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="stop-loss" className="font-medium text-zinc-200">
                Hard Stop Loss
              </label>
              <span className="font-mono text-red-400 tabular-nums">
                -{settings.stopLossPct}%
              </span>
            </div>
            <input
              id="stop-loss"
              type="range"
              min={3}
              max={40}
              step={1}
              value={settings.stopLossPct}
              onChange={(e) => updateSettings({ stopLossPct: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Exits immediately if unrealized net loss breaches threshold.
            </p>
          </div>

          {/* Position Size % */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="position-size" className="font-medium text-zinc-200">
                Position Size (% of Equity)
              </label>
              <span className="font-mono text-zinc-200 tabular-nums">
                {settings.positionSizePct}%
              </span>
            </div>
            <input
              id="position-size"
              type="range"
              min={5}
              max={25}
              step={1}
              value={settings.positionSizePct}
              onChange={(e) => updateSettings({ positionSizePct: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Fixed portfolio allocation per trade before 1% entry fee.
            </p>
          </div>

          {/* Max Open Positions */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="max-positions" className="font-medium text-zinc-200">
                Max Concurrent Positions
              </label>
              <span className="font-mono text-zinc-200 tabular-nums">
                {settings.maxPositions}
              </span>
            </div>
            <input
              id="max-positions"
              type="range"
              min={1}
              max={10}
              step={1}
              value={settings.maxPositions}
              onChange={(e) => updateSettings({ maxPositions: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Caps simultaneous open exposure across all chains.
            </p>
          </div>

          {/* Max Hold Time */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="max-hold" className="font-medium text-zinc-200">
                Max Hold Time
              </label>
              <span className="font-mono text-zinc-200 tabular-nums">
                {settings.maxHoldMinutes} min
              </span>
            </div>
            <input
              id="max-hold"
              type="range"
              min={15}
              max={240}
              step={15}
              value={settings.maxHoldMinutes}
              onChange={(e) => updateSettings({ maxHoldMinutes: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer"
            />
            <p className="text-[11px] text-zinc-500">
              Forces rotation out of stagnant positions after simulated hold limit.
            </p>
          </div>

          {/* Trailing Stop */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <label htmlFor="trailing-stop" className="font-medium text-zinc-200">
                  Trailing Stop
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ trailingStopEnabled: !settings.trailingStopEnabled })
                  }
                  className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                    settings.trailingStopEnabled
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {settings.trailingStopEnabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
              <span className="font-mono text-zinc-200 tabular-nums">
                -{settings.trailingStopPct}% from peak
              </span>
            </div>
            <input
              id="trailing-stop"
              type="range"
              min={3}
              max={20}
              step={1}
              disabled={!settings.trailingStopEnabled}
              value={settings.trailingStopPct}
              onChange={(e) => updateSettings({ trailingStopPct: Number(e.target.value) })}
              className="w-full accent-violet-500 cursor-pointer disabled:opacity-40"
            />
            <p className="text-[11px] text-zinc-500">
              Activates after +6% unrealized gain to lock in momentum runs.
            </p>
          </div>
        </div>
      </section>

      {/* Paper Wallet & Reset */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111216] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-semibold text-zinc-100">
            Paper Wallet &amp; Execution Model
          </h3>
          <p className="text-xs text-zinc-400">
            Available cash:{' '}
            <span className="font-mono text-zinc-200 tabular-nums">
              {formatUsd(cashBalance)}
            </span>{' '}
            · Open positions:{' '}
            <span className="font-mono text-zinc-200 tabular-nums">{openPositions.length}</span> ·
            Simulated friction: <span className="font-mono text-zinc-300">1% slippage + 1% fee</span>{' '}
            per side.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {confirmReset ? (
            <>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Confirm Reset ($10,000)
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 rounded-lg border border-white/[0.08] text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Paper Wallet</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
