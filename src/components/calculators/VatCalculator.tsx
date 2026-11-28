import React, { useMemo, useState } from 'react';
import { translate } from '../../i18n/translations';
import {
  AppSettings,
  HistoryRecord,
  VatMode,
  VatSupplyType,
} from '../../types';
import { calculateVat, formatMoney } from '../../utils/calculations';
import { AmountInput, ExplanationCard, MetricRow, ResultActionBar } from '../SharedUI';

interface VatCalculatorProps {
  settings: AppSettings;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
}

export const VatCalculator: React.FC<VatCalculatorProps> = ({
  settings,
  onSaveRecord,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [mode, setMode] = useState<VatMode>('add_vat');
  const [supplyType, setSupplyType] = useState<VatSupplyType>('standard');
  const [amountStr, setAmountStr] = useState('1000');
  const [customRateStr, setCustomRateStr] = useState(settings.vatRate);
  const [description, setDescription] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [recordedSaleFlag, setRecordedSaleFlag] = useState(false);

  const validation = useMemo(
    () =>
      calculateVat({
        amountStr,
        mode,
        supplyType,
        rateStr: customRateStr,
      }),
    [amountStr, mode, supplyType, customRateStr]
  );

  const handleInputChange = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setSavedFlag(false);
    setRecordedSaleFlag(false);
  };

  const buildShareText = () => {
    if (!validation.ok) return '';
    const d = validation.data;
    const typeLabel =
      d.supplyType === 'standard'
        ? `${translate(lang, 'vatStandard')} (${d.effectiveRatePercent}%)`
        : d.supplyType === 'zero_rated'
        ? translate(lang, 'vatZeroRated')
        : translate(lang, 'vatExempt');

    return [
      `${translate(lang, 'vatTitle')}${description ? ` — ${description}` : ''}`,
      `${translate(lang, 'vatSupplyType')}: ${typeLabel}`,
      `${translate(lang, 'vatOriginalPrice')}: ${formatMoney(d.originalPrice, currency)}`,
      `${translate(lang, 'vatTaxAmount')}: ${formatMoney(d.vatAmount, currency)}`,
      `${translate(lang, 'vatFinalPrice')}: ${formatMoney(d.finalPrice, currency)}`,
    ].join('\n');
  };

  const commitRecord = (asSale: boolean) => {
    if (!validation.ok) return;
    const d = validation.data;
    onSaveRecord({
      type: 'vat',
      title: translate(lang, 'vatTitle'),
      description: description.trim(),
      amountEntered: amountStr,
      resultAmount: d.finalPrice,
      summaryText: `${
        d.mode === 'add_vat' ? translate(lang, 'vatModeAdd') : translate(lang, 'vatModeExtract')
      } · ${formatMoney(d.originalPrice, currency)} + VAT ${formatMoney(d.vatAmount, currency)} = ${formatMoney(d.finalPrice, currency)}`,
      isRecordedSale: asSale,
      saleRevenue: asSale ? d.finalPrice : undefined,
      saleProfit: undefined,
    });
    setSavedFlag(true);
    if (asSale) setRecordedSaleFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-5 rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5">
        {/* Mode switcher */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EDF5F0] dark:bg-[#091810]">
          <button
            type="button"
            onClick={() => {
              setMode('add_vat');
              setSavedFlag(false);
              setRecordedSaleFlag(false);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'add_vat'
                ? 'bg-[#0F7A43] text-white'
                : 'text-[#385243] dark:text-[#9AB8A8] hover:text-[#0D261A] dark:hover:text-white'
            }`}
          >
            {translate(lang, 'vatModeAdd')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('extract_vat');
              setSavedFlag(false);
              setRecordedSaleFlag(false);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'extract_vat'
                ? 'bg-[#0F7A43] text-white'
                : 'text-[#385243] dark:text-[#9AB8A8] hover:text-[#0D261A] dark:hover:text-white'
            }`}
          >
            {translate(lang, 'vatModeExtract')}
          </button>
        </div>

        {/* Supply Type Classification */}
        <div className="space-y-2">
          <span className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]">
            {translate(lang, 'vatSupplyType')}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['standard', translate(lang, 'vatStandard')],
                ['zero_rated', translate(lang, 'vatZeroRated')],
                ['exempt', translate(lang, 'vatExempt')],
              ] as [VatSupplyType, string][]
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setSupplyType(val);
                  setSavedFlag(false);
                }}
                className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors text-center ${
                  supplyType === val
                    ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                    : 'border-[#DDE8E1] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-[#4B6356] dark:text-[#9AB8A8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[#4B6356] dark:text-[#8FB09E] leading-relaxed pt-1">
            {supplyType === 'standard'
              ? translate(lang, 'vatStandardNote')
              : supplyType === 'zero_rated'
              ? translate(lang, 'vatZeroRatedNote')
              : translate(lang, 'vatExemptNote')}
          </p>
        </div>

        <AmountInput
          id="vat-amount"
          label={
            mode === 'add_vat'
              ? translate(lang, 'vatAmountInputAdd')
              : translate(lang, 'vatAmountInputExtract')
          }
          value={amountStr}
          onChange={handleInputChange(setAmountStr)}
          prefix={currency}
          error={
            !validation.ok && validation.errorKey !== 'err_invalid_vat_rate' && validation.errorKey !== 'err_invalid_percentage'
              ? translate(lang, validation.errorKey, validation.errorParams)
              : undefined
          }
        />

        {supplyType === 'standard' && (
          <div className="space-y-2">
            <AmountInput
              id="vat-rate"
              label={translate(lang, 'vatRateLabel')}
              value={customRateStr}
              onChange={handleInputChange(setCustomRateStr)}
              suffix="%"
              error={
                !validation.ok &&
                (validation.errorKey === 'err_invalid_vat_rate' ||
                  validation.errorKey === 'err_invalid_percentage')
                  ? translate(lang, validation.errorKey, validation.errorParams)
                  : undefined
              }
            />
            <div className="flex flex-wrap gap-2">
              {['16', '8', '5'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleInputChange(setCustomRateStr)(preset)}
                  className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    customRateStr === preset
                      ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                      : 'border-[#DDE8E1] dark:border-[#1E402F] text-[#4B6356] dark:text-[#9AB8A8]'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="vat-desc"
            className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
          >
            {translate(lang, 'descriptionOptional')}
          </label>
          <input
            id="vat-desc"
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
                <p className="text-xs text-[#BCE3CD]">
                  {mode === 'add_vat'
                    ? translate(lang, 'vatFinalPrice')
                    : translate(lang, 'vatOriginalPrice')}
                </p>
                <p className="mt-1 text-3xl font-bold font-numeric tracking-tight">
                  {formatMoney(
                    mode === 'add_vat'
                      ? validation.data.finalPrice
                      : validation.data.originalPrice,
                    currency
                  )}
                </p>
              </div>

              <div>
                <MetricRow
                  label={translate(lang, 'vatOriginalPrice')}
                  value={formatMoney(validation.data.originalPrice, currency)}
                />
                <MetricRow
                  label={`${translate(lang, 'vatTaxAmount')} (${validation.data.effectiveRatePercent}%)`}
                  value={formatMoney(validation.data.vatAmount, currency)}
                />
                <MetricRow
                  label={translate(lang, 'vatFinalPrice')}
                  value={formatMoney(validation.data.finalPrice, currency)}
                  highlight
                />
              </div>

              <ResultActionBar
                lang={lang}
                shareTitle={translate(lang, 'vatTitle')}
                shareText={buildShareText()}
                onSaveHistory={() => commitRecord(false)}
                onRecordSale={() => commitRecord(true)}
                savedFlag={savedFlag}
                recordedSaleFlag={recordedSaleFlag}
              />
            </>
          ) : (
            <div className="py-8 text-center text-sm text-[#4B6356] dark:text-[#8FB09E]">
              {translate(lang, validation.errorKey, validation.errorParams)}
            </div>
          )}
        </div>

        <ExplanationCard title={translate(lang, 'explanationTitle')}>
          {mode === 'add_vat'
            ? translate(lang, 'vatFormulaAdd')
            : translate(lang, 'vatFormulaExtract')}
        </ExplanationCard>
      </div>
    </div>
  );
};
