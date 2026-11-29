'use client'

import { useCallback, useEffect, useState } from 'react'

interface FlagState {
  smart_checkout_v2: boolean
  legacy_promo_banner: boolean
}

type ConnectionStatus = 'connecting' | 'live' | 'offline'

const MOCK_FLAGS: FlagState = {
  smart_checkout_v2: false,
  legacy_promo_banner: true,
}

const RAW_TOKENS = 1842
const FILTERED_TOKENS = 45
const SAVED_PCT = '97.5%'

async function loadFlagsmithFlags(): Promise<{ flags: FlagState; live: boolean }> {
  const envKey = process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY

  if (!envKey || envKey === 'ser.YOUR_ENVIRONMENT_KEY_HERE' || envKey === '') {
    return { flags: MOCK_FLAGS, live: false }
  }

  try {
    const flagsmithModule = await import('flagsmith/isomorphic')
    const flagsmith = flagsmithModule.default

    await flagsmith.init({
      environmentID: envKey,
      cacheFlags: false,
    })

    const smart_checkout_v2 = flagsmith.hasFeature('smart_checkout_v2')
    const legacy_promo_banner = flagsmith.hasFeature('legacy_promo_banner')

    return {
      flags: { smart_checkout_v2, legacy_promo_banner },
      live: true,
    }
  } catch {
    return { flags: MOCK_FLAGS, live: false }
  }
}

function TerminalBlock({
  command,
  output,
  alert = false,
}: {
  command: string
  output?: string
  alert?: boolean
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-700 bg-[#070A10]">
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#0B101B] px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-slate-600" />
          <span className="h-2 w-2 rounded-full bg-slate-600" />
          <span className="h-2 w-2 rounded-full bg-slate-600" />
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
          flagsmith-cli
        </span>
      </div>
      <div className="overflow-x-auto p-3 font-mono text-xs tabular-nums">
        <div className="whitespace-nowrap text-slate-300">
          <span className="text-[#2CBEF1]">$</span> {command}
        </div>
        {output && (
          <div
            className={`mt-1.5 whitespace-nowrap ${
              alert ? 'text-orange-400' : 'text-emerald-400'
            }`}
          >
            {'-> '}
            {output}
          </div>
        )}
      </div>
    </div>
  )
}

export default function HomePage() {
  const [flags, setFlags] = useState<FlagState>(MOCK_FLAGS)
  const [status, setStatus] = useState<ConnectionStatus>('connecting')
  const [refreshing, setRefreshing] = useState(false)
  const [errorState, setErrorState] = useState(false)

  const fetchFlags = useCallback(async () => {
    setRefreshing(true)
    setStatus('connecting')
    try {
      const { flags: loaded, live } = await loadFlagsmithFlags()
      setFlags(loaded)
      setStatus(live ? 'live' : 'offline')
      if (!loaded.legacy_promo_banner) {
        setErrorState(false)
      }
    } catch {
      setFlags(MOCK_FLAGS)
      setStatus('offline')
    } finally {
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchFlags()
  }, [fetchFlags])

  const statusMeta = {
    connecting: {
      label: 'SYNCING',
      dot: 'bg-sky-400 animate-pulse',
      pill: 'border-sky-500/40 bg-sky-500/10 text-sky-300',
    },
    live: {
      label: 'SDK LIVE',
      dot: 'bg-emerald-400 animate-pulse',
      pill: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    },
    offline: {
      label: 'OFFLINE FALLBACK',
      dot: 'bg-orange-400',
      pill: 'border-orange-500/40 bg-orange-500/10 text-orange-300',
    },
  }[status]

  const filteredWidthPct = ((FILTERED_TOKENS / RAW_TOKENS) * 100).toFixed(2)

  return (
    <div className="relative min-h-screen bg-black-beauty text-slate-100">
      {/* Preserved subtle dark grid background */}
      <div className="architectural-grid" />

      {/* Sticky, Responsive Command Header */}
      <header className="sticky top-0 z-50 border-b border-slate-700/80 bg-[#0B0F17]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          {/* Left: FlagGuard Brand Lockup */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2CBEF1]/50 bg-gradient-to-br from-[#014BBE] to-[#2CBEF1]/30 shadow-[0_0_16px_rgba(44,190,241,0.25)]">
                <svg
                  className="h-4 w-4 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 3l7 4v5c0 4.5-3 8.3-7 9-4-.7-7-4.5-7-9V7l7-4z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.5 12l1.75 1.75L14.75 10"
                  />
                </svg>
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                FlagGuard
              </span>
              <span className="rounded-full border border-slate-700 bg-[#111827] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                v1.0
              </span>
            </div>
          </div>

          {/* Center: Live Telemetry Pills */}
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 font-semibold ${statusMeta.pill}`}
            >
              <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
              {statusMeta.label}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-[#111827] px-2.5 py-1 text-slate-300">
              <span className="text-slate-400">smart_checkout_v2:</span>
              <strong className={flags.smart_checkout_v2 ? 'text-[#2CBEF1]' : 'text-slate-300'}>
                {flags.smart_checkout_v2 ? 'ON' : 'OFF'}
              </strong>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-[#111827] px-2.5 py-1 text-slate-300">
              <span className="text-slate-400">legacy_promo_banner:</span>
              <strong className={flags.legacy_promo_banner ? 'text-orange-400' : 'text-emerald-400'}>
                {flags.legacy_promo_banner ? 'ON' : 'OFF'}
              </strong>
            </span>
          </div>

          {/* Right: Refresh Flags Button */}
          <button
            type="button"
            onClick={fetchFlags}
            disabled={refreshing}
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-600 bg-[#111827] px-4 py-2 font-mono text-xs font-semibold text-white transition-all hover:border-[#2CBEF1] hover:bg-[#162033] active:scale-[0.98] disabled:opacity-50 sm:w-auto"
          >
            <svg
              className={`h-3.5 w-3.5 text-[#2CBEF1] ${refreshing ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {refreshing ? 'Refreshing...' : 'Refresh Flags'}
          </button>
        </div>
      </header>

      {/* Main Control Plane */}
      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-6 pb-12 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <section className="mb-8 flex flex-col gap-6 border-b border-slate-800 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center rounded-md border border-[#2CBEF1]/30 bg-[#0B1424] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2CBEF1]">
              FLAGGUARD // FLAGSMITH CLI AGENT SKILL
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
              FlagGuard: Zero-Redeploy Release Control
            </h1>
            <p className="mt-2.5 text-sm text-slate-300 sm:text-base">
              Deterministic flag rollouts and instant kill-switches with 97% lower LLM context overhead.
            </p>
          </div>

          {/* Compact Opaque Mini-Stat Cards */}
          <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap lg:grid lg:grid-cols-2 lg:shrink-0">
            <div className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-2 font-mono tabular-nums">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Safety Gate</div>
              <div className="mt-0.5 text-xs font-semibold text-white">MANDATORY [y/N]</div>
            </div>
            <div className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-2 font-mono tabular-nums">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Read Filter</div>
              <div className="mt-0.5 text-xs font-semibold text-[#2CBEF1]">--json --jq</div>
            </div>
            <div className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-2 font-mono tabular-nums">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Incident Mode</div>
              <div
                className={`mt-0.5 text-xs font-semibold ${
                  errorState ? 'text-orange-400' : 'text-emerald-400'
                }`}
              >
                {errorState ? 'ACTIVE SPIKE' : 'NOMINAL'}
              </div>
            </div>
            <div className="rounded-lg border border-slate-700 bg-[#111827] px-3 py-2 font-mono tabular-nums">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Context Delta</div>
              <div className="mt-0.5 text-xs font-semibold text-white">-{SAVED_PCT}</div>
            </div>
          </div>
        </section>

        {/* Primary Two-Column Operational Cards */}
        <section className="mb-6 grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
          {/* Panel 01: smart_checkout_v2 */}
          <article
            className={`flex flex-col justify-between rounded-xl border-2 bg-[#0F1623] p-5 sm:p-6 transition-all duration-300 ${
              flags.smart_checkout_v2
                ? 'border-[#2CBEF1] shadow-[0_0_28px_rgba(44,190,241,0.20)]'
                : 'border-[#2CBEF1]/60 shadow-[0_0_24px_rgba(44,190,241,0.12)]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    PANEL 01 // <span className="text-[#2CBEF1]">smart_checkout_v2</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white">
                    Checkout Pipeline
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider ${
                    flags.smart_checkout_v2
                      ? 'border-[#2CBEF1] bg-[#014BBE]/30 text-[#2CBEF1]'
                      : 'border-slate-600 bg-[#111827] text-slate-300'
                  }`}
                >
                  {flags.smart_checkout_v2 ? 'ENABLED' : 'DISABLED'}
                </span>
              </div>

              <div className="py-5">
                {flags.smart_checkout_v2 ? (
                  <>
                    <p className="text-sm font-medium text-white">
                      One-Click Edge Checkout (v2) — Sub-120ms accelerated path
                    </p>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-lg border border-slate-700/90 bg-[#090D16] p-3 font-mono tabular-nums">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Conversion
                        </div>
                        <div className="mt-1 text-lg font-bold text-emerald-400">+34%</div>
                      </div>
                      <div className="rounded-lg border border-slate-700/90 bg-[#090D16] p-3 font-mono tabular-nums">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Drop-off
                        </div>
                        <div className="mt-1 text-lg font-bold text-emerald-400">-52%</div>
                      </div>
                      <div className="rounded-lg border border-slate-700/90 bg-[#090D16] p-3 font-mono tabular-nums">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          Edge Latency
                        </div>
                        <div className="mt-1 text-lg font-bold text-[#2CBEF1]">12ms</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-lg border border-slate-700/90 bg-[#090D16] p-4">
                    <p className="text-sm font-medium text-slate-200">
                      Legacy Multi-Step Flow (v1) — Active baseline route
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-400">
                      Route: /checkout/v1 · Safe default state prior to rollout
                    </p>
                  </div>
                )}
              </div>
            </div>

            <TerminalBlock
              command="flagsmith flag get smart_checkout_v2 --json --jq '{feature, enabled}'"
              output={`{"feature":"smart_checkout_v2","enabled":${flags.smart_checkout_v2}}`}
            />
          </article>

          {/* Panel 02: legacy_promo_banner */}
          <article
            className={`flex flex-col justify-between rounded-xl border-2 bg-[#0F1623] p-5 sm:p-6 transition-all duration-300 ${
              errorState
                ? 'border-orange-500 shadow-[0_0_28px_rgba(249,115,22,0.22)]'
                : 'border-[#2CBEF1]/60 shadow-[0_0_24px_rgba(44,190,241,0.12)]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                    PANEL 02 //{' '}
                    <span className={flags.legacy_promo_banner ? 'text-orange-400' : 'text-[#2CBEF1]'}>
                      legacy_promo_banner
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white">
                    Promotional Banner Service
                  </h2>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold tracking-wider ${
                    errorState
                      ? 'border-orange-500 bg-orange-500/20 text-orange-300'
                      : flags.legacy_promo_banner
                      ? 'border-orange-500/60 bg-orange-500/10 text-orange-300'
                      : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  }`}
                >
                  {errorState ? 'INCIDENT 500' : flags.legacy_promo_banner ? 'ENABLED' : 'KILLED'}
                </span>
              </div>

              <div className="py-5">
                {flags.legacy_promo_banner ? (
                  <div className="space-y-4">
                    <div className="flex flex-col gap-3 rounded-lg border border-slate-700/90 bg-[#090D16] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-medium text-white">
                          Active Campaign Module — Live storefront injection
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-400">
                          Endpoint: /api/promo · Status: {errorState ? 'Degraded (500)' : 'Serving'}
                        </p>
                      </div>
                      {!errorState && (
                        <button
                          type="button"
                          onClick={() => setErrorState(true)}
                          className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-lg bg-[#F45802] px-4 py-2 font-mono text-xs font-semibold text-white transition-all hover:bg-[#d94d02] active:scale-[0.98] sm:w-auto"
                        >
                          Inject 500 Latency Spike
                        </button>
                      )}
                    </div>

                    {errorState && (
                      <div className="rounded-lg border border-orange-500/70 bg-[#1C1210] p-3.5 font-mono text-xs">
                        <div className="font-bold text-orange-400">
                          HTTP 500 // PRODUCTION LATENCY SPIKE ON /api/promo
                        </div>
                        <div className="mt-1.5 overflow-x-auto whitespace-nowrap text-slate-200">
                          Error rate: 94.2% — TypeError at PromoService.getActiveBanner (promo.ts:142)
                        </div>
                        <div className="mt-2 overflow-x-auto whitespace-nowrap text-orange-300">
                          Kill-Switch: flagsmith flag disable legacy_promo_banner
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-lg border border-emerald-500/30 bg-[#090D16] p-4">
                    <p className="text-sm font-medium text-emerald-300">
                      Module Isolated via Kill-Switch — Zero customer impact
                    </p>
                    <p className="mt-1 font-mono text-xs text-slate-400">
                      Traffic bypassed cleanly with zero redeploy required.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <TerminalBlock
              command="flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'"
              output={`{"feature":"legacy_promo_banner","enabled":${flags.legacy_promo_banner}}`}
              alert={errorState}
            />
          </article>
        </section>

        {/* Panel 03: Full-Width Context Token Telemetry */}
        <section className="rounded-xl border-2 border-[#2CBEF1]/60 bg-[#0F1623] p-5 shadow-[0_0_24px_rgba(44,190,241,0.12)] sm:p-6">
          <div className="flex flex-col gap-2 border-b border-slate-800 pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                PANEL 03 // TELEMETRY
              </div>
              <h2 className="mt-1 font-display text-xl font-bold tracking-tight text-white">
                Context Token Telemetry
              </h2>
            </div>
            <div className="font-mono text-xs font-semibold tabular-nums text-[#2CBEF1]">
              {SAVED_PCT} CONTEXT REDUCTION PER READ
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Left Side: Raw CLI Payload */}
            <div className="space-y-3 rounded-lg border border-slate-700/90 bg-[#090D16] p-4">
              <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="font-semibold text-white">Raw CLI Payload (1,842 tokens)</span>
                <span className="text-orange-400">100.0%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-full rounded-full bg-[#F45802]" />
              </div>
              <TerminalBlock command="flagsmith flag list --json" />
            </div>

            {/* Right Side: jq-Filtered Skill Output */}
            <div className="space-y-3 rounded-lg border border-slate-700/90 bg-[#090D16] p-4">
              <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="font-semibold text-white">
                  jq-Filtered Skill Output (45 tokens — 97.5% saved)
                </span>
                <span className="text-[#2CBEF1]">{filteredWidthPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#2CBEF1]"
                  style={{ width: `${filteredWidthPct}%`, minWidth: '10px' }}
                />
              </div>
              <TerminalBlock command="flagsmith flag list --json --jq '.[] | {feature, enabled}'" />
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
