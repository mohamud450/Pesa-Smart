import React, { useMemo, useState } from 'react';
import Decimal from 'decimal.js';
import {
  ArrowRight,
  Banknote,
  Calculator,
  Percent,
  PlusCircle,
  Receipt,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { translate } from '../i18n/translations';
import { AppSettings, HistoryRecord, ScreenId } from '../types';
import { formatMoney } from '../utils/calculations';
import { AmountInput } from './SharedUI';

interface DashboardViewProps {
  settings: AppSettings;
  history: HistoryRecord[];
  onNavigate: (screen: ScreenId) => void;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
  onMarkAsSale: (id: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  settings,
  history,
  onNavigate,
  onSaveRecord,
  onMarkAsSale,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [showManualSale, setShowManualSale] = useState(false);
  const [saleRev, setSaleRev] = useState('');
  const [saleProfit, setSaleProfit] = useState('');
  const [saleDesc, setSaleDesc] = useState('');
  const [saleError, setSaleError] = useState('');

  const todayKey = new Date().toISOString().slice(0, 10);

  const metrics = useMemo(() => {
    const todays = history.filter((r) => r.timestamp.slice(0, 10) === todayKey);
    const recordedSales = todays.filter((r) => r.isRecordedSale);

    let totalSales = new Decimal(0);
    let totalProfit = new Decimal(0);

    for (const s of recordedSales) {
      if (s.saleRevenue) {
        try {
          totalSales = totalSales.plus(new Decimal(s.saleRevenue));
        } catch {
          // ignore
        }
      }
      if (s.saleProfit) {
        try {
          totalProfit = totalProfit.plus(new Decimal(s.saleProfit));
        } catch {
          // ignore
        }
      }
    }

    return {
      todaysCount: todays.length,
      recordedSalesCount: recordedSales.length,
      totalSales: totalSales.toFixed(2),
      totalProfit: totalProfit.toFixed(2),
      recent: todays.slice(0, 6),
    };
  }, [history, todayKey]);

  const handleManualSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const rev = saleRev.trim();
    const prof = saleProfit.trim() || '0';
    if (!rev || Number.isNaN(Number(rev)) || Number(rev) <= 0) {
      setSaleError(translate(lang, 'err_positive_amount'));
      return;
    }
    if (Number.isNaN(Number(prof))) {
      setSaleError(translate(lang, 'err_required_amount'));
      return;
    }
    setSaleError('');
    onSaveRecord({
      type: 'manual_sale',
      title: translate(lang, 'quickRecordSale'),
      description: saleDesc.trim(),
      amountEntered: rev,
      resultAmount: rev,
      summaryText: `${translate(lang, 'saleAmountLabel')}: ${formatMoney(rev, currency)} · ${translate(lang, 'saleProfitLabel')}: ${formatMoney(prof, currency)}`,
      isRecordedSale: true,
      saleRevenue: new Decimal(rev).toFixed(2),
      saleProfit: new Decimal(prof).toFixed(2),
    });
    setSaleRev('');
    setSaleProfit('');
    setSaleDesc('');
    setShowManualSale(false);
  };

  const quickTools: { id: ScreenId; labelKey: string; icon: React.ReactNode }[] = [
    { id: 'vat', labelKey: 'tileVat', icon: <Receipt className="w-4 h-4" /> },
    { id: 'profit', labelKey: 'tileProfit', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'markup', labelKey: 'tileMarkup', icon: <Percent className="w-4 h-4" /> },
    { id: 'mpesa', labelKey: 'tileMpesa', icon: <Smartphone className="w-4 h-4" /> },
    { id: 'change', labelKey: 'tileChange', icon: <Banknote className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-4">
          <p className="text-xs font-medium text-[#4B6356] dark:text-[#8FB09E]">
            {translate(lang, 'todaysCalculations')}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-numeric text-[#0D261A] dark:text-[#EFF7F2]">
            {metrics.todaysCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[#0F7A43]/30 dark:border-[#22C55E]/30 bg-[#084C29] dark:bg-[#103B24] p-4 text-white">
          <p className="text-xs text-[#BCE3CD]">
            {translate(lang, 'todaysRecordedSales')} ({metrics.recordedSalesCount})
          </p>
          <p className="mt-1.5 text-2xl font-bold font-numeric">
            {formatMoney(metrics.totalSales, currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-4">
          <p className="text-xs font-medium text-[#4B6356] dark:text-[#8FB09E]">
            {translate(lang, 'todaysRecordedProfit')}
          </p>
          <p className="mt-1.5 text-2xl font-bold font-numeric text-[#0F7A43] dark:text-[#4ADE80]">
            {formatMoney(metrics.totalProfit, currency)}
          </p>
        </div>
      </div>

      {/* Explicit Notice & Record Sale Trigger */}
      <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-[#F2F8F4] dark:bg-[#0B1D14] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-[#385243] dark:text-[#A4C1B1] leading-relaxed">
          {translate(lang, 'dashboardNotice')}
        </p>
        <button
          type="button"
          onClick={() => setShowManualSale((s) => !s)}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F7A43] hover:bg-[#084C29] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{translate(lang, 'quickRecordSale')}</span>
        </button>
      </div>

      {showManualSale && (
        <form
          onSubmit={handleManualSaleSubmit}
          className="rounded-2xl border border-[#0F7A43]/40 bg-white dark:bg-[#0E2218] p-5 space-y-4"
        >
          <h3 className="text-base font-bold text-[#0D261A] dark:text-[#EFF7F2]">
            {translate(lang, 'quickRecordSale')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AmountInput
              id="manual-sale-rev"
              label={translate(lang, 'saleAmountLabel')}
              value={saleRev}
              onChange={setSaleRev}
              prefix={currency}
            />
            <AmountInput
              id="manual-sale-prof"
              label={translate(lang, 'saleProfitLabel')}
              value={saleProfit}
              onChange={setSaleProfit}
              prefix={currency}
              placeholder="0.00"
            />
          </div>
          <input
            type="text"
            value={saleDesc}
            onChange={(e) => setSaleDesc(e.target.value)}
            placeholder={translate(lang, 'descriptionPlaceholder')}
            className="w-full min-h-[46px] px-3.5 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-sm text-[#0D261A] dark:text-[#EFF7F2]"
          />
          {saleError && (
            <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
              {saleError}
            </p>
          )}
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowManualSale(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-xs font-semibold"
            >
              {translate(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0F7A43] text-white text-xs font-semibold"
            >
              {translate(lang, 'saveSale')}
            </button>
          </div>
        </form>
      )}

      {/* Quick Tools */}
      <div className="space-y-2.5">
        <h3 className="text-sm font-bold text-[#0D261A] dark:text-[#EFF7F2]">
          {translate(lang, 'quickTools')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {quickTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate(tool.id)}
              className="min-h-[52px] px-3 py-2.5 rounded-xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] hover:border-[#0F7A43] dark:hover:border-[#22C55E] flex items-center gap-2 text-left text-xs font-semibold text-[#0D261A] dark:text-[#EFF7F2] transition-colors"
            >
              <span className="text-[#0F7A43] dark:text-[#4ADE80] shrink-0">
                {tool.icon}
              </span>
              <span className="truncate">{translate(lang, tool.labelKey)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Calculations */}
      <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218]">
        <div className="px-4 py-3.5 border-b border-[#E7F0EA] dark:border-[#183325] flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0D261A] dark:text-[#EFF7F2]">
            {translate(lang, 'recentCalculations')}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="text-xs font-semibold text-[#0F7A43] dark:text-[#4ADE80] flex items-center gap-1 min-h-[36px] px-2"
          >
            <span>{translate(lang, 'navHistory')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {metrics.recent.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4B6356] dark:text-[#8FB09E] flex flex-col items-center gap-2">
            <Calculator className="w-6 h-6 text-[#84A693]" />
            <span>{translate(lang, 'noRecentCalculations')}</span>
          </div>
        ) : (
          <div className="divide-y divide-[#E7F0EA] dark:divide-[#183325]">
            {metrics.recent.map((r) => (
              <div
                key={r.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#084C29] dark:text-[#86EFAC]">
                    {r.title}
                    {r.description ? ` · ${r.description}` : ''}
                  </p>
                  <p className="text-xs text-[#4B6356] dark:text-[#A4C1B1] truncate">
                    {r.summaryText}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!r.isRecordedSale && (r.type === 'vat' || r.type === 'profit' || r.type === 'markup' || r.type === 'change') && (
                    <button
                      type="button"
                      onClick={() => onMarkAsSale(r.id)}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#0F7A43]/40 text-[11px] font-semibold text-[#084C29] dark:text-[#86EFAC] hover:bg-[#E8F5EE] dark:hover:bg-[#133825] whitespace-nowrap"
                    >
                      {translate(lang, 'recordAsSale')}
                    </button>
                  )}
                  <span className="text-sm font-bold font-numeric text-[#0D261A] dark:text-[#EFF7F2]">
                    {formatMoney(r.resultAmount, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
