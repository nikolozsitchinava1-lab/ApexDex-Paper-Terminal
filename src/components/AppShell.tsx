import {
  Clock,
  LayoutGrid,
  LineChart,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { ReactNode } from 'react';
import { ThemePreference, useTheme } from '../hooks/useTheme';
import { useTradingStore } from '../store/useTradingStore';
import { NavTab } from '../types/trading';
import { formatUsd } from '../utils/format';
import { Badge } from './ui';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof LayoutGrid }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'market', label: 'Market', icon: LineChart },
  { id: 'bot', label: 'Bot', icon: SlidersHorizontal },
  { id: 'history', label: 'History', icon: Clock },
];

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const { preference, setPreference } = useTheme();

  const botStatus = useTradingStore((s) => s.botStatus);
  const dataSource = useTradingStore((s) => s.dataSource);
  const cashBalance = useTradingStore((s) => s.cashBalance);
  const openPositions = useTradingStore((s) => s.openPositions);
  const toggleBot = useTradingStore((s) => s.toggleBot);

  const openMarkValue = openPositions.reduce((sum, p) => sum + p.qty * p.currentPrice, 0);
  const totalEquity = cashBalance + openMarkValue;

  const statusDotColor =
    botStatus === 'running'
      ? 'var(--gain)'
      : botStatus === 'error'
      ? 'var(--loss)'
      : 'var(--text-tertiary)';

  const statusLabel =
    botStatus === 'running' ? 'Running' : botStatus === 'error' ? 'Error' : 'Paused';

  const cycleTheme = () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(preference) + 1) % order.length];
    setPreference(next);
  };

  const ThemeIcon =
    preference === 'light' ? Sun : preference === 'dark' ? Moon : Monitor;
  const themeLabel =
    preference === 'light' ? 'Light' : preference === 'dark' ? 'Dark' : 'System';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col md:flex-row">
      {/* Slim Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[220px] md:sticky md:top-0 md:h-screen shrink-0 flex-col justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-5">
        <div>
          {/* Plain, small app name */}
          <div className="px-3 mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onSelectTab('dashboard')}
              className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)] cursor-pointer rounded"
            >
              ApexDex
            </button>
          </div>

          {/* Nav items */}
          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[14px] font-medium transition-colors duration-150 cursor-pointer ${
                    isActive
                      ? 'bg-[var(--bg-active-nav)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                  }`}
                >
                  <Icon
                    size={18}
                    strokeWidth={1.5}
                    className={isActive ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'}
                  />
                  <span>{item.label}</span>
                  {item.id === 'dashboard' && openPositions.length > 0 && (
                    <span className="ml-auto text-[12px] text-[var(--text-tertiary)] tabular-nums">
                      {openPositions.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Sidebar Footer */}
        <div className="space-y-3 px-2 pt-4 border-t border-[var(--border-hairline)]">
          {/* Status + Quick Toggle */}
          <button
            type="button"
            onClick={toggleBot}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer text-[13px]"
            title="Click to toggle bot"
          >
            <span className="flex items-center gap-2 text-[var(--text-primary)] font-medium">
              <span
                className="w-[7px] h-[7px] rounded-full shrink-0"
                style={{ backgroundColor: statusDotColor }}
              />
              <span>{statusLabel}</span>
            </span>
            <span className="text-[12px] text-[var(--accent)]">
              {botStatus === 'running' ? 'Pause' : 'Start'}
            </span>
          </button>

          {/* Data source & Balance */}
          <div className="px-2 flex items-center justify-between text-[12px] text-[var(--text-secondary)]">
            <span>{dataSource === 'live' ? 'Live data' : 'Demo data'}</span>
            <span className="tabular-nums">{formatUsd(totalEquity, true)}</span>
          </div>

          {/* Theme Switcher */}
          <button
            type="button"
            onClick={cycleTheme}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-[8px] text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
            title="Switch theme (System / Light / Dark)"
          >
            <span className="flex items-center gap-2">
              <ThemeIcon size={15} strokeWidth={1.5} />
              <span>Theme</span>
            </span>
            <span>{themeLabel}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar + Tab Strip */}
      <header className="md:hidden sticky top-0 z-30 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)]">
        <div className="px-4 h-12 flex items-center justify-between">
          <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            ApexDex
          </span>

          <div className="flex items-center gap-2">
            <Badge tone="neutral">
              {dataSource === 'live' ? 'Live data' : 'Demo data'}
            </Badge>
            <button
              type="button"
              onClick={toggleBot}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bg-surface-secondary)] text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <span
                className="w-[6px] h-[6px] rounded-full"
                style={{ backgroundColor: statusDotColor }}
              />
              <span>{statusLabel}</span>
            </button>
            <button
              type="button"
              onClick={cycleTheme}
              className="p-1.5 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label={`Theme: ${themeLabel}`}
            >
              <ThemeIcon size={16} strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Mobile Nav Tabs */}
        <nav
          className="px-3 pb-2 flex items-center gap-1 overflow-x-auto"
          aria-label="Mobile navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex-1 min-w-[76px] flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[var(--bg-active-nav)] text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon size={16} strokeWidth={1.5} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Area (~1200px max centered) */}
      <main className="flex-1 min-w-0">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 lg:px-10 py-7 sm:py-9">
          {children}
        </div>
      </main>
    </div>
  );
}
