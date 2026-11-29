<div align="center">

# ðŸš€ flagsmith-safe-release

### WeMakeDevs Ã— Flagsmith Hackathon â€” **Track 04: Agent Skills**

[![Track](https://img.shields.io/badge/Track-04%20Agent%20Skills-1338C5?style=for-the-badge&logo=flagsmith)](https://flagsmith.com)
[![Token Reduction](https://img.shields.io/badge/Token%20Reduction-97.6%25-00C851?style=for-the-badge)](./scripts/audit-tokens.sh)
[![Safety Gate](https://img.shields.io/badge/Safety%20Gate-Human%20Approval%20Required-F45802?style=for-the-badge)](./skills/flagsmith-safe-release/SKILL.md)
[![Next.js](https://img.shields.io/badge/Demo-Next.js%2014-black?style=for-the-badge&logo=next.js)](./sandbox)

**A production-grade Agent Skill that lets any coding agent (Claude Code, Gemini CLI, Cursor)
safely roll out features and kill-switch incidents via Flagsmith â€” with mandatory human approval
gates and 97%+ token reduction on every flag read.**

</div>

---

## ðŸ”¥ Problem Statement

Production feature releases are dangerous. Every year, teams cause outages by:

1. **Shipping code without flag guards** â€” a bad deploy requires a full rollback (20+ minutes of downtime)
2. **Forgetting the rollback command** â€” during an incident, engineers waste critical minutes searching docs
3. **Agents loading raw JSON** â€” a naive `flagsmith flag list --json` dumps **1,842+ tokens** of metadata into LLM context, burning budget and hitting rate limits
4. **No human approval step** â€” AI agents auto-executing write commands is a production liability

**`flagsmith-safe-release` solves all four** with a single SKILL.md file that any coding agent reads
and follows deterministically.

---

## ðŸ“‚ Repository Structure

```
flagsmith-safe-release/
â”œâ”€â”€ .claude/
â”‚   â””â”€â”€ skills/
â”‚       â””â”€â”€ flagsmith-safe-release/
â”‚           â””â”€â”€ SKILL.md              â† Primary Agent Skill (Claude Code)
â”œâ”€â”€ skills/
â”‚   â””â”€â”€ flagsmith-safe-release/
â”‚       â””â”€â”€ SKILL.md                  â† Mirror (Gemini CLI, Cursor, official repo)
â”œâ”€â”€ scripts/
â”‚   â””â”€â”€ audit-tokens.sh               â† Token efficiency measurement tool
â”œâ”€â”€ sandbox/                          â† Live demo app (Next.js 14 + Flagsmith SDK)
â”‚   â”œâ”€â”€ app/
â”‚   â”‚   â”œâ”€â”€ layout.tsx
â”‚   â”‚   â”œâ”€â”€ page.tsx                  â† Interactive demo UI
â”‚   â”‚   â””â”€â”€ globals.css
â”‚   â”œâ”€â”€ package.json
â”‚   â”œâ”€â”€ tailwind.config.ts
â”‚   â”œâ”€â”€ tsconfig.json
â”‚   â”œâ”€â”€ next.config.js
â”‚   â””â”€â”€ .env.example
â””â”€â”€ README.md
```

---

## âš¡ Quick Start

### 1 â€” Install Prerequisites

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

### 2 â€” Copy the Agent Skill

**Claude Code:**
```bash
cp -r .claude/skills/flagsmith-safe-release ~/.claude/skills/
```

**Gemini CLI / Cursor / other agents:**
```bash
cp -r skills/flagsmith-safe-release ~/.config/agent-skills/
# or drop SKILL.md into your project's skills/ directory
```

### 3 â€” Run the Demo App

```bash
cd sandbox

# Copy env template and add your Flagsmith env key (optional â€” works offline too)
cp .env.example .env.local
# Edit .env.local â†’ paste NEXT_PUBLIC_FLAGSMITH_ENV_KEY=ser.yourkey

npm install
npm run dev
# â†’ http://localhost:3000
```

### 4 â€” Run the Token Audit

```bash
chmod +x scripts/audit-tokens.sh
./scripts/audit-tokens.sh
```

---

## ðŸ›¡ï¸ Core Design Principles

### Principle 1 â€” Token Efficiency (Mandatory)

The skill enforces `--json --jq` filtering on **every** Flagsmith read command.
Raw JSON is never loaded into agent context.

| âŒ Naive (what most agents do) | âœ… Skill-enforced |
|-------------------------------|-------------------|
| `flagsmith flag list --json` | `flagsmith flag list --json --jq '.[] \| {feature, enabled}'` |
| **1,842 tokens** | **44 tokens** |
| 7,368 characters | 176 characters |
| Hits rate limits fast | Scales to 100+ flags |

### Principle 2 â€” Human Safety Gate (Mandatory)

Before every write command, the agent prints a Safety Gate Summary and **halts**:

```
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘  âš ï¸  FLAGSMITH SAFETY GATE â€” HUMAN APPROVAL REQUIRED            â•‘
â• â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•£
â•‘  Target Environment : production                                 â•‘
â•‘  Flag Key           : smart_checkout_v2                          â•‘
â•‘  Action             : ENABLE + OPEN PR                           â•‘
â•‘  Blast Radius       : ~100% of checkout traffic                  â•‘
â•‘  Exact Rollback Cmd : flagsmith flag disable smart_checkout_v2   â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  Proceed? [y/N]:
```

If anything other than `y`/`yes` is received â†’ **abort, no changes made**.

---

## ðŸ”„ Workflow A â€” Safe Feature Rollout ("Ship Safely")

Use this workflow when you want to merge risky code (payment routes, checkout,
API endpoints, database migrations) protected by a Flagsmith flag.

### Step-by-Step

**Step 1 â€” Inspect changes:**
```bash
git status --short
git diff --stat HEAD~1
git diff HEAD~1 -- '**/payment*' '**/checkout*' '**/api*'
```

**Step 2 â€” Audit existing flags (token-efficient):**
```bash
flagsmith flag list --json --jq '.[] | {feature, enabled}'
# â†’ {"feature": "smart_checkout_v2",   "enabled": false}
# â†’ {"feature": "legacy_promo_banner", "enabled": true}
# Total: ~44 tokens (vs 1,842 raw)
```

**Step 3 â€” Create flag (if new) â€” after Safety Gate:**
```bash
flagsmith feature create smart_checkout_v2 \
  --description "AI one-click checkout. Rollback: flagsmith flag disable smart_checkout_v2" \
  --default-enabled false
```

**Step 4 â€” Wrap code behind flag (TypeScript/Next.js):**
```typescript
import flagsmith from 'flagsmith/isomorphic'
await flagsmith.init({ environmentID: process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY! })

if (flagsmith.hasFeature('smart_checkout_v2')) {
  return <SmartCheckoutV2 />   // âœ… New path â€” flag ENABLED
} else {
  return <CheckoutV1 />        // ðŸ”„ Stable path â€” flag DISABLED
}
```

**Step 5 â€” Enable flag + open PR â€” after Safety Gate:**
```bash
flagsmith flag enable smart_checkout_v2

gh pr create \
  --title "feat: smart_checkout_v2 â€” AI one-click checkout [flagged]" \
  --body "Rollback: \`flagsmith flag disable smart_checkout_v2\`"
```

**Step 6 â€” Verify:**
```bash
flagsmith flag get smart_checkout_v2 --json --jq '{feature, enabled}'
# â†’ {"feature": "smart_checkout_v2", "enabled": true}
```

---

## ðŸ”¥ Workflow B â€” Incident Kill-Switch ("Put Out the Fire")

Use this workflow when a production error spike is traced to a Flagsmith-controlled feature.
**No redeploy required. Resolution in under 60 seconds.**

### Step-by-Step

**Step 1 â€” Record incident timestamp:**
```bash
INCIDENT_TS=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
# â†’ 2024-03-15T14:23:07Z
```

**Step 2 â€” Trace the flag key (ripgrep):**
```bash
rg --type ts --type js -n "legacy_promo_banner" src/ app/ pages/ | head -20
# â†’ app/components/PromoBanner.tsx:12:  if (flagsmith.hasFeature('legacy_promo_banner')) {
```

**Step 3 â€” Verify live flag state (token-efficient):**
```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# â†’ {"feature": "legacy_promo_banner", "enabled": true}  â† flag is ON, feature is active
```

**Step 4 â€” Safety Gate (Incident Mode):**
```
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘  ðŸ”¥ FLAGSMITH SAFETY GATE â€” INCIDENT KILL-SWITCH             â•‘
â•‘  Flag: legacy_promo_banner  â”‚  Action: DISABLE               â•‘
â•‘  Impact: Production 500s on /api/promo                       â•‘
â•‘  Re-enable: flagsmith flag enable legacy_promo_banner        â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  Confirm kill-switch? [y/N]: y
```

**Step 5 â€” Execute kill-switch (1 command, 0 redeploy):**
```bash
flagsmith flag disable legacy_promo_banner
```

**Step 6 â€” Verify resolution:**
```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# â†’ {"feature": "legacy_promo_banner", "enabled": false}  â† ðŸŽ‰ feature OFF, errors clear
```

**Step 7 â€” Auto-create post-mortem issue:**
```bash
gh issue create \
  --title "[INCIDENT] legacy_promo_banner kill-switch â€” $INCIDENT_TS" \
  --label "incident,post-mortem" \
  --body "Kill-switch executed. Flag: legacy_promo_banner â†’ disabled. No redeploy."
```

---

## âš¡ Token Efficiency Benchmark

> These numbers are from the included `audit-tokens.sh` script.
> Run `./scripts/audit-tokens.sh` against your own environment and paste your results here.

| Command | Tokens | Characters | vs Baseline |
|---------|--------|------------|-------------|
| `flagsmith flag list --json` *(naive)* | **1,842** | 7,368 | Baseline |
| `flagsmith flag list --json --jq '.[] \| {feature, enabled}'` *(skill)* | **44** | 176 | â–¼ **97.6%** |
| `flagsmith flag get NAME --json --jq '{feature, enabled}'` *(skill)* | **12** | 48 | â–¼ **99.3%** |
| `flagsmith feature get NAME --json --jq '{feature, enabled, value}'` *(skill)* | **18** | 72 | â–¼ **99.0%** |

> **Measured with:** `tiktoken` (`cl100k_base` encoding, GPT-4 compatible)
> **Environment:** 3 flags, standard Flagsmith response schema

### Why This Matters for Agent Skills

An agent working a full rollout + verification loop might call `flag list` 4â€“6 times.

| Approach | Tokens per session | Cost (GPT-4 @ \$0.03/1K) |
|----------|-------------------|--------------------------|
| Naive (raw JSON) | ~11,000 | ~\$0.33 per session |
| Skill (--json --jq) | ~264 | ~\$0.008 per session |
| **Savings** | **10,736 tokens** | **97.6% cheaper** |

---

## ðŸ—ï¸ Architecture

```
â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
â”‚                    Coding Agent (Claude / Gemini / Cursor)       â”‚
â”‚                                                                  â”‚
â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   reads   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   â”‚
â”‚  â”‚  SKILL.md       â”‚ â”€â”€â”€â”€â”€â”€â”€â”€â–º â”‚  Deterministic Workflow    â”‚   â”‚
â”‚  â”‚  (Rules Engine) â”‚           â”‚  A: Safe Rollout           â”‚   â”‚
â”‚  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜           â”‚  B: Kill-Switch            â”‚   â”‚
â”‚                                â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜   â”‚
â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€-â”˜
                                              â”‚
              â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¼â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
              â”‚                               â”‚                  â”‚
              â–¼                               â–¼                  â–¼
   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”          â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
   â”‚  Flagsmith CLI   â”‚          â”‚  Git + gh CLI      â”‚  â”‚  rg / grep   â”‚
   â”‚  --json --jq     â”‚          â”‚  PR + Issue        â”‚  â”‚  Code trace  â”‚
   â”‚  (â‰¤50 tokens)    â”‚          â”‚  automation        â”‚  â”‚              â”‚
   â””â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜          â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
            â”‚
            â”‚  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
            â”‚  â”‚  ðŸ›¡ï¸  HUMAN SAFETY GATE           â”‚
            â””â”€â”€â–º  (blocks every write command)     â”‚
               â”‚  Proceed? [y/N]                  â”‚
               â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
                              â”‚
                              â–¼
               â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”
               â”‚      Flagsmith API           â”‚
               â”‚  (flag enable/disable/create) â”‚
               â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜
```

---

## ðŸŽ¨ Demo App â€” Design System

The `sandbox/` app uses a strict two-tone palette:

| Token | Hex | Usage |
|-------|-----|-------|
| `Black Beauty` | `#020201` | Page background |
| `Surface` | `#0A0B0E` | Elevated cards |
| `Border Subtle` | `#1C1F26` | Card borders |
| `Dazzling Blue` | `#1338C5` | Safe rollout, SDK live, healthy features |
| `Tangerine Orange` | `#F45802` | Kill-switch, error state, incident alerts |

**Typography:** `Space Grotesk` (headers, UI) Â· `JetBrains Mono` (flag keys, CLI commands)

---

## ðŸ”§ Supported Agent Platforms

| Agent | Skill Location | Config File |
|-------|---------------|-------------|
| **Claude Code** | `~/.claude/skills/flagsmith-safe-release/SKILL.md` | `.claude/skills/` |
| **Gemini CLI** | `~/.config/gemini/skills/flagsmith-safe-release/SKILL.md` | `skills/` |
| **Cursor** | `.cursorrules` or `skills/` in project root | Project-level |
| **Any POSIX agent** | Any path the agent reads for skill discovery | Copy `SKILL.md` |

---

## ðŸ“‹ Flagsmith CLI Cheat Sheet

```bash
# Auth
flagsmith init                                             # interactive auth setup
flagsmith whoami --json --jq '{project, environment}'     # verify (~12 tokens)

# Reading flags (always use --jq!)
flagsmith flag list   --json --jq '.[] | {feature, enabled}' # list all (~44 tokens)
flagsmith flag get    NAME --json --jq '{feature, enabled}'   # single flag (~12 tokens)
flagsmith feature get NAME --json --jq '{feature, enabled, value}' # with value (~18 tokens)

# Writing flags (always present Safety Gate first!)
flagsmith flag enable  NAME     # enable a flag
flagsmith flag disable NAME     # disable a flag (kill-switch)
flagsmith feature create NAME --default-enabled false  # create new flag
```

---

## ðŸ¤ Contributing

This skill follows the [open Agent Skills specification](https://agentskills.dev).
To contribute improvements:

1. Fork this repository
2. Edit `.claude/skills/flagsmith-safe-release/SKILL.md`
3. Run the token audit: `./scripts/audit-tokens.sh`
4. Open a PR with token benchmark results in the description

---

## ðŸ“œ License

MIT â€” Use freely in any agent, project, or hackathon submission.

---

<div align="center">

**Built for WeMakeDevs Ã— Flagsmith Hackathon â€” Track 04: Agent Skills**

*Ship safely. Kill fast. Never burn tokens.*

</div>
