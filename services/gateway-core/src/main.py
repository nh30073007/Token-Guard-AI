from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.v1.chat import router as chat_router
from .api.v1.ws import router as ws_router
from .api.v1.tenants import router as tenants_router  # <-- নতুন যুক্ত হয়েছে
from .core.config import settings

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise-Grade AI Gateway by Token Guard AI"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router, prefix="/v1", tags=["Chat"])
app.include_router(ws_router, prefix="/v1", tags=["WebSocket"])
app.include_router(tenants_router, prefix="/v1", tags=["Tenants"])  # <-- নতুন যুক্ত হয়েছে

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "gateway-core"}