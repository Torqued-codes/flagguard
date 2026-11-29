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

function CornerTicks({ alert = false }: { alert?: boolean }) {
  const color = alert ? 'text-tangerine' : 'text-dazzling-blue/80'
  return (
    <>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-[7px] -left-[4px] font-mono text-[11px] leading-none select-none ${color}`}
      >
        +
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-[7px] -right-[4px] font-mono text-[11px] leading-none select-none ${color}`}
      >
        +
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[6px] -left-[4px] font-mono text-[11px] leading-none select-none ${color}`}
      >
        +
      </span>
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-[6px] -right-[4px] font-mono text-[11px] leading-none select-none ${color}`}
      >
        +
      </span>
    </>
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
    connecting: { label: 'SYNCING', dot: 'bg-white/60 animate-pulse', text: 'text-white/70' },
    live:       { label: 'SDK LIVE', dot: 'bg-dazzling-blue', text: 'text-white' },
    offline:    { label: 'OFFLINE FALLBACK', dot: 'bg-tangerine', text: 'text-tangerine' },
  }[status]

  const filteredWidthPct = ((FILTERED_TOKENS / RAW_TOKENS) * 100).toFixed(2)

  return (
    <div className="relative min-h-screen bg-black-beauty text-[#E6E8EF]">
      {/* Visible 40x40 architectural square grid + Dazzling Blue atmosphere */}
      <div className="architectural-grid" />
      <div className="blue-atmosphere" />

      {/* Asymmetric Top Status Bar */}
      <div className="relative z-10 border-b border-dazzling-blue/35 bg-panel/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2.5">
              <span className={`h-2 w-2 rounded-[1px] ${statusMeta.dot}`} />
              <span className={`font-mono text-xs font-semibold tracking-wider tabular-nums ${statusMeta.text}`}>
                {statusMeta.label}
              </span>
            </div>

            <span className="hidden h-3.5 w-px bg-dazzling-blue/35 sm:inline-block" />

            <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
              <span className="text-white/50">
                smart_checkout_v2:{' '}
                <strong className={flags.smart_checkout_v2 ? 'text-dazzling-blue' : 'text-white/70'}>
                  {flags.smart_checkout_v2 ? 'ON' : 'OFF'}
                </strong>
              </span>
              <span className="text-white/50">
                legacy_promo_banner:{' '}
                <strong className={flags.legacy_promo_banner ? 'text-tangerine' : 'text-white/70'}>
                  {flags.legacy_promo_banner ? 'ON' : 'OFF'}
                </strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={fetchFlags}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-[2px] border border-dazzling-blue/50 bg-dazzling-blue/10 px-3.5 py-1.5 font-mono text-xs font-medium text-white transition-colors hover:border-dazzling-blue hover:bg-dazzling-blue/25 disabled:opacity-50"
          >
            <svg
              className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.75}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
            {refreshing ? 'Refreshing...' : 'Refresh Flags'}
          </button>
        </div>
      </div>

      {/* Main Architectural Canvas */}
      <main className="relative z-10 mx-auto max-w-6xl px-5 py-10 sm:px-8 lg:py-12">
        {/* Left-Aligned Asymmetric Split Header */}
        <section className="mb-10 grid grid-cols-1 items-end gap-6 border-b border-dazzling-blue/30 pb-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-dazzling-blue">
              FLAGSMITH CLI // AGENT SKILL v1.0
            </div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.04em] text-white sm:text-5xl">
              Zero-Redeploy Release Control
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-white/65 sm:text-base">
              Deterministic flag rollouts and instant kill-switches with 97% lower LLM context overhead.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-2 border-t border-dazzling-blue/25 pt-4 font-mono text-xs tabular-nums lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/40">Safety Gate</div>
              <div className="mt-0.5 text-white/90">MANDATORY [y/N]</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/40">Read Filter</div>
              <div className="mt-0.5 text-dazzling-blue">--json --jq</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/40">Incident Mode</div>
              <div className={`mt-0.5 ${errorState ? 'text-tangerine' : 'text-white/90'}`}>
                {errorState ? 'ACTIVE SPIKE' : 'NOMINAL'}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-white/40">Context Delta</div>
              <div className="mt-0.5 text-white/90">-{SAVED_PCT}</div>
            </div>
          </div>
        </section>

        {/* Primary Two-Column Operational Panels */}
        <section className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Panel 01: smart_checkout_v2 */}
          <article
            className={`arch-panel flex flex-col justify-between p-6 transition-all duration-300 ${
              flags.smart_checkout_v2
                ? 'border-l-2 border-l-dazzling-blue shadow-panel-blue'
                : ''
            }`}
          >
            <CornerTicks />

            <div>
              <div className="flex items-start justify-between gap-4 border-b border-dazzling-blue/20 pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-white/45">
                    PANEL 01 // <span className="text-dazzling-blue">smart_checkout_v2</span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-white">
                    Checkout Pipeline
                  </h2>
                </div>
                <span
                  className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider ${
                    flags.smart_checkout_v2
                      ? 'border-dazzling-blue bg-dazzling-blue/20 text-white'
                      : 'border-white/15 bg-white/5 text-white/55'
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
                    <div className="mt-5 grid grid-cols-3 divide-x divide-dazzling-blue/25 border-y border-dazzling-blue/25 py-3 font-mono tabular-nums">
                      <div className="pr-3">
                        <div className="text-[10px] uppercase text-white/45">Conversion</div>
                        <div className="mt-0.5 text-base font-bold text-white">+34%</div>
                      </div>
                      <div className="px-3">
                        <div className="text-[10px] uppercase text-white/45">Drop-off</div>
                        <div className="mt-0.5 text-base font-bold text-white">-52%</div>
                      </div>
                      <div className="pl-3">
                        <div className="text-[10px] uppercase text-white/45">Edge Latency</div>
                        <div className="mt-0.5 text-base font-bold text-dazzling-blue">12ms</div>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-white/75">
                    Legacy Multi-Step Flow (v1) — Active baseline route
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-dazzling-blue/20 pt-4 font-mono text-xs tabular-nums">
              <div className="text-white/45">
                $ flagsmith flag get smart_checkout_v2 --json --jq &apos;{'{name, enabled}'}&apos;
              </div>
              <div className="mt-1 text-white/85">
                {'-> '}
                {`{"name":"smart_checkout_v2","enabled":${flags.smart_checkout_v2}}`}
              </div>
            </div>
          </article>

          {/* Panel 02: legacy_promo_banner */}
          <article
            className={`arch-panel flex flex-col justify-between p-6 transition-all duration-300 ${
              errorState
                ? 'border-tangerine/70 border-l-2 border-l-tangerine shadow-panel-orange'
                : ''
            }`}
          >
            <CornerTicks alert={errorState} />

            <div>
              <div className="flex items-start justify-between gap-4 border-b border-dazzling-blue/20 pb-4">
                <div>
                  <div className="font-mono text-[11px] uppercase tracking-wider text-white/45">
                    PANEL 02 //{' '}
                    <span className={flags.legacy_promo_banner ? 'text-tangerine' : 'text-white/60'}>
                      legacy_promo_banner
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-white">
                    Promotional Banner Service
                  </h2>
                </div>
                <span
                  className={`rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wider ${
                    errorState
                      ? 'border-tangerine bg-tangerine/20 text-tangerine'
                      : flags.legacy_promo_banner
                      ? 'border-tangerine/50 bg-tangerine/10 text-tangerine'
                      : 'border-white/15 bg-white/5 text-white/55'
                  }`}
                >
                  {errorState ? 'INCIDENT 500' : flags.legacy_promo_banner ? 'ENABLED' : 'KILLED'}
                </span>
              </div>

              <div className="py-5">
                {flags.legacy_promo_banner ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm font-medium text-white">
                        Active Campaign Module — Live storefront injection
                      </p>
                      {!errorState && (
                        <button
                          type="button"
                          onClick={() => setErrorState(true)}
                          className="rounded-[2px] bg-tangerine px-3.5 py-1.5 font-mono text-xs font-semibold text-white transition-opacity hover:opacity-90"
                        >
                          Inject 500 Latency Spike
                        </button>
                      )}
                    </div>

                    {errorState && (
                      <div className="border-l-2 border-tangerine bg-tangerine/10 px-4 py-3 font-mono text-xs">
                        <div className="font-bold text-tangerine">
                          HTTP 500 // PRODUCTION LATENCY SPIKE ON /api/promo
                        </div>
                        <div className="mt-1 text-white/75">
                          Error rate: 94.2% — TypeError at PromoService.getActiveBanner (promo.ts:142)
                        </div>
                        <div className="mt-2 text-tangerine">
                          Kill-Switch: flagsmith flag disable legacy_promo_banner
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm font-medium text-white">
                    Module Isolated via Kill-Switch — Zero customer impact
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-dazzling-blue/20 pt-4 font-mono text-xs tabular-nums">
              <div className="text-white/45">
                $ flagsmith flag get legacy_promo_banner --json --jq &apos;{'{name, enabled}'}&apos;
              </div>
              <div className={`mt-1 ${errorState ? 'text-tangerine' : 'text-white/85'}`}>
                {'-> '}
                {`{"name":"legacy_promo_banner","enabled":${flags.legacy_promo_banner}}`}
              </div>
            </div>
          </article>
        </section>

        {/* Panel 03: Full-Width Context Token Telemetry Split Bar */}
        <section className="arch-panel p-6">
          <CornerTicks />

          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-dazzling-blue/20 pb-4">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-wider text-white/45">
                PANEL 03 // TELEMETRY
              </div>
              <h2 className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-white">
                Context Token Telemetry
              </h2>
            </div>
            <div className="font-mono text-xs tabular-nums text-dazzling-blue">
              {SAVED_PCT} CONTEXT REDUCTION PER READ
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Left Side: Raw CLI Payload */}
            <div>
              <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                <span className="font-semibold text-white">Raw CLI Payload (1,842 tokens)</span>
                <span className="text-tangerine">100.0%</span>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-[2px] bg-white/5">
                <div className="h-full w-full rounded-[2px] bg-tangerine" />
              </div>
              <div className="mt-2 font-mono text-[11px] text-white/45">
                $ flagsmith flag list --json
              </div>
            </div>

            {/* Right Side: jq-Filtered Skill Output */}
            <div>
              <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                <span className="font-semibold text-white">
                  jq-Filtered Skill Output (45 tokens — 97.5% saved)
                </span>
                <span className="text-dazzling-blue">{filteredWidthPct}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full rounded-[2px] bg-white/5">
                <div
                  className="h-full rounded-[2px] bg-dazzling-blue"
                  style={{ width: `${filteredWidthPct}%`, minWidth: '10px' }}
                />
              </div>
              <div className="mt-2 font-mono text-[11px] text-white/45">
                $ flagsmith flag list --json --jq &apos;.[] | {'{name, enabled}'}&apos;
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
