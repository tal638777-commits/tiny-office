"""Settings API routes"""
from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel
from typing import Optional, Dict, Any, List

from ..auth import require_admin

router = APIRouter()

app_state = {}


def set_app_state(state: dict):
    global app_state
    app_state = state


class AIProviderConfig(BaseModel):
    provider: str
    api_key: str = ""
    base_url: str = ""
    model: str = ""
    available_models: List[str] = []
    is_default: bool = False
    enabled: bool = True


@router.get("/api/settings")
async def get_settings():
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    return settings.mask_secrets()


@router.post("/api/settings")
async def save_settings(updates: Dict[str, Any], admin: bool = Depends(require_admin)):
    settings = app_state.get("settings")
    storage = app_state.get("storage")
    if not settings or not storage:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    for key, value in updates.items():
        if hasattr(settings, key):
            if key == "ai_providers" and isinstance(value, dict):
                from ..models.settings import AIProviderConfig
                settings.ai_providers = {
                    k: AIProviderConfig.from_dict(v) for k, v in value.items()
                }
            else:
                setattr(settings, key, value)
    
    settings.updated_at = settings.updated_at.__class__.now()
    
    if storage.save("settings.json", settings.to_dict()):
        return settings.mask_secrets()
    else:
        raise HTTPException(status_code=500, detail="Failed to save settings")


@router.get("/api/models")
async def list_models(provider: str):
    from ..ai_providers.factory import AIProviderFactory
    from ..models.settings import AIProviderConfig
    
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    provider_config = settings.ai_providers.get(provider)
    if not provider_config or not provider_config.enabled:
        raise HTTPException(status_code=400, detail="Provider not configured")
    
    if not provider_config.api_key and provider != "ollama":
        raise HTTPException(status_code=400, detail="API key not set")
    
    try:
        provider_instance = AIProviderFactory.create(
            provider,
            api_key=provider_config.api_key,
            base_url=provider_config.base_url,
            model=provider_config.model,
        )
        models = await provider_instance.list_models()
        return {"models": models}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/api/test/{what}")
async def test_connection(what: str, admin: bool = Depends(require_admin)):
    from ..ai_providers.factory import AIProviderFactory
    from ..models.settings import AIProviderConfig
    
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    if what not in settings.ai_providers:
        raise HTTPException(status_code=404, detail="Provider not found")
    
    provider_config = settings.ai_providers[what]
    if not provider_config.enabled:
        raise HTTPException(status_code=400, detail="Provider disabled")
    
    try:
        provider_instance = AIProviderFactory.create(
            what,
            api_key=provider_config.api_key,
            base_url=provider_config.base_url,
            model=provider_config.model,
        )
        success = await provider_instance.test_connection()
        return {"success": success}
    except Exception as e:
        return {"success": False, "error": str(e)}


@router.post("/api/pull")
@router.post("/api/pull")
async def pull_model(model: str = "", admin: bool = Depends(require_admin)):
    settings = app_state.get("settings")
    if not settings:
        raise HTTPException(status_code=503, detail="Not initialized")
    
    if settings.default_provider != "ollama":
        raise HTTPException(status_code=400, detail="Only Ollama supports model pulling")
    
    ollama_config = settings.ai_providers.get("ollama")
    if not ollama_config:
        raise HTTPException(status_code=400, detail="Ollama not configured")
    
    from ..ai_providers.ollama import OllamaProvider
    provider = OllamaProvider(
        api_key=ollama_config.api_key,
        base_url=ollama_config.base_url,
        model=ollama_config.model,
    )
    
    target_model = model or ollama_config.model
    success = await provider.pull_model(target_model)
    
    if success:
        # Update available models
        models = await provider.list_models()
        ollama_config.available_models = models
        return {"success": True, "models": models}
    else:
        raise HTTPException(status_code=500, detail="Failed to pull model")