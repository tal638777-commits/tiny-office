#!/usr/bin/env bash
# TinyOffice - Render Deployment Script
# Usage: ./deploy_render.sh
# Prerequisites: Render account, GitHub repo connected to Render

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
log_success() { echo -e "${GREEN}[✓]${NC} $1"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC} $1"; }
log_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Configuration
REPO_URL="https://github.com/tal638777-commits/tiny-office"
SERVICE_NAME="tiny-office-api"

# Required environment variables (must be set in Render Dashboard)
REQUIRED_VARS=(
    "OPENAI_API_KEY"
    "ANTHROPIC_API_KEY"
    "SECRET_KEY"
    "ADMIN_PASSWORD_HASH"
)

# Optional environment variables
OPTIONAL_VARS=(
    "GEMINI_API_KEY"
    "DEEPSEEK_API_KEY"
    "QWEN_API_KEY"
    "NVIDIA_API_KEY"
    "SOVEREIGN_API_KEY"
    "KILO_API_KEY"
    "OLLAMA_API_KEY"
    "OLLAMA_URL"
    "OLLAMA_MODEL"
    "IMAP_HOST"
    "IMAP_USER"
    "IMAP_PASS"
    "SMTP_HOST"
    "SMTP_PORT"
    "SMTP_USER"
    "SMTP_PASS"
    "WEBHOOK_VERIFY_TOKEN"
    "WA_TOKEN"
    "WA_PHONE_ID"
    "IG_TOKEN"
    "IG_USER_ID"
    "ALLOWED_ORIGINS"
)

check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check git
    if ! command -v git &> /dev/null; then
        log_error "git not found. Please install git."
        exit 1
    fi
    
    # Check if we're in the right repo
    if ! git remote -v | grep -q "tal638777-commits/tiny-office"; then
        log_warn "Not in the tiny-office repo. Current remotes:"
        git remote -v
    fi
    
    # Check for uncommitted changes
    if ! git diff-index --quiet HEAD --; then
        log_warn "You have uncommitted changes. Commit them before deploying."
        git status --short
    fi
    
    log_success "Prerequisites check passed"
}

validate_env_vars() {
    log_info "Validating required environment variables..."
    
    local missing=()
    for var in "${REQUIRED_VARS[@]}"; do
        if [ -z "${!var:-}" ]; then
            missing+=("$var")
        fi
    done
    
    if [ ${#missing[@]} -gt 0 ]; then
        log_error "Missing required environment variables:"
        for var in "${missing[@]}"; do
            echo "  - $var"
        done
        log_error "Set these in Render Dashboard > Environment before deploying."
        log_error "Or export them before running this script for local testing."
        return 1
    fi
    
    log_success "All required environment variables are set"
    return 0
}

build_docker_local() {
    log_info "Building Docker image locally for testing..."
    
    if docker build -t tiny-office-api:test .; then
        log_success "Docker build successful"
        return 0
    else
        log_error "Docker build failed"
        return 1
    fi
}

test_docker_local() {
    log_info "Testing Docker container locally..."
    
    # Stop any existing container
    docker stop tiny-office-test 2>/dev/null || true
    docker rm tiny-office-test 2>/dev/null || true
    
    # Run container
    if docker run -d \
        --name tiny-office-test \
        -p 8000:8000 \
        -e PORT=8000 \
        -e LLM_PROVIDER="${LLM_PROVIDER:-openai}" \
        -e OPENAI_API_KEY="${OPENAI_API_KEY:-}" \
        -e ANTHROPIC_API_KEY="${ANTHROPIC_API_KEY:-}" \
        -e SECRET_KEY="${SECRET_KEY:-}" \
        -e ADMIN_PASSWORD_HASH="${ADMIN_PASSWORD_HASH:-}" \
        tiny-office-api:test; then
    
        log_info "Container started, waiting for health check..."
        sleep 10
        
        # Test health endpoint
        local max_attempts=10
        local attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if curl -s -f http://localhost:8000/api/health > /dev/null 2>&1; then
                log_success "Local health check passed!"
                docker stop tiny-office-test
                docker rm tiny-office-test
                return 0
            fi
            sleep 3
            ((attempt++))
            log_info "Waiting for API... (attempt $((attempt+1))/$max_attempts)"
        done
        
        log_error "Local health check failed"
        docker logs tiny-office-test
        docker stop tiny-office-test
        docker rm tiny-office-test
        return 1
    else
        log_error "Failed to start container"
        return 1
    fi
}

push_to_github() {
    log_info "Pushing to GitHub..."
    
    # Get current branch
    local branch=$(git branch --show-current)
    
    if git push origin "$branch"; then
        log_success "Pushed to GitHub (branch: $branch)"
        log_info "Render auto-deploy should trigger automatically"
        return 0
    else
        log_error "Failed to push to GitHub"
        return 1
    fi
}

show_render_setup() {
    log_info "Render Setup Instructions:"
    echo
    echo "1. Go to https://dashboard.render.com"
    echo "2. Click 'New +' > 'Web Service'"
    echo "3. Connect repository: $REPO_URL"
    echo "4. Configure:"
    echo "   - Name: $SERVICE_NAME"
    echo "   - Runtime: Docker"
    echo "   - Dockerfile Path: ./Dockerfile"
    echo "   - Branch: main"
    echo "   - Auto-Deploy: Yes"
    echo "   - Health Check Path: /api/health"
    echo
    echo "5. Add Environment Variables (Environment tab):"
    echo "   Required:"
    for var in "${REQUIRED_VARS[@]}"; do
        echo "     - $var"
    done
    echo "   Optional:"
    for var in "${OPTIONAL_VARS[@]}"; do
        echo "     - $var"
    done
    echo
    echo "6. Create Web Service"
    echo "7. Monitor Build Logs at: https://dashboard.render.com/web/$SERVICE_NAME"
    echo
    echo "Expected URLs after deployment:"
    echo "  - API: https://$SERVICE_NAME.onrender.com"
    echo "  - Health: https://$SERVICE_NAME.onrender.com/api/health"
    echo "  - Docs: https://$SERVICE_NAME.onrender.com/docs"
}

main() {
    echo -e "${BLUE}╔═══════════════════════════════════════════════════════════╗${NC}"
    echo -e "${BLUE}║         TinyOffice - Render Deployment Script              ║${NC}"
    echo -e "${BLUE}╚═══════════════════════════════════════════════════════════╝${NC}"
    echo
    
    cd "$(dirname "$0")" || exit 1
    
    # Parse arguments
    local skip_build=false
    local skip_test=false
    local skip_push=false
    local setup_only=false
    
    for arg in "$@"; do
        case $arg in
            --skip-build) skip_build=true ;;
            --skip-test) skip_test=true ;;
            --skip-push) skip_push=true ;;
            --setup-only) setup_only=true ;;
            --help)
                echo "Usage: $0 [options]"
                echo "Options:"
                echo "  --skip-build    Skip local Docker build"
                echo "  --skip-test     Skip local container test"
                echo "  --skip-push     Skip GitHub push"
                echo "  --setup-only    Only show Render setup instructions"
                exit 0
                ;;
        esac
    done
    
    check_prerequisites
    
    if [ "$setup_only" = true ]; then
        show_render_setup
        exit 0
    fi
    
    if ! validate_env_vars; then
        show_render_setup
        exit 1
    fi
    
    if [ "$skip_build" = false ]; then
        build_docker_local || exit 1
    fi
    
    if [ "$skip_test" = false ]; then
        test_docker_local || exit 1
    fi
    
    if [ "$skip_push" = false ]; then
        push_to_github || exit 1
    fi
    
    echo
    log_success "════════════════════════════════════════════════════════"
    log_success "  DEPLOYMENT PREPARATION COMPLETE!"
    log_success "════════════════════════════════════════════════════════"
    echo
    log_info "Render will auto-deploy from GitHub. Monitor at:"
    log_info "  https://dashboard.render.com/web/$SERVICE_NAME"
    echo
    show_render_setup
}

main "$@"