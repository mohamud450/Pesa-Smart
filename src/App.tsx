import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  Clock,
  Home,
  LayoutDashboard,
  Percent,
  Receipt,
  Settings,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { OnboardingModal } from './components/OnboardingModal';
import { SettingsView } from './components/SettingsView';
import { OfflineBanner, PWAInstallButton } from './components/SharedUI';
import { ChangeCalculator } from './components/calculators/ChangeCalculator';
import { MarkupCalculator } from './components/calculators/MarkupCalculator';
import { MpesaCalculator } from './components/calculators/MpesaCalculator';
import { ProfitCalculator } from './components/calculators/ProfitCalculator';
import { VatCalculator } from './components/calculators/VatCalculator';
import { DEFAULT_MPESA_TARIFF } from './data/mpesaTariffs';
import { translate } from './i18n/translations';
import {
  clearAllHistory,
  DEFAULT_SETTINGS,
  deleteHistoryRecord,
  loadHistory,
  loadSettings,
  loadTariff,
  saveSettings,
  saveTariff,
  upsertHistoryRecord,
  wipeAllLocalData,
} from './services/storage';
import {
  AppSettings,
  HistoryRecord,
  MpesaTariffConfig,
  ScreenId,
} from './types';

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('home');
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [tariff, setTariff] = useState<MpesaTariffConfig>(DEFAULT_MPESA_TARIFF);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [loadedSettings, loadedTariff, loadedHistory] = await Promise.all([
        loadSettings(),
        loadTariff(),
        loadHistory(),
      ]);
      setSettings(loadedSettings);
      setTariff(loadedTariff);
      setHistory(loadedHistory);
      if (!loadedSettings.hasSeenOnboarding) {
        setShowOnboarding(true);
      }
      setHydrated(true);
    })();
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.darkMode]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void saveSettings(next);
      return next;
    });
  };

  const handleUpdateTariff = (nextTariff: MpesaTariffConfig) => {
    setTariff(nextTariff);
    void saveTariff(nextTariff);
  };

  const handleSaveRecord = (
    partial: Omit<HistoryRecord, 'id' | 'timestamp'>
  ) => {
    const record: HistoryRecord = {
      ...partial,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
    };
    setHistory((prev) => [record, ...prev]);
    void upsertHistoryRecord(record);
    showToast(
      record.isRecordedSale
        ? translate(settings.language, 'recordedToDashboard')
        : translate(settings.language, 'savedToHistory')
    );
  };

  const handleMarkAsSale = (id: string) => {
    setHistory((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const updated: HistoryRecord = {
          ...item,
          isRecordedSale: true,
          saleRevenue: item.saleRevenue || item.resultAmount || item.amountEntered,
        };
        void upsertHistoryRecord(updated);
        return updated;
      })
    );
    showToast(translate(settings.language, 'recordedToDashboard'));
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((r) => r.id !== id));
    void deleteHistoryRecord(id);
  };

  const handleClearAll = () => {
    setHistory([]);
    void clearAllHistory();
  };

  const handleWipeAllData = () => {
    setHistory([]);
    setSettings({ ...DEFAULT_SETTINGS, hasSeenOnboarding: true });
    setTariff(DEFAULT_MPESA_TARIFF);
    void wipeAllLocalData();
  };

  const lang = settings.language;

  const homeTiles: {
    id: ScreenId;
    titleKey: string;
    subKey: string;
    icon: React.ReactNode;
    accent?: boolean;
  }[] = [
    {
      id: 'vat',
      titleKey: 'tileVat',
      subKey: 'tileVatSub',
      icon: <Receipt className="w-6 h-6" />,
    },
    {
      id: 'profit',
      titleKey: 'tileProfit',
      subKey: 'tileProfitSub',
      icon: <TrendingUp className="w-6 h-6" />,
    },
    {
      id: 'markup',
      titleKey: 'tileMarkup',
      subKey: 'tileMarkupSub',
      icon: <Percent className="w-6 h-6" />,
    },
    {
      id: 'mpesa',
      titleKey: 'tileMpesa',
      subKey: 'tileMpesaSub',
      icon: <Smartphone className="w-6 h-6" />,
      accent: true,
    },
    {
      id: 'change',
      titleKey: 'tileChange',
      subKey: 'tileChangeSub',
      icon: <Banknote className="w-6 h-6" />,
    },
    {
      id: 'history',
      titleKey: 'tileHistory',
      subKey: 'tileHistorySub',
      icon: <Clock className="w-6 h-6" />,
    },
    {
      id: 'dashboard',
      titleKey: 'tileDashboard',
      subKey: 'tileDashboardSub',
      icon: <LayoutDashboard className="w-6 h-6" />,
    },
    {
      id: 'settings',
      titleKey: 'tileSettings',
      subKey: 'tileSettingsSub',
      icon: <Settings className="w-6 h-6" />,
    },
  ];

  const screenTitleMap: Record<ScreenId, string> = {
    home: settings.businessName.trim() || translate(lang, 'appName'),
    vat: translate(lang, 'vatTitle'),
    profit: translate(lang, 'profitTitle'),
    markup: translate(lang, 'markupTitle'),
    mpesa: translate(lang, 'mpesaTitle'),
    change: translate(lang, 'changeTitle'),
    history: translate(lang, 'historyTitle'),
    dashboard: translate(lang, 'dashboardTitle'),
    settings: translate(lang, 'settingsTitle'),
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#07140E] flex items-center justify-center">
        <div className="text-sm font-semibold text-[#084C29] dark:text-[#86EFAC]">
          Pesa Smart
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7FAF8] dark:bg-[#07140E] text-[#0D261A] dark:text-[#EFF7F2] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0B1D14] p-4 justify-between">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <button
              type="button"
              onClick={() => setScreen('home')}
              className="text-left focus-visible:outline-2 focus-visible:outline-[#0F7A43]"
            >
              <span className="block text-xl font-extrabold font-display tracking-tight text-[#084C29] dark:text-[#4ADE80]">
                {translate(lang, 'appName')}
              </span>
              <span className="block text-xs text-[#4B6356] dark:text-[#8FB09E] mt-0.5 truncate max-w-[200px]">
                {settings.businessName.trim() || translate(lang, 'appSubtitle')}
              </span>
            </button>
          </div>

          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => setScreen('home')}
              className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                screen === 'home'
                  ? 'bg-[#0F7A43] text-white'
                  : 'text-[#385243] dark:text-[#A4C1B1] hover:bg-[#EDF5F0] dark:hover:bg-[#13291E]'
              }`}
            >
              <Home className="w-4 h-4 shrink-0" />
              <span className="truncate">{translate(lang, 'navHome')}</span>
            </button>

            {homeTiles.map((tile) => (
              <button
                key={tile.id}
                type="button"
                onClick={() => setScreen(tile.id)}
                className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                  screen === tile.id
                    ? 'bg-[#0F7A43] text-white'
                    : 'text-[#385243] dark:text-[#A4C1B1] hover:bg-[#EDF5F0] dark:hover:bg-[#13291E]'
                }`}
              >
                <span className="shrink-0 [&>svg]:w-4 [&>svg]:h-4">{tile.icon}</span>
                <span className="truncate">{translate(lang, tile.titleKey)}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2.5 pt-4 border-t border-[#E7F0EA] dark:border-[#183325]">
          <PWAInstallButton lang={lang} />
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#EDF5F0] dark:bg-[#07140E]">
            <button
              type="button"
              onClick={() => handleUpdateSettings({ language: 'en' })}
              className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                lang === 'en'
                  ? 'bg-white dark:bg-[#133825] text-[#084C29] dark:text-[#86EFAC]'
                  : 'text-[#4B6356] dark:text-[#8FB09E]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => handleUpdateSettings({ language: 'sw' })}
              className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                lang === 'sw'
                  ? 'bg-white dark:bg-[#133825] text-[#084C29] dark:text-[#86EFAC]'
                  : 'text-[#4B6356] dark:text-[#8FB09E]'
              }`}
            >
              SW
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <OfflineBanner lang={lang} />

        {/* Mobile Compact Top App Bar (48px) */}
        <header className="lg:hidden sticky top-0 z-30 h-12 px-3 bg-white/95 dark:bg-[#0B1D14]/95 backdrop-blur-md border-b border-[#DDE8E1] dark:border-[#1B3B2B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {screen !== 'home' && (
              <button
                type="button"
                onClick={() => setScreen('home')}
                aria-label={translate(lang, 'back')}
                className="min-h-[40px] min-w-[40px] -ml-1 flex items-center justify-center rounded-lg text-[#084C29] dark:text-[#86EFAC]"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h1 className="text-base font-bold font-display truncate text-[#0D261A] dark:text-[#EFF7F2]">
              {screenTitleMap[screen]}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton lang={lang} compact />
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({ language: lang === 'en' ? 'sw' : 'en' })
              }
              className="min-h-[36px] px-2.5 rounded-lg border border-[#CFE0D6] dark:border-[#1E402F] text-xs font-bold text-[#084C29] dark:text-[#86EFAC] whitespace-nowrap"
            >
              {lang === 'en' ? 'SW' : 'EN'}
            </button>
          </div>
        </header>

        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between gap-8 px-8 py-5 border-b border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0B1D14]">
          <div className="flex items-center gap-3 min-w-0">
            {screen !== 'home' && (
              <button
                type="button"
                onClick={() => setScreen('home')}
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#DDE8E1] dark:border-[#1B3B2B] flex items-center justify-center text-[#084C29] dark:text-[#86EFAC] hover:bg-[#EDF5F0] dark:hover:bg-[#13291E]"
                aria-label={translate(lang, 'back')}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h1 className="text-xl font-bold font-display text-[#0D261A] dark:text-[#EFF7F2] truncate">
              {screenTitleMap[screen]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setScreen('dashboard')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0F7A43] hover:bg-[#084C29] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              {translate(lang, 'tileDashboard')}
            </button>
          </div>
        </header>

        {/* Screen Body */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-10">
          {screen === 'home' && (
            <div className="space-y-6">
              <div className="rounded-2xl bg-[#084C29] dark:bg-[#103B24] p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#BCE3CD]">
                    {settings.businessName.trim() || translate(lang, 'appSubtitle')}
                  </p>
                  <h2 className="text-2xl font-extrabold font-display text-balance">
                    {translate(lang, 'homeGreeting')} · {translate(lang, 'appName')}
                  </h2>
                  <p className="text-sm text-[#D6EFE0]">
                    {translate(lang, 'homePrompt')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setScreen('dashboard')}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-white text-[#084C29] font-bold text-sm hover:bg-[#E8F5EE] transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                >
                  {translate(lang, 'tileDashboard')}
                </button>
              </div>

              {/* 8 Large Calculator & Module Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
                {homeTiles.map((tile) => (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => setScreen(tile.id)}
                    className={`group text-left rounded-2xl p-4 sm:p-5 border transition-colors min-h-[132px] flex flex-col justify-between ${
                      tile.accent
                        ? 'border-[#0F7A43]/40 bg-[#E8F5EE] dark:border-[#22C55E]/40 dark:bg-[#102E1F] hover:border-[#0F7A43]'
                        : 'border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] hover:border-[#0F7A43] dark:hover:border-[#22C55E]'
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                        tile.accent
                          ? 'bg-[#0F7A43] text-white'
                          : 'bg-[#EDF5F0] dark:bg-[#133825] text-[#084C29] dark:text-[#4ADE80]'
                      }`}
                    >
                      {tile.icon}
                    </div>
                    <div className="mt-3 space-y-0.5">
                      <h3 className="text-sm sm:text-base font-bold text-[#0D261A] dark:text-[#EFF7F2] leading-snug">
                        {translate(lang, tile.titleKey)}
                      </h3>
                      <p className="text-xs text-[#4B6356] dark:text-[#8FB09E] line-clamp-2">
                        {translate(lang, tile.subKey)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {screen === 'vat' && (
            <VatCalculator settings={settings} onSaveRecord={handleSaveRecord} />
          )}
          {screen === 'profit' && (
            <ProfitCalculator settings={settings} onSaveRecord={handleSaveRecord} />
          )}
          {screen === 'markup' && (
            <MarkupCalculator settings={settings} onSaveRecord={handleSaveRecord} />
          )}
          {screen === 'mpesa' && (
            <MpesaCalculator
              settings={settings}
              tariff={tariff}
              onSaveRecord={handleSaveRecord}
            />
          )}
          {screen === 'change' && (
            <ChangeCalculator settings={settings} onSaveRecord={handleSaveRecord} />
          )}
          {screen === 'history' && (
            <HistoryView
              settings={settings}
              history={history}
              onDeleteRecord={handleDeleteRecord}
              onClearAll={handleClearAll}
            />
          )}
          {screen === 'dashboard' && (
            <DashboardView
              settings={settings}
              history={history}
              onNavigate={setScreen}
              onSaveRecord={handleSaveRecord}
              onMarkAsSale={handleMarkAsSale}
            />
          )}
          {screen === 'settings' && (
            <SettingsView
              settings={settings}
              tariff={tariff}
              onUpdateSettings={handleUpdateSettings}
              onUpdateTariff={handleUpdateTariff}
              onWipeAllData={handleWipeAllData}
              onOpenOnboarding={() => setShowOnboarding(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (56px, total sticky 104px < 15% of viewport) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 dark:bg-[#0B1D14]/95 backdrop-blur-md border-t border-[#DDE8E1] dark:border-[#1B3B2B] grid grid-cols-4 items-center">
        {(
          [
            { id: 'home', labelKey: 'navHome', icon: <Home className="w-5 h-5" /> },
            {
              id: 'dashboard',
              labelKey: 'navDashboard',
              icon: <LayoutDashboard className="w-5 h-5" />,
            },
            { id: 'history', labelKey: 'navHistory', icon: <Clock className="w-5 h-5" /> },
            {
              id: 'settings',
              labelKey: 'navSettings',
              icon: <Settings className="w-5 h-5" />,
            },
          ] as { id: ScreenId; labelKey: string; icon: React.ReactNode }[]
        ).map((tab) => {
          const isActive =
            screen === tab.id ||
            (tab.id === 'home' &&
              ['vat', 'profit', 'markup', 'mpesa', 'change'].includes(screen));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScreen(tab.id)}
              className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#0F7A43] dark:text-[#4ADE80]'
                  : 'text-[#5A7264] dark:text-[#84A693]'
              }`}
            >
              {tab.icon}
              <span className="truncate max-w-[72px]">{translate(lang, tab.labelKey)}</span>
            </button>
          );
        })}
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-16 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#084C29] text-white text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {/* Onboarding */}
      {showOnboarding && (
        <OnboardingModal
          lang={lang}
          onChangeLang={(nextLang) => handleUpdateSettings({ language: nextLang })}
          onComplete={() => {
            setShowOnboarding(false);
            handleUpdateSettings({ hasSeenOnboarding: true });
          }}
        />
      )}
    </div>
  );
}
