import React, { useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { translate } from '../../i18n/translations';
import {
  AppSettings,
  HistoryRecord,
  MpesaCategory,
  MpesaTariffConfig,
} from '../../types';
import { calculateMpesaFee, formatMoney } from '../../utils/calculations';
import { AmountInput, MetricRow, ResultActionBar } from '../SharedUI';

interface MpesaCalculatorProps {
  settings: AppSettings;
  tariff: MpesaTariffConfig;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
}

const CATEGORY_KEYS: { id: MpesaCategory; labelKey: string }[] = [
  { id: 'send_registered', labelKey: 'mpesaSendReg' },
  { id: 'withdraw_agent', labelKey: 'mpesaWithdrawAgent' },
  { id: 'withdraw_atm', labelKey: 'mpesaWithdrawAtm' },
  { id: 'send_unregistered', labelKey: 'mpesaSendUnreg' },
  { id: 'deposit_agent', labelKey: 'mpesaDepositAgent' },
  { id: 'buy_goods', labelKey: 'mpesaBuyGoods' },
];

export const MpesaCalculator: React.FC<MpesaCalculatorProps> = ({
  settings,
  tariff,
  onSaveRecord,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [category, setCategory] = useState<MpesaCategory>('send_registered');
  const [amountStr, setAmountStr] = useState('1500');
  const [description, setDescription] = useState('');
  const [showTable, setShowTable] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  const validation = useMemo(
    () =>
      calculateMpesaFee({
        amountStr,
        category,
        tariff,
      }),
    [amountStr, category, tariff]
  );

  const categoryLabel = translate(
    lang,
    CATEGORY_KEYS.find((c) => c.id === category)?.labelKey || 'mpesaSendReg'
  );

  const buildShareText = () => {
    if (!validation.ok) return '';
    const d = validation.data;
    return [
      `${translate(lang, 'mpesaTitle')} — ${categoryLabel}`,
      `${translate(lang, 'mpesaAmountLabel')}: ${formatMoney(d.amount, currency)}`,
      `${translate(lang, 'mpesaEstimatedFee')}: ${formatMoney(d.fee, currency)}`,
      `${translate(lang, 'mpesaTotalDeduction')}: ${formatMoney(d.totalDeducted, currency)}`,
      `${translate(lang, 'mpesaTariffVersion')}: ${d.tariffVersion}`,
      translate(lang, 'mpesaDisclaimer'),
    ].join('\n');
  };

  const handleSave = () => {
    if (!validation.ok) return;
    const d = validation.data;
    onSaveRecord({
      type: 'mpesa',
      title: categoryLabel,
      description: description.trim(),
      amountEntered: d.amount,
      resultAmount: d.fee,
      summaryText: `${categoryLabel} · ${formatMoney(d.amount, currency)} · Fee ${formatMoney(d.fee, currency)}`,
      isRecordedSale: false,
    });
    setSavedFlag(true);
  };

  const activeTiers = tariff.categories[category] || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-4 rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5">
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]">
            {translate(lang, 'mpesaCategory')}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CATEGORY_KEYS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setSavedFlag(false);
                }}
                className={`min-h-[46px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors ${
                  category === cat.id
                    ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                    : 'border-[#DDE8E1] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-[#385243] dark:text-[#A4C1B1]'
                }`}
              >
                {translate(lang, cat.labelKey)}
              </button>
            ))}
          </div>
        </div>

        {category === 'send_unregistered' && (
          <div className="rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7] dark:bg-[#451A03] p-3 text-xs text-[#92400E] dark:text-[#FDE68A]">
            {translate(lang, 'mpesaUnregNotice')}
          </div>
        )}

        <AmountInput
          id="mpesa-amount"
          label={translate(lang, 'mpesaAmountLabel')}
          value={amountStr}
          onChange={(v) => {
            setAmountStr(v);
            setSavedFlag(false);
          }}
          prefix={currency}
          error={
            !validation.ok
              ? translate(lang, validation.errorKey, validation.errorParams)
              : undefined
          }
        />

        <div className="flex flex-wrap gap-2">
          {['100', '500', '1000', '2500', '5000', '10000'].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => {
                setAmountStr(amt);
                setSavedFlag(false);
              }}
              className="min-h-[38px] px-3 py-1 rounded-lg border border-[#DDE8E1] dark:border-[#1E402F] text-xs font-semibold font-numeric text-[#385243] dark:text-[#A4C1B1] hover:bg-[#F1F7F4] dark:hover:bg-[#13291E]"
            >
              {Number(amt).toLocaleString()}
            </button>
          ))}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="mpesa-desc"
            className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
          >
            {translate(lang, 'descriptionOptional')}
          </label>
          <input
            id="mpesa-desc"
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
              <div className="rounded-xl bg-[#084C29] dark:bg-[#103B24] p-4 text-white">
                <div className="flex items-center justify-between gap-2 text-xs text-[#BCE3CD]">
                  <span>{translate(lang, 'mpesaEstimatedFee')}</span>
                  <span>{validation.data.tariffVersion}</span>
                </div>
                <p className="mt-1 text-3xl font-bold font-numeric tracking-tight">
                  {formatMoney(validation.data.fee, currency)}
                </p>
              </div>

              <div>
                <MetricRow
                  label={translate(lang, 'mpesaAmountReceived')}
                  value={formatMoney(validation.data.amountReceived, currency)}
                />
                <MetricRow
                  label={translate(lang, 'mpesaTotalDeduction')}
                  value={formatMoney(validation.data.totalDeducted, currency)}
                  highlight
                />
                <MetricRow
                  label={translate(lang, 'mpesaRemainingFromAmount')}
                  value={formatMoney(validation.data.remainingIfWalletAmount, currency)}
                  subdued
                />
                <MetricRow
                  label={translate(lang, 'mpesaAppliedBand')}
                  value={`${currency} ${validation.data.tierMin.toLocaleString()} – ${validation.data.tierMax.toLocaleString()}`}
                  subdued
                />
              </div>

              <ResultActionBar
                lang={lang}
                shareTitle={translate(lang, 'mpesaTitle')}
                shareText={buildShareText()}
                onSaveHistory={handleSave}
                savedFlag={savedFlag}
              />
            </>
          ) : (
            <div className="py-8 text-center text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {translate(lang, validation.errorKey, validation.errorParams)}
            </div>
          )}
        </div>

        {/* Mandatory Official Tariff Disclaimer */}
        <div className="rounded-2xl border border-[#F59E0B]/40 bg-[#FFFBEB] dark:bg-[#3A1E04] p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs text-[#78350F] dark:text-[#FDE68A] leading-relaxed">
            <p>{translate(lang, 'mpesaDisclaimer')}</p>
            <p className="font-medium">
              {translate(lang, 'mpesaTariffVersion')}: {tariff.version} · {tariff.lastUpdated}
            </p>
          </div>
        </div>

        {/* Full Tariff Table Accordion */}
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218]">
          <button
            type="button"
            onClick={() => setShowTable((s) => !s)}
            className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between text-sm font-semibold text-[#0D261A] dark:text-[#EFF7F2]"
          >
            <span>
              {showTable
                ? translate(lang, 'mpesaHideTable')
                : translate(lang, 'mpesaViewTable')}{' '}
              ({categoryLabel})
            </span>
            {showTable ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showTable && (
            <div className="border-t border-[#DDE8E1] dark:border-[#1B3B2B] overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-[#F2F8F4] dark:bg-[#0B1D14] text-left text-[#385243] dark:text-[#A4C1B1]">
                    <th className="px-4 py-2.5 font-semibold">Min ({currency})</th>
                    <th className="px-4 py-2.5 font-semibold">Max ({currency})</th>
                    <th className="px-4 py-2.5 font-semibold text-right">Fee ({currency})</th>
                  </tr>
                </thead>
                <tbody>
                  {activeTiers.map((tier, idx) => (
                    <tr
                      key={`${tier.min}-${tier.max}-${idx}`}
                      className="border-t border-[#E7F0EA] dark:border-[#183325] font-numeric"
                    >
                      <td className="px-4 py-2">{tier.min.toLocaleString()}</td>
                      <td className="px-4 py-2">{tier.max.toLocaleString()}</td>
                      <td className="px-4 py-2 text-right font-semibold">
                        {tier.fee === 0 ? 'Free (0.00)' : tier.fee.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
