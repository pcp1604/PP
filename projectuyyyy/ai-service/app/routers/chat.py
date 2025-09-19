from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional
import asyncio
from datetime import datetime

from app.services.openai_service import OpenAIService
from app.services.gemini_service import GeminiService
from app.core.config import settings

router = APIRouter()

class ChatRequest(BaseModel):
    message: str
    userId: str
    context: Optional[Dict[str, Any]] = None

class ChatResponse(BaseModel):
    response: str
    success: bool = True
    message: str = "Chat response generated successfully"

@router.post("/", response_model=ChatResponse)
async def chat_with_ai(request: ChatRequest):
    """
    Chat with AI tutor
    """
    try:
        # Initialize AI services
        openai_service = OpenAIService()
        gemini_service = GeminiService()
        
        # Choose AI service based on availability
        ai_service = None
        if settings.OPENAI_API_KEY:
            ai_service = openai_service
        elif settings.GEMINI_API_KEY:
            ai_service = gemini_service
        else:
            raise HTTPException(
                status_code=500,
                detail="No AI service configured"
            )
        
        # Generate AI response
        response = await ai_service.chat_response(
            message=request.message,
            context=request.context
        )
        
        return ChatResponse(
            response=response,
            success=True,
            message="Chat response generated successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate chat response: {str(e)}"
        )

@router.get("/suggestions")
async def get_chat_suggestions():
    """
    Get common chat suggestions for students
    """
    return {
        "suggestions": [
            {
                "category": "General Help",
                "questions": [
                    "Can you explain this concept in simpler terms?",
                    "What should I focus on in this lesson?",
                    "How can I improve my understanding?",
                    "What are the key takeaways from this topic?"
                ]
            },
            {
                "category": "Study Tips",
                "questions": [
                    "What's the best way to study this material?",
                    "How can I remember this information better?",
                    "Should I take notes while learning?",
                    "How often should I review this content?"
                ]
            },
            {
                "category": "Problem Solving",
                "questions": [
                    "I'm stuck on this problem, can you help?",
                    "What's the first step I should take?",
                    "Can you walk me through the solution?",
                    "What if I made a mistake here?"
                ]
            },
            {
                "category": "Motivation",
                "questions": [
                    "I'm feeling overwhelmed, any advice?",
                    "How can I stay motivated to learn?",
                    "What should I do if I'm struggling?",
                    "How can I track my progress better?"
                ]
            }
        ]
    }

@router.post("/analyze-sentiment")
async def analyze_sentiment(request: ChatRequest):
    """
    Analyze the sentiment of the student's message
    """
    try:
        # Simple sentiment analysis based on keywords
        message_lower = request.message.lower()
        
        # Positive indicators
        positive_words = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'enjoy', 'helpful', 'thanks', 'thank you']
        positive_count = sum(1 for word in positive_words if word in message_lower)
        
        # Negative indicators
        negative_words = ['bad', 'terrible', 'awful', 'hate', 'difficult', 'hard', 'confused', 'stuck', 'frustrated', 'annoying', 'boring']
        negative_count = sum(1 for word in negative_words if word in message_lower)
        
        # Question indicators
        question_indicators = ['?', 'how', 'what', 'why', 'when', 'where', 'can you', 'could you', 'would you']
        is_question = any(indicator in message_lower for indicator in question_indicators)
        
        # Determine sentiment
        if positive_count > negative_count:
            sentiment = "positive"
        elif negative_count > positive_count:
            sentiment = "negative"
        else:
            sentiment = "neutral"
        
        # Determine urgency
        urgent_words = ['urgent', 'asap', 'immediately', 'quickly', 'help', 'stuck', 'confused']
        is_urgent = any(word in message_lower for word in urgent_words)
        
        return {
            "sentiment": sentiment,
            "is_question": is_question,
            "is_urgent": is_urgent,
            "confidence": min(1.0, (positive_count + negative_count) / 10),
            "suggested_response_tone": get_response_tone(sentiment, is_urgent)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze sentiment: {str(e)}"
        )

def get_response_tone(sentiment: str, is_urgent: bool) -> str:
    """Determine the appropriate response tone"""
    if is_urgent:
        return "supportive_and_immediate"
    elif sentiment == "negative":
        return "encouraging_and_patient"
    elif sentiment == "positive":
        return "enthusiastic_and_engaging"
    else:
        return "professional_and_helpful"

@router.get("/conversation-starters")
async def get_conversation_starters():
    """
    Get conversation starters for different learning scenarios
    """
    return {
        "conversation_starters": [
            {
                "scenario": "Starting a new course",
                "starters": [
                    "I'm new to this topic, where should I begin?",
                    "What are the most important concepts I should focus on?",
                    "How long does it typically take to complete this course?",
                    "What prerequisites should I have before starting?"
                ]
            },
            {
                "scenario": "Struggling with a concept",
                "starters": [
                    "I don't understand this concept, can you explain it differently?",
                    "I'm having trouble with this topic, any tips?",
                    "Can you break this down into smaller steps?",
                    "What are some common mistakes to avoid here?"
                ]
            },
            {
                "scenario": "Preparing for a quiz",
                "starters": [
                    "What should I review before taking this quiz?",
                    "What types of questions should I expect?",
                    "How can I prepare effectively for this assessment?",
                    "What are the key points I need to remember?"
                ]
            },
            {
                "scenario": "Looking for practice",
                "starters": [
                    "Can you give me some practice problems?",
                    "Where can I find more exercises on this topic?",
                    "What are some good resources for additional practice?",
                    "Can you create a mini-quiz for me to test my understanding?"
                ]
            }
        ]
    }
