from fastapi import APIRouter

from .routes import dashboard, health, tracks

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(tracks.router)
api_router.include_router(dashboard.router)
