---
name: flagsmith-safe-release
description: >
  Use this skill whenever the user wants to safely release a new feature,
  enable or disable a Flagsmith feature flag, respond to a production incident
  by killing a broken feature without a redeploy, or audit the blast radius of
  any flag mutation. Also activate when the user asks to "ship safely",
  "rollout behind a flag", "kill-switch a feature", "disable the flag", or
  "flag this route". This skill enforces the Human Safety Gate before every
  write command and enforces token-efficient `--json --jq` filtering on every
  read command.
version: "1.0.0"
author: flagsmith-safe-release (WeMakeDevs Ã— Flagsmith Hackathon â€“ Track 04)
tools:
  - flagsmith   # Flagsmith CLI  (npm i -g flagsmith-cli  OR  pip install flagsmith-cli)
  - git
  - gh          # GitHub CLI
  - rg          # ripgrep  (fallback: grep -r)
  - jq          # JSON processor (pre-installed on most CI images)
---

# Flagsmith Safe Release & Incident Kill-Switch Skill

> **Token Contract:** Every `flagsmith` read command in this skill pipes through
> `--json --jq '<selector>'` so that only the minimum required fields reach the
> agent context. Raw JSON output (â‰ˆ1,800+ tokens per environment) is **never**
> loaded. Expected token cost per command: **â‰¤ 50 tokens**.

---

## Prerequisites

```bash
# 1 â€” Install Flagsmith CLI (pick one)
npm install -g flagsmith-cli           # Node 18+
pip install flagsmith-cli              # Python 3.9+

# 2 â€” Authenticate
flagsmith init                         # interactive: paste your API key + env key

# 3 â€” Verify auth
flagsmith whoami --json --jq '{project, environment}'
# â†’ {"project": "my-app", "environment": "production"}

# 4 â€” GitHub CLI (for PR / issue automation)
gh auth login
```

---

## Mandatory Operational Rules

### Rule 1 â€” Token Efficiency (NEVER skip)

| âŒ Forbidden                        | âœ… Required                                                            |
|-------------------------------------|-----------------------------------------------------------------------|
| `flagsmith flag list --json`        | `flagsmith flag list --json --jq '.[] \| {feature, enabled}'`           |
| `flagsmith feature get NAME --json` | `flagsmith feature get NAME --json --jq '{feature, enabled, value}'`    |
| Piping raw JSON to context          | Always extract the minimal fields you actually need                   |

### Rule 2 â€” Human Safety Gate (NEVER skip)

Before executing **any** write or mutation command (`flag enable`, `flag disable`,
`feature create`, `gh pr create`, `gh issue create`), the agent MUST:

1. Print the **Safety Gate Summary** block (see template below).
2. **HALT** â€” do not proceed until the human types `y` or `yes`.
3. If the human types anything else (or nothing), **abort the entire workflow**
   and print `ðŸ›‘ Aborted. No changes were made.`

**Safety Gate Summary Template:**
```
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘  âš ï¸  FLAGSMITH SAFETY GATE â€” HUMAN APPROVAL REQUIRED            â•‘
â• â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•£
â•‘  Target Environment : <env>                                      â•‘
â•‘  Flag Key           : <flag_key>                                 â•‘
â•‘  Action             : <ENABLE | DISABLE | CREATE | PR | ISSUE>  â•‘
â•‘  Blast Radius       : <estimated % of users / services affected> â•‘
â•‘  Exact Rollback Cmd : flagsmith flag <enable|disable> <flag_key> â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  Proceed? [y/N]:
```

---

## Workflow A â€” Safe Feature Rollout ("Ship Safely")

Use when: a user wants to merge risky new code (payment, checkout, API route,
database migration) with a feature flag guard so it can be toggled without
a redeploy.

### Step A-1 â€” Inspect recent changes

```bash
# See what changed, focus on high-risk paths
git status --short
git diff --stat HEAD~1
git diff HEAD~1 -- '**/payment*' '**/checkout*' '**/api*'
```

Identify files that touch: payments, checkouts, auth, pricing, promotions,
external API calls, or database migrations. These are **flag candidates**.

### Step A-2 â€” Audit existing flags (token-efficient)

```bash
flagsmith flag list --json --jq '.[] | {feature, enabled}'
```

Expected output (â‰ˆ 45 tokens for 5 flags):
```json
{"feature": "smart_checkout_v2",   "enabled": false}
{"feature": "legacy_promo_banner", "enabled": true}
{"feature": "dark_mode_beta",      "enabled": false}
```

Determine whether the target flag already exists. If it does, skip Step A-3.

### Step A-3 â€” Create the feature flag (if new)

> **Safety Gate required before this step.**

```bash
# Safety Gate Summary â†’ wait for [y/N]

flagsmith feature create smart_checkout_v2 \
  --description "AI-powered one-click checkout (v2). Rollback: flagsmith flag disable smart_checkout_v2" \
  --default-enabled false
```

### Step A-4 â€” Wrap new code behind the flag

The agent edits the source file to gate the risky code behind the flag check.
Use the idiomatic pattern for the detected language/framework:

**TypeScript / Next.js:**
```typescript
import flagsmith from 'flagsmith/isomorphic';

await flagsmith.init({ environmentID: process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY! });

if (flagsmith.hasFeature('smart_checkout_v2')) {
  // âœ… New AI checkout path â€” only active when flag is ENABLED
  return <SmartCheckoutV2 />;
} else {
  // ðŸ”„ Stable v1 checkout path
  return <CheckoutV1 />;
}
```

**Python / Flask:**
```python
from flagsmith import Flagsmith
client = Flagsmith(environment_key=os.environ["FLAGSMITH_ENV_KEY"])
flags = client.get_environment_flags()
if flags.is_feature_enabled("smart_checkout_v2"):
    return smart_checkout_v2_handler(request)
return checkout_v1_handler(request)
```

**Node.js / Express:**
```javascript
const { Flagsmith } = require('flagsmith-nodejs');
const flagsmith = new Flagsmith({ environmentKey: process.env.FLAGSMITH_ENV_KEY });
const flags = await flagsmith.getEnvironmentFlags();
if (flags.isFeatureEnabled('smart_checkout_v2')) {
  return smartCheckoutV2(req, res);
}
return checkoutV1(req, res);
```

Commit the guarded code:
```bash
git add -p                                      # stage only the flag-guarded diff
git commit -m "feat: gate smart_checkout_v2 behind Flagsmith flag

Flag key : smart_checkout_v2
State    : disabled (safe default)
Rollback : flagsmith flag disable smart_checkout_v2"
```

### Step A-5 â€” Safety Gate + Enable flag + Open PR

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

Upon `y`:
```bash
flagsmith flag enable smart_checkout_v2

gh pr create \
  --title "feat: smart_checkout_v2 â€” AI one-click checkout [flagged]" \
  --body "## Summary
Introduces AI-powered one-click checkout behind a Flagsmith feature flag.

## Flag Details
| Key | Environment | State After Merge |
|-----|-------------|-------------------|
| \`smart_checkout_v2\` | production | âœ… Enabled |

## Rollback (zero-deploy, instant)
\`\`\`bash
flagsmith flag disable smart_checkout_v2
\`\`\`

## Token-efficient flag verification
\`\`\`bash
flagsmith flag get smart_checkout_v2 --json --jq '{feature, enabled}'
\`\`\`" \
  --assignee @me
```

### Step A-6 â€” Verify post-enable state

```bash
flagsmith flag get smart_checkout_v2 --json --jq '{feature, enabled}'
# â†’ {"feature": "smart_checkout_v2", "enabled": true}
```

âœ… **Workflow A complete.** The feature is live. Any issue â†’ run rollback:
```bash
flagsmith flag disable smart_checkout_v2
```

---

## Workflow B â€” Incident Kill-Switch ("Put Out the Fire")

Use when: a user reports a production 5xx error spike, a broken feature,
degraded performance, or asks to "disable", "kill", or "turn off" a feature
immediately without a redeploy.

### Step B-1 â€” Gather incident signal

Collect from the user (or infer from logs):
- The failing **route** (e.g., `/api/promo`, `/checkout`)
- The **error log** snippet or exception message
- Or the **feature name** (e.g., "the promo banner is crashing")

Timestamp the incident:
```bash
INCIDENT_TS=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
echo "Incident opened: $INCIDENT_TS"
```

### Step B-2 â€” Trace broken code to Flagsmith flag key

```bash
# Search codebase for the failing route/component (use rg if available, else grep)
rg --type ts --type js -n "legacy_promo_banner|promo" src/ app/ pages/ \
  | head -30

# Fallback if rg not installed:
grep -r "legacy_promo_banner" --include="*.ts" --include="*.tsx" \
     --include="*.js" --include="*.jsx" -n src/ app/ pages/ | head -30
```

This surfaces the exact file(s) and line numbers where the flag is checked.
Record: `ROOT_CAUSE_FILE` and `ROOT_CAUSE_LINE`.

### Step B-3 â€” Verify live flag state (token-efficient)

```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# â†’ {"feature": "legacy_promo_banner", "enabled": true}
```

Confirm the flag is **enabled** (i.e., the broken feature is currently ON).

### Step B-4 â€” Safety Gate (Incident Mode)

```
â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—
â•‘  ðŸ”¥ FLAGSMITH SAFETY GATE â€” INCIDENT KILL-SWITCH                â•‘
â• â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•£
â•‘  Target Environment : production                                 â•‘
â•‘  Flag Key           : legacy_promo_banner                        â•‘
â•‘  Action             : DISABLE (kill-switch)                      â•‘
â•‘  Active Impact      : Production error spike on /api/promo       â•‘
â•‘  Re-enable Cmd      : flagsmith flag enable legacy_promo_banner  â•‘
â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
  Confirm kill-switch? [y/N]:
```

### Step B-5 â€” Execute kill-switch

Upon `y` â€” single command, instant, zero redeploy:
```bash
flagsmith flag disable legacy_promo_banner
```

### Step B-6 â€” Verify kill-switch success

```bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
# â†’ {"feature": "legacy_promo_banner", "enabled": false}
```

âœ… Feature is OFF. Error spike should clear within seconds (SDK poll interval).

### Step B-7 â€” Auto-create post-mortem GitHub issue

```bash
gh issue create \
  --title "[INCIDENT] legacy_promo_banner kill-switch â€” $INCIDENT_TS" \
  --label "incident,post-mortem" \
  --body "## Incident Summary
**Opened :** $INCIDENT_TS
**Resolved:** $(date -u '+%Y-%m-%dT%H:%M:%SZ')
**Method  :** Flagsmith kill-switch (zero redeploy)

## Root Cause
| Field | Value |
|-------|-------|
| Flag Key | \`legacy_promo_banner\` |
| Root Cause File | \`$ROOT_CAUSE_FILE:$ROOT_CAUSE_LINE\` |
| Flag State Before | \`enabled: true\` |
| Flag State After  | \`enabled: false\` |

## Kill-Switch Command Executed
\`\`\`bash
flagsmith flag disable legacy_promo_banner
\`\`\`

## Rollback / Re-enable
\`\`\`bash
flagsmith flag enable legacy_promo_banner
\`\`\`

## Action Items
- [ ] Root cause analysis on \`$ROOT_CAUSE_FILE\`
- [ ] Add integration test to prevent regression
- [ ] Review flag rollout strategy for gradual % rollout
- [ ] Update runbook with this incident

## Token-Efficient State Verification
\`\`\`bash
flagsmith flag get legacy_promo_banner --json --jq '{feature, enabled}'
\`\`\`"
```

âœ… **Workflow B complete.** Incident resolved. Post-mortem issue created.

---

## Quick Reference

| Task | Command |
|------|---------|
| List all flags (token-efficient) | `flagsmith flag list --json --jq '.[] \| {feature, enabled}'` |
| Get single flag state | `flagsmith flag get <name> --json --jq '{feature, enabled}'` |
| Get flag + value | `flagsmith feature get <name> --json --jq '{feature, enabled, value}'` |
| Enable flag (after Safety Gate) | `flagsmith flag enable <name>` |
| Disable flag (after Safety Gate) | `flagsmith flag disable <name>` |
| Create flag (disabled by default) | `flagsmith feature create <name> --default-enabled false` |
| Verify auth | `flagsmith whoami --json --jq '{project, environment}'` |

---

## Error Handling

| Symptom | Diagnosis | Fix |
|---------|-----------|-----|
| `flagsmith: command not found` | CLI not installed | `npm i -g flagsmith-cli` |
| `401 Unauthorized` | Bad API key | `flagsmith init` (re-authenticate) |
| `Flag not found` | Key typo or wrong env | `flagsmith flag list --json --jq '.[] \| {feature}'` to list valid keys |
| `jq: command not found` | jq not installed | `apt install jq` / `brew install jq` |
| `gh: authentication required` | GH CLI not authed | `gh auth login` |

---

## Safety Contract

This skill guarantees:
1. **No flag mutation without human approval** â€” the Safety Gate cannot be bypassed.
2. **No raw JSON in context** â€” `--json --jq` is mandatory on every read.
3. **Every PR and issue embeds the exact rollback command** â€” zero guesswork during incidents.
4. **All changes are reversible in one command** â€” rollback is always surfaced before the action.
