#!/bin/bash
# TinyOffice - One-Command Railway Deployment
# Run this script on your local machine

set -e

echo "🚀 TinyOffice - Railway Deployment"
echo "=================================="

# Check requirements
command -v railway >/dev/null 2>&1 || { echo "Installing Railway CLI..."; npm install -g @railway/cli; }
command -v docker >/dev/null 2>&1 || { echo "Docker not found. Please install Docker first."; exit 1; }

# Check if logged in
if ! railway whoami >/dev/null 2>&1; then
    echo "🔐 Please login to Railway first:"
    railway login
fi

echo "📦 Project: tiny-office-api"
railway link tiny-office-api 2>/dev/null || railway init --name tiny-office-api

echo ""
echo "🔐 Setting environment variables..."
echo "Please provide your API keys (press Enter to skip optional ones):"

# Required secrets
read -sp "OPENAI_API_KEY (sk-...): " OPENAI_KEY; echo
railway variables set OPENAI_API_KEY="$OPENAI_KEY"

read -sp "ANTHROPIC_API_KEY (sk-ant-...): " ANTHROPIC_KEY; echo
railway variables set ANTHROPIC_API_KEY="$ANTHROPIC_KEY"

read -sp "GEMINI_API_KEY (optional): " GEMINI_KEY; echo
[ -n "$GEMINI_KEY" ] && railway variables set GEMINI_API_KEY="$GEMINI_KEY"

read -sp "DEEPSEEK_API_KEY (optional): " DEEPSEEK_KEY; echo
[ -n "$DEEPSEEK_KEY" ] && railway variables set DEEPSEEK_API_KEY="$DEEPSEEK_KEY"

read -sp "QWEN_API_KEY (optional): " QWEN_KEY; echo
[ -n "$QWEN_KEY" ] && railway variables set QWEN_API_KEY="$QWEN_KEY"

read -sp "NVIDIA_API_KEY (optional): " NVIDIA_KEY; echo
[ -n "$NVIDIA_KEY" ] && railway variables set NVIDIA_API_KEY="$NVIDIA_KEY"

read -sp "SOVEREIGN_API_KEY (optional, free): " SOVEREIGN_KEY; echo
[ -n "$SOVEREIGN_KEY" ] && railway variables set SOVEREIGN_API_KEY="$SOVEREIGN_KEY"

# Required secrets
SECRET_KEY=$(openssl rand -hex 32)
railway variables set SECRET_KEY="$SECRET_KEY"

ADMIN_HASH=$(python3 -c "import bcrypt; print(bcrypt.hashpw(b'admin123', bcrypt.gensalt()).decode())")
railway variables set ADMIN_PASSWORD_HASH="$ADMIN_HASH"

railway variables set SECRET_KEY="$(openssl rand -hex 32)"
railway variables set ADMIN_PASSWORD_HASH="$ADMIN_HASH"

# Optional keys
read -sp "ANTHROPIC_API_KEY (optional): " ANTHROPIC_KEY; echo
[ -n "$ANTHROPIC_KEY" ] && railway variables set ANTHROPIC_API_KEY="$ANTHROPIC_KEY"

read -sp "GEMINI_API_KEY (optional): " GEMINI_KEY; echo
[ -n "$GEMINI_KEY" ] && railway variables set GEMINI_API_KEY="$GEMINI_KEY"

read -sp "DEEPSEEK_API_KEY (optional): " DEEPSEEK_KEY; echo
[ -n "$DEEPSEEK_KEY" ] && railway variables set DEEPSEEK_API_KEY="$DEEPSEEK_KEY"

read -sp "QWEN_API_KEY (optional): " QWEN_KEY; echo
[ -n "$QWEN_KEY" ] && railway variables set QWEN_API_KEY="$QWEN_KEY"

read -sp "NVIDIA_API_KEY (optional): " NVIDIA_KEY; echo
[ -n "$NVIDIA_KEY" ] && railway variables set NVIDIA_API_KEY="$NVIDIA_KEY"

read -sp "SOVEREIGN_API_KEY (optional, free): " SOVEREIGN_KEY; echo
[ -n "$SOVEREIGN_KEY" ] && railway variables set SOVEREIGN_API_KEY="$SOVEREIGN_KEY"

# Project settings
railway variables set LLM_PROVIDER=openai
railway variables set PARALLEL=3
railway variables set BRAND_PROFILE="We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language."
railway variables set AUTO_SEND=false
railway variables set PM_REVIEW=true
railway variables set COFFEE_SECONDS=12
railway variables set PROJECTS_DIR=./projects
railway variables set EMAIL_POLL_SECONDS=60

# Deploy
echo "🚀 Deploying to Railway..."
railway up --detach

echo ""
echo "✅ Deployment initiated!"
echo "Check status: railway logs -f"
echo "Get URL: railway domain"
