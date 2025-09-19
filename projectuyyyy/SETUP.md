# AI-Enhanced E-Learning Platform - Setup Guide

This guide will help you set up and run the complete AI-Enhanced E-Learning Platform.

## 🏗️ Architecture Overview

The platform consists of four main components:

1. **React Frontend** (`/frontend`) - Web dashboard for students and teachers
2. **Flutter Mobile App** (`/mobile`) - Mobile app for students
3. **Node.js Backend** (`/backend`) - API server with Firebase integration
4. **Python AI Service** (`/ai-service`) - AI microservice with ML capabilities

## 📋 Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Python** (v3.9 or higher)
- **Flutter SDK** (v3.10 or higher)
- **Firebase CLI** (`npm install -g firebase-tools`)
- **Git**

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd ai-enhanced-elearning
```

### 2. Environment Setup

Create environment files for each service:

#### Backend Environment (`.env` in `/backend`)
```env
# Server Configuration
PORT=3001
NODE_ENV=development

# Firebase Configuration
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_PRIVATE_KEY_ID=your-private-key-id
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY\n-----END PRIVATE KEY-----\n"
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@your-project-id.iam.gserviceaccount.com
FIREBASE_CLIENT_ID=your-client-id
FIREBASE_AUTH_URI=https://accounts.google.com/o/oauth2/auth
FIREBASE_TOKEN_URI=https://oauth2.googleapis.com/token
FIREBASE_AUTH_PROVIDER_X509_CERT_URL=https://www.googleapis.com/oauth2/v1/certs
FIREBASE_CLIENT_X509_CERT_URL=https://www.googleapis.com/robot/v1/metadata/x509/firebase-adminsdk-xxxxx%40your-project-id.iam.gserviceaccount.com

# AI Service Configuration
AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_API_KEY=your-ai-service-api-key

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d

# OpenAI Configuration
OPENAI_API_KEY=your-openai-api-key

# Gemini Configuration
GEMINI_API_KEY=your-gemini-api-key
```

#### Frontend Environment (`.env` in `/frontend`)
```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_FIREBASE_API_KEY=your-firebase-api-key
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=your-project-id
REACT_APP_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
REACT_APP_FIREBASE_APP_ID=your-app-id
```

#### AI Service Environment (`.env` in `/ai-service`)
```env
# API Configuration
AI_SERVICE_API_KEY=your-ai-service-api-key
OPENAI_API_KEY=your-openai-api-key
GEMINI_API_KEY=your-gemini-api-key

# Database Configuration
DATABASE_URL=sqlite:///./ai_learning.db

# Model Configuration
QUIZ_GENERATION_MODEL=microsoft/DialoGPT-medium
RECOMMENDATION_MODEL=sentence-transformers/all-MiniLM-L6-v2
```

### 3. Firebase Setup

1. Create a new Firebase project at [https://console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Enable Firestore Database
4. Generate a service account key and download the JSON file
5. Update the Firebase configuration in your environment files

### 4. Install Dependencies

#### Backend
```bash
cd backend
npm install
```

#### Frontend
```bash
cd frontend
npm install
```

#### AI Service
```bash
cd ai-service
pip install -r requirements.txt
```

#### Mobile App
```bash
cd mobile
flutter pub get
```

### 5. Start Services

#### Terminal 1 - Backend
```bash
cd backend
npm run dev
```

#### Terminal 2 - AI Service
```bash
cd ai-service
python main.py
```

#### Terminal 3 - Frontend
```bash
cd frontend
npm start
```

#### Terminal 4 - Mobile App
```bash
cd mobile
flutter run
```

## 🔧 Configuration

### Firebase Firestore Rules

Set up the following Firestore security rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own data
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Courses are readable by all authenticated users
    match /courses/{courseId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (resource.data.instructorId == request.auth.uid || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Lessons follow course permissions
    match /lessons/{lessonId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
        (resource.data.instructorId == request.auth.uid || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
    }
    
    // Quiz attempts are private to the user
    match /quizAttempts/{attemptId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
    }
    
    // Course progress is private to the user
    match /courseProgress/{progressId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
    }
  }
}
```

### API Keys Setup

1. **OpenAI API Key**: Get from [https://platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. **Gemini API Key**: Get from [https://makersuite.google.com/app/apikey](https://makersuite.google.com/app/apikey)

## 🧪 Testing

### Backend API Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd frontend
npm test
```

### AI Service Testing
```bash
cd ai-service
python -m pytest tests/
```

## 📱 Mobile App Setup

### Android Setup
1. Install Android Studio
2. Set up Android SDK
3. Create an Android Virtual Device (AVD)
4. Run `flutter doctor` to verify setup

### iOS Setup (macOS only)
1. Install Xcode
2. Install iOS Simulator
3. Run `flutter doctor` to verify setup

## 🚀 Deployment

### Backend Deployment (Heroku)
```bash
cd backend
heroku create your-app-name
git push heroku main
```

### Frontend Deployment (Vercel)
```bash
cd frontend
vercel --prod
```

### AI Service Deployment (Railway/Render)
```bash
cd ai-service
# Follow platform-specific deployment instructions
```

## 🔍 Troubleshooting

### Common Issues

1. **Firebase Authentication Errors**
   - Verify Firebase configuration
   - Check service account permissions
   - Ensure Firestore rules are correct

2. **AI Service Connection Issues**
   - Verify API keys are correct
   - Check if AI service is running on port 8000
   - Ensure CORS is properly configured

3. **Mobile App Build Issues**
   - Run `flutter clean && flutter pub get`
   - Check Flutter doctor output
   - Verify Android/iOS setup

4. **Frontend Build Issues**
   - Clear node_modules and reinstall
   - Check environment variables
   - Verify API endpoints

### Logs and Debugging

- **Backend logs**: Check terminal running `npm run dev`
- **AI Service logs**: Check terminal running `python main.py`
- **Frontend logs**: Check browser console
- **Mobile logs**: Use `flutter logs` command

## 📚 API Documentation

### Backend API
- Swagger UI: `http://localhost:3001/api/docs`
- Health Check: `http://localhost:3001/health`

### AI Service API
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

## 🎯 Features

### Implemented Features
- ✅ User authentication and authorization
- ✅ Course management (CRUD operations)
- ✅ Lesson management with content
- ✅ AI-powered quiz generation
- ✅ Personalized learning recommendations
- ✅ AI tutor chatbot
- ✅ Attention tracking (webcam-based)
- ✅ Progress tracking and analytics
- ✅ Multi-device synchronization
- ✅ Responsive web design
- ✅ Mobile app with offline support

### AI Features
- ✅ OpenAI/Gemini integration
- ✅ Natural language quiz generation
- ✅ Personalized content recommendations
- ✅ Context-aware AI tutoring
- ✅ Computer vision attention tracking
- ✅ Learning pattern analysis

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the API documentation

## 🔄 Updates

To update the project:
1. Pull the latest changes: `git pull origin main`
2. Update dependencies in each service
3. Restart all services
4. Check for any breaking changes in the changelog
