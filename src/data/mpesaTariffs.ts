import { MpesaTariffConfig } from '../types';

export const DEFAULT_MPESA_TARIFF: MpesaTariffConfig = {
  version: 'Safaricom 2025.1',
  effectiveDate: '2024-08-01',
  lastUpdated: '2026-11-28',
  isCustom: false,
  categories: {
    send_registered: [
      { min: 1, max: 49, fee: 0 },
      { min: 50, max: 100, fee: 0 },
      { min: 101, max: 500, fee: 7 },
      { min: 501, max: 1000, fee: 13 },
      { min: 1001, max: 1500, fee: 23 },
      { min: 1501, max: 2500, fee: 33 },
      { min: 2501, max: 3500, fee: 53 },
      { min: 3501, max: 5000, fee: 57 },
      { min: 5001, max: 7500, fee: 78 },
      { min: 7501, max: 10000, fee: 90 },
      { min: 10001, max: 15000, fee: 100 },
      { min: 15001, max: 20000, fee: 105 },
      { min: 20001, max: 35000, fee: 108 },
      { min: 35001, max: 50000, fee: 108 },
      { min: 50001, max: 250000, fee: 108 },
    ],
    send_unregistered: [
      { min: 101, max: 500, fee: 47 },
      { min: 501, max: 1000, fee: 51 },
      { min: 1001, max: 1500, fee: 61 },
      { min: 1501, max: 2500, fee: 76 },
      { min: 2501, max: 3500, fee: 115 },
      { min: 3501, max: 5000, fee: 139 },
      { min: 5001, max: 7500, fee: 171 },
      { min: 7501, max: 10000, fee: 211 },
      { min: 10001, max: 15000, fee: 273 },
      { min: 15001, max: 20000, fee: 296 },
      { min: 20001, max: 35000, fee: 318 },
    ],
    withdraw_agent: [
      { min: 50, max: 100, fee: 11 },
      { min: 101, max: 500, fee: 29 },
      { min: 501, max: 1000, fee: 29 },
      { min: 1001, max: 1500, fee: 29 },
      { min: 1501, max: 2500, fee: 29 },
      { min: 2501, max: 3500, fee: 52 },
      { min: 3501, max: 5000, fee: 69 },
      { min: 5001, max: 7500, fee: 87 },
      { min: 7501, max: 10000, fee: 115 },
      { min: 10001, max: 15000, fee: 167 },
      { min: 15001, max: 20000, fee: 185 },
      { min: 20001, max: 35000, fee: 197 },
      { min: 35001, max: 50000, fee: 278 },
      { min: 50001, max: 250000, fee: 309 },
    ],
    withdraw_atm: [
      { min: 200, max: 2500, fee: 35 },
      { min: 2501, max: 5000, fee: 69 },
      { min: 5001, max: 10000, fee: 115 },
      { min: 10001, max: 35000, fee: 203 },
    ],
    deposit_agent: [
      { min: 1, max: 250000, fee: 0 },
    ],
    buy_goods: [
      { min: 1, max: 250000, fee: 0 },
    ],
  },
};

export const MPESA_LIMITS = {
  maxAccountBalance: 500000,
  maxDailyLimit: 500000,
  maxSingleTransaction: 250000,
};
