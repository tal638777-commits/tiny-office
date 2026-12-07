"""
Tiny Office API - Cloudflare Workers (Python Workers)
FastAPI app running on Cloudflare Workers (Python Workers)
"""
import os
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

# Import the FastAPI app from the main backend
from backend.main import create_app

# Create the FastAPI app
app = create_app()

# Cloudflare Workers Python entrypoint
# This wraps the FastAPI app for Cloudflare Workers Python runtime
try:
    from workers.asgi import entrypoint
    worker = entrypoint(app)
    
    # Export for Cloudflare Workers
    export = {
        "fetch": worker.fetch,
        "scheduled": worker.scheduled,
        "queue": worker.queue,
    }
except ImportError:
    # Fallback for local development
    pass

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
