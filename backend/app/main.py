from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.router import api_router
from .api.routes.health import router as root_health_router
from .core.config import Settings, get_settings
from .core.exceptions import register_exception_handlers
from .db.seed import seed_baseline_data
from .db.session import create_db_engine, create_session_factory, init_db


def create_app(settings: Settings | None = None) -> FastAPI:
    """Create and configure the FastAPI application instance."""
    resolved_settings = settings or get_settings()

    @asynccontextmanager
    async def lifespan(app_instance: FastAPI):
        engine = create_db_engine(
            resolved_settings.database_url,
            echo=resolved_settings.database_echo,
        )
        session_factory = create_session_factory(engine)
        app_instance.state.engine = engine
        app_instance.state.session_factory = session_factory

        if resolved_settings.auto_init_db:
            init_db(engine)
            if resolved_settings.seed_demo_data:
                with session_factory() as db:
                    seed_baseline_data(db)

        try:
            yield
        finally:
            engine.dispose()

    application = FastAPI(
        title=resolved_settings.app_name,
        version=resolved_settings.app_version,
        debug=resolved_settings.debug,
        lifespan=lifespan,
    )

    application.state.settings = resolved_settings

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Accept", "Authorization", "Content-Type"],
    )

    register_exception_handlers(application)

    @application.get("/", tags=["Root"], summary="API service information")
    def root() -> dict[str, str]:
        return {
            "service": resolved_settings.app_name,
            "version": resolved_settings.app_version,
            "environment": resolved_settings.app_env,
            "health": "/health",
            "apiHealth": f"{resolved_settings.api_v1_prefix}/health",
            "docs": "/docs",
        }

    application.include_router(root_health_router)
    application.include_router(api_router, prefix=resolved_settings.api_v1_prefix)

    return application


app = create_app()
