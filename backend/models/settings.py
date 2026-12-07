"""Settings models for Tiny Office"""
from dataclasses import dataclass, field
from typing import Optional, Dict, Any, List
from datetime import datetime


@dataclass
class AIProviderConfig:
    provider: str  # ollama, openai, anthropic, gemini, deepseek, qwen
    api_key: str = ""
    base_url: str = ""
    model: str = ""
    available_models: List[str] = field(default_factory=list)
    is_default: bool = False
    enabled: bool = True

    def to_dict(self) -> Dict[str, Any]:
        return {
            "provider": self.provider,
            "api_key": self.api_key,
            "base_url": self.base_url,
            "model": self.model,
            "available_models": self.available_models,
            "is_default": self.is_default,
            "enabled": self.enabled,
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "AIProviderConfig":
        return cls(
            provider=data["provider"],
            api_key=data.get("api_key", ""),
            base_url=data.get("base_url", ""),
            model=data.get("model", ""),
            available_models=data.get("available_models", []),
            is_default=data.get("is_default", False),
            enabled=data.get("enabled", True),
        )


@dataclass
class Settings:
    # AI Providers
    ai_providers: Dict[str, AIProviderConfig] = field(default_factory=dict)
    default_provider: str = "ollama"

    # Office behavior
    brand_profile: str = "We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language."
    auto_send: bool = False
    pm_review: bool = True
    coffee_seconds: int = 12
    parallel_calls: int = 3

    # Email
    imap_host: str = ""
    imap_user: str = ""
    imap_pass: str = ""
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_pass: str = ""
    email_poll_seconds: int = 60

    # Meta (WhatsApp/Instagram)
    webhook_verify_token: str = ""
    wa_token: str = ""
    wa_phone_id: str = ""
    ig_token: str = ""
    ig_user_id: str = ""

    # Projects
    projects_dir: str = "./projects"

    # Security
    secret_key: str = ""
    admin_password_hash: str = ""
    session_timeout_hours: int = 24

    # Rate limiting
    rate_limit_requests: int = 100
    rate_limit_window_seconds: int = 60

    # Metadata
    updated_at: datetime = field(default_factory=datetime.now)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "ai_providers": {k: v.to_dict() for k, v in self.ai_providers.items()},
            "default_provider": self.default_provider,
            "brand_profile": self.brand_profile,
            "auto_send": self.auto_send,
            "pm_review": self.pm_review,
            "coffee_seconds": self.coffee_seconds,
            "parallel_calls": self.parallel_calls,
            "imap_host": self.imap_host,
            "imap_user": self.imap_user,
            "imap_pass": self.imap_pass,
            "smtp_host": self.smtp_host,
            "smtp_port": self.smtp_port,
            "smtp_user": self.smtp_user,
            "smtp_pass": self.smtp_pass,
            "email_poll_seconds": self.email_poll_seconds,
            "webhook_verify_token": self.webhook_verify_token,
            "wa_token": self.wa_token,
            "wa_phone_id": self.wa_phone_id,
            "ig_token": self.ig_token,
            "ig_user_id": self.ig_user_id,
            "projects_dir": self.projects_dir,
            "secret_key": self.secret_key,
            "admin_password_hash": self.admin_password_hash,
            "session_timeout_hours": self.session_timeout_hours,
            "rate_limit_requests": self.rate_limit_requests,
            "rate_limit_window_seconds": self.rate_limit_window_seconds,
            "updated_at": self.updated_at.isoformat(),
        }

    def to_persisted_dict(self) -> Dict[str, Any]:
        """Serialize non-secret settings only; credentials must come from environment secrets."""
        data = self.to_dict()
        # Clear all secret fields - they come from environment variables
        for provider in data.get("ai_providers", {}).values():
            provider["api_key"] = ""
        for key in (
            "imap_pass",
            "smtp_pass",
            "webhook_verify_token",
            "wa_token",
            "ig_token",
            "secret_key",
            "admin_password_hash",
        ):
            data[key] = ""
        return data

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Settings":
        settings = cls(
            default_provider=data.get("default_provider", "ollama"),
            brand_profile=data.get("brand_profile", "We are a friendly company. Tone: warm, short, helpful. Reply in the customer's language."),
            auto_send=data.get("auto_send", False),
            pm_review=data.get("pm_review", True),
            coffee_seconds=data.get("coffee_seconds", 12),
            parallel_calls=data.get("parallel_calls", 3),
            imap_host=data.get("imap_host", ""),
            imap_user=data.get("imap_user", ""),
            imap_pass=data.get("imap_pass", ""),
            smtp_host=data.get("smtp_host", ""),
            smtp_port=data.get("smtp_port", 587),
            smtp_user=data.get("smtp_user", ""),
            smtp_pass=data.get("smtp_pass", ""),
            email_poll_seconds=data.get("email_poll_seconds", 60),
            webhook_verify_token=data.get("webhook_verify_token", ""),
            wa_token=data.get("wa_token", ""),
            wa_phone_id=data.get("wa_phone_id", ""),
            ig_token=data.get("ig_token", ""),
            ig_user_id=data.get("ig_user_id", ""),
            projects_dir=data.get("projects_dir", "./projects"),
            secret_key=data.get("secret_key", ""),
            admin_password_hash=data.get("admin_password_hash", ""),
            session_timeout_hours=data.get("session_timeout_hours", 24),
            rate_limit_requests=data.get("rate_limit_requests", 100),
            rate_limit_window_seconds=data.get("rate_limit_window_seconds", 60),
        )
        if "ai_providers" in data:
            settings.ai_providers = {
                k: AIProviderConfig.from_dict(v) for k, v in data["ai_providers"].items()
            }
        if "updated_at" in data:
            settings.updated_at = datetime.fromisoformat(data["updated_at"])
        return settings

    def mask_secrets(self) -> Dict[str, Any]:
        """Return settings with secrets masked for API responses"""
        d = self.to_dict()
        secret_fields = ["api_key", "imap_pass", "smtp_pass", "wa_token", "ig_token", "secret_key", "admin_password_hash", "webhook_verify_token"]
        for field in secret_fields:
            if field in d and d[field]:
                d[field] = "••••••••"
        # Mask AI provider API keys
        for provider in d.get("ai_providers", {}).values():
            if provider.get("api_key"):
                provider["api_key"] = "••••••••"
        return d