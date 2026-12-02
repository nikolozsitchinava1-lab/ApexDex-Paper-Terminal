import { toast } from 'sonner';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { closePositionAtMarket, runBotCycle } from '../engine/botRunner';
import { DEFAULT_BOT_SETTINGS, evaluateToken } from '../engine/scoring';
import { createSeedState, INITIAL_MOCK_TOKENS } from '../mocks/seedData';
import { fetchMarketCandidates } from '../services/dexScreener';
import {
  BotSettings,
  BotStatus,
  ClosedTrade,
  DataSourceMode,
  DecisionLog,
  DemoSpeed,
  EquityPoint,
  Position,
  PriceDirectionMap,
  TokenPair,
} from '../types/trading';
import { formatSignedUsd, formatTokenPrice, formatUsd } from '../utils/format';

interface TradingState {
  // Persisted portfolio & bot state
  startingBalance: number;
  cashBalance: number;
  openPositions: Position[];
  closedTrades: ClosedTrade[];
  decisions: DecisionLog[];
  equityHistory: EquityPoint[];
  settings: BotSettings;
  botStatus: BotStatus;
  demoSpeed: DemoSpeed;

  // Ephemeral / live market state
  tokens: TokenPair[];
  priceDirections: PriceDirectionMap;
  dataSource: DataSourceMode;
  isLoadingTokens: boolean;
  isScanning: boolean;
  lastUpdatedAt: number | null;
  lastBotTickAt: number | null;
  errorMessage: string | null;
  selectedPairAddress: string | null;

  // Actions
  startBot: () => void;
  pauseBot: () => void;
  toggleBot: () => void;
  setDemoSpeed: (speed: DemoSpeed) => void;
  updateSettings: (partial: Partial<BotSettings>) => void;
  resetWallet: () => void;
  refreshMarketAndTick: (forceBotCycle?: boolean) => Promise<void>;
  manualClosePosition: (positionId: string) => void;
  manualBuyToken: (token: TokenPair) => void;
  openTokenDrawer: (pairAddress: string) => void;
  closeTokenDrawer: () => void;
  clearDecisions: () => void;
}

const seed = createSeedState();

export const useTradingStore = create<TradingState>()(
  persist(
    (set, get) => ({
      startingBalance: seed.startingBalance,
      cashBalance: seed.cashBalance,
      openPositions: seed.openPositions,
      closedTrades: seed.closedTrades,
      decisions: seed.decisions,
      equityHistory: seed.equityHistory,
      settings: DEFAULT_BOT_SETTINGS,
      botStatus: 'running', // Start running by default so the demo is alive out of the box
      demoSpeed: 5, // 5x default so user sees a trade within the first minute

      tokens: INITIAL_MOCK_TOKENS,
      priceDirections: {},
      dataSource: 'live',
      isLoadingTokens: true,
      isScanning: false,
      lastUpdatedAt: null,
      lastBotTickAt: null,
      errorMessage: null,
      selectedPairAddress: null,

      startBot: () => {
        set({ botStatus: 'running', errorMessage: null });
        toast.success('Bot started', {
          description: 'Scanning candidate pairs and monitoring open positions.',
        });
      },

      pauseBot: () => {
        set({ botStatus: 'paused' });
        toast.info('Bot paused', {
          description: 'Automated entries and exits are suspended.',
        });
      },

      toggleBot: () => {
        const status = get().botStatus;
        if (status === 'running') {
          get().pauseBot();
        } else {
          get().startBot();
        }
      },

      setDemoSpeed: (speed) => {
        set({ demoSpeed: speed });
      },

      updateSettings: (partial) => {
        set((state) => ({
          settings: { ...state.settings, ...partial },
        }));
      },

      resetWallet: () => {
        const freshSeed = createSeedState();
        set({
          startingBalance: freshSeed.startingBalance,
          cashBalance: freshSeed.cashBalance,
          openPositions: freshSeed.openPositions,
          closedTrades: freshSeed.closedTrades,
          decisions: freshSeed.decisions,
          equityHistory: freshSeed.equityHistory,
          lastBotTickAt: Date.now(),
          errorMessage: null,
        });
        toast.success('Paper wallet reset', {
          description: 'Restored $10,000 simulated baseline and initial demo history.',
        });
      },

      openTokenDrawer: (pairAddress) => set({ selectedPairAddress: pairAddress }),
      closeTokenDrawer: () => set({ selectedPairAddress: null }),

      clearDecisions: () => set({ decisions: [] }),

      manualClosePosition: (positionId) => {
        const state = get();
        const pos = state.openPositions.find((p) => p.id === positionId);
        if (!pos) return;

        const nowMs = Date.now();
        const latestToken = state.tokens.find((t) => t.pairAddress === pos.pairAddress);
        const marketPrice = latestToken ? latestToken.priceUsd : pos.currentPrice;

        const { closedTrade, proceedsAfterFee, decision } = closePositionAtMarket(
          pos,
          marketPrice,
          'manual_close',
          nowMs
        );

        const nextPositions = state.openPositions.filter((p) => p.id !== positionId);
        const nextCash = Number((state.cashBalance + proceedsAfterFee).toFixed(2));
        const openVal = nextPositions.reduce((acc, p) => acc + p.qty * p.currentPrice, 0);

        set({
          cashBalance: nextCash,
          openPositions: nextPositions,
          closedTrades: [closedTrade, ...state.closedTrades].slice(0, 200),
          decisions: [decision, ...state.decisions].slice(0, 120),
          equityHistory: [
            ...state.equityHistory,
            {
              timestamp: nowMs,
              totalValue: Number((nextCash + openVal).toFixed(2)),
              cashBalance: nextCash,
              unrealizedValue: Number(openVal.toFixed(2)),
            },
          ].slice(-90),
        });

        toast(
          closedTrade.pnlUsd >= 0 ? `Closed $${pos.symbol} in profit` : `Closed $${pos.symbol}`,
          {
            description: `${formatSignedUsd(closedTrade.pnlUsd)} (${closedTrade.pnlPct >= 0 ? '+' : ''}${closedTrade.pnlPct.toFixed(2)}%) after slippage & fees`,
          }
        );
      },

      manualBuyToken: (token) => {
        const state = get();
        const nowMs = Date.now();
        if (state.openPositions.length >= state.settings.maxPositions) {
          toast.error('Max open positions reached', {
            description: `Close a position or raise Max Positions above ${state.settings.maxPositions}.`,
          });
          return;
        }
        if (
          state.openPositions.some(
            (p) => p.tokenAddress.toLowerCase() === token.tokenAddress.toLowerCase()
          )
        ) {
          toast.info(`Already holding $${token.symbol}`);
          return;
        }

        const openMarkValue = state.openPositions.reduce(
          (acc, p) => acc + p.qty * p.currentPrice,
          0
        );
        const equity = state.cashBalance + openMarkValue;
        const sizeUsd = Number((equity * (state.settings.positionSizePct / 100)).toFixed(2));
        const entryFeeUsd = Number((sizeUsd * 0.01).toFixed(2));

        if (state.cashBalance < sizeUsd + entryFeeUsd) {
          toast.error('Insufficient paper cash', {
            description: `Need ${formatUsd(sizeUsd + entryFeeUsd)}, available ${formatUsd(state.cashBalance)}.`,
          });
          return;
        }

        const effectiveEntry = token.priceUsd * 1.01;
        const qty = sizeUsd / effectiveEntry;
        const breakdown = evaluateToken(token, state.settings, nowMs);

        const pos: Position = {
          id: `pos-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          tokenAddress: token.tokenAddress,
          pairAddress: token.pairAddress,
          symbol: token.symbol,
          name: token.name,
          chainId: token.chainId,
          entryPrice: effectiveEntry,
          marketEntryPrice: token.priceUsd,
          currentPrice: token.priceUsd,
          peakPrice: token.priceUsd,
          qty,
          sizeUsd,
          entryFeeUsd,
          openedAt: nowMs,
          simulatedElapsedMs: 0,
          score: breakdown.total,
          scoreBreakdown: breakdown,
        };

        const nextCash = Number((state.cashBalance - sizeUsd - entryFeeUsd).toFixed(2));
        const nextPositions = [pos, ...state.openPositions];
        const nextOpenVal = nextPositions.reduce((acc, p) => acc + p.qty * p.currentPrice, 0);

        const decision: DecisionLog = {
          id: `dec-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowMs,
          tokenSymbol: token.symbol,
          tokenAddress: token.tokenAddress,
          chainId: token.chainId,
          action: 'buy',
          reason: `Manual paper buy $${token.symbol} at ${formatTokenPrice(effectiveEntry)} (${formatUsd(sizeUsd)}, score ${breakdown.total})`,
          score: breakdown.total,
        };

        set({
          cashBalance: nextCash,
          openPositions: nextPositions,
          decisions: [decision, ...state.decisions].slice(0, 120),
          equityHistory: [
            ...state.equityHistory,
            {
              timestamp: nowMs,
              totalValue: Number((nextCash + nextOpenVal).toFixed(2)),
              cashBalance: nextCash,
              unrealizedValue: Number(nextOpenVal.toFixed(2)),
            },
          ].slice(-90),
        });

        toast.success(`Bought $${token.symbol}`, {
          description: `${formatUsd(sizeUsd)} paper position opened at ${formatTokenPrice(effectiveEntry)}`,
        });
      },

      refreshMarketAndTick: async (forceBotCycle = false) => {
        const state = get();
        if (state.isScanning) return;

        set({ isScanning: true });
        try {
          const prevPriceMap = new Map<string, number>(
            state.tokens.map((t) => [t.pairAddress, t.priceUsd])
          );
          const extraAddrs = state.openPositions.map((p) => p.tokenAddress);

          const result = await fetchMarketCandidates(state.tokens, extraAddrs);
          const nowMs = Date.now();

          const directions: PriceDirectionMap = {};
          for (const t of result.tokens) {
            const oldPrice = prevPriceMap.get(t.pairAddress);
            if (oldPrice !== undefined) {
              if (t.priceUsd > oldPrice * 1.0001) directions[t.pairAddress] = 'up';
              else if (t.priceUsd < oldPrice * 0.9999) directions[t.pairAddress] = 'down';
              else directions[t.pairAddress] = 'none';
            } else {
              directions[t.pairAddress] = 'none';
            }
          }

          // Always sync live prices to open positions even when paused
          const latestByPair = new Map(result.tokens.map((t) => [t.pairAddress, t]));
          const latestByAddr = new Map(
            result.tokens.map((t) => [t.tokenAddress.toLowerCase(), t])
          );

          const isFirstLiveSync = state.lastUpdatedAt === null;
          const updatedPositionsWithPrices = state.openPositions.map((pos) => {
            const match =
              latestByPair.get(pos.pairAddress) ??
              latestByAddr.get(pos.tokenAddress.toLowerCase());
            if (!match) return pos;

            // On first sync after initial seed, align seeded position to real live price
            if (isFirstLiveSync && pos.id === 'seed-pos-1' && result.dataSource === 'live') {
              const driftRatio = Math.abs(match.priceUsd - pos.marketEntryPrice) / pos.marketEntryPrice;
              if (driftRatio > 0.12) {
                const rebasedMarketEntry = match.priceUsd * 0.975;
                const rebasedEffectiveEntry = rebasedMarketEntry * 1.01;
                const rebasedQty = pos.sizeUsd / rebasedEffectiveEntry;
                return {
                  ...pos,
                  pairAddress: match.pairAddress,
                  marketEntryPrice: rebasedMarketEntry,
                  entryPrice: rebasedEffectiveEntry,
                  currentPrice: match.priceUsd,
                  peakPrice: match.priceUsd,
                  qty: rebasedQty,
                };
              }
            }

            return {
              ...pos,
              currentPrice: match.priceUsd,
              peakPrice: Math.max(pos.peakPrice, match.priceUsd),
            };
          });

          const shouldRunBot =
            forceBotCycle || state.botStatus === 'running';

          if (!shouldRunBot) {
            const openVal = updatedPositionsWithPrices.reduce(
              (acc, p) => acc + p.qty * p.currentPrice,
              0
            );
            set({
              tokens: result.tokens,
              priceDirections: directions,
              dataSource: result.dataSource,
              openPositions: updatedPositionsWithPrices,
              isLoadingTokens: false,
              isScanning: false,
              lastUpdatedAt: nowMs,
              errorMessage: null,
              equityHistory: [
                ...state.equityHistory.slice(-89),
                {
                  timestamp: nowMs,
                  totalValue: Number((state.cashBalance + openVal).toFixed(2)),
                  cashBalance: state.cashBalance,
                  unrealizedValue: Number(openVal.toFixed(2)),
                },
              ],
            });
            return;
          }

          const elapsedRealMs = state.lastBotTickAt
            ? Math.min(30_000, Math.max(2_000, nowMs - state.lastBotTickAt))
            : 10_000;

          const cycle = runBotCycle({
            tokens: result.tokens,
            cashBalance: state.cashBalance,
            openPositions: updatedPositionsWithPrices,
            settings: state.settings,
            demoSpeed: state.demoSpeed,
            elapsedRealMs,
            nowMs,
          });

          const openVal = cycle.openPositions.reduce(
            (acc, p) => acc + p.qty * p.currentPrice,
            0
          );
          const totalValue = Number((cycle.cashBalance + openVal).toFixed(2));

          set({
            tokens: result.tokens,
            priceDirections: directions,
            dataSource: result.dataSource,
            cashBalance: cycle.cashBalance,
            openPositions: cycle.openPositions,
            closedTrades: [...cycle.newlyClosedTrades, ...state.closedTrades].slice(0, 200),
            decisions: [...cycle.newDecisions, ...state.decisions].slice(0, 120),
            equityHistory: [
              ...state.equityHistory.slice(-89),
              {
                timestamp: nowMs,
                totalValue,
                cashBalance: cycle.cashBalance,
                unrealizedValue: Number(openVal.toFixed(2)),
              },
            ],
            isLoadingTokens: false,
            isScanning: false,
            lastUpdatedAt: nowMs,
            lastBotTickAt: nowMs,
            errorMessage: null,
          });

          // Trigger clean toast notifications for trade executions
          for (const opened of cycle.newlyOpenedPositions) {
            toast.success(`Bot bought $${opened.symbol}`, {
              description: `${formatUsd(opened.sizeUsd)} at ${formatTokenPrice(opened.entryPrice)} · Score ${opened.score}/100`,
            });
          }
          for (const closed of cycle.newlyClosedTrades) {
            const isWin = closed.pnlUsd >= 0;
            toast[isWin ? 'success' : 'error'](
              `Bot sold $${closed.symbol} (${isWin ? 'Profit' : 'Loss'})`,
              {
                description: `${formatSignedUsd(closed.pnlUsd)} (${closed.pnlPct >= 0 ? '+' : ''}${closed.pnlPct.toFixed(2)}%)`,
              }
            );
          }
        } catch (err) {
          set({
            isLoadingTokens: false,
            isScanning: false,
            botStatus: 'error',
            errorMessage: err instanceof Error ? err.message : 'Market update error',
          });
        }
      },
    }),
    {
      name: 'dexbot-demo-state-v1',
      partialize: (state) => ({
        startingBalance: state.startingBalance,
        cashBalance: state.cashBalance,
        openPositions: state.openPositions,
        closedTrades: state.closedTrades,
        decisions: state.decisions,
        equityHistory: state.equityHistory,
        settings: state.settings,
        botStatus: state.botStatus,
        demoSpeed: state.demoSpeed,
      }),
    }
  )
);
