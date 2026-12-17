from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from app.core.config import settings
from app.api import auth, discovery, leads, validation, ai, campaigns, gmail, reports

app = FastAPI(
    title="ExportIntel API",
    description="Automated Export Buyer Discovery & Email Marketing Platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    debug=True,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router)
app.include_router(discovery.router)
app.include_router(leads.router)
app.include_router(validation.router)
app.include_router(ai.router)
app.include_router(campaigns.router)
app.include_router(gmail.router)
app.include_router(reports.router)

# Serve uploaded files
os.makedirs("uploads", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


@app.get("/health")
def health():
    return {"status": "ok", "app": "ExportIntel"}
