import Decimal from 'decimal.js';
import {
  CurrencyDisplay,
  HistoryRecord,
  MpesaCategory,
  MpesaTariffConfig,
  VatMode,
  VatSupplyType,
} from '../types';

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; errorKey: string; errorParams?: Record<string, string | number> };

function parseDecimal(raw: string): Decimal | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  try {
    const d = new Decimal(cleaned);
    if (!d.isFinite()) return null;
    return d;
  } catch {
    return null;
  }
}

export function roundMoney(d: Decimal): Decimal {
  return d.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
}

export function formatMoney(
  value: string | number | Decimal,
  currency: CurrencyDisplay = 'KES'
): string {
  const d = value instanceof Decimal ? value : new Decimal(value || 0);
  const rounded = roundMoney(d);
  const isNeg = rounded.isNegative();
  const absStr = rounded.abs().toFixed(2);
  const [intPart, decPart] = absStr.split('.');
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${currency} ${withCommas}.${decPart}`;
}

export function formatPercent(value: string | number | Decimal): string {
  const d = value instanceof Decimal ? value : new Decimal(value || 0);
  return `${d.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)}%`;
}

// ==========================================
// MODULE 1: VAT CALCULATOR
// ==========================================
export interface VatCalculationResult {
  supplyType: VatSupplyType;
  mode: VatMode;
  effectiveRatePercent: string;
  originalPrice: string; // Excl. VAT
  vatAmount: string;
  finalPrice: string; // Incl. VAT
}

export function calculateVat(params: {
  amountStr: string;
  mode: VatMode;
  supplyType: VatSupplyType;
  rateStr: string;
}): ValidationResult<VatCalculationResult> {
  const amount = parseDecimal(params.amountStr);
  if (!amount) {
    return { ok: false, errorKey: 'err_required_amount' };
  }
  if (amount.lte(0)) {
    return { ok: false, errorKey: 'err_positive_amount' };
  }

  let effectiveRate = new Decimal(0);
  if (params.supplyType === 'standard') {
    const parsedRate = parseDecimal(params.rateStr);
    if (!parsedRate) {
      return { ok: false, errorKey: 'err_invalid_vat_rate' };
    }
    if (parsedRate.lt(0) || parsedRate.gt(100)) {
      return { ok: false, errorKey: 'err_invalid_percentage' };
    }
    effectiveRate = parsedRate;
  }

  const rateFraction = effectiveRate.div(100);

  let originalPrice: Decimal;
  let vatAmount: Decimal;
  let finalPrice: Decimal;

  if (params.supplyType === 'exempt' || params.supplyType === 'zero_rated' || rateFraction.eq(0)) {
    originalPrice = roundMoney(amount);
    vatAmount = new Decimal(0);
    finalPrice = roundMoney(amount);
  } else if (params.mode === 'add_vat') {
    originalPrice = roundMoney(amount);
    vatAmount = roundMoney(amount.mul(rateFraction));
    finalPrice = roundMoney(originalPrice.plus(vatAmount));
  } else {
    // Extract VAT from inclusive amount: Net = Gross / (1 + r), VAT = Gross - Net
    finalPrice = roundMoney(amount);
    originalPrice = roundMoney(amount.div(new Decimal(1).plus(rateFraction)));
    vatAmount = roundMoney(finalPrice.minus(originalPrice));
  }

  return {
    ok: true,
    data: {
      supplyType: params.supplyType,
      mode: params.mode,
      effectiveRatePercent: effectiveRate.toFixed(2),
      originalPrice: originalPrice.toFixed(2),
      vatAmount: vatAmount.toFixed(2),
      finalPrice: finalPrice.toFixed(2),
    },
  };
}

// ==========================================
// MODULE 2: PROFIT & MARGIN CALCULATOR
// ==========================================
export interface ProfitCalculationResult {
  quantity: number;
  totalPurchaseCost: string;
  totalExpenses: string;
  totalSellingRevenue: string;
  grossProfit: string;
  netProfit: string;
  profitMarginPercent: string;
  grossMarginPercent: string;
  markupPercent: string;
  profitPerItem: string;
  isLoss: boolean;
}

export function calculateProfit(params: {
  purchasePriceStr: string;
  sellingPriceStr: string;
  expensesStr: string;
  quantityStr: string;
}): ValidationResult<ProfitCalculationResult> {
  const purchase = parseDecimal(params.purchasePriceStr);
  const selling = parseDecimal(params.sellingPriceStr);
  const expenses = params.expensesStr.trim() === '' ? new Decimal(0) : parseDecimal(params.expensesStr);
  const qtyRaw = params.quantityStr.trim() === '' ? new Decimal(1) : parseDecimal(params.quantityStr);

  if (!purchase) return { ok: false, errorKey: 'err_required_purchase' };
  if (!selling) return { ok: false, errorKey: 'err_required_selling' };
  if (!expenses) return { ok: false, errorKey: 'err_invalid_expenses' };
  if (!qtyRaw) return { ok: false, errorKey: 'err_invalid_quantity' };

  if (purchase.lt(0) || selling.lt(0) || expenses.lt(0)) {
    return { ok: false, errorKey: 'err_no_negative' };
  }
  if (selling.eq(0)) {
    return { ok: false, errorKey: 'err_division_zero_selling' };
  }
  if (!qtyRaw.isInteger() || qtyRaw.lte(0)) {
    return { ok: false, errorKey: 'err_invalid_quantity' };
  }

  const quantity = qtyRaw.toNumber();
  const totalPurchaseCost = roundMoney(purchase.mul(qtyRaw));
  const totalExpenses = roundMoney(expenses);
  const totalSellingRevenue = roundMoney(selling.mul(qtyRaw));
  const grossProfit = roundMoney(totalSellingRevenue.minus(totalPurchaseCost));
  const netProfit = roundMoney(grossProfit.minus(totalExpenses));
  const profitPerItem = roundMoney(netProfit.div(qtyRaw));

  const profitMarginPercent = netProfit.div(totalSellingRevenue).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const grossMarginPercent = grossProfit.div(totalSellingRevenue).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

  let markupPercent = new Decimal(0);
  if (totalPurchaseCost.gt(0)) {
    markupPercent = grossProfit.div(totalPurchaseCost).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  }

  return {
    ok: true,
    data: {
      quantity,
      totalPurchaseCost: totalPurchaseCost.toFixed(2),
      totalExpenses: totalExpenses.toFixed(2),
      totalSellingRevenue: totalSellingRevenue.toFixed(2),
      grossProfit: grossProfit.toFixed(2),
      netProfit: netProfit.toFixed(2),
      profitMarginPercent: profitMarginPercent.toFixed(2),
      grossMarginPercent: grossMarginPercent.toFixed(2),
      markupPercent: markupPercent.toFixed(2),
      profitPerItem: profitPerItem.toFixed(2),
      isLoss: netProfit.isNegative(),
    },
  };
}

// ==========================================
// MODULE 3: MARK-UP CALCULATOR
// ==========================================
export interface MarkupForwardResult {
  mode: 'forward';
  buyingPrice: string;
  markupPercent: string;
  markupAmountPerUnit: string;
  recommendedSellingPrice: string;
  expectedProfitPerUnit: string;
  equivalentMarginPercent: string;
  quantity: number;
  totalProfit: string;
  totalRevenue: string;
}

export interface MarkupReverseResult {
  mode: 'reverse';
  buyingPrice: string;
  sellingPrice: string;
  actualMarkupPercent: string;
  markupAmountPerUnit: string;
  profitPerUnit: string;
  profitMarginPercent: string;
  quantity: number;
  totalProfit: string;
}

export function calculateMarkupForward(params: {
  buyingPriceStr: string;
  markupPercentStr: string;
  quantityStr?: string;
}): ValidationResult<MarkupForwardResult> {
  const buying = parseDecimal(params.buyingPriceStr);
  const markupPct = parseDecimal(params.markupPercentStr);
  const qtyRaw = !params.quantityStr || params.quantityStr.trim() === '' ? new Decimal(1) : parseDecimal(params.quantityStr);

  if (!buying) return { ok: false, errorKey: 'err_required_purchase' };
  if (!markupPct) return { ok: false, errorKey: 'err_invalid_percentage' };
  if (!qtyRaw || !qtyRaw.isInteger() || qtyRaw.lte(0)) return { ok: false, errorKey: 'err_invalid_quantity' };

  if (buying.lte(0)) return { ok: false, errorKey: 'err_positive_amount' };
  if (markupPct.lt(0) || markupPct.gt(10000)) return { ok: false, errorKey: 'err_invalid_percentage' };

  const markupAmount = roundMoney(buying.mul(markupPct.div(100)));
  const recommendedSelling = roundMoney(buying.plus(markupAmount));
  const expectedProfit = roundMoney(recommendedSelling.minus(buying));
  const equivalentMargin = recommendedSelling.gt(0)
    ? expectedProfit.div(recommendedSelling).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    : new Decimal(0);

  const totalProfit = roundMoney(expectedProfit.mul(qtyRaw));
  const totalRevenue = roundMoney(recommendedSelling.mul(qtyRaw));

  return {
    ok: true,
    data: {
      mode: 'forward',
      buyingPrice: roundMoney(buying).toFixed(2),
      markupPercent: markupPct.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2),
      markupAmountPerUnit: markupAmount.toFixed(2),
      recommendedSellingPrice: recommendedSelling.toFixed(2),
      expectedProfitPerUnit: expectedProfit.toFixed(2),
      equivalentMarginPercent: equivalentMargin.toFixed(2),
      quantity: qtyRaw.toNumber(),
      totalProfit: totalProfit.toFixed(2),
      totalRevenue: totalRevenue.toFixed(2),
    },
  };
}

export function calculateMarkupReverse(params: {
  buyingPriceStr: string;
  sellingPriceStr: string;
  quantityStr?: string;
}): ValidationResult<MarkupReverseResult> {
  const buying = parseDecimal(params.buyingPriceStr);
  const selling = parseDecimal(params.sellingPriceStr);
  const qtyRaw = !params.quantityStr || params.quantityStr.trim() === '' ? new Decimal(1) : parseDecimal(params.quantityStr);

  if (!buying) return { ok: false, errorKey: 'err_required_purchase' };
  if (!selling) return { ok: false, errorKey: 'err_required_selling' };
  if (!qtyRaw || !qtyRaw.isInteger() || qtyRaw.lte(0)) return { ok: false, errorKey: 'err_invalid_quantity' };

  if (buying.lte(0)) return { ok: false, errorKey: 'err_division_zero_purchase' };
  if (selling.lt(0)) return { ok: false, errorKey: 'err_no_negative' };

  const markupAmount = roundMoney(selling.minus(buying));
  const actualMarkupPercent = markupAmount.div(buying).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  const profitMarginPercent = selling.gt(0)
    ? markupAmount.div(selling).mul(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
    : new Decimal(0);
  const totalProfit = roundMoney(markupAmount.mul(qtyRaw));

  return {
    ok: true,
    data: {
      mode: 'reverse',
      buyingPrice: roundMoney(buying).toFixed(2),
      sellingPrice: roundMoney(selling).toFixed(2),
      actualMarkupPercent: actualMarkupPercent.toFixed(2),
      markupAmountPerUnit: markupAmount.toFixed(2),
      profitPerUnit: markupAmount.toFixed(2),
      profitMarginPercent: profitMarginPercent.toFixed(2),
      quantity: qtyRaw.toNumber(),
      totalProfit: totalProfit.toFixed(2),
    },
  };
}

// ==========================================
// MODULE 4: M-PESA FEE ESTIMATOR
// ==========================================
export interface MpesaCalculationResult {
  category: MpesaCategory;
  amount: string;
  fee: string;
  totalDeducted: string; // amount + fee (total paid from M-Pesa wallet)
  amountReceived: string; // amount received by recipient / cash in hand
  remainingIfWalletAmount: string; // if user only had `amount`, what remains after fee
  tierMin: number;
  tierMax: number;
  tariffVersion: string;
}

export function calculateMpesaFee(params: {
  amountStr: string;
  category: MpesaCategory;
  tariff: MpesaTariffConfig;
}): ValidationResult<MpesaCalculationResult> {
  const amount = parseDecimal(params.amountStr);
  if (!amount) {
    return { ok: false, errorKey: 'err_required_amount' };
  }
  if (amount.lte(0)) {
    return { ok: false, errorKey: 'err_positive_amount' };
  }

  const tiers = params.tariff.categories[params.category];
  if (!tiers || tiers.length === 0) {
    return { ok: false, errorKey: 'err_mpesa_unavailable' };
  }

  const minAllowed = tiers[0].min;
  const maxAllowed = tiers[tiers.length - 1].max;

  if (amount.lt(minAllowed)) {
    return {
      ok: false,
      errorKey: 'err_mpesa_min',
      errorParams: { min: minAllowed },
    };
  }
  if (amount.gt(maxAllowed)) {
    return {
      ok: false,
      errorKey: 'err_mpesa_max',
      errorParams: { max: maxAllowed.toLocaleString('en-US') },
    };
  }

  // Safaricom tariff bands use integer KES boundaries; match tier where amount falls within [min, max]
  const roundedForBand = amount.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toNumber();
  const matchedTier =
    tiers.find((t) => roundedForBand >= t.min && roundedForBand <= t.max) ||
    tiers.find((t) => amount.gte(t.min) && amount.lte(t.max));

  if (!matchedTier) {
    return {
      ok: false,
      errorKey: 'err_mpesa_range',
      errorParams: { min: minAllowed, max: maxAllowed.toLocaleString('en-US') },
    };
  }

  const fee = new Decimal(matchedTier.fee);
  const roundedAmount = roundMoney(amount);
  const totalDeducted = roundMoney(roundedAmount.plus(fee));
  const remainingIfWallet = roundMoney(roundedAmount.minus(fee));

  return {
    ok: true,
    data: {
      category: params.category,
      amount: roundedAmount.toFixed(2),
      fee: fee.toFixed(2),
      totalDeducted: totalDeducted.toFixed(2),
      amountReceived: roundedAmount.toFixed(2),
      remainingIfWalletAmount: remainingIfWallet.gt(0) ? remainingIfWallet.toFixed(2) : '0.00',
      tierMin: matchedTier.min,
      tierMax: matchedTier.max,
      tariffVersion: params.tariff.version,
    },
  };
}

// ==========================================
// MODULE 5: CHANGE CALCULATOR
// ==========================================
export interface DenominationCount {
  value: number;
  count: number;
}

export interface ChangeCalculationResult {
  totalPurchase: string;
  amountReceived: string;
  changeToReturn: string;
  denominations: DenominationCount[];
}

export function calculateChange(params: {
  totalPurchaseStr: string;
  amountReceivedStr: string;
}): ValidationResult<ChangeCalculationResult> {
  const total = parseDecimal(params.totalPurchaseStr);
  const received = parseDecimal(params.amountReceivedStr);

  if (!total) return { ok: false, errorKey: 'err_required_total' };
  if (!received) return { ok: false, errorKey: 'err_required_received' };

  if (total.lt(0) || received.lt(0)) {
    return { ok: false, errorKey: 'err_no_negative' };
  }

  const totalRounded = roundMoney(total);
  const receivedRounded = roundMoney(received);

  if (receivedRounded.lt(totalRounded)) {
    const shortfall = roundMoney(totalRounded.minus(receivedRounded));
    return {
      ok: false,
      errorKey: 'err_insufficient_cash',
      errorParams: { shortfall: shortfall.toFixed(2) },
    };
  }

  const change = roundMoney(receivedRounded.minus(totalRounded));

  // Kenyan shilling banknotes & coins breakdown (1000, 500, 200, 100, 50, 20, 10, 5, 1)
  const kenyanDenoms = [1000, 500, 200, 100, 50, 20, 10, 5, 1];
  let remainingWhole = change.floor().toNumber();
  const denominations: DenominationCount[] = [];
  for (const val of kenyanDenoms) {
    if (remainingWhole >= val) {
      const count = Math.floor(remainingWhole / val);
      denominations.push({ value: val, count });
      remainingWhole -= count * val;
    }
  }

  return {
    ok: true,
    data: {
      totalPurchase: totalRounded.toFixed(2),
      amountReceived: receivedRounded.toFixed(2),
      changeToReturn: change.toFixed(2),
      denominations,
    },
  };
}

// ==========================================
// CSV EXPORT HELPER
// ==========================================
function escapeCsv(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function generateHistoryCsv(records: HistoryRecord[]): string {
  const headers = [
    'Date & Time',
    'Type',
    'Title',
    'Description',
    'Amount Entered (KES)',
    'Result (KES)',
    'Summary',
    'Recorded Sale',
    'Sale Revenue (KES)',
    'Sale Profit (KES)',
  ];
  const rows = records.map((r) => [
    escapeCsv(new Date(r.timestamp).toLocaleString()),
    escapeCsv(r.type.toUpperCase()),
    escapeCsv(r.title),
    escapeCsv(r.description || ''),
    escapeCsv(r.amountEntered),
    escapeCsv(r.resultAmount),
    escapeCsv(r.summaryText),
    escapeCsv(r.isRecordedSale ? 'Yes' : 'No'),
    escapeCsv(r.saleRevenue || ''),
    escapeCsv(r.saleProfit || ''),
  ]);
  return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
}
