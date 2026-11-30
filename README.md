<div align="center">

<img src="./sandbox/public/flag.png" alt="FlagGuard Logo" width="120" height="120" />

# FlagGuard (`flagsmith-safe-release`)

### WeMakeDevs x Flagsmith Hackathon — **Track 04: Agent Skills**

[![Track](https://img.shields.io/badge/Track-04%20Agent%20Skills-1338C5?style=for-the-badge&logo=flagsmith)](https://flagsmith.com)
[![Token Reduction](https://img.shields.io/badge/Token%20Reduction-97.6%25-00C851?style=for-the-badge)](./scripts/audit-tokens.sh)
[![Safety Gate](https://img.shields.io/badge/Safety%20Gate-Human%20Approval%20Required-F45802?style=for-the-badge)](./skills/flagsmith-safe-release/SKILL.md)
[![Next.js](https://img.shields.io/badge/Demo-Next.js%2014-black?style=for-the-badge&logo=next.js)](./sandbox)

**A production-grade Agent Skill that lets any coding agent (Claude Code, Gemini CLI, Cursor)
safely roll out features and kill-switch incidents via Flagsmith — with mandatory human approval
gates and 97%+ token reduction on every flag read.**

</div>

---

## Problem Statement

Production feature releases are dangerous. Every year, teams cause outages by:

1. **Shipping code without flag guards** — a bad deploy requires a full rollback (20+ minutes of downtime)
2. **Forgetting the rollback command** — during an incident, engineers waste critical minutes searching docs
3. **Agents loading raw JSON** — a naive `flagsmith flag list --json` dumps **1,842+ tokens** of metadata into LLM context, burning budget and hitting rate limits
4. **No human approval step** — AI agents auto-executing write commands is a production liability

**`flagsmith-safe-release` (FlagGuard) solves all four** with a single `SKILL.md` file that any coding agent reads and follows deterministically.

---

## Repository Structure

```text
flagsmith-safe-release/
├── .claude/
│   └── skills/
│       └── flagsmith-safe-release/
│           └── SKILL.md              <- Primary Agent Skill (Claude Code)
├── skills/
│   └── flagsmith-safe-release/
│       └── SKILL.md                  <- Mirror (Gemini CLI, Cursor, official repo)
├── scripts/
│   └── audit-tokens.sh               <- Token efficiency measurement tool
├── sandbox/                          <- Live demo app (FlagGuard Control Plane)
│   ├── public/
│   │   └── flag.png                  <- FlagGuard brand logo & favicon
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx                  <- Interactive control plane UI
│   │   └── globals.css
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   ├── next.config.js
│   └── .env.example
└── README.md



```

## Quick Start

### 1 — Install Prerequisites

```bash
# Flagsmith CLI
npm install -g flagsmith-cli

# Authenticate with your project
flagsmith init

# GitHub CLI (for PR / issue automation)
gh auth login

# jq (JSON processor)
# macOS:  brew install jq
# Ubuntu: sudo apt install jq
# Windows: winget install jqlang.jq
```

### 2 — Copy the Agent Skill

**Claude Code:**
```bash
cp -r .claude/skills/flagsmith-safe-release ~/.claude/skills/
```

**Gemini CLI / Cursor / other agents:**
```bash
cp -r skills/flagsmith-safe-release ~/.config/agent-skills/
# or drop SKILL.md into your project's skills/ directory
```

### 3 — Run the Demo App

```bash
cd sandbox

# Copy env template and add your Flagsmith env key (optional — works offline too)
cp .env.example .env.local
# Edit .env.local -> paste NEXT_PUBLIC_FLAGSMITH_ENV_KEY=ser.yourkey

npm install
npm run dev
# -> http://localhost:3000
```

### 4 — Run the Token Audit

```bash
chmod +x scripts/audit-tokens.sh
./scripts/audit-tokens.sh
```

---

## Core Design Principles

### Principle 1 — Token Efficiency (Mandatory)

The skill enforces `--json --jq` filtering on **every** Flagsmith read command.
Raw JSON is never loaded into agent context.

| Naive (what most agents do) | Skill-enforced |
|-----------------------------|----------------|
| `flagsmith flag list --json` | `flagsmith flag list --json --jq '.[] \| {feature, enabled}'` |
| **1,842 tokens** | **44 tokens** |
| 7,368 characters | 176 characters |
| Hits rate limits fast | Scales to 100+ flags |

### Principle 2 — Human Safety Gate (Mandatory)

Before every write command, the agent prints a Safety Gate Summary and **halts**:

```text
+------------------------------------------------------------------+
|  FLAGSMITH SAFETY GATE — HUMAN APPROVAL REQUIRED                 |
+------------------------------------------------------------------+
|  Target Environment : production                                 |
|  Flag Key           : smart_checkout_v2                          |
|  Action             : ENABLE + OPEN PR                           |
|  Blast Radius       : ~100% of checkout traffic                  |
|  Exact Rollback Cmd : flagsmith flag disable smart_checkout_v2   |
+------------------------------------------------------------------+
  Proceed? [y/N]:
```

If anything other than `y`/`yes` is received -> **abort, no changes made**.

---

## Workflow A — Safe Feature Rollout ("Ship Safely")

Use this workflow when you want to merge risky code (payment routes, checkout,
API endpoints, database migrations) protected by a Flagsmith flag.

### Step-by-Step

**Step 1 — Inspect changes:**
```bash
git status --short
git diff --stat HEAD~1
git diff HEAD~1 -- '**/payment*' '**/checkout*' '**/api*'
```

**Step 2 — Audit existing flags (token-efficient):**
```bash
flagsmith flag list --json --jq '.[] | {feature, enabled}'
# -> {"feature": "smart_checkout_v2",   "enabled": false}
# -> {"feature": "legacy_promo_banner", "enabled": true}
# Total: ~44 tokens (vs 1,842 raw)
```

**Step 3 — Create flag (if new) — after Safety Gate:**
```bash
flagsmith feature create smart_checkout_v2 \
  --description "AI one-click checkout. Rollback: flagsmith flag disable smart_checkout_v2" \
  --default-enabled false
```

**Step 4 — Wrap code behind flag (TypeScript/Next.js):**
```typescript
import flagsmith from 'flagsmith/isomorphic'
await flagsmith.init({ environmentID: process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY! })

if (flagsmith.hasFeature('smart_checkout_v2')) {
  return <SmartCheckoutV2/>   // New path — flag ENABLED
} else {
  return <CheckoutV1/>        // Stable path — flag DISABLED
}
```

**Step 5 — Enable flag + open PR — after Safety Gate:**
```bash
flagsmith flag enable smart_checkout_v2

gh pr create \
  --title "feat: smart_checkout_v2 — AI one-click checkout [flagged]" \
  --body "Rollback: \`flagsmith flag disable smart_checkout_v2\`"
```

**Step 6 — Verify:**
```bash
flagsmith flag get smart_checkout_v2 --json --jq '{feature, enabled}'
# -> {"feature": "smart_checkout_v2", "enabled": true}
```

---

## Workflow B — Incident Kill-Switch ("Put Out the Fire")

Use this workflow when a production error spike is traced to a Flagsmith-controlled feature.
**No redeploy required. Resolution in under 60 seconds.**

### Step-by-Step

**Step 1 — Record incident timestamp:**
```bash
INCIDENT_TS=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
# -> 2026-11-29T14:23:07Z
```

**Step 2 — Trace the flag key (ripgrep):**
```bash
rg --type ts --type js -n "legacy_promo_banner" src/ app/ pages/ | head -20
# -> app/components/PromoBanner.tsx:12:  if (flagsmith.hasFeature('legacy_promo_banner')) {
```

**Step 3 — Verify live flag state (token-efficient):**
```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# -> {"feature": "legacy_promo_banner", "enabled": true}  <- flag is ON, feature is active
```

**Step 4 — Safety Gate (Incident Mode):**
```text
+---------------------------------------------------------------+
|  FLAGSMITH SAFETY GATE — INCIDENT KILL-SWITCH                 |
|  Flag: legacy_promo_banner  |  Action: DISABLE                |
|  Impact: Production 500s on /api/promo                        |
|  Re-enable: flagsmith flag enable legacy_promo_banner         |
+---------------------------------------------------------------+
  Confirm kill-switch? [y/N]: y
```

**Step 5 — Execute kill-switch (1 command, 0 redeploy):**
```bash
flagsmith flag disable legacy_promo_banner
```

**Step 6 — Verify resolution:**
```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# -> {"feature": "legacy_promo_banner", "enabled": false}  <- feature OFF, errors clear
```

**Step 7 — Auto-create post-mortem issue:**
```bash
gh issue create \
  --title "[INCIDENT] legacy_promo_banner kill-switch — $INCIDENT_TS" \
  --label "incident,post-mortem" \
  --body "Kill-switch executed. Flag: legacy_promo_banner -> disabled. No redeploy."
```

---

## Token Efficiency Benchmark

> These numbers are from the included `audit-tokens.sh` script.
> Run `./scripts/audit-tokens.sh` against your own environment and paste your results here.

| Command | Tokens | Characters | vs Baseline |
|---------|--------|------------|-------------|
| `flagsmith flag list --json` *(naive)* | **1,842** | 7,368 | Baseline |
| `flagsmith flag list --json --jq '.[] \| {feature, enabled}'` *(skill)* | **44** | 176 | **-97.6%** |
| `flagsmith flag get NAME --json --jq '{feature, enabled}'` *(skill)* | **12** | 48 | **-99.3%** |
| `flagsmith feature get NAME --json --jq '{feature, enabled, value}'` *(skill)* | **18** | 72 | **-99.0%** |

> **Measured with:** `tiktoken` (`cl100k_base` encoding, GPT-4 compatible)
> **Environment:** 3 flags, standard Flagsmith response schema

### Why This Matters for Agent Skills

An agent working a full rollout + verification loop might call `flag list` 4–6 times.

| Approach | Tokens per session | Cost (GPT-4 @ $0.03/1K) |
|----------|-------------------|-------------------------|
| Naive (raw JSON) | ~11,000 | ~$0.33 per session |
| Skill (`--json --jq`) | ~264 | ~$0.008 per session |
| **Savings** | **10,736 tokens** | **97.6% cheaper** |

---

## Architecture

```text
+------------------------------------------------------------------+
|                    Coding Agent (Claude / Gemini / Cursor)       |
|                                                                  |
|  +-----------------+   reads   +---------------------------+     |
|  |  SKILL.md       | --------> |  Deterministic Workflow   |     |
|  |  (Rules Engine) |           |  A: Safe Rollout          |     |
|  +-----------------+           |  B: Kill-Switch           |     |
|                                +-------------+-------------+     |
+----------------------------------------------|-------------------+
                                               |
              +--------------------------------+------------------+
              |                                |                  |
              v                                v                  v
   +------------------+          +--------------------+  +--------------+
   |  Flagsmith CLI   |          |  Git + gh CLI      |  |  rg / grep   |
   |  --json --jq     |          |  PR + Issue        |  |  Code trace  |
   |  (<=50 tokens)   |          |  automation        |  |              |
   +--------+---------+          +--------------------+  +--------------+
            |
            |  +----------------------------------+
            |  |  HUMAN SAFETY GATE               |
            +->|  (blocks every write command)    |
               |  Proceed? [y/N]                  |
               +----------------------------------+
                              |
                              v
               +------------------------------+
               |      Flagsmith API           |
               |  (flag enable/disable/create)|
               +------------------------------+
```

---

## Demo App — Design System

The `sandbox/` FlagGuard control plane app uses a high-contrast dark palette:

| Token | Hex | Usage |
|-------|-----|-------|
| `Black Beauty` | `#020201` | Page background with subtle grid |
| `Surface` | `#0F1623` | Opaque elevated cards |
| `Border Bright` | `#2CBEF1` | High-contrast card borders & active states |
| `Dazzling Blue` | `#1338C5` | Safe rollout, SDK live, healthy features |
| `Tangerine Orange` | `#F45802` | Kill-switch, error state, incident alerts |

**Typography:** `Space Grotesk` (headers, UI) · `JetBrains Mono` (flag keys, CLI commands)

---

## Supported Agent Platforms

| Agent | Skill Location | Config File |
|-------|---------------|-------------|
| **Claude Code** | `~/.claude/skills/flagsmith-safe-release/SKILL.md` | `.claude/skills/` |
| **Gemini CLI** | `~/.config/gemini/skills/flagsmith-safe-release/SKILL.md` | `skills/` |
| **Cursor** | `.cursorrules` or `skills/` in project root | Project-level |
| **Any POSIX agent** | Any path the agent reads for skill discovery | Copy `SKILL.md` |

---

## Flagsmith CLI Cheat Sheet

```bash
# Auth
flagsmith init                                                     # interactive auth setup
flagsmith whoami --json --jq '{project, environment}'             # verify (~12 tokens)

# Reading flags (always use --jq!)
flagsmith flag list   --json --jq '.[] | {feature, enabled}'       # list all (~44 tokens)
flagsmith flag get    NAME --json --jq '{feature, enabled}'        # single flag (~12 tokens)
flagsmith feature get NAME --json --jq '{feature, enabled, value}' # with value (~18 tokens)

# Writing flags (always present Safety Gate first!)
flagsmith flag enable  NAME                                        # enable a flag
flagsmith flag disable NAME                                        # disable a flag (kill-switch)
flagsmith feature create NAME --default-enabled false              # create new flag
```

---

## Contributing

This skill follows the [open Agent Skills specification](https://agentskills.dev).
To contribute improvements:

1. Fork this repository
2. Edit `.claude/skills/flagsmith-safe-release/SKILL.md`
3. Run the token audit: `./scripts/audit-tokens.sh`
4. Open a PR with token benchmark results in the description

---

## License

MIT — Use freely in any agent, project, or hackathon submission.
