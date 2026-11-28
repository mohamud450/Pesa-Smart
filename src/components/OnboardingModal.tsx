import React, { useState } from 'react';
import { Calculator, ShieldCheck, TrendingUp } from 'lucide-react';
import { translate } from '../i18n/translations';
import { Language } from '../types';

interface OnboardingModalProps {
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  lang,
  onChangeLang,
  onComplete,
}) => {
  const [step, setStep] = useState(0);

  const slides = [
    {
      icon: <Calculator className="w-8 h-8 text-[#0F7A43] dark:text-[#4ADE80]" />,
      title: translate(lang, 'onboardTitle1'),
      body: translate(lang, 'onboardBody1'),
    },
    {
      icon: <ShieldCheck className="w-8 h-8 text-[#0F7A43] dark:text-[#4ADE80]" />,
      title: translate(lang, 'onboardTitle2'),
      body: translate(lang, 'onboardBody2'),
    },
    {
      icon: <TrendingUp className="w-8 h-8 text-[#0F7A43] dark:text-[#4ADE80]" />,
      title: translate(lang, 'onboardTitle3'),
      body: translate(lang, 'onboardBody3'),
    },
  ];

  const current = slides[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E2218] border border-[#DDE8E1] dark:border-[#1B3B2B] p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#EDF5F0] dark:bg-[#091810]">
            {(['en', 'sw'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`min-h-[36px] px-3 rounded-md text-xs font-semibold ${
                  lang === code
                    ? 'bg-[#0F7A43] text-white'
                    : 'text-[#385243] dark:text-[#9AB8A8]'
                }`}
              >
                {code === 'en' ? 'English' : 'Kiswahili'}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold font-numeric text-[#4B6356] dark:text-[#8FB09E]">
            {step + 1} / {slides.length}
          </span>
        </div>

        <div className="py-4 text-center space-y-4">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-[#E8F5EE] dark:bg-[#133825] flex items-center justify-center">
            {current.icon}
          </div>
          <h2 className="text-xl font-bold text-[#0D261A] dark:text-[#EFF7F2] text-balance">
            {current.title}
          </h2>
          <p className="text-sm text-[#4B6356] dark:text-[#A4C1B1] leading-relaxed">
            {current.body}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {step < slides.length - 1 ? (
            <>
              <button
                type="button"
                onClick={onComplete}
                className="min-h-[48px] px-4 rounded-xl border border-[#CFE0D6] dark:border-[#1E402F] text-sm font-semibold text-[#385243] dark:text-[#A4C1B1]"
              >
                {translate(lang, 'getStarted')}
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="flex-1 min-h-[48px] rounded-xl bg-[#0F7A43] hover:bg-[#084C29] text-white text-sm font-semibold"
              >
                {translate(lang, 'next')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onComplete}
              className="w-full min-h-[48px] rounded-xl bg-[#0F7A43] hover:bg-[#084C29] text-white text-sm font-semibold"
            >
              {translate(lang, 'getStarted')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
