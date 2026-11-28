export type Language = 'en' | 'sw';

export type CurrencyDisplay = 'KES' | 'KSh' | 'KSH';

export type ScreenId =
  | 'home'
  | 'vat'
  | 'profit'
  | 'markup'
  | 'mpesa'
  | 'change'
  | 'history'
  | 'dashboard'
  | 'settings';

export type CalculationType =
  | 'vat'
  | 'profit'
  | 'markup'
  | 'mpesa'
  | 'change'
  | 'manual_sale';

export type VatSupplyType = 'standard' | 'zero_rated' | 'exempt';

export type VatMode = 'add_vat' | 'extract_vat';

export type MpesaCategory =
  | 'send_registered'
  | 'send_unregistered'
  | 'withdraw_agent'
  | 'withdraw_atm'
  | 'deposit_agent'
  | 'buy_goods';

export interface MpesaTariffTier {
  min: number;
  max: number;
  fee: number;
}

export interface MpesaTariffConfig {
  version: string;
  effectiveDate: string;
  lastUpdated: string;
  isCustom: boolean;
  categories: Record<MpesaCategory, MpesaTariffTier[]>;
}

export interface HistoryRecord {
  id: string;
  timestamp: string; // ISO string
  type: CalculationType;
  title: string;
  description: string;
  amountEntered: string;
  resultAmount: string;
  summaryText: string;
  isRecordedSale: boolean;
  saleRevenue?: string;
  saleProfit?: string;
}

export interface AppSettings {
  language: Language;
  businessName: string;
  currencyDisplay: CurrencyDisplay;
  darkMode: boolean;
  vatRate: string; // e.g. '16'
  vatEffectiveDate: string;
  hasSeenOnboarding: boolean;
}
