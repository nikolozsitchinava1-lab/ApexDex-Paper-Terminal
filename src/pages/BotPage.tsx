import { useState } from 'react';
import { toast } from 'sonner';
import { Button, Card, SegmentedControl, Slider, Toggle } from '../components/ui';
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

  const startBot = useTradingStore((s) => s.startBot);
  const pauseBot = useTradingStore((s) => s.pauseBot);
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

  const statusDotColor =
    botStatus === 'running'
      ? 'var(--gain)'
      : botStatus === 'error'
      ? 'var(--loss)'
      : 'var(--text-tertiary)';

  const statusText =
    botStatus === 'running' ? 'Running' : botStatus === 'error' ? 'Error' : 'Paused';

  return (
    <div className="space-y-8 max-w-[780px]">
      {/* Page Title */}
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-tight text-[var(--text-primary)]">
            Bot
          </h1>
          <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
            Configure autonomous scan cadence, entry thresholds, and exit rules.
          </p>
        </div>

        <Button variant="tertiary" size="sm" onClick={handleRestoreDefaults}>
          Restore defaults
        </Button>
      </div>

      {/* Group 1: Engine */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-medium text-[var(--text-secondary)]">
          Engine
        </h2>
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
          {/* Start / Pause Row */}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--text-primary)]">
                <span>Autonomous scanner</span>
                <span className="inline-flex items-center gap-1.5 text-[12px] font-normal text-[var(--text-secondary)]">
                  <span
                    className="w-[6px] h-[6px] rounded-full"
                    style={{ backgroundColor: statusDotColor }}
                  />
                  <span>{statusText}</span>
                </span>
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Scans every {demoSpeed === 1 ? '18s' : demoSpeed === 5 ? '6s' : '3s'}
                {lastBotTickAt ? ` · Last cycle ${formatTime(lastBotTickAt)}` : ''}
                {errorMessage ? ` · ${errorMessage}` : ''}
              </p>
            </div>
            <Toggle
              checked={botStatus === 'running'}
              onChange={(on) => (on ? startBot() : pauseBot())}
              label="Toggle bot running"
            />
          </div>

          {/* Demo Speed Row */}
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Simulation speed
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Accelerates scan interval and max-hold clock
              </p>
            </div>
            <SegmentedControl
              value={demoSpeed}
              onChange={setDemoSpeed}
              options={[
                { label: '1x', value: 1 as DemoSpeed },
                { label: '5x', value: 5 as DemoSpeed },
                { label: '20x', value: 20 as DemoSpeed },
              ]}
            />
          </div>

          {/* Manual Scan Row */}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Manual evaluation
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Trigger one immediate candidate scan and position check
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              disabled={isScanning}
              onClick={() => refreshMarketAndTick(true)}
            >
              {isScanning ? 'Scanning…' : 'Run cycle'}
            </Button>
          </div>

          {/* Disabled Live Mode Row */}
          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Live execution
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Coming soon · this demo uses paper trading only
              </p>
            </div>
            <Toggle
              checked={false}
              onChange={() => {}}
              disabled
              label="Live execution coming soon"
            />
          </div>
        </Card>
      </section>

      {/* Group 2: Entry Filters */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-medium text-[var(--text-secondary)]">
          Entry filters
        </h2>
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="sm:max-w-[300px]">
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Minimum entry score
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Required score across volume, momentum, flow, and depth
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="score-threshold"
                min={40}
                max={90}
                step={2}
                value={settings.scoreThreshold}
                onChange={(v) => updateSettings({ scoreThreshold: v })}
              />
              <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                {settings.scoreThreshold} / 100
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="sm:max-w-[300px]">
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Minimum pool liquidity
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Rejects thin pools below this USD depth
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="min-liquidity"
                min={10_000}
                max={250_000}
                step={5_000}
                value={settings.minLiquidityUsd}
                onChange={(v) => updateSettings({ minLiquidityUsd: v })}
              />
              <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                {formatUsd(settings.minLiquidityUsd, true)}
              </span>
            </div>
          </div>
        </Card>
      </section>

      {/* Group 3: Position & Risk Rules */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-medium text-[var(--text-secondary)]">
          Position and risk rules
        </h2>
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Take profit
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Target net return to exit automatically
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="take-profit"
                min={5}
                max={100}
                step={1}
                value={settings.takeProfitPct}
                onChange={(v) => updateSettings({ takeProfitPct: v })}
              />
              <span
                className="w-[62px] text-right text-[13px] font-medium tabular-nums shrink-0"
                style={{ color: 'var(--gain)' }}
              >
                +{settings.takeProfitPct}%
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Stop loss
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Maximum net drawdown before closing
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="stop-loss"
                min={3}
                max={40}
                step={1}
                value={settings.stopLossPct}
                onChange={(v) => updateSettings({ stopLossPct: v })}
              />
              <span
                className="w-[62px] text-right text-[13px] font-medium tabular-nums shrink-0"
                style={{ color: 'var(--loss)' }}
              >
                -{settings.stopLossPct}%
              </span>
            </div>
          </div>

          <div className="px-5 py-4 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-[14px] font-medium text-[var(--text-primary)]">
                  Trailing stop
                </div>
                <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                  Activates after +6% gain and exits on pullback from peak
                </p>
              </div>
              <Toggle
                checked={settings.trailingStopEnabled}
                onChange={(v) => updateSettings({ trailingStopEnabled: v })}
                activeColor="accent"
                label="Toggle trailing stop"
              />
            </div>

            {settings.trailingStopEnabled && (
              <div className="flex items-center justify-between gap-4 pt-1">
                <span className="text-[12px] text-[var(--text-secondary)]">
                  Trailing distance
                </span>
                <div className="flex items-center gap-4 w-full sm:w-[260px]">
                  <Slider
                    id="trailing-stop"
                    min={3}
                    max={20}
                    step={1}
                    value={settings.trailingStopPct}
                    onChange={(v) => updateSettings({ trailingStopPct: v })}
                  />
                  <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                    -{settings.trailingStopPct}%
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Position size
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Percentage of portfolio equity per trade
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="position-size"
                min={5}
                max={25}
                step={1}
                value={settings.positionSizePct}
                onChange={(v) => updateSettings({ positionSizePct: v })}
              />
              <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                {settings.positionSizePct}%
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Max concurrent positions
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Limit on open trades held at once
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="max-positions"
                min={1}
                max={10}
                step={1}
                value={settings.maxPositions}
                onChange={(v) => updateSettings({ maxPositions: v })}
              />
              <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                {settings.maxPositions}
              </span>
            </div>
          </div>

          <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Max hold time
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Closes positions that remain open beyond this limit
              </p>
            </div>
            <div className="flex items-center gap-4 sm:w-[260px]">
              <Slider
                id="max-hold"
                min={15}
                max={240}
                step={15}
                value={settings.maxHoldMinutes}
                onChange={(v) => updateSettings({ maxHoldMinutes: v })}
              />
              <span className="w-[62px] text-right text-[13px] font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                {settings.maxHoldMinutes}m
              </span>
            </div>
          </div>
        </Card>
      </section>

      {/* Group 4: Paper Wallet */}
      <section className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-medium text-[var(--text-secondary)]">
          Paper wallet
        </h2>
        <Card className="divide-y divide-[var(--border-hairline)] overflow-hidden">
          <div className="px-5 py-4 flex items-center justify-between gap-4 text-[14px]">
            <div>
              <div className="font-medium text-[var(--text-primary)]">Execution assumptions</div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                1% slippage and 1% fee per side · {openPositions.length} open positions
              </p>
            </div>
            <span className="text-[14px] font-medium text-[var(--text-primary)] tabular-nums">
              {formatUsd(cashBalance)} cash
            </span>
          </div>

          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--text-primary)]">
                Reset simulation
              </div>
              <p className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                Restore $10,000 starting wallet and initial demo history
              </p>
            </div>

            {confirmReset ? (
              <div className="flex items-center gap-2">
                <Button variant="danger" size="sm" onClick={handleConfirmReset}>
                  Confirm reset
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmReset(true)}
              >
                Reset wallet
              </Button>
            )}
          </div>
        </Card>
      </section>
    </div>
  );
}
