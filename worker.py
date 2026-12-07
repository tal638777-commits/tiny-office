"""
Tiny Office - Cloudflare Python Workers Entry Point
FastAPI app adapted for Cloudflare Workers using workers.asgi.entrypoint
"""
from workers.asgi import entrypoint
from backend.main import create_app

# Create the FastAPI app
app = create_app()

# Export the ASGI app for Cloudflare Workers
# workers.asgi.entrypoint wraps the ASGI app for Cloudflare Workers Python runtime
worker = entrypoint(app)

# Export for Cloudflare Workers
export = {
    "fetch": worker.fetch,
    "scheduled": worker.scheduled,
    "queue": worker.queue,
}
