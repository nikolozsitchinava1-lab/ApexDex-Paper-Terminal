import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Toaster } from 'sonner';
import { AppShell } from './components/AppShell';
import { TokenDetailDrawer } from './components/TokenDetailDrawer';
import { BotPage } from './pages/BotPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { MarketPage } from './pages/MarketPage';
import { useTradingStore } from './store/useTradingStore';
import { NavTab } from './types/trading';

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const demoSpeed = useTradingStore((s) => s.demoSpeed);
  const refreshMarketAndTick = useTradingStore((s) => s.refreshMarketAndTick);

  // Initial fetch + periodic bot/market loop
  useEffect(() => {
    refreshMarketAndTick(false);
  }, [refreshMarketAndTick]);

  useEffect(() => {
    const intervalMs = demoSpeed === 20 ? 3000 : demoSpeed === 5 ? 6000 : 18000;
    const timer = setInterval(() => {
      refreshMarketAndTick(false);
    }, intervalMs);

    return () => clearInterval(timer);
  }, [demoSpeed, refreshMarketAndTick]);

  return (
    <>
      <AppShell activeTab={activeTab} onSelectTab={setActiveTab}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
            {activeTab === 'market' && <MarketPage />}
            {activeTab === 'bot' && <BotPage />}
            {activeTab === 'history' && <HistoryPage />}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <TokenDetailDrawer />

      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#14151A',
            border: '1px solid rgba(255,255,255,0.1)',
            color: '#F4F4F5',
          },
        }}
      />
    </>
  );
}
