#!/usr/bin/env bash
# TinyOffice - Professional Complete Deployment Script
# Run AFTER: railway login && railway link tiny-office-api
# Usage: ./deploy-complete.sh

set -euo pipefail

# Colors
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# ============================================================================
# CONFIGURATION - EDIT THESE VALUES BEFORE RUNNING
# ============================================================================
PROJECT_NAME="tiny-office-api"
REQUIRED_KEYS=("OPENAI_API_KEY" "ANTHROPIC_API_KEY")

# ===== REQUIRED KEYS (MUST SET BEFORE RUNNING) =====
OPENAI_API_KEY="${OPENAI_API_KEY:-}"
ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY:-}"

# Optional keys (set if you have them)
GEMINI_API_KEY="${GEMINI_API_KEY:-}"
ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY:-}"
DEEPSEEK_API_KEY="${DEEPSEEK_API_KEY:-}"
QWEN_API_KEY="${QWEN_API_KEY:-}"
NVIDIA_API_KEY="${NVIDIA_API_KEY:-}"
SOVEREIGN_API_KEY="${SOVEREIGN_API_KEY:-}"
OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://host.docker.internal:11434/v1}"

# ============================================================================
# HELPERS
# ============================================================================
log_info() { echo -e "\033[0;34m[INFO]\033[0m $1"; }
log_success() { echo -e "\033[0;32m[✓]\033[0m $1"; }
log_warn() { echo -e "${YELLOW}[WARN]\033[0m $1"; }
log_error() { echo -e "${RED}[ERROR]\033[0m $1"; }

run_cmd() {
    local cmd="$1"; local desc="$2"
    log_info "Running: $desc"
    if eval "$cmd"; then
        log_success "$desc"
        return 0
    else
        log_error "Failed: $desc"
        return 1
    fi
}

# ============================================================================
# PRE-FLIGHT CHECKS
# ============================================================================
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check railway CLI
    if ! command -v railway &> /dev/null; then
        log_error "Railway CLI not found. Installing..."
        npm install -g @railway/cli
    fi
    
    # Check if logged in
    if ! railway whoami >/dev/null 2>&1; then
        log_error "Not logged in to Railway. Run 'railway login' first."
        exit 1
    fi
    
    # Check if project is linked
    if ! railway status --json 2>/dev/null | grep -q "tiny-office-api"; then
        log_warn "Project not linked. Linking..."
        railway link tiny-office-api 2>/dev/null || railway init --name tiny-office-api
    fi
    
    log_success "Prerequisites check passed"
}

# ============================================================================
# SET ENVIRONMENT VARIABLES
# ============================================================================
set_environment_variables() {
    log_info "Setting environment variables..."
    
    # Check required variables
    for var in OPENAI_API_KEY ANTHROPIC_API_KEY; do
        if [ -z "${!var}" ]; then
            log_error "Required variable $var is not set!"
            log_error "Please export $var before running this script"
            exit 1
        fi
    done
    
    # Set all variables
    local vars=(
        "OPENAI_API_KEY"
        "ANTHROPIC_API_KEY"
        "GEMINI_API_KEY"
        "DEEPSEEK_API_KEY"
        "QWEN_API_KEY"
        "NVIDIA_API_KEY"
        "SOVEREIGN_API_KEY"
        "OLLAMA_BASE_URL"
    )
    
    for var in "${vars[@]}"; do
        if [ -n "${!var}" ]; then
            log_info "Setting $var..."
            railway variables set "$var=${!var}"
        else
            log_warn "Skipping $var (not set)"
        fi
    done
    
    # Required computed secrets
    log_info "Generating SECRET_KEY..."
    railway variables set SECRET_KEY="$(python3 -c "import secrets; print(secrets.token_hex(32))")"
    
    log_info "Generating ADMIN_PASSWORD_HASH..."
    railway variables set ADMIN_PASSWORD_HASH="$(python3 -c "import bcrypt; print(bcrypt.hashpw(b'admin123', bcrypt.gensalt()).decode())")"
    
    # Standard settings
    railway variables set LLM_PROVIDER="openai"
    railway variables set PARALLEL="3"
    railway variables set BRAND_PROFILE="We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language."
    railway variables set AUTO_SEND="false"
    railway variables set PM_REVIEW="true"
    railway variables set COFFEE_SECONDS="12"
    railway variables set PROJECTS_DIR="./projects"
    railway variables set EMAIL_POLL_SECONDS="60"
    
    log_success "All environment variables set"
}

# ============================================================================
# SET OPTIONAL KEYS
# ============================================================================
set_optional_keys() {
    log_info "Setting optional API keys..."
    
    local optional_vars=(
        "GEMINI_API_KEY"
        "ANTHROPIC_API_KEY"
        "DEEPSEEK_API_KEY"
        "QWEN_API_KEY"
        "NVIDIA_API_KEY"
        "SOVEREIGN_API_KEY"
        "OLLAMA_BASE_URL"
    )
    
    for var in "${optional_vars[@]}"; do
        if [ -n "${!var}" ]; then
            log_info "Setting $var..."
            railway variables set "$var=${!var}"
        fi
    done
}

# ============================================================================
# DEPLOY
# ============================================================================
deploy_project() {
    log_info "Deploying to Railway..."
    railway up --detach
    
    log_info "Waiting for deployment to complete..."
    sleep 10
    
    local max_attempts=30
    local attempt=0
    while [ $attempt -lt $max_attempts ]; do
        if railway status --json 2>/dev/null | grep -q '"status":"SUCCESS"'; then
            log_success "Deployment successful!"
            return 0
        fi
        sleep 10
        ((attempt++))
        log_info "Waiting for deployment... (attempt $((attempt+1))/$max_attempts)"
    done
    
    log_warn "Deployment taking longer than expected. Check 'railway logs' for details."
    return 1
}

# ============================================================================
# VERIFY DEPLOYMENT
# ============================================================================
verify_deployment() {
    log_info "Verifying deployment..."
    
    local url=$(railway domain 2>/dev/null | head -1 | tr -d ' ')
    if [ -z "$url" ]; then
        log_warn "Could not get deployment URL. Check 'railway domain'"
        url="https://tiny-office-api.up.railway.app"
    fi
    
    log_info "Testing health endpoint: $url/api/health"
    local max_attempts=10
    local attempt=0
    
    while [ $attempt -lt $max_attempts ]; do
        if curl -s -f "https://${url#https://}/api/health" > /dev/null 2>&1; then
            log_success "Health check passed!"
            log_success "API is live at: https://$url/api"
            return 0
        fi
        sleep 5
        ((attempt++))
        log_info "Waiting for API... (attempt $((attempt+1))/$max_attempts)"
    done
    
    log_warn "Health check failed. Check 'railway logs' for details."
    return 1
}

# ============================================================================
# MAIN
# ============================================================================
main() {
    echo -e "\033[0;34m╔═══════════════════════════════════════════════════════════╗\033[0m"
    echo -e "\033[0;34m║         TinyOffice - Complete Railway Deployment           ║\033[0m"
    echo -e "\033[0;34m╚═══════════════════════════════════════════════════════════╝\033[0m"
    echo
    
    # Change to project directory
    cd "$(dirname "$0")" || exit 1
    
    # Run all steps
    check_prerequisites
    set_environment_variables
    set_optional_keys
    deploy_project
    verify_deployment
    
    echo
    log_success "════════════════════════════════════════════════════════"
    log_success "  DEPLOYMENT COMPLETE!"
    log_success "═══════════════════════════════════════════════════════"
    echo
    log_success "🌐 Frontend:  https://tiny-office-11q.pages.dev/"
    log_success "🌐 API Base:  https://tiny-office-api.up.railway.app/api"
    log_success "📊 Health:    https://tiny-office-api.up.railway.app/api/health"
    log_success "📚 Docs:      https://tiny-office-api.up.railway.app/docs"
    log_success "📊 Dashboard: https://railway.app/project/tiny-office-api"
    log_success "═══════════════════════════════════════════════════════"
}

main "$@"
