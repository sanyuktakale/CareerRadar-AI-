from fastapi import APIRouter

from .routes import dashboard, health, opportunities, profile, tracks

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(tracks.router)
api_router.include_router(dashboard.router)
api_router.include_router(profile.router)
api_router.include_router(opportunities.router)
