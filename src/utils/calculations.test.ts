import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_MPESA_TARIFF } from '../data/mpesaTariffs.ts';
import {
  calculateChange,
  calculateMarkupForward,
  calculateMarkupReverse,
  calculateMpesaFee,
  calculateProfit,
  calculateVat,
  formatMoney,
} from './calculations.ts';

test('VAT: Add 16% VAT to KES 1,000.00', () => {
  const res = calculateVat({
    amountStr: '1000',
    mode: 'add_vat',
    supplyType: 'standard',
    rateStr: '16',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.originalPrice, '1000.00');
    assert.equal(res.data.vatAmount, '160.00');
    assert.equal(res.data.finalPrice, '1160.00');
  }
});

test('VAT: Extract 16% VAT from KES 1,160.00', () => {
  const res = calculateVat({
    amountStr: '1160',
    mode: 'extract_vat',
    supplyType: 'standard',
    rateStr: '16',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.originalPrice, '1000.00');
    assert.equal(res.data.vatAmount, '160.00');
    assert.equal(res.data.finalPrice, '1160.00');
  }
});

test('VAT: Zero-rated and Exempt do not apply standard 16% VAT', () => {
  const zero = calculateVat({
    amountStr: '2500',
    mode: 'add_vat',
    supplyType: 'zero_rated',
    rateStr: '16',
  });
  assert.equal(zero.ok, true);
  if (zero.ok) {
    assert.equal(zero.data.vatAmount, '0.00');
    assert.equal(zero.data.finalPrice, '2500.00');
  }

  const exempt = calculateVat({
    amountStr: '2500',
    mode: 'extract_vat',
    supplyType: 'exempt',
    rateStr: '16',
  });
  assert.equal(exempt.ok, true);
  if (exempt.ok) {
    assert.equal(exempt.data.vatAmount, '0.00');
    assert.equal(exempt.data.originalPrice, '2500.00');
  }
});

test('Profit & Margin: Distinguishes margin vs markup and deducts expenses', () => {
  // Buy 100, sell 125, qty 10, expenses 50 => Revenue 1250, Purchase 1000, Gross 250, Net 200
  const res = calculateProfit({
    purchasePriceStr: '100',
    sellingPriceStr: '125',
    expensesStr: '50',
    quantityStr: '10',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.totalPurchaseCost, '1000.00');
    assert.equal(res.data.totalSellingRevenue, '1250.00');
    assert.equal(res.data.grossProfit, '250.00');
    assert.equal(res.data.netProfit, '200.00');
    assert.equal(res.data.profitPerItem, '20.00');
    assert.equal(res.data.profitMarginPercent, '16.00'); // 200 / 1250
    assert.equal(res.data.markupPercent, '25.00'); // 250 / 1000
  }
});

test('Profit: Prevents division by zero when selling price is 0', () => {
  const res = calculateProfit({
    purchasePriceStr: '100',
    sellingPriceStr: '0',
    expensesStr: '0',
    quantityStr: '1',
  });
  assert.equal(res.ok, false);
  if (!res.ok) {
    assert.equal(res.errorKey, 'err_division_zero_selling');
  }
});

test('Mark-up: Forward and Reverse calculations', () => {
  const fwd = calculateMarkupForward({
    buyingPriceStr: '200',
    markupPercentStr: '25',
    quantityStr: '4',
  });
  assert.equal(fwd.ok, true);
  if (fwd.ok) {
    assert.equal(fwd.data.markupAmountPerUnit, '50.00');
    assert.equal(fwd.data.recommendedSellingPrice, '250.00');
    assert.equal(fwd.data.equivalentMarginPercent, '20.00');
    assert.equal(fwd.data.totalProfit, '200.00');
  }

  const rev = calculateMarkupReverse({
    buyingPriceStr: '200',
    sellingPriceStr: '250',
    quantityStr: '1',
  });
  assert.equal(rev.ok, true);
  if (rev.ok) {
    assert.equal(rev.data.actualMarkupPercent, '25.00');
    assert.equal(rev.data.profitMarginPercent, '20.00');
  }
});

test('M-Pesa Fees: Verified Safaricom tariff lookup & boundary checks', () => {
  // Send KES 1,000 registered => fee KES 13
  const send1000 = calculateMpesaFee({
    amountStr: '1000',
    category: 'send_registered',
    tariff: DEFAULT_MPESA_TARIFF,
  });
  assert.equal(send1000.ok, true);
  if (send1000.ok) {
    assert.equal(send1000.data.fee, '13.00');
    assert.equal(send1000.data.totalDeducted, '1013.00');
  }

  // Send KES 80 registered => Free (KES 0)
  const send80 = calculateMpesaFee({
    amountStr: '80',
    category: 'send_registered',
    tariff: DEFAULT_MPESA_TARIFF,
  });
  assert.equal(send80.ok, true);
  if (send80.ok) {
    assert.equal(send80.data.fee, '0.00');
  }

  // Withdraw KES 2,000 at Agent => fee KES 29
  const withdraw2000 = calculateMpesaFee({
    amountStr: '2000',
    category: 'withdraw_agent',
    tariff: DEFAULT_MPESA_TARIFF,
  });
  assert.equal(withdraw2000.ok, true);
  if (withdraw2000.ok) {
    assert.equal(withdraw2000.data.fee, '29.00');
  }

  // ATM Withdrawal KES 100 => below min 200
  const atmTooLow = calculateMpesaFee({
    amountStr: '100',
    category: 'withdraw_atm',
    tariff: DEFAULT_MPESA_TARIFF,
  });
  assert.equal(atmTooLow.ok, false);
});

test('Change Calculator: Exact decimal change & denomination breakdown', () => {
  const res = calculateChange({
    totalPurchaseStr: '345.50',
    amountReceivedStr: '500',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.changeToReturn, '154.50');
    assert.deepEqual(res.data.denominations, [
      { value: 100, count: 1 },
      { value: 50, count: 1 },
      { value: 1, count: 4 },
    ]);
  }

  const short = calculateChange({
    totalPurchaseStr: '500',
    amountReceivedStr: '300',
  });
  assert.equal(short.ok, false);
  if (!short.ok) {
    assert.equal(short.errorKey, 'err_insufficient_cash');
  }
});

test('Currency Formatting: KES 1,500.00', () => {
  assert.equal(formatMoney('1500', 'KES'), 'KES 1,500.00');
});
