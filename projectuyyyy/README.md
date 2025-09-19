# AI-Enhanced E-Learning Platform

A comprehensive full-stack e-learning platform that leverages artificial intelligence to improve student engagement and learning outcomes.

## Architecture Overview

- **Frontend Web**: React.js dashboard for students and teachers
- **Mobile App**: Flutter application for students
- **Backend**: Node.js with Express and Firebase integration
- **AI Service**: Python FastAPI microservice with ML capabilities
- **Database**: Firebase Firestore for authentication and data storage

## Core Features

### AI-Powered Features
- **Personalized Learning Paths**: AI recommends next lessons based on progress and performance
- **Automated Quiz Generation**: NLP-powered MCQ and short question generation at varying difficulty levels
- **Attention Tracking**: Webcam-based focus detection with real-time feedback
- **AI Tutor Chatbot**: Context-aware Q&A support using Gemini/OpenAI integration

### User Roles
- **Students**: Enroll in courses, access lessons, attempt quizzes, track progress
- **Teachers/Admins**: Upload content, create courses, monitor student performance

### Additional Features
- Gamification (badges, streaks, leaderboards)
- Progress dashboards for both students and teachers
- Multi-device synchronization
- Modular AI feature toggles

## Project Structure

```
ai-enhanced-elearning/
├── frontend/                 # React web application
├── mobile/                   # Flutter mobile app
├── backend/                  # Node.js backend
├── ai-service/              # Python FastAPI AI microservice
├── shared/                  # Shared types and utilities
└── docs/                    # Documentation
```

## Getting Started

### Prerequisites
- Node.js (v18+)
- Python (v3.9+)
- Flutter SDK
- Firebase CLI
- Git

### Installation

1. Clone the repository
2. Install dependencies for each service:
   ```bash
   # Backend
   cd backend && npm install
   
   # Frontend
   cd frontend && npm install
   
   # AI Service
   cd ai-service && pip install -r requirements.txt
   
   # Mobile
   cd mobile && flutter pub get
   ```

3. Configure environment variables (see individual service READMEs)
4. Start services in development mode

## Development

Each service can be developed and run independently:

- **Backend**: `cd backend && npm run dev`
- **Frontend**: `cd frontend && npm start`
- **AI Service**: `cd ai-service && uvicorn main:app --reload`
- **Mobile**: `cd mobile && flutter run`

## API Documentation

- Backend API: http://localhost:3001/api/docs
- AI Service API: http://localhost:8000/docs

## Contributing

Please read our contributing guidelines before submitting pull requests.

## License

This project is licensed under the MIT License.
