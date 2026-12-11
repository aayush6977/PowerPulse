import React, { useEffect, useState } from 'react';
import { Calculator, CheckCircle2, Info } from 'lucide-react';
import { estimateBill, tariffSettingsSchema } from '@powerpulse/shared';
import { api, ApiClientError } from '../lib/api';

const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR — Indian Rupee (₹)' },
  { code: 'NPR', label: 'NPR — Nepalese Rupee (रू)' },
  { code: 'USD', label: 'USD — US Dollar ($)' },
  { code: 'EUR', label: 'EUR — Euro (€)' },
  { code: 'GBP', label: 'GBP — British Pound (£)' },
  { code: 'CAD', label: 'CAD — Canadian Dollar' },
  { code: 'AUD', label: 'AUD — Australian Dollar' },
  { code: 'JPY', label: 'JPY — Japanese Yen (¥)' },
];

const KNOWN_CODES = new Set(CURRENCY_OPTIONS.map((c) => c.code));

export function TariffSettingsPage() {
  const [currency, setCurrency] = useState('USD');
  const [useCustomCurrency, setUseCustomCurrency] = useState(false);
  const [pricePerKwh, setPricePerKwh] = useState('');
  const [fixedCharge, setFixedCharge] = useState('0');
  const [isConfigured, setIsConfigured] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.tariff.get();
        if (!active) return;
        const loadedCurrency = res.tariff.currency || 'USD';
        setCurrency(loadedCurrency);
        setUseCustomCurrency(!KNOWN_CODES.has(loadedCurrency));
        setPricePerKwh(res.tariff.isConfigured ? String(res.tariff.pricePerKwh) : '');
        setFixedCharge(String(res.tariff.fixedCharge));
        setIsConfigured(res.tariff.isConfigured);
        setUpdatedAt(res.tariff.updatedAt);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : 'Unable to load tariff settings.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleCurrencySelect = (value: string) => {
    if (value === 'CUSTOM') {
      setUseCustomCurrency(true);
      if (KNOWN_CODES.has(currency)) {
        setCurrency('');
      }
    } else {
      setUseCustomCurrency(false);
      setCurrency(value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const parsed = tariffSettingsSchema.safeParse({
      currency,
      pricePerKwh,
      fixedCharge: fixedCharge === '' ? 0 : fixedCharge,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid tariff settings.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.tariff.update(parsed.data);
      setCurrency(res.tariff.currency);
      setUseCustomCurrency(!KNOWN_CODES.has(res.tariff.currency));
      setPricePerKwh(String(res.tariff.pricePerKwh));
      setFixedCharge(String(res.tariff.fixedCharge));
      setIsConfigured(res.tariff.isConfigured);
      setUpdatedAt(res.tariff.updatedAt);
      setSuccess('Tariff settings saved. All bill estimates now use these rates.');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to save tariff settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  const activeCurrencyCode = currency.trim().toUpperCase() || 'USD';
  const previewRate = Number(pricePerKwh);
  const previewFixed = Number(fixedCharge || '0');
  const validPreview =
    Number.isFinite(previewRate) &&
    previewRate > 0 &&
    Number.isFinite(previewFixed) &&
    previewFixed >= 0 &&
    /^[A-Z]{3}$/.test(activeCurrencyCode);

  const sample250 = validPreview
    ? estimateBill(250, {
        currency: activeCurrencyCode,
        pricePerKwh: previewRate,
        fixedCharge: previewFixed,
        isConfigured: true,
        updatedAt: null,
      })
    : null;

  const sample500 = validPreview
    ? estimateBill(500, {
        currency: activeCurrencyCode,
        pricePerKwh: previewRate,
        fixedCharge: previewFixed,
        isConfigured: true,
        updatedAt: null,
      })
    : null;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-ivory-100 border border-white px-3 py-1 text-[11px] font-semibold text-sage-800 shadow-sm mb-2">
          <span className="tactile-pin" />
          Billing Parameters
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-sage-950 tracking-tight">
          Tariff Settings
        </h1>
        <p className="text-sm text-sage-700 mt-0.5">
          Enter your electricity currency, rate per kWh, and optional fixed charge. PowerPulse uses only your configured settings to calculate bill estimates.
        </p>
      </div>

      <div className="rounded-2xl bento-card-sage p-4 text-xs text-sage-800 flex items-start gap-2.5">
        <Info className="h-4 w-4 text-sage-600 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          All bill figures shown in PowerPulse are <strong>estimates</strong> derived from your tariff inputs and recorded meter intervals. They are not official utility bills and do not include utility-specific taxes, tiered slabs, or time-of-use rules unless factored into your rate.
        </p>
      </div>

      {success && (
        <div
          role="status"
          className="rounded-2xl border border-sage-300 bg-ivory-50 p-4 text-sm text-sage-900 flex items-center gap-2 shadow-bento"
        >
          <CheckCircle2 className="h-4 w-4 text-sage-600 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bento-card rounded-3xl p-6">
          {loading ? (
            <p className="text-sm text-sage-600">Loading tariff settings...</p>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <div>
                <label
                  htmlFor="tariff-currency-select"
                  className="block text-sm font-semibold text-sage-800 mb-1.5"
                >
                  Currency
                </label>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <select
                    id="tariff-currency-select"
                    value={useCustomCurrency ? 'CUSTOM' : currency}
                    onChange={(e) => handleCurrencySelect(e.target.value)}
                    className="w-full sm:w-72 rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2.5 text-sm text-sage-950 focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
                  >
                    {CURRENCY_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.label}
                      </option>
                    ))}
                    <option value="CUSTOM">Other (3-letter ISO code)</option>
                  </select>

                  {useCustomCurrency && (
                    <input
                      id="tariff-currency-custom"
                      aria-label="Custom 3-letter currency ISO code"
                      type="text"
                      maxLength={3}
                      required
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                      placeholder="e.g. LKR"
                      className="w-full sm:w-32 rounded-xl border border-sage-200 bg-ivory-50 px-3.5 py-2.5 font-mono text-sm uppercase text-sage-950 focus:bg-white focus:border-sage-500 focus:outline-none focus:ring-2 focus:ring-sage-500/20"
                    />
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="tariff-price"
                  className="block text-sm font-semibold text-sage-800 mb-1.5"
                >
                  Price per kWh ({activeCurrencyCode})
                </label>
                <div className="flex w-full sm:w-72 rounded-xl border border-sage-200 bg-ivory-50 overflow-hidden focus-within:bg-white focus-within:border-sage-500 focus-within:ring-2 focus-within:ring-sage-500/20">
                  <span className="inline-flex items-center bg-ivory-200/70 px-3.5 font-mono text-xs font-bold text-sage-800 border-r border-sage-200 select-none">
                    {activeCurrencyCode}
                  </span>
                  <input
                    id="tariff-price"
                    type="number"
                    step="any"
                    min="0.0001"
                    required
                    placeholder="0.00"
                    value={pricePerKwh}
                    onChange={(e) => setPricePerKwh(e.target.value)}
                    className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-sage-950 tabular-nums focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-sage-600">
                  Enter your per-kWh unit rate in {activeCurrencyCode} from your latest utility statement.
                </p>
              </div>

              <div>
                <label
                  htmlFor="tariff-fixed"
                  className="block text-sm font-semibold text-sage-800 mb-1.5"
                >
                  Optional fixed charge per period ({activeCurrencyCode})
                </label>
                <div className="flex w-full sm:w-72 rounded-xl border border-sage-200 bg-ivory-50 overflow-hidden focus-within:bg-white focus-within:border-sage-500 focus-within:ring-2 focus-within:ring-sage-500/20">
                  <span className="inline-flex items-center bg-ivory-200/70 px-3.5 font-mono text-xs font-bold text-sage-800 border-r border-sage-200 select-none">
                    {activeCurrencyCode}
                  </span>
                  <input
                    id="tariff-fixed"
                    type="number"
                    step="any"
                    min="0"
                    placeholder="0.00"
                    value={fixedCharge}
                    onChange={(e) => setFixedCharge(e.target.value)}
                    className="w-full bg-transparent px-3.5 py-2.5 font-mono text-sm text-sage-950 tabular-nums focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-sage-600">
                  Added once in {activeCurrencyCode} to the selected period&apos;s estimated bill (set to 0 if not applicable).
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-sage-200/70">
                <span className="text-xs text-sage-600">
                  {isConfigured && updatedAt
                    ? `Last updated ${new Date(updatedAt).toLocaleDateString()}`
                    : 'Not configured yet'}
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-sage-950 px-6 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-900"
                >
                  {saving ? 'Saving...' : 'Save Tariff Settings'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Sculpted Sage Formula Card */}
        <aside className="lg:col-span-5 sage-showcase-panel text-ivory-50 rounded-3xl p-6 shadow-bento border border-sage-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-white/10 border border-white/15 text-terracotta-300 flex items-center justify-center">
              <Calculator className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-ivory-50">
                Bill Estimation Formula
              </h2>
              <p className="text-[11px] text-sage-300">
                Live preview updates as you type
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 font-mono text-xs text-terracotta-200 leading-relaxed">
            Estimated Bill = (Period kWh &times; Price/kWh) + Fixed Charge
          </div>

          {sample250 && sample500 ? (
            <div className="space-y-3">
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-sage-200 font-medium">Sample: 250 kWh period</span>
                  <span className="font-mono font-bold text-terracotta-200 tabular-nums">
                    {sample250.currency} {sample250.estimatedTotal.toFixed(2)} (Estimate)
                  </span>
                </div>
                <p className="font-mono text-[11px] text-sage-300 tabular-nums">
                  {sample250.formulaText}
                </p>
              </div>

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-sage-200 font-medium">Sample: 500 kWh period</span>
                  <span className="font-mono font-bold text-terracotta-200 tabular-nums">
                    {sample500.currency} {sample500.estimatedTotal.toFixed(2)} (Estimate)
                  </span>
                </div>
                <p className="font-mono text-[11px] text-sage-300 tabular-nums">
                  {sample500.formulaText}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-sage-300 leading-relaxed">
              Enter a positive <strong className="text-ivory-50">Price per kWh</strong> in {activeCurrencyCode} to preview sample bill calculations.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
