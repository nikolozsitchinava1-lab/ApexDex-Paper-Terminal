import {
  Activity,
  Bot,
  ChevronLeft,
  ChevronRight,
  History,
  LayoutDashboard,
  Lock,
  Menu,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import { useTradingStore } from '../store/useTradingStore';
import { DemoSpeed, NavTab } from '../types/trading';
import { formatUsd } from '../utils/format';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'market', label: 'Market', icon: Activity },
  { id: 'bot', label: 'Bot', icon: Bot },
  { id: 'history', label: 'History', icon: History },
];

const PAGE_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Simulated $10,000 paper wallet · live portfolio & decision feed',
  },
  market: {
    title: 'Market Feed',
    subtitle: 'DexScreener candidate pairs · click any row for score breakdown & chart',
  },
  bot: {
    title: 'Bot Controls',
    subtitle: 'Autonomous scanner rules, risk filters, and demo execution speed',
  },
  history: {
    title: 'Trade History',
    subtitle: 'Completed paper trades with slippage, fees, and exit attribution',
  },
};

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const botStatus = useTradingStore((s) => s.botStatus);
  const dataSource = useTradingStore((s) => s.dataSource);
  const demoSpeed = useTradingStore((s) => s.demoSpeed);
  const cashBalance = useTradingStore((s) => s.cashBalance);
  const openPositions = useTradingStore((s) => s.openPositions);
  const toggleBot = useTradingStore((s) => s.toggleBot);
  const setDemoSpeed = useTradingStore((s) => s.setDemoSpeed);

  const openMarkValue = openPositions.reduce((sum, p) => sum + p.qty * p.currentPrice, 0);
  const totalEquity = cashBalance + openMarkValue;

  const handleNavClick = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#0C0D10] border-r border-white/[0.08] flex flex-col transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[236px]'
        } ${mobileMenuOpen ? 'translate-x-0 w-[240px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Row */}
        <div className="h-16 px-4 border-b border-white/[0.08] flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer overflow-hidden"
          >
            <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center shrink-0">
              <span className="font-display text-xs font-bold text-white">A</span>
            </div>
            {!sidebarCollapsed && (
              <span className="font-display text-base font-bold tracking-tight text-zinc-100 whitespace-nowrap">
                ApexDex
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-violet-600/15 text-violet-300 border border-violet-500/25'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-violet-400' : ''}`} />
                {!sidebarCollapsed && <span>{item.label}</span>}
                {!sidebarCollapsed && item.id === 'dashboard' && openPositions.length > 0 && (
                  <span className="ml-auto font-mono text-xs text-zinc-500 tabular-nums">
                    {openPositions.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer: Paper Mode Summary & Disabled Live Mode */}
        <div className="p-3 border-t border-white/[0.08] space-y-3">
          {!sidebarCollapsed && (
            <div className="px-2 py-1.5">
              <div className="text-[11px] text-zinc-500">Paper Equity</div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-zinc-100 tabular-nums">
                {formatUsd(totalEquity)}
              </div>
            </div>
          )}

          <div
            title="Live mode (coming soon) — paper trading only"
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg border border-white/[0.06] bg-white/[0.02] text-xs text-zinc-500 cursor-not-allowed select-none ${
              sidebarCollapsed ? 'justify-center px-0' : 'justify-between'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate">Live mode (coming soon)</span>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.05] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-semibold text-zinc-100 truncate">
                {PAGE_TITLES[activeTab].title}
              </h1>
              <p className="hidden md:block text-xs text-zinc-500 truncate">
                {PAGE_TITLES[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Live / Demo Data Badge */}
            <span
              title={
                dataSource === 'live'
                  ? 'Streaming live market data from DexScreener API'
                  : 'Using simulated fallback market feed'
              }
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap ${
                dataSource === 'live'
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                  : 'border-amber-500/25 bg-amber-500/10 text-amber-300'
              }`}
            >
              <span>{dataSource === 'live' ? 'Live data' : 'Demo data'}</span>
            </span>

            {/* Demo Speed Selector */}
            <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-lg bg-[#111216] border border-white/[0.08]">
              {([1, 5, 20] as DemoSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setDemoSpeed(spd)}
                  className={`px-2 py-1 rounded-md font-mono text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    demoSpeed === spd
                      ? 'bg-violet-600/25 text-violet-200'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                  title={`Demo simulation speed: ${spd}x`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {/* Bot Status + Quick Toggle */}
            <button
              type="button"
              onClick={toggleBot}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                botStatus === 'running'
                  ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  : botStatus === 'error'
                  ? 'border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20'
                  : 'bg-violet-600 hover:bg-violet-500 text-white'
              }`}
            >
              {botStatus === 'running' ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Running</span>
                </>
              ) : botStatus === 'error' ? (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Error · Retry</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>Paused</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
