from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any
import asyncio

from app.services.openai_service import OpenAIService
from app.services.gemini_service import GeminiService
from app.core.config import settings

router = APIRouter()

class RecommendationRequest(BaseModel):
    userProfile: Dict[str, Any]
    courseProgress: List[Dict[str, Any]]
    recentQuizAttempts: List[Dict[str, Any]]

class Recommendation(BaseModel):
    title: str
    description: str
    type: str
    priority: str
    action: str
    confidence: float = 0.8

class RecommendationResponse(BaseModel):
    recommendations: List[Recommendation]
    success: bool = True
    message: str = "Recommendations generated successfully"

@router.post("/", response_model=RecommendationResponse)
async def get_recommendations(request: RecommendationRequest):
    """
    Generate personalized learning recommendations based on user data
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
        
        # Generate recommendations using AI
        recommendations_data = await ai_service.generate_recommendations(
            user_profile=request.userProfile,
            course_progress=request.courseProgress,
            recent_attempts=request.recentQuizAttempts
        )
        
        # Convert to response format
        recommendations = []
        for rec in recommendations_data.get('recommendations', []):
            recommendations.append(Recommendation(
                title=rec.get('title', 'Learning Recommendation'),
                description=rec.get('description', ''),
                type=rec.get('type', 'general'),
                priority=rec.get('priority', 'medium'),
                action=rec.get('action', 'Continue learning'),
                confidence=rec.get('confidence', 0.8)
            ))
        
        return RecommendationResponse(
            recommendations=recommendations,
            success=True,
            message="Recommendations generated successfully"
        )
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate recommendations: {str(e)}"
        )

@router.get("/types")
async def get_recommendation_types():
    """
    Get available recommendation types
    """
    return {
        "recommendation_types": [
            {
                "id": "course",
                "name": "Course Recommendation",
                "description": "Suggest specific courses to take"
            },
            {
                "id": "lesson",
                "name": "Lesson Recommendation",
                "description": "Suggest specific lessons to focus on"
            },
            {
                "id": "practice",
                "name": "Practice Recommendation",
                "description": "Suggest practice exercises or quizzes"
            },
            {
                "id": "study_technique",
                "name": "Study Technique",
                "description": "Suggest study methods or techniques"
            },
            {
                "id": "motivation",
                "name": "Motivation",
                "description": "Encouraging messages and motivation"
            },
            {
                "id": "review",
                "name": "Review Recommendation",
                "description": "Suggest reviewing previous material"
            }
        ]
    }

@router.post("/analyze-learning-patterns")
async def analyze_learning_patterns(request: RecommendationRequest):
    """
    Analyze user's learning patterns and provide insights
    """
    try:
        # Analyze course progress
        course_analysis = analyze_course_progress(request.courseProgress)
        
        # Analyze quiz performance
        quiz_analysis = analyze_quiz_performance(request.recentQuizAttempts)
        
        # Analyze study patterns
        study_patterns = analyze_study_patterns(request.userProfile, request.courseProgress)
        
        return {
            "course_analysis": course_analysis,
            "quiz_analysis": quiz_analysis,
            "study_patterns": study_patterns,
            "insights": generate_insights(course_analysis, quiz_analysis, study_patterns)
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze learning patterns: {str(e)}"
        )

def analyze_course_progress(course_progress: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Analyze course progress patterns"""
    if not course_progress:
        return {"message": "No course progress data available"}
    
    total_courses = len(course_progress)
    completed_courses = len([c for c in course_progress if c.get('progressPercentage', 0) >= 100])
    average_progress = sum(c.get('progressPercentage', 0) for c in course_progress) / total_courses
    
    # Find courses with low progress
    low_progress_courses = [c for c in course_progress if c.get('progressPercentage', 0) < 30]
    
    return {
        "total_courses": total_courses,
        "completed_courses": completed_courses,
        "completion_rate": (completed_courses / total_courses) * 100 if total_courses > 0 else 0,
        "average_progress": round(average_progress, 2),
        "low_progress_courses": low_progress_courses,
        "needs_attention": len(low_progress_courses) > 0
    }

def analyze_quiz_performance(recent_attempts: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Analyze quiz performance patterns"""
    if not recent_attempts:
        return {"message": "No quiz performance data available"}
    
    total_attempts = len(recent_attempts)
    passed_attempts = len([a for a in recent_attempts if a.get('passed', False)])
    average_score = sum(a.get('score', 0) for a in recent_attempts) / total_attempts
    
    # Analyze score trends
    recent_scores = [a.get('score', 0) for a in recent_attempts[:5]]  # Last 5 attempts
    score_trend = "improving" if len(recent_scores) >= 2 and recent_scores[0] > recent_scores[-1] else "declining" if len(recent_scores) >= 2 else "stable"
    
    return {
        "total_attempts": total_attempts,
        "passed_attempts": passed_attempts,
        "pass_rate": (passed_attempts / total_attempts) * 100 if total_attempts > 0 else 0,
        "average_score": round(average_score, 2),
        "score_trend": score_trend,
        "needs_improvement": average_score < 70
    }

def analyze_study_patterns(user_profile: Dict[str, Any], course_progress: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Analyze study patterns and habits"""
    stats = user_profile.get('stats', {})
    
    # Calculate study intensity
    total_study_time = stats.get('totalStudyTime', 0)
    courses_enrolled = stats.get('coursesEnrolled', 0)
    study_intensity = total_study_time / max(courses_enrolled, 1) if courses_enrolled > 0 else 0
    
    # Analyze consistency
    streak = stats.get('streak', 0)
    consistency_level = "high" if streak >= 7 else "medium" if streak >= 3 else "low"
    
    return {
        "total_study_time": total_study_time,
        "study_intensity": round(study_intensity, 2),
        "current_streak": streak,
        "consistency_level": consistency_level,
        "is_consistent": streak >= 3
    }

def generate_insights(course_analysis: Dict, quiz_analysis: Dict, study_patterns: Dict) -> List[str]:
    """Generate insights based on analysis"""
    insights = []
    
    # Course progress insights
    if course_analysis.get('needs_attention'):
        insights.append("You have courses with low progress that might need more attention.")
    
    if course_analysis.get('completion_rate', 0) < 50:
        insights.append("Consider focusing on completing courses rather than starting new ones.")
    
    # Quiz performance insights
    if quiz_analysis.get('needs_improvement'):
        insights.append("Your quiz scores suggest you might benefit from more practice.")
    
    if quiz_analysis.get('score_trend') == 'declining':
        insights.append("Your recent quiz performance has been declining. Consider reviewing previous lessons.")
    
    # Study pattern insights
    if study_patterns.get('consistency_level') == 'low':
        insights.append("Try to maintain a more consistent study schedule to improve learning outcomes.")
    
    if study_patterns.get('study_intensity', 0) < 30:
        insights.append("Consider spending more time on each course for better understanding.")
    
    return insights
