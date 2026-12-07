#!/usr/bin/env bash
# TinyOffice - Complete Railway Deployment Script
# Run this on YOUR LOCAL MACHINE after: railway login && railway link tiny-office-api

set -euo pipefail

# Colors
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
info() { echo -e "\033[0;34m[INFO]\033[0m $1"; }
success() { echo -e "\033[0;32m[✓]\033[0m $1"; }
warn() { echo -e "\033[1;33m[WARN]\033[0m $1"; }
err() { echo -e "\033[0;31m[ERROR]\033[0m $1"; }

# ============================================================================
# CONFIGURATION - EDIT THESE VALUES BEFORE RUNNING
# ============================================================================

# REQUIRED KEYS (must be set before running)
OPENAI_API_KEY="${OPENAI_API_KEY:-}"
ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY:-}"

# Optional keys
GEMINI_API_KEY="${GEMINI_API_KEY:-}"
DEEPSEEK_API_KEY="${DEEPSEEK_API_KEY:-}"
QWEN_API_KEY="${QWEN_API_KEY:-}"
NVIDIA_API_KEY="${NVIDIA_API_KEY:-}"
SOVEREIGN_API_KEY="${SOVEREIGN_API_KEY:-}"
OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://host.docker.internal:11434/v1}"

# ============================================================================
# HELPERS
# ============================================================================
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
info() { echo -e "${BLUE}[INFO]\033[0m $1"; }
success() { echo -e "\033[0;32m[✓]\033[0m $1"; }
warn() { echo -e "${YELLOW}[WARN]\033[0m $1"; }
err() { echo -e "${RED}[ERROR]\033[0m $1"; }

run_cmd() {
    local cmd="$1"; local desc="$2"
    info "Running: $desc"
    if eval "$cmd"; then success "$desc"; return 0; else err "Failed: $desc"; return 1; fi
}

# ============================================================================
# PRE-FLIGHT CHECKS
# ============================================================================
check_prereqs() {
    info "Checking prerequisites..."
    command -v railway >/dev/null || { warn "Installing Railway CLI..."; npm install -g @railway/cli; }
    railway whoami >/dev/null 2>&1 || { err "Not logged in. Run 'railway login' first."; exit 1; }
    railway status --json 2>/dev/null | grep -q "tiny-office-api" || railway link tiny-office-api 2>/dev/null || railway init --name tiny-office-api
    success "Prerequisites OK"
}

# ============================================================================
# SET ENVIRONMENT VARIABLES
# ============================================================================
set_vars() {
    info "Setting environment variables..."
    
    # Required
    for var in OPENAI_API_KEY ANTHROPIC_API_KEY; do
        [ -z "${!var}" ] && { err "Required $var not set! Export before running."; exit 1; }
    done
    
    # Set all vars
    for var in OPENAI_API_KEY ANTHROPIC_API_KEY GEMINI_API_KEY DEEPSEEK_API_KEY QWEN_API_KEY NVIDIA_API_KEY SOVEREIGN_API_KEY OLLAMA_BASE_URL; do
        [ -n "${!var}" ] && { railway variables set "$var=${!var}"; info "Set $var"; }
    done
    
    # Required computed
    railway variables set SECRET_KEY="$(python3 -c "import secrets; print(secrets.token_hex(32))")"
    railway variables set ADMIN_PASSWORD_HASH="$(python3 -c "import bcrypt; print(bcrypt.hashpw(b'admin123', bcrypt.gensalt()).decode())")"
    
    # Standard settings
    railway variables set LLM_PROVIDER="openai" PARALLEL="3" BRAND_PROFILE="We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language." AUTO_SEND="false" PM_REVIEW="true" COFFEE_SECONDS="12" PROJECTS_DIR="./projects" EMAIL_POLL_SECONDS="60"
    
    success "Environment variables set"
}

# ============================================================================
# DEPLOY
# ============================================================================
deploy() {
    info "Deploying to Railway..."
    railway up --detach
    info "Waiting for deployment..."
    sleep 10
    for i in {1..30}; do
        if railway status --json 2>/dev/null | grep -q '"status":"SUCCESS"'; then
            success "Deployment successful!"
            return 0
        fi
        sleep 10
        echo "Waiting... ($i/30)"
    done
    warn "Deployment timeout. Check 'railway logs'"
    return 1
}

# ============================================================================
# VERIFY
# ============================================================================
verify() {
    local url=$(railway domain 2>/dev/null | head -1 | tr -d ' ')
    [ -z "$url" ] && url="https://tiny-office-api.up.railway.app"
    info "Testing: $url/api/health"
    for i in {1..10}; do
        if curl -s -f "https://${url#https://}/api/health" >/dev/null 2>&1; then
            success "Health check passed!"
            success "API live at: https://$url/api"
            return 0
        fi
        sleep 5
    done
    warn "Health check failed. Check 'railway logs'"
    return 1
}

# ============================================================================
# MAIN
# ============================================================================
main() {
    echo -e "\033[0;34m╔══════════════════════════════════════════════════════════════╗\033[0m"
    echo -e "\033[0;34m║         TinyOffice - Complete Railway Deployment           ║\033[0m"
    echo -e "\033[0;34m╚══════════════════════════════════════════════════════════════╝\033[0m"
    echo
    
    # Check required keys
    [ -z "$OPENAI_API_KEY" ] || [ -z "$ANTHROPIC_API_KEY" ] && { err "OPENAI_API_KEY and ANTHROPIC_API_KEY must be set!"; exit 1; }
    
    info "Checking prerequisites..."
    command -v railway >/dev/null || { warn "Installing Railway CLI..."; npm install -g @railway/cli; }
    railway whoami >/dev/null 2>&1 || { err "Run 'railway login' first"; exit 1; }
    railway status --json 2>/dev/null | grep -q "tiny-office-api" || railway link tiny-office-api 2>/dev/null || railway init --name tiny-office-api
    
    # Export all vars
    export OPENAI_API_KEY ANTHROPIC_API_KEY GEMINI_API_KEY DEEPSEEK_API_KEY QWEN_API_KEY NVIDIA_API_KEY SOVEREIGN_API_KEY OLLAMA_BASE_URL
    export SECRET_KEY ADMIN_PASSWORD_HASH LLM_PROVIDER PARALLEL BRAND_PROFILE AUTO_SEND PM_REVIEW COFFEE_SECONDS PROJECTS_DIR EMAIL_POLL_SECONDS
    set_vars
    
    deploy || exit 1
    verify || exit 1
    
    success "════════════════════════════════════════════════════════"
    success "  DEPLOYMENT COMPLETE!"
    success "════════════════════════════════════════════════════════"
    echo
    success "🌐 Frontend:  https://tiny-office-11q.pages.dev/"
    success "🌐 API Base:  https://tiny-office-api.up.railway.app/api"
    success "📊 Health:    https://tiny-office-api.up.railway.app/api/health"
    success "📚 Docs:      https://tiny-office-api.up.railway.app/docs"
    success "════════════════════════════════════════════════════════"
}

# Export all optional vars for the script
export OPENAI_API_KEY="${OPENAI_API_KEY}" ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY}" GEMINI_API_KEY="${GEMINI_API_KEY}" DEEPSEEK_API_KEY="${DEEPSEEK_API_KEY}" QWEN_API_KEY="${QWEN_API_KEY}" NVIDIA_API_KEY="${NVIDIA_API_KEY}" SOVEREIGN_API_KEY="${SOVEREIGN_API_KEY}" OLLAMA_BASE_URL="${OLLAMA_BASE_URL}"
main "$@"
