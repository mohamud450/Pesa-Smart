import React, { useMemo, useState } from 'react';
import { translate } from '../../i18n/translations';
import { AppSettings, HistoryRecord } from '../../types';
import { calculateProfit, formatMoney, formatPercent } from '../../utils/calculations';
import { AmountInput, ExplanationCard, MetricRow, ResultActionBar } from '../SharedUI';

interface ProfitCalculatorProps {
  settings: AppSettings;
  onSaveRecord: (record: Omit<HistoryRecord, 'id' | 'timestamp'>) => void;
}

export const ProfitCalculator: React.FC<ProfitCalculatorProps> = ({
  settings,
  onSaveRecord,
}) => {
  const lang = settings.language;
  const currency = settings.currencyDisplay;

  const [purchasePrice, setPurchasePrice] = useState('100');
  const [sellingPrice, setSellingPrice] = useState('130');
  const [expenses, setExpenses] = useState('0');
  const [quantity, setQuantity] = useState('10');
  const [description, setDescription] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);
  const [recordedSaleFlag, setRecordedSaleFlag] = useState(false);

  const validation = useMemo(
    () =>
      calculateProfit({
        purchasePriceStr: purchasePrice,
        sellingPriceStr: sellingPrice,
        expensesStr: expenses,
        quantityStr: quantity,
      }),
    [purchasePrice, sellingPrice, expenses, quantity]
  );

  const handleField = (setter: (v: string) => void) => (v: string) => {
    setter(v);
    setSavedFlag(false);
    setRecordedSaleFlag(false);
  };

  const buildShareText = () => {
    if (!validation.ok) return '';
    const d = validation.data;
    return [
      `${translate(lang, 'profitTitle')}${description ? ` — ${description}` : ''}`,
      `${translate(lang, 'quantity')}: ${d.quantity}`,
      `${translate(lang, 'totalRevenue')}: ${formatMoney(d.totalSellingRevenue, currency)}`,
      `${translate(lang, 'totalPurchaseCost')}: ${formatMoney(d.totalPurchaseCost, currency)}`,
      `${translate(lang, 'totalExpenses')}: ${formatMoney(d.totalExpenses, currency)}`,
      `${d.isLoss ? translate(lang, 'netLoss') : translate(lang, 'netProfit')}: ${formatMoney(d.netProfit, currency)}`,
      `${translate(lang, 'profitMarginPct')}: ${formatPercent(d.profitMarginPercent)}`,
      `${translate(lang, 'markupPctLabel')}: ${formatPercent(d.markupPercent)}`,
    ].join('\n');
  };

  const commitRecord = (asSale: boolean) => {
    if (!validation.ok) return;
    const d = validation.data;
    onSaveRecord({
      type: 'profit',
      title: translate(lang, 'profitTitle'),
      description: description.trim(),
      amountEntered: d.totalSellingRevenue,
      resultAmount: d.netProfit,
      summaryText: `${d.quantity}× · ${translate(lang, 'totalRevenue')} ${formatMoney(d.totalSellingRevenue, currency)} · ${
        d.isLoss ? translate(lang, 'netLoss') : translate(lang, 'netProfit')
      } ${formatMoney(d.netProfit, currency)} (${formatPercent(d.profitMarginPercent)})`,
      isRecordedSale: asSale,
      saleRevenue: asSale ? d.totalSellingRevenue : undefined,
      saleProfit: asSale ? d.netProfit : undefined,
    });
    setSavedFlag(true);
    if (asSale) setRecordedSaleFlag(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-6 space-y-4 rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AmountInput
            id="profit-purchase"
            label={translate(lang, 'purchasePrice')}
            value={purchasePrice}
            onChange={handleField(setPurchasePrice)}
            prefix={currency}
          />
          <AmountInput
            id="profit-selling"
            label={translate(lang, 'sellingPrice')}
            value={sellingPrice}
            onChange={handleField(setSellingPrice)}
            prefix={currency}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AmountInput
            id="profit-qty"
            label={translate(lang, 'quantity')}
            value={quantity}
            onChange={handleField(setQuantity)}
            inputMode="numeric"
            placeholder="1"
          />
          <AmountInput
            id="profit-expenses"
            label={translate(lang, 'additionalExpenses')}
            value={expenses}
            onChange={handleField(setExpenses)}
            prefix={currency}
            hint={translate(lang, 'expensesHint')}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profit-desc"
            className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
          >
            {translate(lang, 'descriptionOptional')}
          </label>
          <input
            id="profit-desc"
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={translate(lang, 'descriptionPlaceholder')}
            className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-sm text-[#0D261A] dark:text-[#EFF7F2] focus:outline-none focus:border-[#0F7A43]"
          />
        </div>

        {!validation.ok && (
          <div className="rounded-xl border border-[#B91C1C]/40 bg-[#FEF2F2] dark:bg-[#450A0A] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
            {translate(lang, validation.errorKey, validation.errorParams)}
          </div>
        )}
      </div>

      <div className="lg:col-span-6 space-y-4">
        <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-white dark:bg-[#0E2218] p-5 space-y-4">
          {validation.ok ? (
            <>
              <div
                className={`rounded-xl p-4 text-white ${
                  validation.data.isLoss
                    ? 'bg-[#991B1B] dark:bg-[#7F1D1D]'
                    : 'bg-[#084C29] dark:bg-[#103B24]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-white/80">
                    {validation.data.isLoss
                      ? translate(lang, 'netLoss')
                      : translate(lang, 'netProfit')}
                  </span>
                  <span className="text-xs font-semibold font-numeric text-white/90">
                    {translate(lang, 'profitMarginPct')}: {formatPercent(validation.data.profitMarginPercent)}
                  </span>
                </div>
                <p className="mt-1 text-3xl font-bold font-numeric tracking-tight">
                  {formatMoney(validation.data.netProfit, currency)}
                </p>
              </div>

              <div>
                <MetricRow
                  label={translate(lang, 'totalRevenue')}
                  value={formatMoney(validation.data.totalSellingRevenue, currency)}
                />
                <MetricRow
                  label={translate(lang, 'totalPurchaseCost')}
                  value={formatMoney(validation.data.totalPurchaseCost, currency)}
                  subdued
                />
                <MetricRow
                  label={translate(lang, 'totalExpenses')}
                  value={formatMoney(validation.data.totalExpenses, currency)}
                  subdued
                />
                <MetricRow
                  label={translate(lang, 'grossProfit')}
                  value={formatMoney(validation.data.grossProfit, currency)}
                />
                <MetricRow
                  label={translate(lang, 'profitPerItem')}
                  value={formatMoney(validation.data.profitPerItem, currency)}
                />
                <MetricRow
                  label={translate(lang, 'profitMarginPct')}
                  value={formatPercent(validation.data.profitMarginPercent)}
                  highlight
                />
                <MetricRow
                  label={translate(lang, 'markupPctLabel')}
                  value={formatPercent(validation.data.markupPercent)}
                />
              </div>

              <ResultActionBar
                lang={lang}
                shareTitle={translate(lang, 'profitTitle')}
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

        <ExplanationCard title={translate(lang, 'marginVsMarkupTitle')} defaultOpen>
          {translate(lang, 'marginVsMarkupBody')}
        </ExplanationCard>
      </div>
    </div>
  );
};
