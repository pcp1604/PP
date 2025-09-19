from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
import asyncio
import json

from app.services.quiz_generator import QuizGenerator
from app.services.openai_service import OpenAIService
from app.services.gemini_service import GeminiService
from app.core.config import settings

router = APIRouter()

class QuizGenerationRequest(BaseModel):
    lessonContent: Dict[str, Any]
    difficulty: str = "medium"
    questionCount: int = 10
    questionTypes: List[str] = ["multiple_choice", "true_false", "short_answer"]

class QuizGenerationResponse(BaseModel):
    quiz: Dict[str, Any]
    success: bool = True
    message: str = "Quiz generated successfully"

class Question(BaseModel):
    question: str
    type: str
    options: Optional[List[str]] = None
    correctAnswer: str
    explanation: Optional[str] = None
    points: int = 1
    difficulty: str = "medium"

class GeneratedQuiz(BaseModel):
    title: str
    description: str
    questions: List[Question]
    timeLimit: int = 30
    totalPoints: int = 0

@router.post("/generate", response_model=QuizGenerationResponse)
async def generate_quiz(request: QuizGenerationRequest):
    """
    Generate a quiz based on lesson content using AI
    """
    try:
        # Validate input
        if not request.lessonContent or not request.lessonContent.get('content'):
            raise HTTPException(
                status_code=400,
                detail="Lesson content is required"
            )
        
        if request.questionCount < 1 or request.questionCount > settings.MAX_QUESTIONS_PER_QUIZ:
            raise HTTPException(
                status_code=400,
                detail=f"Question count must be between 1 and {settings.MAX_QUESTIONS_PER_QUIZ}"
            )
        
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
        
        # Generate quiz using AI
        quiz_data = await ai_service.generate_quiz(
            content=request.lessonContent,
            difficulty=request.difficulty,
            question_count=request.questionCount,
            question_types=request.questionTypes
        )
        
        # Calculate total points
        total_points = sum(q.get('points', 1) for q in quiz_data.get('questions', []))
        
        # Create response
        generated_quiz = GeneratedQuiz(
            title=quiz_data.get('title', 'Generated Quiz'),
            description=quiz_data.get('description', 'AI-generated quiz based on lesson content'),
            questions=[
                Question(
                    question=q['question'],
                    type=q['type'],
                    options=q.get('options'),
                    correctAnswer=q['correct_answer'],
                    explanation=q.get('explanation'),
                    points=q.get('points', 1),
                    difficulty=request.difficulty
                ) for q in quiz_data.get('questions', [])
            ],
            timeLimit=quiz_data.get('time_limit', settings.DEFAULT_QUIZ_DURATION),
            totalPoints=total_points
        )
        
        return QuizGenerationResponse(
            quiz=generated_quiz.dict(),
            success=True,
            message="Quiz generated successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate quiz: {str(e)}"
        )

@router.post("/analyze-difficulty")
async def analyze_difficulty(content: Dict[str, Any]):
    """
    Analyze the difficulty level of content to suggest appropriate quiz difficulty
    """
    try:
        # Simple difficulty analysis based on content length and complexity
        text_content = ""
        if isinstance(content.get('content'), list):
            for item in content['content']:
                if item.get('type') == 'text':
                    text_content += item.get('content', '') + " "
        elif isinstance(content.get('content'), str):
            text_content = content['content']
        
        # Basic analysis
        word_count = len(text_content.split())
        avg_word_length = sum(len(word) for word in text_content.split()) / max(word_count, 1)
        
        # Determine difficulty based on content characteristics
        if word_count < 200 or avg_word_length < 4:
            difficulty = "easy"
        elif word_count < 500 or avg_word_length < 5:
            difficulty = "medium"
        else:
            difficulty = "hard"
        
        return {
            "suggested_difficulty": difficulty,
            "analysis": {
                "word_count": word_count,
                "average_word_length": round(avg_word_length, 2),
                "complexity_score": min(1.0, word_count / 1000 + avg_word_length / 10)
            }
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze difficulty: {str(e)}"
        )

@router.get("/question-types")
async def get_question_types():
    """
    Get available question types for quiz generation
    """
    return {
        "question_types": [
            {
                "id": "multiple_choice",
                "name": "Multiple Choice",
                "description": "Questions with multiple answer options",
                "max_options": 6
            },
            {
                "id": "true_false",
                "name": "True/False",
                "description": "Binary choice questions",
                "max_options": 2
            },
            {
                "id": "short_answer",
                "name": "Short Answer",
                "description": "Open-ended text responses",
                "max_options": 0
            },
            {
                "id": "fill_blank",
                "name": "Fill in the Blank",
                "description": "Complete missing words or phrases",
                "max_options": 0
            },
            {
                "id": "matching",
                "name": "Matching",
                "description": "Match items from two lists",
                "max_options": 0
            }
        ]
    }
