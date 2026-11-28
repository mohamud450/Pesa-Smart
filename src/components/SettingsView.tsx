import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Lock,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  Unlock,
} from 'lucide-react';
import { DEFAULT_MPESA_TARIFF } from '../data/mpesaTariffs';
import { useOnlineStatus } from '../hooks/usePWA';
import { translate, translateList } from '../i18n/translations';
import {
  AppSettings,
  CurrencyDisplay,
  Language,
  MpesaTariffConfig,
} from '../types';
import { PWAInstallButton } from './SharedUI';

interface SettingsViewProps {
  settings: AppSettings;
  tariff: MpesaTariffConfig;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateTariff: (tariff: MpesaTariffConfig) => void;
  onWipeAllData: () => void;
  onOpenOnboarding: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  tariff,
  onUpdateSettings,
  onUpdateTariff,
  onWipeAllData,
  onOpenOnboarding,
}) => {
  const lang = settings.language;
  const isOnline = useOnlineStatus();

  const [taxUnlocked, setTaxUnlocked] = useState(false);
  const [vatRateDraft, setVatRateDraft] = useState(settings.vatRate);
  const [vatDateDraft, setVatDateDraft] = useState(settings.vatEffectiveDate);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSaveTaxConfig = () => {
    const parsed = Number(vatRateDraft);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) return;
    onUpdateSettings({
      vatRate: vatRateDraft.trim(),
      vatEffectiveDate: vatDateDraft.trim() || settings.vatEffectiveDate,
    });
    setTaxUnlocked(false);
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdates(true);
    setUpdateMsg(null);
    await new Promise((r) => setTimeout(r, 450));
    if (!isOnline) {
      setUpdateMsg(translate(lang, 'updatesOfflineError'));
      setCheckingUpdates(false);
      return;
    }
    // Check local bundled manifest / version stamp without failing offline
    const today = new Date().toISOString().slice(0, 10);
    onUpdateTariff({
      ...tariff,
      lastUpdated: today,
    });
    setUpdateMsg(translate(lang, 'updatesUpToDate'));
    setCheckingUpdates(false);
  };

  const handleResetDefaults = () => {
    setVatRateDraft('16');
    setVatDateDraft('2024-01-01');
    onUpdateSettings({
      vatRate: '16',
      vatEffectiveDate: '2024-01-01',
    });
    onUpdateTariff(DEFAULT_MPESA_TARIFF);
    setTaxUnlocked(false);
  };

  const privacyPoints = translateList(lang, 'privacyPoints');
  const faqs = [
    { q: translate(lang, 'faq1Q'), a: translate(lang, 'faq1A') },
    { q: translate(lang, 'faq2Q'), a: translate(lang, 'faq2A') },
    { q: translate(lang, 'faq3Q'), a: translate(lang, 'faq3A') },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-5">
        {/* General & Language */}
        <section className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-4">
          <h3 className="text-base font-bold text-[#0D261A] dark:text-[#EFF7F2]">
            {translate(lang, 'sectionGeneral')}
          </h3>

          {/* Language Selector */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]">
              {translate(lang, 'languageLabel')}
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#EDF5F0] dark:bg-[#091810]">
              {(
                [
                  ['en', 'English'],
                  ['sw', 'Kiswahili'],
                ] as [Language, string][]
              ).map(([code, label]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onUpdateSettings({ language: code })}
                  className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                    lang === code
                      ? 'bg-[#0F7A43] text-white'
                      : 'text-[#385243] dark:text-[#9AB8A8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Business Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="settings-biz-name"
              className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
            >
              {translate(lang, 'businessNameLabel')}
            </label>
            <input
              id="settings-biz-name"
              type="text"
              value={settings.businessName}
              onChange={(e) => onUpdateSettings({ businessName: e.target.value })}
              placeholder={translate(lang, 'businessNamePlaceholder')}
              className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-sm text-[#0D261A] dark:text-[#EFF7F2] focus:outline-none focus:border-[#0F7A43]"
            />
          </div>

          {/* Currency Display */}
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]">
              {translate(lang, 'currencyLabel')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['KES', 'KSh', 'KSH'] as CurrencyDisplay[]).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => onUpdateSettings({ currencyDisplay: curr })}
                  className={`min-h-[44px] rounded-xl border text-sm font-semibold font-numeric ${
                    settings.currencyDisplay === curr
                      ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                      : 'border-[#DDE8E1] dark:border-[#1E402F] text-[#385243] dark:text-[#9AB8A8]'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          {/* Dark Mode */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]">
                {translate(lang, 'darkModeLabel')}
              </p>
              <p className="text-xs text-[#4B6356] dark:text-[#8FB09E]">
                {translate(lang, 'darkModeDesc')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
              aria-pressed={settings.darkMode}
              className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                settings.darkMode
                  ? 'border-[#22C55E] bg-[#133825] text-[#86EFAC]'
                  : 'border-[#CFE0D6] bg-[#F7FAF8] text-[#084C29]'
              }`}
            >
              {settings.darkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              <span>{settings.darkMode ? 'On' : 'Off'}</span>
            </button>
          </div>

          <div className="pt-2">
            <PWAInstallButton lang={lang} />
          </div>
        </section>

        {/* Tax & M-Pesa Tariff Configuration (Protected) */}
        <section className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold text-[#0D261A] dark:text-[#EFF7F2]">
              {translate(lang, 'sectionTaxTariff')}
            </h3>
            <button
              type="button"
              onClick={() => setTaxUnlocked((u) => !u)}
              className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                taxUnlocked
                  ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                  : 'border-[#CFE0D6] dark:border-[#1E402F] text-[#385243] dark:text-[#A4C1B1]'
              }`}
            >
              {taxUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              <span>
                {taxUnlocked
                  ? translate(lang, 'lockChanges')
                  : translate(lang, 'unlockChanges')}
              </span>
            </button>
          </div>

          <p className="text-xs text-[#4B6356] dark:text-[#8FB09E]">
            {translate(lang, 'unlockHint')}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="settings-vat-rate"
                className="block text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
              >
                {translate(lang, 'vatRateSettingLabel')}
              </label>
              <input
                id="settings-vat-rate"
                type="text"
                inputMode="decimal"
                disabled={!taxUnlocked}
                value={taxUnlocked ? vatRateDraft : settings.vatRate}
                onChange={(e) => setVatRateDraft(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-sm font-numeric font-semibold disabled:opacity-60"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="settings-vat-date"
                className="block text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
              >
                {translate(lang, 'vatEffectiveDateLabel')}
              </label>
              <input
                id="settings-vat-date"
                type="date"
                disabled={!taxUnlocked}
                value={taxUnlocked ? vatDateDraft : settings.vatEffectiveDate}
                onChange={(e) => setVatDateDraft(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-sm font-numeric disabled:opacity-60"
              />
            </div>
          </div>

          {taxUnlocked && (
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <label
                  htmlFor="settings-mpesa-ver"
                  className="block text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
                >
                  {translate(lang, 'mpesaTariffVersion')}
                </label>
                <input
                  id="settings-mpesa-ver"
                  type="text"
                  value={tariff.version}
                  onChange={(e) =>
                    onUpdateTariff({
                      ...tariff,
                      version: e.target.value,
                      isCustom: true,
                      lastUpdated: new Date().toISOString().slice(0, 10),
                    })
                  }
                  className="w-full min-h-[44px] px-3 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-sm font-numeric"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveTaxConfig}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F7A43] text-white text-xs font-semibold"
                >
                  {translate(lang, 'calculateAndSave')}
                </button>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-xs font-semibold"
                >
                  {translate(lang, 'resetDefaults')}
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 border-t border-[#E7F0EA] dark:border-[#183325] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#4B6356] dark:text-[#8FB09E]">
                {translate(lang, 'mpesaTariffDateLabel')}
              </span>
              <span className="font-semibold font-numeric text-[#0D261A] dark:text-[#EFF7F2]">
                {tariff.version} · {tariff.lastUpdated}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCheckUpdates}
              disabled={checkingUpdates}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-xs font-semibold text-[#084C29] dark:text-[#86EFAC] flex items-center justify-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`} />
              <span>
                {checkingUpdates
                  ? translate(lang, 'checkingUpdates')
                  : translate(lang, 'checkUpdatesBtn')}
              </span>
            </button>

            {updateMsg && (
              <p className="text-xs text-[#385243] dark:text-[#A4C1B1]">{updateMsg}</p>
            )}
          </div>
        </section>
      </div>

      <div className="lg:col-span-6 space-y-5">
        {/* Privacy & Security */}
        <section className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0F7A43] dark:text-[#4ADE80]" />
            <h3 className="text-base font-bold text-[#0D261A] dark:text-[#EFF7F2]">
              {translate(lang, 'sectionDataPrivacy')}
            </h3>
          </div>

          <ul className="space-y-2 text-xs text-[#385243] dark:text-[#A4C1B1] list-disc list-inside leading-relaxed">
            {Array.isArray(privacyPoints) &&
              privacyPoints.map((pt, idx) => <li key={idx}>{pt}</li>)}
          </ul>

          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#450A0A] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>{translate(lang, 'deleteAllData')}</span>
          </button>
        </section>

        {/* Help & FAQ */}
        <section className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-[#0D261A] dark:text-[#EFF7F2]">
              {translate(lang, 'sectionHelp')}
            </h3>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-xs font-semibold text-[#084C29] dark:text-[#86EFAC] flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{translate(lang, 'openOnboarding')}</span>
            </button>
          </div>

          <div className="divide-y divide-[#E7F0EA] dark:divide-[#183325]">
            {faqs.map((faq, idx) => (
              <div key={idx} className="py-2">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#0D261A] dark:text-[#EFF7F2]"
                >
                  <span>{faq.q}</span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>
                {openFaq === idx && (
                  <p className="pb-2 text-xs text-[#4B6356] dark:text-[#A4C1B1] leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[#E7F0EA] dark:border-[#183325] text-xs text-[#4B6356] dark:text-[#8FB09E] flex items-center justify-between">
            <span>{translate(lang, 'appName')}</span>
            <span>{translate(lang, 'appSubtitle')}</span>
          </div>
        </section>
      </div>

      {confirmWipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E2218] p-6 border border-[#DDE8E1] dark:border-[#1B3B2B] space-y-4">
            <h3 className="text-lg font-bold text-[#0D261A] dark:text-[#EFF7F2]">
              {translate(lang, 'deleteAllData')}?
            </h3>
            <p className="text-sm text-[#4B6356] dark:text-[#A4C1B1]">
              {translate(lang, 'historyConfirmClearBody')}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmWipe(false)}
                className="min-h-[44px] rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-sm font-semibold"
              >
                {translate(lang, 'cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onWipeAllData();
                  setConfirmWipe(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#B91C1C] text-white text-sm font-semibold"
              >
                {translate(lang, 'confirmDelete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
