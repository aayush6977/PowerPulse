import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Database,
  FileSpreadsheet,
  Gauge,
  Lock,
  Receipt,
  ShieldCheck,
  Upload,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: Gauge,
    title: 'Cumulative Meter Ledger',
    desc: 'Log cumulative kWh readings with date and optional notes. Automatically rejects invalid calendar dates, negative numbers, duplicate dates, and readings lower than prior entries.',
    accent: 'bento-card',
  },
  {
    icon: Upload,
    title: 'Validated CSV Batch Import',
    desc: 'Upload CSV files formatted as date,kwh,note. Every row is previewed and validated against your existing account timeline before import—invalid rows are never skipped silently.',
    accent: 'bento-card-sage',
  },
  {
    icon: Receipt,
    title: 'Transparent Bill Estimates',
    desc: 'Configure your own currency (INR, NPR, USD, EUR, GBP, or custom ISO code), per-kWh unit price, and optional fixed charge. Every estimate displays its exact calculation formula.',
    accent: 'bento-card',
  },
  {
    icon: AlertTriangle,
    title: 'Explainable Rule-Based Alerts',
    desc: 'No black-box AI claims. Compares each interval’s daily average against the prior 7 valid intervals and flags spikes only when usage is ≥30% higher and ≥1 kWh/day above baseline.',
    accent: 'bento-card-sage',
  },
  {
    icon: FileSpreadsheet,
    title: 'Insights & CSV Period Reports',
    desc: 'Generates deterministic insights backed strictly by actual reading evidence, summarizes period consumption and estimated costs, and exports safe period reports as CSV.',
    accent: 'bento-card',
  },
  {
    icon: Lock,
    title: 'Authenticated Per-User Security',
    desc: 'Passwords are hashed with bcryptjs, sessions use HttpOnly JWT cookies, inputs are validated with Zod on client and server, and every query enforces strict user ownership.',
    accent: 'bento-card-sage',
  },
];

const WORKFLOW = [
  {
    step: '01',
    title: 'Record or Import Readings',
    detail: 'Enter cumulative kWh meter values manually or import a validated CSV history.',
  },
  {
    step: '02',
    title: 'Compute Interval Usage',
    detail: 'PowerPulse calculates kWh used and average kWh/day between consecutive meter dates.',
  },
  {
    step: '03',
    title: 'Evaluate 7-Interval Baseline',
    detail: 'Once 8 intervals exist, each interval is checked against the mean of the 7 prior intervals.',
  },
  {
    step: '04',
    title: 'Estimate Bill & Export Report',
    detail: 'Apply your configured tariff rate and download period summaries & alerts as CSV.',
  },
];

const TECH_STACK = [
  { layer: 'Frontend', items: 'React 18, TypeScript, Vite, Tailwind CSS, Recharts' },
  { layer: 'Backend', items: 'Node.js, Express.js, TypeScript, Zod, Helmet, Rate Limit' },
  { layer: 'Database', items: 'MongoDB & Mongoose (Users, Readings, Tariffs, Alerts)' },
  { layer: 'Shared Domain', items: 'Typed DTOs, CSV Parser, Interval & Alert Rule Engine' },
];

export function HomePage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 px-4 sm:px-6 lg:px-8 pt-4">
        <div className="max-w-6xl mx-auto bento-card rounded-2xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 focus-visible:outline-none">
            <div className="h-9 w-9 rounded-xl sage-showcase-panel text-ivory-50 flex items-center justify-center shadow-sm">
              <Zap className="h-4 w-4 text-terracotta-300" />
            </div>
            <div>
              <span className="font-bold text-sage-950 tracking-tight text-base">
                PowerPulse
              </span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-sage-100 border border-sage-200 px-2 py-0.5 text-[10px] font-semibold text-sage-800">
                Energy Ledger
              </span>
            </div>
          </Link>

          <nav
            aria-label="Home Page Sections"
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-sage-700"
          >
            <a href="#overview" className="hover:text-sage-950 transition-colors">
              Overview
            </a>
            <a href="#features" className="hover:text-sage-950 transition-colors">
              Capabilities
            </a>
            <a href="#methodology" className="hover:text-sage-950 transition-colors">
              Formulas &amp; Rules
            </a>
            <a href="#architecture" className="hover:text-sage-950 transition-colors">
              Tech Stack
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {loading ? (
              <span className="text-xs text-sage-600 px-3">Checking session...</span>
            ) : user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-4 py-2 text-xs sm:text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 transition-colors"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-3.5 w-3.5 text-terracotta-300" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-sage-300 bg-ivory-50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-sage-900 shadow-pill hover:bg-white transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/login?mode=register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sage-950 px-4 py-2 text-xs sm:text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-3.5 w-3.5 text-terracotta-300" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
        {/* Hero / Project Overview Bento */}
        <section id="overview" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bento-card rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-ivory-50 border border-sage-200 px-3 py-1 text-[11px] font-semibold text-sage-800 mb-4">
                <span className="tactile-pin" />
                MERN Full-Stack Electricity Consumption Tracker
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-sage-950 tracking-tight leading-tight">
                Track meter readings, estimate bills, and explain unusual usage increases.
              </h1>
              <p className="mt-4 text-sm sm:text-base text-sage-700 leading-relaxed">
                <strong>PowerPulse</strong> helps households and small institutions understand how electricity consumption changes between meter checks, estimate upcoming bills from their own tariff settings, and catch abnormal daily usage spikes using clear, auditable rules.
              </p>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bento-card-sage p-3.5 text-xs text-sage-800 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-sage-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Honest Scope:</strong> Readings are entered manually or imported via CSV. PowerPulse does <strong>not</strong> claim to measure live electricity hardware, and all bill amounts are clearly labeled as user-configured estimates.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/dashboard' : '/login'}
                  className="inline-flex items-center gap-2 rounded-xl bg-sage-950 px-5 py-2.5 text-sm font-semibold text-ivory-50 shadow-pill hover:bg-sage-900 transition-colors"
                >
                  <span>{user ? 'Go to Dashboard' : 'Sign In / Create Account'}</span>
                  <ArrowRight className="h-4 w-4 text-terracotta-300" />
                </Link>
                <a
                  href="#methodology"
                  className="inline-flex items-center gap-2 rounded-xl border border-sage-300 bg-ivory-50 px-5 py-2.5 text-sm font-semibold text-sage-900 shadow-pill hover:bg-white transition-colors"
                >
                  <span>See Alert &amp; Bill Formulas</span>
                </a>
              </div>
            </div>
          </div>

          {/* Right Project Snapshot Card */}
          <aside className="lg:col-span-5 sage-showcase-panel text-ivory-50 rounded-3xl p-6 sm:p-7 shadow-bento flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2">
                <span className="tactile-pin" />
                <span className="text-xs font-semibold uppercase tracking-wider text-sage-200">
                  End-to-End Workflow
                </span>
              </div>
              <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-terracotta-200">
                4 STEPS
              </span>
            </div>

            <ol className="space-y-3">
              {WORKFLOW.map((item) => (
                <li
                  key={item.step}
                  className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 flex items-start gap-3"
                >
                  <span className="h-7 w-7 rounded-lg bg-terracotta-400/20 border border-terracotta-300/35 font-mono text-xs font-bold text-terracotta-200 flex items-center justify-center shrink-0">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ivory-50">{item.title}</p>
                    <p className="text-[11px] text-sage-300 mt-0.5 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-sage-950 tracking-tight">
                Core Features &amp; Design Principles
              </h2>
              <p className="text-sm text-sage-700 mt-0.5">
                Every calculation, validation check, and report runs deterministically on your own data.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <article
                  key={cap.title}
                  className={`${cap.accent} rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-3`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="tactile-pin" />
                      <div className="h-9 w-9 rounded-xl bg-ivory-50 border border-sage-200 text-sage-800 flex items-center justify-center shadow-sm">
                        <Icon className="h-4 w-4 text-terracotta-500" />
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-sage-950">{cap.title}</h3>
                    <p className="mt-2 text-xs text-sage-700 leading-relaxed">
                      {cap.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Mathematical Formulas & Alert Rule */}
        <section id="methodology" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bento-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-lg font-bold text-sage-950">
                How Unusual Usage Alerts Work
              </h2>
            </div>
            <p className="text-xs text-sage-700 leading-relaxed">
              PowerPulse uses an explainable <strong>rule-based detector</strong> (never described as AI or machine learning). Alerts recalculate automatically whenever you add, edit, delete, or import readings:
            </p>
            <div className="rounded-2xl bg-sage-950 text-ivory-100 p-4 font-mono text-xs space-y-2 leading-relaxed">
              <p className="text-terracotta-300 font-semibold">
                Baseline = Mean(Previous 7 Valid Intervals’ kWh/day)
              </p>
              <p>Flagged ONLY when BOTH conditions hold:</p>
              <p>1. (Measured − Baseline) / Baseline &ge; 30%</p>
              <p>2. (Measured − Baseline) &ge; 1.00 kWh/day</p>
            </div>
            <p className="text-xs text-sage-600 leading-relaxed">
              If fewer than 8 intervals (9 readings) exist, PowerPulse explicitly reports that there is not enough history yet rather than inventing an alert result.
            </p>
          </div>

          <div className="lg:col-span-6 bento-card-sage rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-lg font-bold text-sage-950">
                Bill Estimation &amp; CSV Format
              </h2>
            </div>
            <div className="rounded-2xl bg-ivory-50 border border-sage-200 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold text-sage-900">
                <Calculator className="h-4 w-4 text-terracotta-500" />
                <span>Estimated Bill Formula (No Hardcoded Rates)</span>
              </div>
              <p className="font-mono text-xs text-sage-800">
                Estimated Bill = (Period kWh &times; Price per kWh) + Fixed Charge
              </p>
              <p className="text-[11px] text-sage-600">
                Users configure currency (INR, NPR, USD, etc.), unit rate, and optional fixed charge.
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-sage-900">
                Expected CSV Columns (<code className="font-mono">date,kwh,note</code>)
              </p>
              <pre className="rounded-2xl bg-sage-950 text-ivory-100 p-3.5 text-xs font-mono overflow-x-auto">
{`date,kwh,note
2026-10-01,10500.0,Initial meter check
2026-10-08,10584.5,Week 1 reading
2026-10-15,10672.0,Week 2 reading`}
              </pre>
            </div>
          </div>
        </section>

        {/* Architecture & Stack */}
        <section id="architecture" className="bento-card rounded-3xl p-6 sm:p-7 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="tactile-pin" />
              <h2 className="text-lg font-bold text-sage-950">
                Full-Stack Architecture (MERN + TypeScript)
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700">
              <Database className="h-3.5 w-3.5 text-terracotta-500" />
              Monorepo: shared / server / client
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TECH_STACK.map((entry) => (
              <div
                key={entry.layer}
                className="rounded-2xl bento-card-sage p-4 space-y-1"
              >
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
                  {entry.layer}
                </p>
                <p className="text-xs font-medium text-sage-900 leading-relaxed">
                  {entry.items}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 pt-2 text-xs text-sage-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>
          <strong>PowerPulse</strong> — Manual &amp; CSV Electricity Consumption Ledger
        </span>
        <span>All bill amounts are user-configured estimates, not official utility bills.</span>
      </footer>
    </div>
  );
}
