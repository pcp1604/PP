from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import uvicorn
import os
from dotenv import load_dotenv

from app.routers import quiz, recommendations, chat, attention_tracking
from app.core.config import settings
from app.core.database import init_db

# Load environment variables
load_dotenv()

# Initialize FastAPI app
app = FastAPI(
    title="AI Learning Service",
    description="AI-powered microservice for e-learning platform",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

def verify_api_key(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Verify API key for authentication"""
    if credentials.credentials != settings.API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API key"
        )
    return credentials.credentials

# Include routers
app.include_router(
    quiz.router,
    prefix="/api/quiz",
    tags=["Quiz Generation"],
    dependencies=[Depends(verify_api_key)]
)

app.include_router(
    recommendations.router,
    prefix="/api/recommendations",
    tags=["Recommendations"],
    dependencies=[Depends(verify_api_key)]
)

app.include_router(
    chat.router,
    prefix="/api/chat",
    tags=["AI Chat"],
    dependencies=[Depends(verify_api_key)]
)

app.include_router(
    attention_tracking.router,
    prefix="/api/attention-tracking",
    tags=["Attention Tracking"],
    dependencies=[Depends(verify_api_key)]
)

@app.on_event("startup")
async def startup_event():
    """Initialize database and AI models on startup"""
    await init_db()
    print("🚀 AI Learning Service started successfully!")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "AI Learning Service is running",
        "version": "1.0.0",
        "status": "healthy"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "services": {
            "openai": "connected" if settings.OPENAI_API_KEY else "not_configured",
            "gemini": "connected" if settings.GEMINI_API_KEY else "not_configured",
            "database": "connected"
        }
    }

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True if os.getenv("ENVIRONMENT") == "development" else False
    )
