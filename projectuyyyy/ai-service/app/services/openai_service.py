import openai
from typing import Dict, List, Any
import json
import asyncio
from app.core.config import settings

class OpenAIService:
    def __init__(self):
        self.client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = settings.OPENAI_MODEL
    
    async def generate_quiz(self, content: Dict[str, Any], difficulty: str, question_count: int, question_types: List[str]) -> Dict[str, Any]:
        """
        Generate quiz questions using OpenAI GPT
        """
        try:
            # Prepare content for AI
            lesson_text = self._prepare_content(content)
            
            # Create prompt for quiz generation
            prompt = self._create_quiz_prompt(lesson_text, difficulty, question_count, question_types)
            
            # Call OpenAI API
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert educational content creator specializing in creating high-quality quiz questions. Generate questions that test understanding, not just memorization."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=2000,
                temperature=0.7
            )
            
            # Parse response
            quiz_data = self._parse_quiz_response(response.choices[0].message.content)
            
            return quiz_data
            
        except Exception as e:
            raise Exception(f"OpenAI quiz generation failed: {str(e)}")
    
    async def generate_recommendations(self, user_profile: Dict[str, Any], course_progress: List[Dict], recent_attempts: List[Dict]) -> Dict[str, Any]:
        """
        Generate personalized learning recommendations using OpenAI
        """
        try:
            # Prepare user data for AI
            user_context = self._prepare_user_context(user_profile, course_progress, recent_attempts)
            
            prompt = f"""
            Based on the following user profile and learning history, generate personalized learning recommendations:
            
            User Profile: {json.dumps(user_profile, indent=2)}
            Course Progress: {json.dumps(course_progress, indent=2)}
            Recent Quiz Attempts: {json.dumps(recent_attempts, indent=2)}
            
            Generate 3-5 specific, actionable recommendations that will help this user improve their learning outcomes.
            Each recommendation should include:
            - title: Short, clear title
            - description: Detailed explanation
            - type: Type of recommendation (course, lesson, practice, study_technique, etc.)
            - priority: high, medium, or low
            - action: What the user should do next
            
            Return the response as a JSON object with a 'recommendations' array.
            """
            
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are an AI learning coach that provides personalized educational recommendations based on user data and learning patterns."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=1500,
                temperature=0.6
            )
            
            # Parse response
            recommendations = self._parse_recommendations_response(response.choices[0].message.content)
            
            return recommendations
            
        except Exception as e:
            raise Exception(f"OpenAI recommendations generation failed: {str(e)}")
    
    async def chat_response(self, message: str, context: Dict[str, Any] = None) -> str:
        """
        Generate AI tutor chat response using OpenAI
        """
        try:
            # Prepare context for AI
            context_str = ""
            if context:
                if context.get('course'):
                    context_str += f"Course: {context['course'].get('title', 'Unknown')}\n"
                if context.get('lesson'):
                    context_str += f"Current Lesson: {context['lesson'].get('title', 'Unknown')}\n"
            
            prompt = f"""
            You are an AI tutor for an e-learning platform. Provide helpful, educational responses to student questions.
            
            Context:
            {context_str}
            
            Student Question: {message}
            
            Guidelines:
            - Be encouraging and supportive
            - Provide clear, step-by-step explanations
            - Ask follow-up questions to check understanding
            - Suggest related topics or resources when appropriate
            - Keep responses concise but comprehensive
            - Use examples to illustrate concepts
            """
            
            response = await self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {
                        "role": "system",
                        "content": "You are a knowledgeable, patient, and encouraging AI tutor. Help students learn effectively by providing clear explanations and guidance."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=500,
                temperature=0.7
            )
            
            return response.choices[0].message.content.strip()
            
        except Exception as e:
            raise Exception(f"OpenAI chat response failed: {str(e)}")
    
    def _prepare_content(self, content: Dict[str, Any]) -> str:
        """Prepare lesson content for AI processing"""
        lesson_text = ""
        
        # Add title and description
        if content.get('title'):
            lesson_text += f"Title: {content['title']}\n\n"
        if content.get('description'):
            lesson_text += f"Description: {content['description']}\n\n"
        
        # Add content sections
        if isinstance(content.get('content'), list):
            for item in content['content']:
                if item.get('type') == 'text':
                    lesson_text += f"{item.get('content', '')}\n\n"
                elif item.get('type') == 'heading':
                    lesson_text += f"## {item.get('content', '')}\n\n"
        elif isinstance(content.get('content'), str):
            lesson_text += content['content']
        
        return lesson_text
    
    def _create_quiz_prompt(self, lesson_text: str, difficulty: str, question_count: int, question_types: List[str]) -> str:
        """Create prompt for quiz generation"""
        return f"""
        Create a {difficulty} difficulty quiz with {question_count} questions based on the following lesson content.
        
        Question types to include: {', '.join(question_types)}
        
        Lesson Content:
        {lesson_text}
        
        For each question, provide:
        1. question: The question text
        2. type: Question type (multiple_choice, true_false, short_answer, fill_blank, matching)
        3. options: Array of answer options (for multiple choice)
        4. correct_answer: The correct answer
        5. explanation: Brief explanation of why this is correct
        6. points: Point value (1-3)
        
        Return the response as a JSON object with this structure:
        {{
            "title": "Quiz Title",
            "description": "Brief description",
            "time_limit": 30,
            "questions": [
                {{
                    "question": "Question text",
                    "type": "multiple_choice",
                    "options": ["Option A", "Option B", "Option C", "Option D"],
                    "correct_answer": "Option A",
                    "explanation": "Explanation text",
                    "points": 1
                }}
            ]
        }}
        """
    
    def _parse_quiz_response(self, response: str) -> Dict[str, Any]:
        """Parse OpenAI response for quiz generation"""
        try:
            # Extract JSON from response
            start_idx = response.find('{')
            end_idx = response.rfind('}') + 1
            
            if start_idx == -1 or end_idx == 0:
                raise ValueError("No JSON found in response")
            
            json_str = response[start_idx:end_idx]
            quiz_data = json.loads(json_str)
            
            return quiz_data
            
        except Exception as e:
            # Fallback: create a simple quiz structure
            return {
                "title": "Generated Quiz",
                "description": "AI-generated quiz questions",
                "time_limit": 30,
                "questions": [
                    {
                        "question": "What is the main topic of this lesson?",
                        "type": "short_answer",
                        "correct_answer": "Please refer to the lesson content",
                        "explanation": "This is a general question about the lesson topic",
                        "points": 1
                    }
                ]
            }
    
    def _prepare_user_context(self, user_profile: Dict[str, Any], course_progress: List[Dict], recent_attempts: List[Dict]) -> str:
        """Prepare user context for AI processing"""
        context = f"User: {user_profile.get('firstName', 'Unknown')} {user_profile.get('lastName', '')}\n"
        context += f"Role: {user_profile.get('role', 'student')}\n"
        context += f"Preferences: {user_profile.get('preferences', {})}\n"
        context += f"Stats: {user_profile.get('stats', {})}\n"
        
        if course_progress:
            context += f"\nCourse Progress:\n"
            for course in course_progress:
                context += f"- {course.get('courseTitle', 'Unknown')}: {course.get('progressPercentage', 0)}%\n"
        
        if recent_attempts:
            context += f"\nRecent Quiz Performance:\n"
            for attempt in recent_attempts[:5]:  # Last 5 attempts
                context += f"- Score: {attempt.get('score', 0)}% ({'Passed' if attempt.get('passed') else 'Failed'})\n"
        
        return context
    
    def _parse_recommendations_response(self, response: str) -> Dict[str, Any]:
        """Parse OpenAI response for recommendations"""
        try:
            # Extract JSON from response
            start_idx = response.find('{')
            end_idx = response.rfind('}') + 1
            
            if start_idx == -1 or end_idx == 0:
                raise ValueError("No JSON found in response")
            
            json_str = response[start_idx:end_idx]
            recommendations_data = json.loads(json_str)
            
            return recommendations_data
            
        except Exception as e:
            # Fallback: create basic recommendations
            return {
                "recommendations": [
                    {
                        "title": "Continue Learning",
                        "description": "Keep up the great work! Continue with your current courses.",
                        "type": "motivation",
                        "priority": "medium",
                        "action": "Continue with current lessons"
                    }
                ]
            }
