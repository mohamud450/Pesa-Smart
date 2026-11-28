import React, { useMemo, useState } from 'react';
import { translate } from '../../i18n/translations';
import { AppSettings, HistoryRecord } from '../../types';
import { calculateChange, formatMoney } from '../../utils/calculations';
import { AmountInput, MetricRow, ResultActionBar } from '../SharedUI';

interface ChangeCalculatorProps {
  settings: AppSettings;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
}

export const ChangeCalculator: React.FC<ChangeCalculatorProps> = ({
  settings,
  onSaveRecord,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [totalPurchase, setTotalPurchase] = useState('345');
  const [amountReceived, setAmountReceived] = useState('500');
  const [description, setDescription] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [recordedSaleFlag, setRecordedSaleFlag] = useState(false);

  const validation = useMemo(
    () =>
      calculateChange({
        totalPurchaseStr: totalPurchase,
        amountReceivedStr: amountReceived,
      }),
    [totalPurchase, amountReceived]
  );

  const setReceivedNote = (noteValue: number | 'exact') => {
    setSavedFlag(false);
    setRecordedSaleFlag(false);
    if (noteValue === 'exact') {
      setAmountReceived(totalPurchase || '0');
    } else {
      setAmountReceived(String(noteValue));
    }
  };

  const buildShareText = () => {
    if (!validation.ok) return '';
    const d = validation.data;
    return [
      `${translate(lang, 'changeTitle')}${description ? ` — ${description}` : ''}`,
      `${translate(lang, 'totalPurchaseAmount')}: ${formatMoney(d.totalPurchase, currency)}`,
      `${translate(lang, 'amountReceived')}: ${formatMoney(d.amountReceived, currency)}`,
      `${translate(lang, 'changeToReturn')}: ${formatMoney(d.changeToReturn, currency)}`,
    ].join('\n');
  };

  const commitRecord = (asSale: boolean) => {
    if (!validation.ok) return;
    const d = validation.data;
    onSaveRecord({
      type: 'change',
      title: translate(lang, 'changeTitle'),
      description: description.trim(),
      amountEntered: d.amountReceived,
      resultAmount: d.changeToReturn,
      summaryText: `${translate(lang, 'totalPurchaseAmount')} ${formatMoney(d.totalPurchase, currency)} · ${translate(lang, 'amountReceived')} ${formatMoney(d.amountReceived, currency)} · ${translate(lang, 'changeToReturn')} ${formatMoney(d.changeToReturn, currency)}`,
      isRecordedSale: asSale,
      saleRevenue: asSale ? d.totalPurchase : undefined,
      saleProfit: undefined,
    });
    setSavedFlag(true);
    if (asSale) setRecordedSaleFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-4 rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5">
        <AmountInput
          id="change-total"
          label={translate(lang, 'totalPurchaseAmount')}
          value={totalPurchase}
          onChange={(v) => {
            setTotalPurchase(v);
            setSavedFlag(false);
            setRecordedSaleFlag(false);
          }}
          prefix={currency}
        />

        <AmountInput
          id="change-received"
          label={translate(lang, 'amountReceived')}
          value={amountReceived}
          onChange={(v) => {
            setAmountReceived(v);
            setSavedFlag(false);
            setRecordedSaleFlag(false);
          }}
          prefix={currency}
        />

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#4B6356] dark:text-[#8FB09E]">
            {translate(lang, 'quickCashNotes')}
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {[50, 100, 200, 500, 1000].map((note) => (
              <button
                key={note}
                type="button"
                onClick={() => setReceivedNote(note)}
                className="min-h-[44px] px-2 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] text-xs font-bold font-numeric text-[#084C29] dark:text-[#86EFAC] hover:bg-[#E8F5EE] dark:hover:bg-[#133825]"
              >
                {note}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setReceivedNote('exact')}
              className="min-h-[44px] px-2 py-2 rounded-xl border border-[#0F7A43] bg-[#E8F5EE] dark:bg-[#133825] text-xs font-bold text-[#084C29] dark:text-[#86EFAC]"
            >
              {translate(lang, 'exactAmount')}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="change-desc"
            className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
          >
            {translate(lang, 'descriptionOptional')}
          </label>
          <input
            id="change-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={translate(lang, 'descriptionPlaceholder')}
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-sm text-[#0D261A] dark:text-[#EFF7F2] focus:outline-none focus:border-[#0F7A43]"
          />
        </div>
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-4">
          {validation.ok ? (
            <>
              <div className="rounded-xl bg-[#084C29] dark:bg-[#103B24] p-5 text-white">
                <p className="text-xs text-[#BCE3CD]">
                  {translate(lang, 'changeToReturn')}
                </p>
                <p className="mt-1 text-4xl font-extrabold font-numeric tracking-tight">
                  {formatMoney(validation.data.changeToReturn, currency)}
                </p>
              </div>

              <div>
                <MetricRow
                  label={translate(lang, 'amountReceived')}
                  value={formatMoney(validation.data.amountReceived, currency)}
                />
                <MetricRow
                  label={translate(lang, 'totalPurchaseAmount')}
                  value={formatMoney(validation.data.totalPurchase, currency)}
                />
                <MetricRow
                  label={translate(lang, 'changeToReturn')}
                  value={formatMoney(validation.data.changeToReturn, currency)}
                  highlight
                />
              </div>

              {validation.data.denominations.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#385243] dark:text-[#A4C1B1]">
                    {translate(lang, 'denominationBreakdown')}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {validation.data.denominations.map((d) => (
                      <div
                        key={d.value}
                        className="rounded-xl border border-[#DDE8E1] dark:border-[#1E402F] bg-[#F7FAF8] dark:bg-[#0A1A12] px-3 py-2 flex items-center justify-between text-xs font-numeric"
                      >
                        <span className="font-semibold text-[#084C29] dark:text-[#86EFAC]">
                          {currency} {d.value}
                        </span>
                        <span className="text-[#4B6356] dark:text-[#A4C1B1]">
                          × {d.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <ResultActionBar
                lang={lang}
                shareTitle={translate(lang, 'changeTitle')}
                shareText={buildShareText()}
                onSaveHistory={() => commitRecord(false)}
                onRecordSale={() => commitRecord(true)}
                savedFlag={savedFlag}
                recordedSaleFlag={recordedSaleFlag}
              />
            </>
          ) : (
            <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#450A0A] p-5 text-center space-y-1">
              <p className="text-base font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
                {translate(lang, validation.errorKey, validation.errorParams)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
