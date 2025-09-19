from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # API Configuration
    API_KEY: str = os.getenv("AI_SERVICE_API_KEY", "your-ai-service-api-key")
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001"
    ]
    
    # OpenAI Configuration
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_MODEL: str = "gpt-3.5-turbo"
    
    # Gemini Configuration
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = "gemini-pro"
    
    # Database Configuration
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./ai_learning.db")
    
    # Redis Configuration (for caching)
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # Model Configuration
    QUIZ_GENERATION_MODEL: str = "microsoft/DialoGPT-medium"
    RECOMMENDATION_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    ATTENTION_MODEL_PATH: str = "./models/attention_model.pkl"
    
    # Attention Tracking Configuration
    ATTENTION_THRESHOLD: float = 0.7
    DISTRACTION_THRESHOLD: float = 0.3
    FOCUS_WINDOW_SIZE: int = 30  # seconds
    
    # Quiz Generation Configuration
    MAX_QUESTIONS_PER_QUIZ: int = 20
    MIN_QUESTIONS_PER_QUIZ: int = 5
    DEFAULT_QUIZ_DURATION: int = 30  # minutes
    
    # Chat Configuration
    MAX_CHAT_HISTORY: int = 10
    CHAT_TIMEOUT: int = 30  # seconds
    
    # Logging Configuration
    LOG_LEVEL: str = "INFO"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
