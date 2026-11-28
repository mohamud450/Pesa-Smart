import React, { useState } from 'react';
import {
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HelpCircle,
  MessageCircle,
  PlusCircle,
  Share2,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWA';
import { CurrencyDisplay, Language } from '../types';
import { translate } from '../i18n/translations';
import {
  buildWhatsappShareHref,
  copyTextToClipboard,
  nativeShareOrFallback,
} from '../utils/share';

interface AmountInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  inputMode?: 'decimal' | 'numeric' | 'text';
}

export const AmountInput: React.FC<AmountInputProps> = ({
  id,
  label,
  value,
  onChange,
  prefix,
  suffix,
  placeholder = '0.00',
  hint,
  error,
  inputMode = 'decimal',
}) => {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-[#1D3B2B] dark:text-[#CFE5D8]"
      >
        {label}
      </label>
      <div
        className={`flex items-center min-h-[52px] rounded-xl border bg-white dark:bg-[#0A1A12] transition-colors ${
          error
            ? 'border-[#B91C1C] dark:border-[#F87171]'
            : 'border-[#CFE0D6] dark:border-[#1E402F] focus-within:border-[#0F7A43] dark:focus-within:border-[#22C55E]'
        }`}
      >
        {prefix && (
          <span className="pl-3.5 pr-1 text-sm font-semibold text-[#4B6356] dark:text-[#8FB09E] select-none shrink-0">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent px-3 py-3 text-lg font-semibold font-numeric text-[#0D261A] dark:text-[#EFF7F2] placeholder:text-[#98B0A2] dark:placeholder:text-[#456856] focus:outline-none"
        />
        {suffix && (
          <span className="pr-3.5 text-sm font-semibold text-[#4B6356] dark:text-[#8FB09E] select-none shrink-0">
            {suffix}
          </span>
        )}
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear input"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#6A8374] hover:text-[#0D261A] dark:text-[#7CA08D] dark:hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
      {hint && !error && (
        <p className="text-xs text-[#4B6356] dark:text-[#8FB09E]">{hint}</p>
      )}
      {error && (
        <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

interface ResultActionBarProps {
  lang: Language;
  shareText: string;
  shareTitle: string;
  onSaveHistory: () => void;
  onRecordSale?: () => void;
  savedFlag: boolean;
  recordedSaleFlag?: boolean;
  disabled?: boolean;
}

export const ResultActionBar: React.FC<ResultActionBarProps> = ({
  lang,
  shareText,
  shareTitle,
  onSaveHistory,
  onRecordSale,
  savedFlag,
  recordedSaleFlag,
  disabled,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareText);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    const usedNative = await nativeShareOrFallback(shareTitle, shareText);
    if (!usedNative) {
      await handleCopy();
    }
  };

  return (
    <div className="space-y-2.5 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={onSaveHistory}
          className="min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-40 bg-[#0F7A43] hover:bg-[#084C29] text-white dark:bg-[#16A34A] dark:hover:bg-[#15803D]"
        >
          {savedFlag ? <Check className="w-4 h-4" /> : <BookmarkCheck className="w-4 h-4" />}
          <span>{savedFlag ? translate(lang, 'savedToHistory') : translate(lang, 'calculateAndSave')}</span>
        </button>

        {onRecordSale && (
          <button
            type="button"
            disabled={disabled}
            onClick={onRecordSale}
            className="min-h-[48px] px-4 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-40 border border-[#0F7A43] text-[#084C29] bg-[#E8F5EE] hover:bg-[#D5ECE0] dark:border-[#22C55E] dark:text-[#86EFAC] dark:bg-[#102E1F] dark:hover:bg-[#163D2A]"
          >
            {recordedSaleFlag ? <Check className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            <span>
              {recordedSaleFlag
                ? translate(lang, 'recordedAsSale')
                : translate(lang, 'recordAsSale')}
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={handleCopy}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8] hover:bg-[#F1F7F4] dark:hover:bg-[#13291E] flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#0F7A43]" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? translate(lang, 'copied') : translate(lang, 'copyResult')}</span>
        </button>

        <a
          href={disabled ? undefined : buildWhatsappShareHref(shareText)}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={disabled}
          className={`min-h-[44px] px-3 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8] hover:bg-[#F1F7F4] dark:hover:bg-[#13291E] flex items-center justify-center gap-1.5 whitespace-nowrap ${
            disabled ? 'pointer-events-none opacity-40' : ''
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5 text-[#0F7A43] dark:text-[#4ADE80]" />
          <span>{translate(lang, 'shareWhatsapp')}</span>
        </a>

        <button
          type="button"
          disabled={disabled}
          onClick={handleNativeShare}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0A1A12] text-xs font-medium text-[#1D3B2B] dark:text-[#CFE5D8] hover:bg-[#F1F7F4] dark:hover:bg-[#13291E] flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-40"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>{translate(lang, 'shareResult')}</span>
        </button>
      </div>
    </div>
  );
};

interface ExplanationCardProps {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export const ExplanationCard: React.FC<ExplanationCardProps> = ({
  title,
  children,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-[#DDE8E1] dark:border-[#1B3B2B] bg-[#F2F8F4] dark:bg-[#0B1D14]">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full min-h-[44px] px-4 py-3 flex items-center justify-between text-left text-sm font-semibold text-[#1D3B2B] dark:text-[#CFE5D8]"
      >
        <span className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-[#0F7A43] dark:text-[#4ADE80] shrink-0" />
          <span>{title}</span>
        </span>
        {open ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 text-xs leading-relaxed text-[#385243] dark:text-[#A4C1B1] border-t border-[#DDE8E1] dark:border-[#1B3B2B]">
          {children}
        </div>
      )}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ lang: Language; compact?: boolean }> = ({
  lang,
  compact = false,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0F7A43] hover:bg-[#084C29] text-white text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
          compact ? '' : 'w-full min-h-[44px]'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{translate(lang, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`min-h-[40px] px-3 py-1.5 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] bg-white dark:bg-[#0E2218] text-[#084C29] dark:text-[#86EFAC] text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
            compact ? '' : 'w-full min-h-[44px]'
          }`}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{translate(lang, 'installOnIos')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0E2218] p-6 border border-[#DDE8E1] dark:border-[#1B3B2B]">
              <h3 className="text-lg font-bold text-[#0D261A] dark:text-[#EFF7F2]">
                {translate(lang, 'iosGuideTitle')}
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[#385243] dark:text-[#A4C1B1] list-decimal list-inside">
                <li>{translate(lang, 'iosGuideStep1')}</li>
                <li>{translate(lang, 'iosGuideStep2')}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl bg-[#0F7A43] text-white font-semibold text-sm"
              >
                {translate(lang, 'close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC<{ lang: Language }> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="bg-[#FEF3C7] dark:bg-[#451A03] border-b border-[#F59E0B]/40 px-4 py-2 text-xs font-medium text-[#92400E] dark:text-[#FDE68A] flex items-center justify-center gap-2">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{translate(lang, 'offlineBanner')}</span>
    </div>
  );
};

export interface MetricRowProps {
  label: string;
  value: string;
  highlight?: boolean;
  subdued?: boolean;
}

export const MetricRow: React.FC<MetricRowProps> = ({
  label,
  value,
  highlight,
  subdued,
}) => (
  <div className="flex items-center justify-between gap-4 py-2.5 border-b border-[#E7F0EA] dark:border-[#183325] last:border-b-0">
    <span
      className={`text-sm ${
        subdued
          ? 'text-[#5A7264] dark:text-[#84A693]'
          : 'font-medium text-[#1D3B2B] dark:text-[#CFE5D8]'
      }`}
    >
      {label}
    </span>
    <span
      className={`font-numeric text-right shrink-0 ${
        highlight
          ? 'text-lg font-bold text-[#084C29] dark:text-[#4ADE80]'
          : 'text-sm font-semibold text-[#0D261A] dark:text-[#EFF7F2]'
      }`}
    >
      {value}
    </span>
  </div>
);

export function getCurrencyLabel(currency: CurrencyDisplay): string {
  return currency;
}
