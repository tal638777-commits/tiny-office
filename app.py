"""Tiny Office - Application entry point.

This file re-exports the FastAPI app from backend.main to provide a single
entry point for both local development (uvicorn app:app) and Render deployment.
"""
from backend.main import app  # noqa: F401

__all__ = ["app"]