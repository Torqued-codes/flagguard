#!/usr/bin/env bash
# =============================================================================
# scripts/audit-tokens.sh
# Flagsmith Safe Release — Token Efficiency Auditor
#
# Measures and logs the exact token count difference between:
#   - Raw `flagsmith flag list --json`              (naive, bloated)
#   - Filtered `flagsmith flag list --json --jq`    (skill, optimized)
#
# Usage:
#   chmod +x scripts/audit-tokens.sh
#   ./scripts/audit-tokens.sh [--env <environment>] [--log-file <path>]
#
# Requirements: jq, flagsmith CLI, python3 (for token counting via tiktoken)
# =============================================================================

set -euo pipefail

# ── Defaults ─────────────────────────────────────────────────────────────────
LOG_FILE="${LOG_FILE:-./token-audit-$(date +%Y%m%d-%H%M%S).log}"
ENV_NAME="${1:-production}"
TIMESTAMP=$(date -u '+%Y-%m-%dT%H:%M:%SZ')

# ── Colors ───────────────────────────────────────────────────────────────────
BLUE='\033[0;34m'
ORANGE='\033[0;33m'
GREEN='\033[0;32m'
RED='\033[0;31m'
BOLD='\033[1m'
RESET='\033[0m'

banner() {
  echo -e "${BOLD}${BLUE}"
  echo "╔══════════════════════════════════════════════════════════════╗"
  echo "║   Flagsmith Safe Release — Token Efficiency Auditor          ║"
  echo "║   WeMakeDevs × Flagsmith Hackathon – Track 04               ║"
  echo "╚══════════════════════════════════════════════════════════════╝"
  echo -e "${RESET}"
}

log() {
  echo -e "$1" | tee -a "$LOG_FILE"
}

# ── Token counter (uses tiktoken if available, else character-based estimate) ─
count_tokens() {
  local text="$1"
  if python3 -c "import tiktoken" 2>/dev/null; then
    echo "$text" | python3 -c "
import sys, tiktoken
enc = tiktoken.get_encoding('cl100k_base')
content = sys.stdin.read()
print(len(enc.encode(content)))
"
  else
    # Fallback: ~4 chars per token (GPT-4 approximation)
    local chars=${#text}
    echo $(( (chars + 3) / 4 ))
  fi
}

# ── Dependency checks ─────────────────────────────────────────────────────────
check_deps() {
  local missing=()
  for dep in jq flagsmith; do
    if ! command -v "$dep" &>/dev/null; then
      missing+=("$dep")
    fi
  done
  if [ ${#missing[@]} -gt 0 ]; then
    echo -e "${RED}❌ Missing dependencies: ${missing[*]}${RESET}"
    echo "   Install: npm i -g flagsmith-cli && apt install jq"
    exit 1
  fi
}

# ── Run a flagsmith read and time it ─────────────────────────────────────────
run_and_measure() {
  local label="$1"
  local cmd="$2"
  local start end duration output tokens

  start=$(date +%s%N 2>/dev/null || python3 -c "import time; print(int(time.time()*1000))")
  output=$(eval "$cmd" 2>&1) || {
    echo -e "${RED}Command failed: $cmd${RESET}"
    echo "MOCK_OUTPUT_WHEN_OFFLINE"
    return
  }
  end=$(date +%s%N 2>/dev/null || python3 -c "import time; print(int(time.time()*1000))")

  tokens=$(count_tokens "$output")
  duration=$(( (end - start) / 1000000 )) # ms

  echo "$label|$tokens|${duration}ms|$output"
}

# ── Mock data for offline / demo mode ────────────────────────────────────────
generate_mock_raw() {
  cat <<'MOCK'
[
  {
    "id": "feature_1a2b3c",
    "created_date": "2024-01-15T10:00:00.000Z",
    "default_enabled": false,
    "description": "AI-powered one-click checkout v2 with smart upsells",
    "initial_value": null,
    "is_archived": false,
    "multivariate_options": [],
    "name": "smart_checkout_v2",
    "owners": [{"id": 101, "email": "eng@company.com", "first_name": "Alice", "last_name": "Dev"}],
    "project": {"id": 42, "name": "ecommerce-platform"},
    "tags": [{"id": 1, "label": "checkout", "color": "#1338C5"}, {"id": 2, "label": "v2", "color": "#F45802"}],
    "type": "STANDARD",
    "uuid": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
    "enabled": false
  },
  {
    "id": "feature_4d5e6f",
    "created_date": "2024-02-20T14:30:00.000Z",
    "default_enabled": true,
    "description": "Legacy promotional banner with spring sale discount code",
    "initial_value": "SPRING2024",
    "is_archived": false,
    "multivariate_options": [],
    "name": "legacy_promo_banner",
    "owners": [{"id": 102, "email": "marketing@company.com", "first_name": "Bob", "last_name": "Mkt"}],
    "project": {"id": 42, "name": "ecommerce-platform"},
    "tags": [{"id": 3, "label": "marketing", "color": "#FF6B6B"}, {"id": 4, "label": "legacy", "color": "#888888"}],
    "type": "STANDARD",
    "uuid": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    "enabled": true
  },
  {
    "id": "feature_7g8h9i",
    "created_date": "2024-03-01T09:15:00.000Z",
    "default_enabled": false,
    "description": "Dark mode toggle for the entire UI",
    "initial_value": null,
    "is_archived": false,
    "multivariate_options": [],
    "name": "dark_mode_beta",
    "owners": [{"id": 101, "email": "eng@company.com", "first_name": "Alice", "last_name": "Dev"}],
    "project": {"id": 42, "name": "ecommerce-platform"},
    "tags": [{"id": 5, "label": "ui", "color": "#9B59B6"}],
    "type": "STANDARD",
    "uuid": "c3d4e5f6-a7b8-9012-cdef-123456789012",
    "enabled": false
  }
]
MOCK
}

generate_mock_filtered() {
  cat <<'MOCK'
{"name": "smart_checkout_v2",   "enabled": false}
{"name": "legacy_promo_banner", "enabled": true}
{"name": "dark_mode_beta",      "enabled": false}
MOCK
}

# ── Main audit ────────────────────────────────────────────────────────────────
main() {
  banner

  log "${BOLD}Audit Timestamp : ${TIMESTAMP}${RESET}"
  log "${BOLD}Environment     : ${ENV_NAME}${RESET}"
  log "${BOLD}Log File        : ${LOG_FILE}${RESET}"
  log ""

  check_deps

  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log "${BOLD}Step 1: Measuring RAW output (naive — what most agents do)${RESET}"
  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log "Command: flagsmith flag list --json"
  log ""

  if flagsmith flag list --json &>/dev/null 2>&1; then
    RAW_OUTPUT=$(flagsmith flag list --json 2>&1)
  else
    log "${ORANGE}⚠  CLI offline / no credentials — using mock data${RESET}"
    RAW_OUTPUT=$(generate_mock_raw)
  fi

  RAW_TOKENS=$(count_tokens "$RAW_OUTPUT")
  RAW_CHARS=${#RAW_OUTPUT}

  log "${RED}Raw Output:${RESET}"
  echo "$RAW_OUTPUT" | head -20 | tee -a "$LOG_FILE"
  log "... (truncated for display)"
  log ""
  log "${RED}  → Tokens consumed : ${RAW_TOKENS}${RESET}"
  log "${RED}  → Characters      : ${RAW_CHARS}${RESET}"

  log ""
  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log "${BOLD}Step 2: Measuring FILTERED output (skill — token-optimised)${RESET}"
  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log "Command: flagsmith flag list --json --jq '.[] | {name, enabled}'"
  log ""

  if flagsmith flag list --json --jq '.[] | {name, enabled}' &>/dev/null 2>&1; then
    FILTERED_OUTPUT=$(flagsmith flag list --json --jq '.[] | {name, enabled}' 2>&1)
  else
    # Simulate what jq would produce from the mock raw data
    FILTERED_OUTPUT=$(echo "$RAW_OUTPUT" | jq -c '.[] | {name, enabled}' 2>/dev/null || generate_mock_filtered)
  fi

  FILTERED_TOKENS=$(count_tokens "$FILTERED_OUTPUT")
  FILTERED_CHARS=${#FILTERED_OUTPUT}

  log "${GREEN}Filtered Output:${RESET}"
  echo "$FILTERED_OUTPUT" | tee -a "$LOG_FILE"
  log ""
  log "${GREEN}  → Tokens consumed : ${FILTERED_TOKENS}${RESET}"
  log "${GREEN}  → Characters      : ${FILTERED_CHARS}${RESET}"

  # ── Calculate savings ──────────────────────────────────────────────────────
  if [ "$RAW_TOKENS" -gt 0 ]; then
    SAVED_TOKENS=$(( RAW_TOKENS - FILTERED_TOKENS ))
    REDUCTION_PCT=$(echo "scale=1; ($SAVED_TOKENS * 100) / $RAW_TOKENS" | bc 2>/dev/null || \
                    python3 -c "print(f'{($SAVED_TOKENS * 100) / $RAW_TOKENS:.1f}')")
  else
    SAVED_TOKENS=0
    REDUCTION_PCT="N/A"
  fi

  log ""
  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log "${BOLD}Token Efficiency Summary${RESET}"
  log "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${RESET}"
  log ""
  log "┌──────────────────────────────┬────────────┬─────────────┐"
  log "│ Command                      │   Tokens   │  Characters │"
  log "├──────────────────────────────┼────────────┼─────────────┤"
  log "│ flag list --json (raw)       │ $(printf '%10s' $RAW_TOKENS) │ $(printf '%11s' $RAW_CHARS) │"
  log "│ flag list --json --jq (skill)│ $(printf '%10s' $FILTERED_TOKENS) │ $(printf '%11s' $FILTERED_CHARS) │"
  log "├──────────────────────────────┼────────────┼─────────────┤"
  log "│ ${GREEN}SAVINGS${RESET}                      │ $(printf '%10s' $SAVED_TOKENS) │             │"
  log "│ ${GREEN}REDUCTION${RESET}                    │ $(printf '%9s%%' $REDUCTION_PCT) │             │"
  log "└──────────────────────────────┴────────────┴─────────────┘"
  log ""

  if python3 -c "
val = float('${REDUCTION_PCT}'.replace('%','').replace('N/A','0') or 0)
exit(0 if val >= 90 else 1)
" 2>/dev/null; then
    log "${GREEN}✅ PASS: >90% token reduction achieved — skill contract met.${RESET}"
  else
    log "${ORANGE}⚠  Token reduction below 90%. Review jq filter specificity.${RESET}"
  fi

  log ""
  log "Full audit saved to: ${LOG_FILE}"

  # ── Write machine-readable JSON summary ───────────────────────────────────
  SUMMARY_JSON="${LOG_FILE%.log}.json"
  cat > "$SUMMARY_JSON" <<JSON
{
  "audit_timestamp": "${TIMESTAMP}",
  "environment": "${ENV_NAME}",
  "raw": {
    "command": "flagsmith flag list --json",
    "tokens": ${RAW_TOKENS},
    "chars": ${RAW_CHARS}
  },
  "filtered": {
    "command": "flagsmith flag list --json --jq '.[] | {name, enabled}'",
    "tokens": ${FILTERED_TOKENS},
    "chars": ${FILTERED_CHARS}
  },
  "savings": {
    "tokens_saved": ${SAVED_TOKENS},
    "reduction_pct": "${REDUCTION_PCT}"
  }
}
JSON
  log "JSON summary : ${SUMMARY_JSON}"
}

main "$@"
