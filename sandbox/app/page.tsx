'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// ── Types ────────────────────────────────────────────────────────────────────
interface FlagState {
  smart_checkout_v2: boolean
  legacy_promo_banner: boolean
}

type ConnectionStatus = 'connecting' | 'live' | 'offline'

interface TokenRow {
  label: string
  command: string
  tokens: number
  highlight: 'raw' | 'filtered'
}

// ── Constants ────────────────────────────────────────────────────────────────
const MOCK_FLAGS: FlagState = {
  smart_checkout_v2: false,
  legacy_promo_banner: true,
}

const TOKEN_DATA: TokenRow[] = [
  {
    label: 'Raw JSON (naive)',
    command: 'flagsmith flag list --json',
    tokens: 1842,
    highlight: 'raw',
  },
  {
    label: 'Skill-filtered (safe release)',
    command: "flagsmith flag list --json --jq '.[] | {name, enabled}'",
    tokens: 44,
    highlight: 'filtered',
  },
]

// ── Flagsmith SDK loader (client-side, offline-safe) ─────────────────────────
async function loadFlagsmithFlags(): Promise<{ flags: FlagState; live: boolean }> {
  const envKey = process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY

  if (!envKey || envKey === 'ser.YOUR_ENVIRONMENT_KEY_HERE' || envKey === '') {
    return { flags: MOCK_FLAGS, live: false }
  }

  try {
    // Dynamic import to keep bundle lean (SDK is only loaded if key present)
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

// ════════════════════════════════════════════════════════════════════════════
// Sub-components
// ════════════════════════════════════════════════════════════════════════════

// ── Live Status Header ───────────────────────────────────────────────────────
function StatusHeader({
  status,
  flags,
  onRefresh,
  refreshing,
}: {
  status: ConnectionStatus
  flags: FlagState
  onRefresh: () => void
  refreshing: boolean
}) {
  const statusConfig = {
    connecting: { dot: 'bg-yellow-400 animate-pulse', text: 'Connecting…', color: 'text-yellow-400' },
    live:        { dot: 'bg-emerald-400 animate-pulse', text: 'SDK Live',   color: 'text-emerald-400' },
    offline:     { dot: 'bg-tangerine animate-pulse',  text: 'Offline / Demo Mode', color: 'text-tangerine' },
  }[status]

  return (
    <header className="card mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className={`block w-3 h-3 rounded-full ${statusConfig.dot}`} />
            {status === 'live' && (
              <span className="absolute inset-0 w-3 h-3 rounded-full bg-emerald-400 animate-ping opacity-40" />
            )}
          </div>
          <span className={`font-mono text-sm font-semibold ${statusConfig.color}`}>
            {statusConfig.text}
          </span>
          {status === 'offline' && (
            <span className="badge-orange">DEMO MODE</span>
          )}
          {status === 'live' && (
            <span className="badge-green">LIVE SDK</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2 ml-6">
          <span className={`badge-${flags.smart_checkout_v2 ? 'blue' : 'muted'}`}>
            smart_checkout_v2: {flags.smart_checkout_v2 ? '✅ enabled' : '⬜ disabled'}
          </span>
          <span className={`badge-${flags.legacy_promo_banner ? 'orange' : 'muted'}`}>
            legacy_promo_banner: {flags.legacy_promo_banner ? '🔴 enabled' : '⬜ disabled'}
          </span>
        </div>
      </div>
      <button
        onClick={onRefresh}
        disabled={refreshing}
        className="btn-ghost self-start sm:self-auto text-xs"
      >
        {refreshing ? (
          <>
            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
            </svg>
            Refreshing…
          </>
        ) : (
          <>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh Flags
          </>
        )}
      </button>
    </header>
  )
}

// ── Feature 1: smart_checkout_v2 ─────────────────────────────────────────────
function CheckoutFeatureCard({ enabled }: { enabled: boolean }) {
  return (
    <div className={`card transition-all duration-500 ${enabled ? 'shadow-glow-blue border-dazzling-blue/40' : ''}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs text-gray-500">FLAG KEY</span>
            <code className="font-mono text-xs text-dazzling-blue">smart_checkout_v2</code>
          </div>
          <h2 className="text-lg font-bold uppercase tracking-wide text-white">
            Checkout Feature
          </h2>
        </div>
        <span className={enabled ? 'badge-blue' : 'badge-muted'}>
          {enabled ? '● ENABLED' : '○ DISABLED'}
        </span>
      </div>

      <div className={`rounded-xl border p-5 transition-all duration-500 ${
        enabled
          ? 'border-dazzling-blue/40 bg-dazzling-blue/10'
          : 'border-border-subtle bg-black-beauty'
      }`}>
        {enabled ? (
          <div className="animate-slide-in">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-dazzling-blue text-xl">⚡</span>
              <span className="text-dazzling-blue font-bold uppercase tracking-wider text-sm">
                Smart AI One-Click Checkout (v2)
              </span>
            </div>
            <p className="text-gray-300 text-sm mb-4 leading-relaxed">
              AI-powered checkout with smart product recommendations, one-tap payment,
              and real-time fraud detection. Served to <strong className="text-white">100% of users</strong>.
            </p>
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label: 'Conversion', value: '+34%', color: 'text-emerald-400' },
                { label: 'Drop-off',   value: '-52%', color: 'text-emerald-400' },
                { label: 'Latency',    value: '12ms',  color: 'text-dazzling-blue' },
              ].map(({ label, value, color }) => (
                <div key={label} className="bg-black-beauty/60 rounded-lg p-3 border border-dazzling-blue/20">
                  <div className={`font-bold text-lg font-mono ${color}`}>{value}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 p-3 rounded-lg bg-dazzling-blue/5 border border-dazzling-blue/20">
              <div className="font-mono text-xs text-gray-500 mb-1">ROLLBACK (zero redeploy)</div>
              <code className="font-mono text-xs text-dazzling-blue">
                flagsmith flag disable smart_checkout_v2
              </code>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-gray-500 text-xl">🛒</span>
              <span className="text-gray-400 font-semibold uppercase tracking-wider text-sm">
                Standard Checkout (v1)
              </span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              Classic multi-step checkout flow. Stable, battle-tested.
            </p>
            <div className="mt-4 p-3 rounded-lg bg-black-beauty/60 border border-border-subtle">
              <div className="font-mono text-xs text-gray-600 mb-1">AGENT SKILL COMMAND</div>
              <code className="font-mono text-xs text-gray-400">
                flagsmith flag enable smart_checkout_v2
              </code>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 code-block">
        <span className="text-gray-600"># Agent Skill Step A-5 (after Safety Gate)</span>
        {'\n'}
        <span className="text-dazzling-blue">$</span>
        <span className="text-gray-200"> flagsmith flag get smart_checkout_v2 </span>
        <span className="text-tangerine">--json --jq</span>
        <span className="text-emerald-400"> {`'`}{`{name, enabled}`}{`'`}</span>
        {'\n'}
        <span className="text-gray-500">→ </span>
        <span className="text-emerald-400">
          {`{"name":"smart_checkout_v2","enabled":${enabled}}`}
        </span>
        <span className="text-dazzling-blue cursor" />
      </div>
    </div>
  )
}

// ── Feature 2: legacy_promo_banner + Error Simulator ─────────────────────────
function PromoBannerCard({
  enabled,
  onSimulateError,
  errorState,
  onDismissError,
}: {
  enabled: boolean
  onSimulateError: () => void
  errorState: boolean
  onDismissError: () => void
}) {
  return (
    <div className={`card transition-all duration-500 ${
      errorState ? 'shadow-glow-orange border-tangerine/50 animate-shake' :
      enabled    ? 'border-tangerine/20' : ''
    }`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs text-gray-500">FLAG KEY</span>
            <code className="font-mono text-xs text-tangerine">legacy_promo_banner</code>
          </div>
          <h2 className="text-lg font-bold uppercase tracking-wide text-white">
            Promo Banner + Kill-Switch
          </h2>
        </div>
        <span className={enabled ? 'badge-orange' : 'badge-muted'}>
          {enabled ? '● ENABLED' : '○ DISABLED'}
        </span>
      </div>

      {/* Error spike banner */}
      {errorState && (
        <div className="mb-4 p-4 rounded-xl border border-tangerine bg-tangerine/10 animate-slide-in">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-tangerine font-mono font-bold text-sm">🔥 HTTP 500 — PRODUCTION ERROR SPIKE</span>
              </div>
              <div className="font-mono text-xs text-tangerine/80 space-y-0.5">
                <div>GET /api/promo → 500 Internal Server Error</div>
                <div>Error rate: 94.2% of requests</div>
                <div>Stack: TypeError: Cannot read properties of null</div>
                <div>  at PromoService.getActiveBanner (/app/services/promo.ts:142)</div>
              </div>
            </div>
            <button onClick={onDismissError} className="text-tangerine/60 hover:text-tangerine text-lg leading-none">
              ×
            </button>
          </div>
          <div className="mt-3 p-2.5 bg-black-beauty rounded-lg border border-tangerine/30">
            <div className="font-mono text-xs text-gray-500 mb-1">AGENT SKILL KILL-SWITCH (Workflow B)</div>
            <code className="font-mono text-xs text-tangerine">
              flagsmith flag disable legacy_promo_banner
            </code>
          </div>
        </div>
      )}

      <div className={`rounded-xl border p-5 transition-all duration-500 ${
        enabled
          ? errorState
            ? 'border-tangerine/60 bg-tangerine/5'
            : 'border-tangerine/30 bg-tangerine/5'
          : 'border-border-subtle bg-black-beauty'
      }`}>
        {enabled ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-tangerine text-lg">📢</span>
                <span className="text-tangerine font-bold uppercase tracking-wider text-sm">
                  Spring Sale — 30% OFF
                </span>
              </div>
              {!errorState && (
                <button onClick={onSimulateError} className="btn-danger text-xs py-1.5 px-3">
                  ⚡ Simulate Error Spike
                </button>
              )}
            </div>
            <p className="text-gray-300 text-sm leading-relaxed">
              Use code <code className="font-mono text-tangerine font-bold">SPRING2024</code> for 30% off
              all orders. Limited time offer — expires Sunday midnight.
            </p>
            {errorState && (
              <div className="mt-3 flex items-center gap-2 text-tangerine/70 font-mono text-xs">
                <span className="animate-pulse">●</span>
                <span>Promo API failing — kill-switch this flag to restore service</span>
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-emerald-400 text-xl">✅</span>
              <span className="text-emerald-400 font-semibold uppercase tracking-wider text-sm">
                System Healthy — Banner Off
              </span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              Kill-switch executed. <code className="font-mono text-gray-400">legacy_promo_banner</code> disabled.
              Error spike cleared. No redeploy required.
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 code-block">
        <span className="text-gray-600"># Agent Skill Step B-6 (post kill-switch verify)</span>
        {'\n'}
        <span className="text-dazzling-blue">$</span>
        <span className="text-gray-200"> flagsmith flag get legacy_promo_banner </span>
        <span className="text-tangerine">--json --jq</span>
        <span className="text-emerald-400"> {`'`}{`{name, enabled}`}{`'`}</span>
        {'\n'}
        <span className="text-gray-500">→ </span>
        <span className={enabled ? 'text-tangerine' : 'text-emerald-400'}>
          {`{"name":"legacy_promo_banner","enabled":${enabled}}`}
        </span>
        <span className="text-dazzling-blue cursor" />
      </div>
    </div>
  )
}

// ── Token Efficiency Widget ───────────────────────────────────────────────────
function TokenSaverWidget() {
  const [animated, setAnimated] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setAnimated(true) },
      { threshold: 0.3 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])

  const maxTokens = Math.max(...TOKEN_DATA.map((r) => r.tokens))

  return (
    <div className="card" ref={ref}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">⚡</span>
        <h2 className="text-lg font-bold uppercase tracking-wide text-white">
          Token Efficiency — CLI Flag Read
        </h2>
      </div>
      <p className="text-gray-500 text-sm mb-5">
        Every read in the skill uses <code className="font-mono text-tangerine">--json --jq</code> to
        extract only the minimum required fields, cutting token cost by{' '}
        <strong className="text-emerald-400">≥ 97%</strong>.
      </p>

      <div className="space-y-4">
        {TOKEN_DATA.map((row) => {
          const pct = (row.tokens / maxTokens) * 100
          const isFiltered = row.highlight === 'filtered'
          return (
            <div key={row.label}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className={isFiltered ? 'badge-blue' : 'badge-orange'}>
                    {isFiltered ? '✅ SKILL' : '❌ NAIVE'}
                  </span>
                  <span className="text-gray-300 text-sm font-semibold">{row.label}</span>
                </div>
                <span className={`font-mono font-bold text-sm ${
                  isFiltered ? 'text-emerald-400' : 'text-tangerine'
                }`}>
                  {row.tokens.toLocaleString()} tokens
                </span>
              </div>
              <div className="h-6 rounded-full bg-black-beauty border border-border-subtle overflow-hidden">
                <div
                  className={`h-full rounded-full token-bar-fill flex items-center pl-3 ${
                    isFiltered
                      ? 'bg-gradient-to-r from-dazzling-blue to-blue-400'
                      : 'bg-gradient-to-r from-tangerine to-orange-400'
                  }`}
                  style={{ width: animated ? `${pct}%` : '0%' }}
                >
                  {pct > 15 && (
                    <span className="font-mono text-white text-xs font-bold opacity-90">
                      {pct.toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-1.5 code-block text-gray-500 !py-2">
                <span className="text-dazzling-blue">$</span> {row.command}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-5 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-emerald-400 font-bold text-sm uppercase tracking-wide mb-0.5">
              Net Saving
            </div>
            <div className="text-gray-400 text-xs font-mono">
              {(1842 - 44).toLocaleString()} tokens saved per flag read
            </div>
          </div>
          <div className="text-right">
            <div className="text-emerald-400 font-bold font-mono text-3xl">97.6%</div>
            <div className="text-gray-500 text-xs">token reduction</div>
          </div>
        </div>
      </div>

      {/* Full benchmark table */}
      <div className="mt-5">
        <div className="font-mono text-xs text-gray-500 mb-2 uppercase tracking-wider">
          Benchmark Table — Recorded Demo Run
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="border-b border-border-subtle">
                {['Command', 'Tokens', 'Chars', 'Reduction'].map((h) => (
                  <th key={h} className="text-left text-gray-500 font-medium py-2 pr-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              <tr>
                <td className="py-2 pr-4 text-tangerine">flag list --json</td>
                <td className="py-2 pr-4 text-tangerine font-bold">1,842</td>
                <td className="py-2 pr-4 text-gray-400">7,368</td>
                <td className="py-2 pr-4 text-gray-500">baseline</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 text-dazzling-blue">flag list --json --jq</td>
                <td className="py-2 pr-4 text-emerald-400 font-bold">44</td>
                <td className="py-2 pr-4 text-gray-400">176</td>
                <td className="py-2 pr-4 text-emerald-400 font-bold">▼ 97.6%</td>
              </tr>
              <tr>
                <td className="py-2 pr-4 text-dazzling-blue">flag get NAME --json --jq</td>
                <td className="py-2 pr-4 text-emerald-400 font-bold">12</td>
                <td className="py-2 pr-4 text-gray-400">48</td>
                <td className="py-2 pr-4 text-emerald-400 font-bold">▼ 99.3%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ── Safety Gate Preview ───────────────────────────────────────────────────────
function SafetyGatePreview() {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <span className="text-lg">🛡️</span>
        <h2 className="text-lg font-bold uppercase tracking-wide text-white">
          Human Safety Gate
        </h2>
      </div>
      <p className="text-gray-500 text-sm mb-4 leading-relaxed">
        Before every flag mutation, the agent <strong className="text-white">must</strong> print
        this summary and halt for explicit approval. No write command is ever
        auto-executed.
      </p>
      <div className="code-block leading-relaxed whitespace-pre text-xs overflow-x-auto">
        <span className="text-dazzling-blue">╔══════════════════════════════════════════════════════╗{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-tangerine">  ⚠️  FLAGSMITH SAFETY GATE — HUMAN APPROVAL REQUIRED  </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">╠══════════════════════════════════════════════════════╣{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-gray-400">  Target Environment : </span>
        <span className="text-emerald-400">production                     </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-gray-400">  Flag Key           : </span>
        <span className="text-dazzling-blue">smart_checkout_v2              </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-gray-400">  Action             : </span>
        <span className="text-tangerine">ENABLE                         </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-gray-400">  Blast Radius       : </span>
        <span className="text-white">~100% checkout traffic         </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">║</span>
        <span className="text-gray-400">  Exact Rollback Cmd : </span>
        <span className="text-emerald-400">flagsmith flag disable ...      </span>
        <span className="text-dazzling-blue">║{'\n'}</span>
        <span className="text-dazzling-blue">╚══════════════════════════════════════════════════════╝{'\n'}</span>
        <span className="text-gray-400">  Proceed? </span>
        <span className="text-emerald-400 font-bold">[y/N]</span>
        <span className="text-dazzling-blue cursor" />
      </div>
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
// Main Page
// ════════════════════════════════════════════════════════════════════════════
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

  return (
    <div className="relative min-h-screen">
      {/* Background glow layers */}
      <div className="page-glow" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 py-10 sm:px-6 lg:px-8">

        {/* ── Page Header ───────────────────────────────────────────────── */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full
                          bg-dazzling-blue/10 border border-dazzling-blue/30 mb-5">
            <span className="w-2 h-2 rounded-full bg-dazzling-blue animate-pulse" />
            <span className="font-mono text-xs text-dazzling-blue font-semibold tracking-wider uppercase">
              WeMakeDevs × Flagsmith Hackathon — Track 04
            </span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-white mb-3">
            Flagsmith{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-dazzling-blue to-blue-400">
              Safe Release
            </span>
          </h1>
          <p className="text-gray-400 text-base max-w-xl mx-auto leading-relaxed">
            Agent Skill demo — Safe Feature Rollout &amp; Incident Kill-Switch
            with <strong className="text-white">zero redeploy</strong> and{' '}
            <strong className="text-tangerine">97%+ token reduction</strong>.
          </p>
        </div>

        {/* ── Live Status ───────────────────────────────────────────────── */}
        <StatusHeader
          status={status}
          flags={flags}
          onRefresh={fetchFlags}
          refreshing={refreshing}
        />

        {/* ── Feature Cards Row ─────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
          <CheckoutFeatureCard enabled={flags.smart_checkout_v2} />
          <PromoBannerCard
            enabled={flags.legacy_promo_banner}
            onSimulateError={() => setErrorState(true)}
            errorState={errorState}
            onDismissError={() => setErrorState(false)}
          />
        </div>

        {/* ── Token Saver Widget ────────────────────────────────────────── */}
        <div className="mb-5">
          <TokenSaverWidget />
        </div>

        {/* ── Safety Gate Preview ───────────────────────────────────────── */}
        <div className="mb-8">
          <SafetyGatePreview />
        </div>

        {/* ── Workflow Quick Reference ──────────────────────────────────── */}
        <div className="card mb-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-lg">📋</span>
            <h2 className="text-lg font-bold uppercase tracking-wide text-white">
              Skill Workflows — Quick Reference
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Workflow A */}
            <div className="p-4 rounded-xl border border-dazzling-blue/20 bg-dazzling-blue/5">
              <div className="badge-blue mb-3">WORKFLOW A</div>
              <div className="font-bold text-white text-sm mb-2 uppercase tracking-wide">
                Safe Feature Rollout
              </div>
              {[
                'git diff — inspect risky changes',
                'flagsmith flag list --json --jq (audit)',
                'Create / bind flag (Safety Gate)',
                'Wrap code behind flag check',
                'Enable flag + gh pr create',
              ].map((step, i) => (
                <div key={step} className="flex items-start gap-2 text-xs text-gray-400 mb-1.5">
                  <span className="text-dazzling-blue font-mono font-bold flex-shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
            {/* Workflow B */}
            <div className="p-4 rounded-xl border border-tangerine/20 bg-tangerine/5">
              <div className="badge-orange mb-3">WORKFLOW B</div>
              <div className="font-bold text-white text-sm mb-2 uppercase tracking-wide">
                Incident Kill-Switch
              </div>
              {[
                'Gather error log / failing route',
                'rg/grep — trace to flag key',
                'flagsmith flag get --json --jq (verify)',
                'Kill-switch with Safety Gate',
                'flagsmith flag disable + gh issue create',
              ].map((step, i) => (
                <div key={step} className="flex items-start gap-2 text-xs text-gray-400 mb-1.5">
                  <span className="text-tangerine font-mono font-bold flex-shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Footer ───────────────────────────────────────────────────── */}
        <footer className="text-center text-gray-600 text-xs font-mono space-y-1">
          <div>
            <span className="text-dazzling-blue">flagsmith-safe-release</span> — WeMakeDevs × Flagsmith Hackathon Track 04
          </div>
          <div>
            Built with{' '}
            <span className="text-tangerine">Next.js 14</span> ·{' '}
            <span className="text-dazzling-blue">Flagsmith JS SDK</span> ·{' '}
            <span className="text-white">Tailwind CSS</span>
          </div>
        </footer>
      </div>
    </div>
  )
}
