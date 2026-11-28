import React, { useMemo, useState } from 'react';
import { translate } from '../../i18n/translations';
import { AppSettings, HistoryRecord } from '../../types';
import {
  calculateMarkupForward,
  calculateMarkupReverse,
  formatMoney,
  formatPercent,
} from '../../utils/calculations';
import { AmountInput, ExplanationCard, MetricRow, ResultActionBar } from '../SharedUI';

interface MarkupCalculatorProps {
  settings: AppSettings;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
}

export const MarkupCalculator: React.FC<MarkupCalculatorProps> = ({
  settings,
  onSaveRecord,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [mode, setMode] = useState<'forward' | 'reverse'>('forward');
  const [buyingPrice, setBuyingPrice] = useState('200');
  const [markupPct, setMarkupPct] = useState('25');
  const [sellingPrice, setSellingPrice] = useState('250');
  const [quantity, setQuantity] = useState('1');
  const [description, setDescription] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [recordedSaleFlag, setRecordedSaleFlag] = useState(false);

  const forwardRes = useMemo(
    () =>
      calculateMarkupForward({
        buyingPriceStr: buyingPrice,
        markupPercentStr: markupPct,
        quantityStr: quantity,
      }),
    [buyingPrice, markupPct, quantity]
  );

  const reverseRes = useMemo(
    () =>
      calculateMarkupReverse({
        buyingPriceStr: buyingPrice,
        sellingPriceStr: sellingPrice,
        quantityStr: quantity,
      }),
    [buyingPrice, sellingPrice, quantity]
  );

  const activeRes = mode === 'forward' ? forwardRes : reverseRes;

  const handleField = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setSavedFlag(false);
    setRecordedSaleFlag(false);
  };

  const buildShareText = () => {
    if (!activeRes.ok) return '';
    if (activeRes.data.mode === 'forward') {
      const d = activeRes.data;
      return [
        `${translate(lang, 'markupTitle')}${description ? ` — ${description}` : ''}`,
        `${translate(lang, 'buyingPrice')}: ${formatMoney(d.buyingPrice, currency)}`,
        `${translate(lang, 'desiredMarkupPct')}: ${formatPercent(d.markupPercent)}`,
        `${translate(lang, 'recommendedSelling')}: ${formatMoney(d.recommendedSellingPrice, currency)}`,
        `${translate(lang, 'expectedProfitUnit')}: ${formatMoney(d.expectedProfitPerUnit, currency)}`,
        `${translate(lang, 'equivalentMargin')}: ${formatPercent(d.equivalentMarginPercent)}`,
      ].join('\n');
    } else {
      const d = activeRes.data;
      return [
        `${translate(lang, 'markupTitle')}${description ? ` — ${description}` : ''}`,
        `${translate(lang, 'buyingPrice')}: ${formatMoney(d.buyingPrice, currency)}`,
        `${translate(lang, 'sellingPrice')}: ${formatMoney(d.sellingPrice, currency)}`,
        `${translate(lang, 'actualMarkupPct')}: ${formatPercent(d.actualMarkupPercent)}`,
        `${translate(lang, 'expectedProfitUnit')}: ${formatMoney(d.profitPerUnit, currency)}`,
        `${translate(lang, 'profitMarginPct')}: ${formatPercent(d.profitMarginPercent)}`,
      ].join('\n');
    }
  };

  const commitRecord = (asSale: boolean) => {
    if (!activeRes.ok) return;
    if (activeRes.data.mode === 'forward') {
      const d = activeRes.data;
      onSaveRecord({
        type: 'markup',
        title: translate(lang, 'markupTitle'),
        description: description.trim(),
        amountEntered: d.buyingPrice,
        resultAmount: d.recommendedSellingPrice,
        summaryText: `${translate(lang, 'buyingPrice')} ${formatMoney(d.buyingPrice, currency)} + ${formatPercent(d.markupPercent)} → ${formatMoney(d.recommendedSellingPrice, currency)}`,
        isRecordedSale: asSale,
        saleRevenue: asSale ? d.totalRevenue : undefined,
        saleProfit: asSale ? d.totalProfit : undefined,
      });
    } else {
      const d = activeRes.data;
      onSaveRecord({
        type: 'markup',
        title: translate(lang, 'markupTitle'),
        description: description.trim(),
        amountEntered: d.buyingPrice,
        resultAmount: d.sellingPrice,
        summaryText: `${formatMoney(d.buyingPrice, currency)} → ${formatMoney(d.sellingPrice, currency)} (${formatPercent(d.actualMarkupPercent)} mark-up)`,
        isRecordedSale: asSale,
        saleRevenue: asSale ? String(Number(d.sellingPrice) * d.quantity) : undefined,
        saleProfit: asSale ? d.totalProfit : undefined,
      });
    }
    setSavedFlag(true);
    if (asSale) setRecordedSaleFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-4 rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#EDF5F0] dark:bg-[#091810]">
          <button
            type="button"
            onClick={() => {
              setMode('forward');
              setSavedFlag(false);
              setRecordedSaleFlag(false);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'forward'
                ? 'bg-[#0F7A43] text-white'
                : 'text-[#385243] dark:text-[#9AB8A8]'
            }`}
          >
            {translate(lang, 'markupModeForward')}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('reverse');
              setSavedFlag(false);
              setRecordedSaleFlag(false);
            }}
            className={`min-h-[44px] px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              mode === 'reverse'
                ? 'bg-[#0F7A43] text-white'
                : 'text-[#385243] dark:text-[#9AB8A8]'
            }`}
          >
            {translate(lang, 'markupModeReverse')}
          </button>
        </div>

        <AmountInput
          id="markup-buying"
          label={translate(lang, 'buyingPrice')}
          value={buyingPrice}
          onChange={handleField(setBuyingPrice)}
          prefix={currency}
        />

        {mode === 'forward' ? (
          <div className="space-y-2">
            <AmountInput
              id="markup-pct"
              label={translate(lang, 'desiredMarkupPct')}
              value={markupPct}
              onChange={handleField(setMarkupPct)}
              suffix="%"
            />
            <div className="flex flex-wrap gap-2">
              {['15', '20', '25', '30', '50'].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => handleField(setMarkupPct)(pct)}
                  className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                    markupPct === pct
                      ? 'border-[#0F7A43] bg-[#E8F5EE] text-[#084C29] dark:border-[#22C55E] dark:bg-[#133825] dark:text-[#86EFAC]'
                      : 'border-[#DDE8E1] dark:border-[#1E402F] text-[#4B6356] dark:text-[#9AB8A8]'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>
        ) : (
          <AmountInput
            id="markup-selling"
            label={translate(lang, 'sellingPrice')}
            value={sellingPrice}
            onChange={handleField(setSellingPrice)}
            prefix={currency}
          />
        )}

        <AmountInput
          id="markup-qty"
          label={translate(lang, 'quantity')}
          value={quantity}
          onChange={handleField(setQuantity)}
          inputMode="numeric"
          placeholder="1"
        />

        <div className="space-y-1.5">
          <label
            htmlFor="markup-desc"
            className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
          >
            {translate(lang, 'descriptionOptional')}
          </label>
          <input
            id="markup-desc"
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
          {activeRes.ok ? (
            activeRes.data.mode === 'forward' ? (
              <>
                <div className="rounded-xl bg-[#084C29] dark:bg-[#103B24] p-4 text-white">
                  <p className="text-xs text-[#BCE3CD]">
                    {translate(lang, 'recommendedSelling')}
                  </p>
                  <p className="mt-1 text-3xl font-bold font-numeric tracking-tight">
                    {formatMoney(activeRes.data.recommendedSellingPrice, currency)}
                  </p>
                </div>

                <div>
                  <MetricRow
                    label={translate(lang, 'markupAmount')}
                    value={formatMoney(activeRes.data.markupAmountPerUnit, currency)}
                  />
                  <MetricRow
                    label={translate(lang, 'expectedProfitUnit')}
                    value={formatMoney(activeRes.data.expectedProfitPerUnit, currency)}
                  />
                  <MetricRow
                    label={translate(lang, 'totalExpectedProfit')}
                    value={formatMoney(activeRes.data.totalProfit, currency)}
                    highlight
                  />
                  <MetricRow
                    label={translate(lang, 'equivalentMargin')}
                    value={formatPercent(activeRes.data.equivalentMarginPercent)}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="rounded-xl bg-[#084C29] dark:bg-[#103B24] p-4 text-white">
                  <p className="text-xs text-[#BCE3CD]">
                    {translate(lang, 'actualMarkupPct')}
                  </p>
                  <p className="mt-1 text-3xl font-bold font-numeric tracking-tight">
                    {formatPercent(activeRes.data.actualMarkupPercent)}
                  </p>
                </div>

                <div>
                  <MetricRow
                    label={translate(lang, 'markupAmount')}
                    value={formatMoney(activeRes.data.markupAmountPerUnit, currency)}
                  />
                  <MetricRow
                    label={translate(lang, 'expectedProfitUnit')}
                    value={formatMoney(activeRes.data.profitPerUnit, currency)}
                  />
                  <MetricRow
                    label={translate(lang, 'totalExpectedProfit')}
                    value={formatMoney(activeRes.data.totalProfit, currency)}
                    highlight
                  />
                  <MetricRow
                    label={translate(lang, 'profitMarginPct')}
                    value={formatPercent(activeRes.data.profitMarginPercent)}
                  />
                </div>
              </>
            )
          ) : (
            <div className="py-8 text-center text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {translate(lang, activeRes.errorKey, activeRes.errorParams)}
            </div>
          )}

          {activeRes.ok && (
            <ResultActionBar
              lang={lang}
              shareTitle={translate(lang, 'markupTitle')}
              shareText={buildShareText()}
              onSaveHistory={() => commitRecord(false)}
              onRecordSale={() => commitRecord(true)}
              savedFlag={savedFlag}
              recordedSaleFlag={recordedSaleFlag}
            />
          )}
        </div>

        <ExplanationCard title={translate(lang, 'explanationTitle')}>
          {mode === 'forward'
            ? translate(lang, 'markupFormulaForward')
            : translate(lang, 'markupFormulaReverse')}
        </ExplanationCard>
      </div>
    </div>
  );
};
