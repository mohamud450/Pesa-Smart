import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import { translate } from '../i18n/translations';
import { AppSettings, CalculationType, HistoryRecord } from '../types';
import { formatMoney, generateHistoryCsv } from '../utils/calculations';
import { downloadCsvFile } from '../utils/share';

interface HistoryViewProps {
  settings: AppSettings;
  history: HistoryRecord[];
  onDeleteRecord: (id: string) => void;
  onClearAll: () => void;
  onToggleSale?: (record: HistoryRecord) => void;
}

const FILTER_TYPES: { id: 'all' | CalculationType; labelKey: string }[] = [
  { id: 'all', labelKey: 'filterAll' },
  { id: 'vat', labelKey: 'tileVat' },
  { id: 'profit', labelKey: 'tileProfit' },
  { id: 'markup', labelKey: 'tileMarkup' },
  { id: 'mpesa', labelKey: 'tileMpesa' },
  { id: 'change', labelKey: 'tileChange' },
];

export const HistoryView: React.FC<HistoryViewProps> = ({
  settings,
  history,
  onDeleteRecord,
  onClearAll,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | CalculationType>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const todayKey = new Date().toISOString().slice(0, 10);

  const todayStats = useMemo(() => {
    const todays = history.filter((r) => r.timestamp.slice(0, 10) === todayKey);
    const sales = todays.filter((r) => r.isRecordedSale);
    return {
      totalCount: todays.length,
      salesCount: sales.length,
    };
  }, [history, todayKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((r) => {
      if (filterType !== 'all' && r.type !== filterType) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.summaryText.toLowerCase().includes(q) ||
        r.resultAmount.toLowerCase().includes(q)
      );
    });
  }, [history, query, filterType]);

  const handleExportCsv = () => {
    const csv = generateHistoryCsv(filtered);
    const dateSlug = new Date().toISOString().slice(0, 10);
    downloadCsvFile(`pesa-smart-history-${dateSlug}.csv`, csv);
  };

  return (
    <div className="space-y-4">
      {/* Daily Summary & Actions Header */}
      <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#4B6356] dark:text-[#8FB09E]">
            {translate(lang, 'todaySummary')}
          </p>
          <div className="flex items-center gap-3 text-sm font-semibold text-[#0D261A] dark:text-[#EFF7F2] font-numeric">
            <span>
              {todayStats.totalCount} {translate(lang, 'calculationsCount')}
            </span>
            <span aria-hidden="true" className="text-[#98B0A2]">
              ·
            </span>
            <span className="text-[#0F7A43] dark:text-[#4ADE80]">
              {todayStats.salesCount} {translate(lang, 'recordedSalesCount')}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-xs font-semibold text-[#084C29] dark:text-[#86EFAC] flex items-center gap-1.5 disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{translate(lang, 'exportCsv')}</span>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#FCA5A5] dark:border-[#7F1D1D] bg-[#FEF2F2] dark:bg-[#450A0A] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>{translate(lang, 'historyClearAll')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-4 space-y-3">
        <div className="flex items-center min-h-[46px] rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] px-3">
          <Search className="w-4 h-4 text-[#5A7264] dark:text-[#84A693] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={translate(lang, 'historySearchPlaceholder')}
            className="w-full bg-transparent px-2.5 py-2 text-sm text-[#0D261A] dark:text-[#EFF7F2] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FILTER_TYPES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterType(f.id)}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filterType === f.id
                  ? 'bg-[#0F7A43] text-white'
                  : 'bg-[#EDF5F0] dark:bg-[#091810] text-[#385243] dark:text-[#A4C1B1]'
              }`}
            >
              {translate(lang, f.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-10 text-center text-sm text-[#4B6356] dark:text-[#8FB09E]">
          {translate(lang, 'historyEmpty')}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] divide-y divide-[#E7F0EA] dark:divide-[#183325]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4B6356] dark:text-[#8FB09E]">
                  <span className="font-semibold text-[#084C29] dark:text-[#86EFAC]">
                    {item.title}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {new Date(item.timestamp).toLocaleString(
                      lang === 'sw' ? 'sw-KE' : 'en-KE',
                      { dateStyle: 'medium', timeStyle: 'short' }
                    )}
                  </span>
                  {item.isRecordedSale && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0F7A43] dark:text-[#4ADE80]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {translate(lang, 'recordedAsSale')}
                      </span>
                    </>
                  )}
                </div>

                {item.description && (
                  <p className="text-sm font-semibold text-[#0D261A] dark:text-[#EFF7F2] truncate">
                    {item.description}
                  </p>
                )}

                <p className="text-xs text-[#385243] dark:text-[#A4C1B1] leading-relaxed">
                  {item.summaryText}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className="text-sm font-bold font-numeric text-[#0D261A] dark:text-[#EFF7F2]">
                  {formatMoney(item.resultAmount, currency)}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteRecord(item.id)}
                  aria-label={translate(lang, 'deleteRecord')}
                  className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A] flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{translate(lang, 'deleteRecord')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Clear All Confirmation Modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E2218] p-6 border border-[#DDE8E1] dark:border-[#1B3B2B] space-y-4">
            <h3 className="text-lg font-bold text-[#0D261A] dark:text-[#EFF7F2]">
              {translate(lang, 'historyConfirmClearTitle')}
            </h3>
            <p className="text-sm text-[#4B6356] dark:text-[#A4C1B1]">
              {translate(lang, 'historyConfirmClearBody')}
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-sm font-semibold text-[#1D3B2B] dark:text-[#CFE5D8]"
              >
                {translate(lang, 'cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClear(false);
                }}
                className="min-h-[44px] rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-semibold"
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
